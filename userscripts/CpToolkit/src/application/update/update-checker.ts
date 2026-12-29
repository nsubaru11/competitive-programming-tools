import {withTabLock} from "@cp-tools/shared/tab-lock";
import {httpsHostOf, isNewerVersion, isVersion, readMetadataValue} from "@domain/update/version";
import {type Guard, isNumber, isObjectOf, isString} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {ScriptHost} from "@application/ports/script-host";
import type {HttpClient} from "@application/ports/services";

const STATE_KEY = "update:state";
const CLAIM_KEY = "update:claim";
const LOCK_NAME = "cp-toolkit:update";
const HOUR_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
/** ヘッダーだけを取得する。配布物の全体は大きいので、先頭の分だけを求める。 */
const HEADER_RANGE = "bytes=0-8191";

type Stored = {
	/** 配布元で最後に見たバージョン。まだ見ていなければ空。 */
	readonly latest: string;
	readonly checkedAt: number;
	/** 利用者に知らせたバージョン。同じバージョンを2回知らせないために覚える。 */
	readonly notified: string;
};

const isStored: Guard<Stored> = isObjectOf<Stored>({latest: isString, checkedAt: isNumber, notified: isString});
const EMPTY: Stored = {latest: "", checkedAt: 0, notified: ""};

export type UpdateStatus = {
	readonly current: string;
	/** 今より新しいバージョン。無いか、確かめられていなければ null。 */
	readonly latest: string | null;
	/** 新しいバージョンの入手先（@downloadURL）。開くと、UserScript の管理ツールが更新の画面を出す。 */
	readonly downloadUrl: string | null;
	/** 開発版の本体に、表示中のものより新しいビルドがある。公開版では null。 */
	readonly localBuildAvailable: boolean | null;
};

export type UpdateCheck = UpdateStatus & {readonly outcome: "skipped" | "checked" | "failed"};

export type DevelopmentBuild = {readonly url: string; readonly builtAt: string};

export type UpdateCheckerDependencies = {
	readonly host: ScriptHost;
	readonly http: HttpClient;
	readonly state: KeyValueStore;
	/** 通信してよい配布元のホスト。 */
	readonly allowedHosts: readonly string[];
	readonly intervalHours: number;
	/** 保存した値が、ほかのサイトのタブにも伝わるまで待つ。 */
	readonly settle: () => Promise<void>;
	readonly developmentBuild?: DevelopmentBuild | null;
};

/**
 * 配布元に新しいバージョンがあるかを確かめる。
 * 配布元は、導入されたスクリプト自身のヘッダー（@updateURL）から決める。入手した場所を見に行くためで、URL は持たない。
 */
export class UpdateChecker {
	private readonly dependencies: UpdateCheckerDependencies;
	private readonly listeners = new Set<() => void>();
	private localBuildAvailable = false;

	constructor(dependencies: UpdateCheckerDependencies) {
		this.dependencies = dependencies;
	}

	/** 記憶している結果。通信しない。 */
	status(): UpdateStatus {
		const {host, developmentBuild} = this.dependencies;
		if (developmentBuild) {
			return {current: host.version, latest: null, downloadUrl: null, localBuildAvailable: this.localBuildAvailable};
		}
		const {latest} = this.stored();
		const newer = isNewerVersion(latest, host.version);
		return {
			current: host.version,
			latest: newer ? latest : null,
			downloadUrl: newer ? host.downloadUrl : null,
			localBuildAvailable: null,
		};
	}

	/** 記憶している結果が変わったときに呼ぶ。別のタブで変わったときも呼ぶ。 */
	subscribe(listener: () => void): void {
		this.listeners.add(listener);
		this.dependencies.state.subscribeRemote(STATE_KEY, listener);
	}

	/**
	 * 前回の確認から間隔が空いていれば、配布元に確かめる。開発版では何もしない。
	 * 確かめられなかったときは、記憶している結果のまま返す。
	 */
	async check(now: number): Promise<UpdateCheck> {
		const url = this.checkUrl();
		if (this.dependencies.developmentBuild || url === null || !this.isDue(now) || !await withTabLock(LOCK_NAME, () => this.claim(now))) return this.result("skipped");
		try {
			const response = await this.dependencies.http.send({url, headers: {Range: HEADER_RANGE}, timeoutMs: REQUEST_TIMEOUT_MS});
			const version = response.status === 200 || response.status === 206 ? readMetadataValue(response.text, "version") : null;
			if (version === null || !isVersion(version)) return this.result("failed");
			this.save({...this.stored(), latest: version});
			return this.result("checked");
		} catch {
			// オフラインのときなど。最後に取得した版は残す
			return this.result("failed");
		}
	}

	/** 新しいバージョンをまだ知らせていなければ true を返し、知らせたと記録する。 */
	claimNotification(): boolean {
		const {latest} = this.status();
		const stored = this.stored();
		if (latest === null || stored.notified === latest) return false;
		this.save({...stored, notified: latest});
		return true;
	}

	/** 開発版の本体を読み直し、表示中のものと比べる。通信はせず、手元のファイルだけを読む。 */
	async checkLocalBuild(): Promise<UpdateCheck> {
		const {developmentBuild} = this.dependencies;
		if (!developmentBuild) return this.result("skipped");
		const {url, builtAt} = developmentBuild;
		try {
			// Tampermonkey は、@require にあるローカルファイルの読み込み成功時に status 0 を返す。
			const response = await this.dependencies.http.send({url, timeoutMs: REQUEST_TIMEOUT_MS});
			const latest = response.status === 0 || response.status === 200
				? readMetadataValue(response.text.slice(0, 1024), "buildTime")
				: null;
			if (latest === null || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(latest)) return this.result("failed");
			this.localBuildAvailable = latest > builtAt;
			return this.result("checked");
		} catch {
			return this.result("failed");
		}
	}

	private isDue(now: number): boolean {
		return now - this.stored().checkedAt >= this.dependencies.intervalHours * HOUR_MS;
	}

	/**
	 * 同時に開いたタブのうち、1つだけが確認を始める。
	 * 同じサイトのタブは、ロックで順番に判定する。別のサイトのタブにはロックが効かないので、全サイトで共通の保存先に印を書き、
	 * 伝わるのを待って読み直す。印がほかのタブに上書きされたか、確認が始まっていれば、このページでは見送る。
	 */
	private async claim(now: number): Promise<boolean> {
		if (!this.isDue(now)) return false;
		const {state, settle} = this.dependencies;
		const mark = `${now}:${Math.random()}`;
		state.set(CLAIM_KEY, mark);
		await settle();
		if (state.get(CLAIM_KEY) !== mark || !this.isDue(now)) return false;
		// 通信の前に書く。失敗しても、間隔が空くまで繰り返さないため
		this.save({...this.stored(), checkedAt: now});
		return true;
	}

	private result(outcome: UpdateCheck["outcome"]): UpdateCheck {
		return {...this.status(), outcome};
	}

	/** 確認に使う URL。通信してよい配布元でなければ null。 */
	private checkUrl(): string | null {
		const {host, allowedHosts} = this.dependencies;
		const url = host.updateUrl ?? host.downloadUrl;
		if (url === null) return null;
		const urlHost = httpsHostOf(url);
		return urlHost !== null && allowedHosts.includes(urlHost) ? url : null;
	}

	private stored(): Stored {
		return readStored(this.dependencies.state, STATE_KEY, isStored, EMPTY);
	}

	private save(value: Stored): void {
		this.dependencies.state.set(STATE_KEY, value);
		for (const listener of this.listeners) listener();
	}
}
