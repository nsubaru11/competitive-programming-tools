import {EQUIVALENT_PUBLIC_PAGES, PAGES, PUBLIC_PAGES} from "./pages.ts";
import type {Step, StepSpec, TrialKey} from "./types.ts";

interface ProfileSpec {
	pages: string[];
	conds: string[];
	extraConds?: string[];
	steps: StepSpec[];
	trace: boolean;
}

const modes = (count: number): StepSpec[] => [{mode: "cpu", n: count, throttle: 1}, {mode: "memory", n: count, throttle: 1}];
const publication = ["A", "B_all", "C_eq"];
const publicationPages = Object.keys(PUBLIC_PAGES).filter((page) => page !== "horizon");
const all = [...publication, "B_own", "C_own", "C_default"];
const equivalentConditions = ["A", "B_independent", "C_all"];
const beforeConditions = ["A", "B_independent", "C_before", "C_all"];
const detailedModes = (n: number): StepSpec[] => [...modes(n), {mode: "perf", n, throttle: 1},
	{mode: "perf", n, throttle: 4}, {mode: "idle", n, throttle: 1}];
export const isEquivalent = (profile: string) => profile === "equivalent" || profile === "equivalent-full";

export function makePlan(profile: string, selectedPages?: string[], repeats?: number, {before = false} = {}): Step[] {
	const profiles: Record<string, ProfileSpec> = {
		quick: {pages: ["task"], conds: ["A", "C_default"], steps: modes(1), trace: false},
		regression: {pages: ["top", "task"], conds: ["A", "C_before", "C_default"], steps: modes(repeats ?? 9), trace: false},
		publication: {pages: publicationPages, conds: publication, steps: modes(repeats ?? 20), trace: false},
		equivalent: {
			pages: EQUIVALENT_PUBLIC_PAGES, conds: equivalentConditions, steps: [
				...modes(repeats ?? 20),
				{mode: "hover", n: repeats ?? 20, throttle: 1, only: ["task", "horizon"]},
				{mode: "paste", n: repeats ?? 20, throttle: 1, only: ["offline-task"]},
				{mode: "idle", n: 1, throttle: 1, only: ["contest", "offline-active"], idleMs: 65000},
			], trace: false
		},
		// 前の版は前回の報告の値と比べる。比べられないときだけ、--before で同じ回に測る
		"equivalent-full": {
			pages: EQUIVALENT_PUBLIC_PAGES.filter((page) => page !== "horizon"),
			conds: before ? beforeConditions : equivalentConditions, steps: detailedModes(repeats ?? 20), trace: true
		},
		full: {
			pages: publicationPages, conds: all, extraConds: ["B_1", "C_1", "B_17", "C_17"],
			steps: detailedModes(repeats ?? 20), trace: true
		},
	};
	const selected = profiles[profile];
	if (!selected) throw new Error(`未知の計測プロファイル: ${profile}`);
	const pages = selectedPages ?? selected.pages;
	if (!pages.length || new Set(pages).size !== pages.length || pages.some((page) => !Object.hasOwn(PAGES, page)
		|| (profile === "equivalent-full" && !EQUIVALENT_PUBLIC_PAGES.includes(page))
		|| (!isEquivalent(profile) && !Object.hasOwn(PUBLIC_PAGES, page)))) {
		throw new Error("不明または重複するページが指定されました");
	}
	return selected.steps.map(({mode, n, throttle, only, idleMs}) => ({
		mode, n, throttle,
		pages: only ? pages.filter((page) => only.includes(page))
			: mode === "idle" ? pages.filter((page) => ["top", "contest", "task", "user"].includes(page)) : pages,
		...(idleMs && {idleMs}),
		conds: [...selected.conds, ...(["cpu", "memory"].includes(mode) ? selected.extraConds ?? [] : [])],
	})).filter((step) => step.pages.length);
}

export const trialKey = ({cond, page, iteration}: TrialKey) => `${cond}/${page}/${iteration}`;

export function missingTrials<Row extends TrialKey & {failed?: unknown}>(step: Pick<Step, "pages" | "conds" | "n">, rows: Row[], validate: (row: Row) => boolean = () => true): string[] {
	const expected = new Set(step.pages.flatMap((page) => step.conds.flatMap((cond) =>
		Array.from({length: step.n}, (_, iteration) => trialKey({page, cond, iteration})))));
	const seen = new Set<string>();
	for (const row of rows) {
		const key = trialKey(row);
		if (seen.has(key)) throw new Error(`重複する試行: ${key}`);
		if (!expected.has(key)) throw new Error(`予定外の試行: ${key}`);
		seen.add(key);
		if (!row.failed && validate(row)) expected.delete(key);
	}
	return [...expected];
}

export const filename = ({mode, throttle}: Pick<Step, "mode" | "throttle">) => `tm-${mode}-x${throttle}.jsonl`;
