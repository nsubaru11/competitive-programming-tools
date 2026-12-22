import {appendFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {PAGE_NAMES} from "./pages.ts";
import {SourceMap} from "./sourcemap.ts";
import type {Conditions, DomTrace, Step, TraceRow, TrialRow} from "./types.ts";

export type OwnerLookup = (frames: string[], offset: number | null | undefined) => string;

interface DomNumbers {
	elements: number;
	operations: number;
	repeated: number;
	queries: number;
	queryScope: number;
	shared: number;
	sharedWrites: number;
	forced: number;
	observers: number;
}

type OwnerNumbers = {operations: number; writes: number};

export function createOwnerLookup(path: string): OwnerLookup {
	const map = new SourceMap(path);
	const cache = new Map<string, string>();
	return (frames, offset) => {
		if (!Number.isInteger(offset)) throw new Error("CP Toolkit とソースマップのずれが分かりません");
		const key = `${offset}|${frames.join("<")}`;
		if (cache.has(key)) return cache.get(key) as string;
		let first: string | undefined;
		let owner: string | undefined;
		for (const frame of frames) {
			const position = /(\d+):(\d+)$/.exec(frame);
			if (!position) continue;
			const hit = map.lookup(Number(position[1]) - (offset as number), Number(position[2]));
			if (!hit) continue;
			const source = hit.source.replace(/^(\.\.\/)+/, "");
			first ??= source;
			const feature = /src\/features\/([^/]+)\//.exec(source);
			if (feature) {
				owner = feature[1];
				break;
			}
		}
		const common = /src\/(app|adapters|application|ui|domain|catalog)\//.exec(first ?? "");
		owner ??= common ? `共通部分（${common[1]}）` : first ? "ライブラリ・共通コード" : "割り振り先不明";
		cache.set(key, owner);
		return owner;
	};
}

const median = (values: number[]) => {
	const sorted = values.toSorted((a, b) => a - b);
	const middle = (sorted.length - 1) / 2;
	return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
};

export function writeAttribution(root: string, groups: Array<{step: Step; rows: TrialRow[]}>, traces: TraceRow[], conditions: Conditions, ownerOf: (cond: string) => OwnerLookup): void {
	const dom = traces.map(({page, cond, page_}) => ({
		page, cond, ...summarizeDom(page_.trace, ownerOf(cond)),
		...(page_.us?.errors?.length && {scriptErrors: page_.us.errors}),
	}));
	const breakdown: Array<{page: string; cond: string; part: string; mode: string; unit: string; median: number}> = [];
	for (const {step, rows} of groups.filter(({step}) => ["cpu", "memory"].includes(step.mode))) {
		const memory = step.mode === "memory";
		for (const page of step.pages) for (const cond of step.conds) {
			const samples = rows.filter(row => row.cond === cond && row.page === page).map(row => {
				const buckets = memory ? row.heapByBucket : row.byBucket;
				const stacks = memory ? row.heapToolkitStacks : row.toolkitStacks;
				const values = new Map<string, number>([["Tampermonkey", buckets?.tampermonkey ?? 0]]);
				for (const [key, value] of Object.entries(buckets ?? {})) {
					if (key.startsWith("us:") && key !== "us:CpToolkit") values.set(key.slice(3), value);
				}
				for (const [stack, value] of Object.entries(stacks ?? {})) {
					const part = stack ? ownerOf(cond)(stack.split(" < "), row.toolkitLineOffset) : "割り振り先不明";
					values.set(part, (values.get(part) ?? 0) + value);
				}
				return values;
			});
			for (const part of new Set(samples.flatMap(sample => [...sample.keys()]))) {
				const value = median(samples.map(sample => (sample.get(part) ?? 0) / (memory ? 1024 : 1)));
				breakdown.push({page, cond, part, mode: step.mode, unit: memory ? "KiB" : "ms", median: value});
			}
		}
	}
	writeFileSync(join(root, "attribution.json"), JSON.stringify({dom, breakdown}, null, "\t") + "\n");
	const fields: Record<keyof DomNumbers, string> = {
		elements: "触れた要素数", operations: "要素の取得・読み書きなどの回数",
		repeated: "同じ要素への同種の操作の繰り返し", queries: "DOM の検索回数", queryScope: "全件検索の対象範囲の要素数の合計",
		shared: "複数の機能・スクリプトが触れた要素数", sharedWrites: "複数の機能・スクリプトが書き換えた要素数",
		forced: "書き換え後に配置を読み取った回数（推定）", observers: "子孫を含む変更監視の登録回数"
	};
	const columns = Object.keys(conditions);
	const lines = ["", "## DOM 操作の回数（計測用シム）", "",
		"時間を測る試行とは別に、各ページ・各条件で1回計測しました。ユーザースクリプトに帰属できた操作の回数です。",
		"スクリプトのエラーも attribution.json に記録しています。エラーが出た条件では、その後の操作が漏れる可能性があるため太字を省きます。",
		"機能・スクリプトごとの操作と書き換えの回数、処理時間、ヒープの内訳も attribution.json に収録しています。", ""];
	for (const row of dom.filter(({scriptErrors}) => scriptErrors)) {
		const scriptErrors = row.scriptErrors as Array<{id: string}>;
		const ids = [...new Set(scriptErrors.map(({id}) => id))].join("、");
		lines.push("- " + (PAGE_NAMES[row.page] ?? row.page) + " / " + conditions[row.cond].label + " のエラー " + scriptErrors.length + " 件（" + ids + "）。");
	}
	lines.push("");
	for (const [field, label] of Object.entries(fields)) {
		lines.push("### " + label, "",
			"| ページ | " + columns.map(id => conditions[id].label).join(" | ") + " |",
			"|---|" + columns.map(() => "---:|").join(""));
		for (const page of new Set(dom.map(row => row.page))) {
			const trials = columns.map(id => dom.find(row => row.page === page && row.cond === id));
			const values = trials.map(trial => trial?.[field as keyof DomNumbers] ?? "—");
			const independent = values[columns.indexOf("B_independent")] as number;
			const illustrate = trials.every(trial => trial && !trial.scriptErrors);
			const cells = values.map((value, index) => columns[index] === "C_all" && illustrate && (value as number) < independent ? "**" + value + "**" : value);
			lines.push("| " + [PAGE_NAMES[page] ?? page, ...cells].join(" | ") + " |");
		}
		lines.push("");
	}
	appendFileSync(join(root, "SUMMARY.md"), lines.join("\n") + "\n");
}

export function summarizeDom(trace: DomTrace, owner: OwnerLookup): DomNumbers & {byOwner: Record<string, OwnerNumbers>} {
	const owners = trace.callers.map((caller): string => caller.startsWith("CpToolkit/")
		? owner(caller.split(" < ").filter(frame => frame.startsWith("CpToolkit/main")), 0) : caller.split("/")[0]);
	const elements = new Map<string, Map<string, Record<string, number>>>();
	const byOwner: Record<string, OwnerNumbers> = {};
	let operations = 0;
	for (const [key, count] of trace.ops) {
		const [element, caller, operation] = key.split("|");
		const kind = operation.split(":")[0];
		if (!elements.has(element)) elements.set(element, new Map());
		const counts = elements.get(element) as Map<string, Record<string, number>>;
		const group = owners[Number(caller)];
		if (!counts.has(group)) counts.set(group, {});
		const part = counts.get(group) as Record<string, number>;
		part[kind] = (part[kind] ?? 0) + count;
		operations += count;
		byOwner[group] ??= {operations: 0, writes: 0};
		byOwner[group].operations += count;
		if (kind === "write") byOwner[group].writes += count;
	}
	const shared = [...elements.values()].filter(groups => groups.size > 1);
	let repeated = 0, queries = 0, queryScope = 0, observers = 0;
	for (const groups of elements.values()) {
		for (const counts of groups.values()) for (const count of Object.values(counts)) repeated += count - 1;
	}
	for (const [key, value] of trace.calls) {
		const api = key.split("|")[1];
		if (/^(querySelector|getElementsBy|getElementById|closest|matches)/.test(api)) queries += value.n;
		if (api === "querySelectorAll") queryScope += value.scanned;
		if (api === "MutationObserver.observe(subtree)") observers += value.n;
	}
	return {
		elements: elements.size, operations, repeated, queries, queryScope, observers,
		shared: shared.length,
		sharedWrites: shared.filter(groups => [...groups.values()].filter(({write}) => write > 0).length > 1).length,
		forced: trace.forced.reduce((sum, [, count]) => sum + count, 0),
		byOwner,
	};
}
