import {describe, expect, test} from "bun:test";
import {AclProbe} from "@application/execution/acl-probe";
import type {CodeRunner} from "@application/execution/runner-catalog";
import type {RunResult} from "@domain/execution/result";
import type {RunnerKey} from "@domain/execution/runner-order";
import {MemoryStore} from "../support/fakes";

const KIND = "url:judge0:105:https://example.org" satisfies RunnerKey;

function runner(result: RunResult | Error, kind: RunnerKey = KIND) {
	const sent: string[] = [];
	const item: CodeRunner = {
		id: kind, kind, label: "C++", async run(source) {
			sent.push(source);
			if (result instanceof Error) throw result;
			return result;
		},
	};
	return {item, sent};
}

describe("ACL の対応の確認", () => {
	test("確認用のコードが実行できれば対応にして、保存する", async () => {
		const state = new MemoryStore();
		const probe = new AclProbe(state);
		const {item, sent} = runner({status: "OK", input: "", output: "6\n"});
		expect(probe.support(KIND)).toBe("unknown");
		expect(await probe.check(item)).toBe(true);
		expect(sent).toHaveLength(1);
		expect(sent[0]).toContain("#include <atcoder/modint>");
		expect(probe.support(KIND)).toBe("supported");
		expect(new AclProbe(state).support(KIND)).toBe("supported");
	});

	test("ヘッダーが無いコンパイルエラーは非対応にする", async () => {
		const probe = new AclProbe();
		const {item} = runner({status: "CE", input: "", error: "fatal error: atcoder/modint: No such file or directory"});
		expect(await probe.check(item)).toBe(true);
		expect(probe.support(KIND)).toBe("unsupported");
	});

	test("ほかのコンパイルエラーや通信の失敗では決めず、同じページでは再確認しない", async () => {
		for (const result of [{status: "CE", input: "", error: "unknown option"} as const, {status: "IE", input: ""} as const, new Error("network")]) {
			const probe = new AclProbe();
			const {item, sent} = runner(result);
			expect(await probe.check(item)).toBe(false);
			expect(await probe.check(item)).toBe(false);
			expect(sent).toHaveLength(1);
			expect(probe.support(KIND)).toBe("unknown");
		}
	});

	test("ACL を使うコードの実行結果で、保存した結果を書き換える", () => {
		const state = new MemoryStore();
		const probe = new AclProbe(state);
		const source = "#include <atcoder/dsu>\nint main() {}\n";
		const missing: RunResult = {status: "CE", input: "", error: "fatal error: atcoder/dsu: No such file or directory"};
		expect(probe.observe(KIND, source, {status: "OK", input: ""})).toBe(true);
		expect(probe.support(KIND)).toBe("supported");
		expect(probe.observe(KIND, source, {status: "OK", input: ""})).toBe(false);
		expect(probe.observe(KIND, source, missing)).toBe(true);
		expect(new AclProbe(state).support(KIND)).toBe("unsupported");
		expect(probe.observe(KIND, source, {status: "CE", input: "", error: "syntax error"})).toBe(false);
		expect(probe.observe(KIND, "int main() {}\n", {status: "OK", input: ""})).toBe(false);
		expect(probe.observe("judge0", source, missing)).toBe(false);
		expect(probe.support(KIND)).toBe("unsupported");
	});

	test("確認が要らない実行先には何も送らない", async () => {
		const probe = new AclProbe();
		for (const kind of ["judge0", "paiza", "godbolt", "local", "url:godbolt:g152:https://example.org", "url:local::https://example.org"] as const) {
			const {item, sent} = runner({status: "OK", input: "", output: "6"}, kind);
			expect(await probe.check(item)).toBe(false);
			expect(sent).toHaveLength(0);
		}
	});
});
