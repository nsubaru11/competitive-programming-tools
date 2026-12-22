import {describe, expect, test} from "bun:test";
import {CanceledError} from "./interruption";
import {RunSlots} from "./runSlots";

/** 始めた順に名前を記録し、finish を呼ぶまで終わらない処理。 */
function controllableWork() {
	const started: string[] = [];
	const finishers = new Map<string, () => void>();
	const work = (name: string) => () => {
		started.push(name);
		return new Promise<string>((resolve) => finishers.set(name, () => resolve(name)));
	};
	return {started, work, finish: (name: string) => finishers.get(name)?.()};
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const failure = (work: Promise<unknown>) => work.then(() => null, (error: unknown) => error);

describe("RunSlots", () => {
	test("枠の数だけ同時に動かし、空いた枠を待っている順に渡す", async () => {
		const slots = new RunSlots(2);
		const {started, work, finish} = controllableWork();
		const runs = ["a", "b", "c", "d"].map((name) => slots.run(work(name)));
		await flush();
		expect(started).toEqual(["a", "b"]);
		finish("b");
		await flush();
		expect(started).toEqual(["a", "b", "c"]);
		for (const name of ["a", "c"]) finish(name);
		await flush();
		finish("d");
		expect(await Promise.all(runs)).toEqual(["a", "b", "c", "d"]);
	});

	test("失敗した処理の枠も、次の待ち手に渡す", async () => {
		const slots = new RunSlots(1);
		const failed = failure(slots.run(() => Promise.reject(new Error("failed"))));
		const next = slots.run(async () => "next");
		expect(await failed).toEqual(new Error("failed"));
		expect(await next).toBe("next");
	});

	test("待っている間に中断された処理は始めず、ほかの待ち手の順番は変えない", async () => {
		const slots = new RunSlots(1);
		const {started, work, finish} = controllableWork();
		const controller = new AbortController();
		const first = slots.run(work("first"));
		const canceled = failure(slots.run(work("canceled"), controller.signal));
		const last = slots.run(work("last"));
		controller.abort();
		expect(await canceled).toBeInstanceOf(CanceledError);
		finish("first");
		await first;
		await flush();
		expect(started).toEqual(["first", "last"]);
		finish("last");
		await last;
	});

	test("枠を渡された直後に中断されても、枠を失わない", async () => {
		const slots = new RunSlots(1);
		const {started, work, finish} = controllableWork();
		const controller = new AbortController();
		const first = slots.run(work("first")).then(() => controller.abort());
		const canceled = failure(slots.run(work("canceled"), controller.signal));
		await flush();
		finish("first");
		await first;
		finish("canceled");
		await canceled;
		expect(await slots.run(async () => "next")).toBe("next");
		expect(started[0]).toBe("first");
	});

	test("始める前に中断されていれば、枠が空いていても始めない", async () => {
		const slots = new RunSlots(1);
		const {started, work} = controllableWork();
		expect(await failure(slots.run(work("canceled"), AbortSignal.abort()))).toBeInstanceOf(CanceledError);
		expect(started).toEqual([]);
		expect(await slots.run(async () => "next")).toBe("next");
	});
});
