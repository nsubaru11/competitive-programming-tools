import {ACL_PROBE_OUTPUT, ACL_PROBE_SOURCE} from "@domain/execution/cpp-libraries";
import {type AclSupport, aclSupport, type RunnerKey} from "@domain/execution/runner-order";
import {isBoolean, isNumber, isObjectOf, isRecordOf} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {CodeRunner} from "./runner-catalog";

const STORE_KEY = "easy-test:acl-probe";
const DAY_MS = 24 * 60 * 60 * 1000;
/** 追加した Judge0 の URL。サーバーの構成が分からないので、確認用のコードを実行して調べる。 */
const PROBED = "url:judge0:";

type Entry = {readonly supported: boolean; readonly checkedAt: number};
const isEntries = isRecordOf(isObjectOf<Entry>({supported: isBoolean, checkedAt: isNumber}));

/** サーバーの構成で決まる ACL の対応を、確認用のコードを実行して調べ、結果を24時間保存する。 */
export class AclProbe {
	private readonly state: KeyValueStore | undefined;
	private memory: Readonly<Record<string, Entry>> = {};
	/** このページで確認を始めた実行先。通信が失敗したときも、次の確認はページを開き直したときにする。 */
	private readonly attempted = new Set<string>();

	constructor(state?: KeyValueStore) {
		this.state = state;
	}

	/** 保存した結果を反映した対応状況。表示しない環境は null。 */
	support(kind: RunnerKey, label?: string): AclSupport | null {
		const fixed = aclSupport(kind, label);
		if (fixed !== "unknown") return fixed;
		const entry = this.entries()[kind];
		if (!entry || Date.now() - entry.checkedAt >= DAY_MS) return "unknown";
		return entry.supported ? "supported" : "unsupported";
	}

	/** 確認が要る実行先なら、確認用のコードを実行して結果を保存する。対応状況が分かったら true。 */
	async check(runner: CodeRunner): Promise<boolean> {
		const {kind} = runner;
		if (!kind.startsWith(PROBED) || this.support(kind) !== "unknown" || this.attempted.has(kind)) return false;
		this.attempted.add(kind);
		let supported: boolean;
		try {
			const result = await runner.run(ACL_PROBE_SOURCE, "", {});
			if (result.status === "OK" && result.output?.trim() === ACL_PROBE_OUTPUT) supported = true;
			// ヘッダーが無いコンパイルエラーだけを非対応とする。処理系の指定違いや通信の失敗では決めない
			else if (result.status === "CE" && /atcoder/i.test(result.error ?? "")) supported = false;
			else return false;
		} catch {
			return false;
		}
		const next = {...this.entries(), [kind]: {supported, checkedAt: Date.now()}};
		this.memory = next;
		this.state?.set(STORE_KEY, next);
		return true;
	}

	private entries(): Readonly<Record<string, Entry>> {
		return this.state ? readStored(this.state, STORE_KEY, isEntries, {}) : this.memory;
	}
}
