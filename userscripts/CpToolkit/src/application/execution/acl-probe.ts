import {ACL_PROBE_OUTPUT, ACL_PROBE_SOURCE, usesAcl} from "@domain/execution/cpp-libraries";
import type {RunResult} from "@domain/execution/result";
import {type AclSupport, aclSupport, type RunnerKey} from "@domain/execution/runner-order";
import {isBoolean, isRecordOf} from "@domain/validation/guards";
import {type KeyValueStore, readStored} from "@application/ports/key-value-store";
import type {CodeRunner} from "./runner-catalog";

const STORE_KEY = "easy-test:acl-probe";
/** 追加した Judge0 の URL。サーバーの構成が分からないので、確認用のコードを実行して調べる。 */
const PROBED = "url:judge0:";
const isEntries = isRecordOf(isBoolean);

/** ヘッダーが無いコンパイルエラー。処理系の指定違いや通信の失敗は、対応の有無を決めない。 */
function missingHeader({status, error}: RunResult): boolean {
	return status === "CE" && /atcoder/i.test(error ?? "");
}

/**
 * サーバーの構成で決まる ACL の対応を、確認用のコードを実行して調べ、結果を保存する。
 * 保存した結果は、ACL を使うコードを実行した結果で書き換える。
 */
export class AclProbe {
	private readonly state: KeyValueStore | undefined;
	private memory: Readonly<Record<string, boolean>> = {};
	/** このページで確認を始めた実行先。通信が失敗したときも、次の確認はページを開き直したときにする。 */
	private readonly attempted = new Set<string>();

	constructor(state?: KeyValueStore) {
		this.state = state;
	}

	/** 保存した結果を反映した対応状況。表示しない環境は null。 */
	support(kind: RunnerKey, label?: string): AclSupport | null {
		const fixed = aclSupport(kind, label);
		if (fixed !== "unknown") return fixed;
		const supported = this.entries()[kind];
		return supported === undefined ? "unknown" : supported ? "supported" : "unsupported";
	}

	/** 確認が要る実行先なら、確認用のコードを実行して結果を保存する。対応状況が分かったら true。 */
	async check(runner: CodeRunner): Promise<boolean> {
		const {kind} = runner;
		if (!kind.startsWith(PROBED) || this.support(kind) !== "unknown" || this.attempted.has(kind)) return false;
		this.attempted.add(kind);
		try {
			const result = await runner.run(ACL_PROBE_SOURCE, "", {});
			if (result.status === "OK" && result.output?.trim() === ACL_PROBE_OUTPUT) this.save(kind, true);
			else if (missingHeader(result)) this.save(kind, false);
			else return false;
			return true;
		} catch {
			return false;
		}
	}

	/** ACL を使うコードを実行した結果から、保存した結果を書き換える。対応状況が変わったら true。 */
	observe(kind: RunnerKey, source: string, result: RunResult): boolean {
		if (!kind.startsWith(PROBED) || !usesAcl(source)) return false;
		const supported = result.status === "OK" ? true : missingHeader(result) ? false : undefined;
		if (supported === undefined || this.entries()[kind] === supported) return false;
		this.save(kind, supported);
		return true;
	}

	private save(kind: RunnerKey, supported: boolean): void {
		const next = {...this.entries(), [kind]: supported};
		this.memory = next;
		this.state?.set(STORE_KEY, next);
	}

	private entries(): Readonly<Record<string, boolean>> {
		return this.state ? readStored(this.state, STORE_KEY, isEntries, {}) : this.memory;
	}
}
