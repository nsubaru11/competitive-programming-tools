import {Logger} from "@cp-tools/shared";
import {createTranslator} from "@catalog/messages";
import atcoder from "@data/judges/atcoder.yaml";
import type {SubmissionTarget} from "@domain/page/route";
import type {FeatureServices} from "@application/feature/definition";
import type {KeyValueStore, StoredValue} from "@application/ports/key-value-store";
import type {PageBridge} from "@application/ports/page-bridge";
import type {PageLifecycle} from "@application/ports/page-lifecycle";
import type {ScriptHost} from "@application/ports/script-host";
import type {HttpClient, HttpRequest, HttpResponse, Ticker} from "@application/ports/services";
import type {SubmissionForm} from "@application/ports/submission-form";
import {ShortcutActions} from "@application/shortcuts/shortcut-actions";
import {UpdateChecker, type DevelopmentBuild} from "@application/update/update-checker";
import {createSubmissionForm} from "@adapters/page/submission-form";
import {createResultSource} from "@adapters/results/index";

export class MemoryStore implements KeyValueStore {
	private readonly values = new Map<string, unknown>();
	private readonly listeners = new Map<string, (value: unknown) => void>();

	get(key: string): unknown {
		return this.values.get(key);
	}

	set(key: string, value: StoredValue): void {
		this.values.set(key, value);
	}

	subscribeRemote(key: string, listener: (value: unknown) => void): () => void {
		this.listeners.set(key, listener);
		return () => this.listeners.delete(key);
	}

	/** 別のタブで値が変わった状況を再現する。 */
	changeRemotely(key: string, value: unknown): void {
		this.values.set(key, value);
		this.listeners.get(key)?.(value);
	}
}

/** 導入されたスクリプトの情報。更新元の URL は、既定では持たない。 */
function createFakeHost(overrides: Partial<ScriptHost> = {}): ScriptHost {
	return {
		name: "CP Toolkit",
		version: "1.2.3",
		updateUrl: null,
		downloadUrl: null,
		registerCommand: () => undefined,
		...overrides,
	};
}

/** 更新の確認。既定では更新元が無く、通信しない。 */
export function createFakeUpdates(options: {
	host?: Partial<ScriptHost>;
	http?: HttpClient;
	state?: KeyValueStore;
	allowedHosts?: readonly string[];
	settle?: () => Promise<void>;
	developmentBuild?: DevelopmentBuild;
} = {}): UpdateChecker {
	return new UpdateChecker({
		host: createFakeHost(options.host),
		http: options.http ?? new FakeHttpClient(() => ({status: 404, text: ""})),
		state: options.state ?? new MemoryStore(),
		allowedHosts: options.allowedHosts ?? ["updates.example"],
		intervalHours: 24,
		settle: options.settle ?? (async () => undefined),
		developmentBuild: options.developmentBuild ?? null,
	});
}

export const immediateLifecycle: PageLifecycle = {
	reach: () => Promise.resolve(),
};

export class RecordingLogger extends Logger {
	readonly errors: string[] = [];

	constructor() {
		super();
		this.addHandler({minLevel: "error", write: ({message}) => void this.errors.push(message)});
	}
}

/** 決めた応答を順に返す通信。送信内容も記録する。 */
export class FakeHttpClient implements HttpClient {
	readonly requests: HttpRequest[] = [];
	private readonly respond: (request: HttpRequest) => HttpResponse;

	constructor(respond: (request: HttpRequest) => HttpResponse) {
		this.respond = respond;
	}

	async send(request: HttpRequest): Promise<HttpResponse> {
		this.requests.push(request);
		return this.respond(request);
	}
}

export function createFakePage(overrides: Partial<PageBridge> = {}): PageBridge {
	return {
		onChange: () => undefined,
		triggerChange: () => undefined,
		renderMath: () => undefined,
		highlightCode: () => undefined,
		contestPeriod: () => null,
		serverNow: () => Date.now(),
		isLoggedIn: () => true,
		...overrides,
	};
}

/** 時間を進める代わりに、テストから呼び出す。 */
export class FakeTicker implements Ticker {
	readonly listeners = new Set<() => void>();

	start(_intervalMs: number, listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	tick(): void {
		for (const listener of this.listeners) listener();
	}
}

/** テストで渡していないサービスを使うと失敗するようにする。 */
export function createFakeServices(overrides: Partial<FeatureServices> = {}): FeatureServices {
	const services: Partial<FeatureServices> = {
		translate: createTranslator(() => "ja"),
		locale: () => "ja",
		isOnRoute: () => false,
		judge: null,
		logger: new Logger(),
		state: new MemoryStore(),
		shortcuts: new ShortcutActions(),
		...overrides,
	};
	// 提出欄の操作は、渡したサイトとページから本物を組み立てる
	if (!("submissionForm" in services)) {
		const forms = new Map<SubmissionTarget, Promise<SubmissionForm>>();
		(services as {submissionForm?: FeatureServices["submissionForm"]}).submissionForm = (target: SubmissionTarget) => {
			let form = forms.get(target);
			if (!form) {
				form = createSubmissionForm(target, {
					judgeId: services.judge?.id,
					bridge: services.page ?? createFakePage(),
					judgeSite: services.judgeSite ?? (async () => null),
				});
				forms.set(target, form);
			}
			return form;
		};
	}
	// 提出結果の読み方も本物を組み立てる。サイトを渡さなければ AtCoder とする
	if (!("resultSource" in services)) {
		(services as {resultSource?: FeatureServices["resultSource"]}).resultSource = () => createResultSource(services.judge ?? atcoder, {
			site: services.site!,
			http: services.http!,
			state: services.state!,
			ticker: () => services.ticker!,
			onAtCoderSubmissionList: () => services.isOnRoute?.("atcoder:submissions") ?? false,
		});
	}
	return new Proxy(services, {
		get(target, key) {
			if (key in target) return target[key as keyof FeatureServices];
			throw new Error(`Unexpected use of service: ${String(key)}`);
		},
	}) as FeatureServices;
}
