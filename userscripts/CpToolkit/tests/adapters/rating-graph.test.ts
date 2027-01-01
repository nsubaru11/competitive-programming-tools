import {afterEach, beforeEach, describe, expect, test} from "bun:test";
import {CreateJsRatingGraph} from "@adapters/atcoder/rating-graph";

/** 呼び出しを続けて書ける Graphics の代わり。描いた内容は見ない。 */
const graphics: unknown = new Proxy({}, {get: () => () => graphics});

class FakeObject {
	readonly graphics = graphics;
	readonly listeners = new Map<string, () => void>();
	readonly children: FakeObject[] = [];
	visible = true;

	addEventListener(type: string, listener: () => void): void {
		this.listeners.set(type, listener);
	}

	addChild(child: FakeObject): void {
		this.children.push(child);
	}

	removeAllChildren(): void {
		this.children.length = 0;
	}
}

class FakeStage extends FakeObject {
	readonly canvas: HTMLCanvasElement;
	updates = 0;

	constructor(canvas: HTMLCanvasElement) {
		super();
		this.canvas = canvas;
		stages.push(this);
	}

	enableMouseOver(): void {}

	update(): void {
		this.updates++;
	}
}

const globals = globalThis as {unsafeWindow?: unknown};
let stages: FakeStage[];
let tick: (() => void) | null;
let fonts: EventTarget;

const stageOf = (id: string): FakeStage => stages.find(({canvas}) => canvas.id === id)!;
/** マウスを重ねられる点のうち、最初のもの。 */
const findVertex = (parent: FakeObject): FakeObject | undefined => {
	for (const child of parent.children) {
		const found = child.listeners.has("mouseover") ? child : findVertex(child);
		if (found) return found;
	}
	return undefined;
};
const hover = (): void => findVertex(stageOf("ratingGraph"))!.listeners.get("mouseover")!();
/** 止まるまで時計を進め、進めた回数を返す。 */
const runToStop = (): number => {
	let count = 0;
	while (tick && count < 1000) {
		tick();
		count++;
	}
	return count;
};

beforeEach(() => {
	stages = [];
	tick = null;
	fonts = new EventTarget();
	Object.defineProperty(document, "fonts", {configurable: true, value: fonts});
	document.body.innerHTML = '<canvas id="ratingGraph"></canvas><canvas id="ratingStatus"></canvas>';
	const entry = {EndTime: 1_700_000_000, NewRating: 1200, OldRating: 1000, Place: 1, ContestName: "ABC 1", StandingsUrl: "/"};
	globals.unsafeWindow = {
		rating_history: [entry, {...entry, EndTime: 1_710_000_000, NewRating: 1300}],
		createjs: {
			Container: FakeObject,
			Shadow: FakeObject,
			Shape: FakeObject,
			Stage: FakeStage,
			Text: FakeObject,
			Ticker: {
				setFPS: () => undefined,
				addEventListener: (_type: string, listener: () => void) => {
					tick = listener;
				},
				removeAllEventListeners: () => {
					tick = null;
				},
			},
		},
	};
});

afterEach(() => {
	delete globals.unsafeWindow;
	Reflect.deleteProperty(document, "fonts");
});

describe("CreateJsRatingGraph", () => {
	async function draw(): Promise<CreateJsRatingGraph> {
		const graph = new CreateJsRatingGraph();
		await graph.prepare([1250, 1350]);
		graph.draw({showPerformance: true, recent: null});
		return graph;
	}

	test("最初に1回描き、点に重ねるまでは描き直さない", async () => {
		await draw();
		expect(stageOf("ratingStatus").updates).toBe(1);
		expect(tick).toBeNull();
	});

	test("点に重ねるたびに描き直し、粒が消えたら止まる", async () => {
		await draw();
		for (let count = 0; count < 2; count++) {
			const before = stageOf("ratingStatus").updates;
			hover();
			const ticks = runToStop();
			expect(ticks).toBeGreaterThan(1);
			expect(ticks).toBeLessThan(60);
			expect(stageOf("ratingStatus").updates - before).toBe(ticks);
		}
	});

	test("粒が飛ぶ間に表示を切り替えても、前の図を描き続けない", async () => {
		const graph = await draw();
		hover();
		graph.draw({showPerformance: false, recent: null});
		expect(tick).toBeNull();
	});

	test("文字の書体が後から届いたら、両方の図を1回ずつ描き直す", async () => {
		await draw();
		const before = stages.map(({updates}) => updates);
		fonts.dispatchEvent(new Event("loadingdone"));
		expect(stages.map(({updates}) => updates)).toEqual(before.map(updates => updates + 1));
		expect(tick).toBeNull();
	});
});
