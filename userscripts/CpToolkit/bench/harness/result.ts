import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {filename, isEquivalent, missingTrials} from "./plan.ts";
import {matchesUrl} from "./userscript.ts";
import {PAGE_NAMES, PAGES} from "./pages.ts";
import {unconfirmedFeatures, unconfirmedNotes, validActionRow, validOfflineRow} from "./offline.ts";
import type {Condition, Conditions, Difference, Group, Identity, Metrics, ProcBucket, Step, SummaryRow, TrialRow} from "./types.ts";

const read = (path: string): TrialRow[] => existsSync(path) ? readFileSync(path, "utf8").split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line)) : [];

export function missingTraceTrials(path: string, identity: Pick<Identity, "steps" | "profile">): string[] {
	const pages = [...new Set(identity.steps.flatMap((step: Step) => step.pages))];
	const conds = [...new Set(identity.steps.flatMap((step: Step) => step.conds))];
	return missingTrials({pages, conds, n: 1}, read(path), (row) => {
		const trace = row.page_?.trace;
		if (!trace) return false;
		if (identity.profile !== "equivalent-full") return true;
		if (!Array.isArray(trace.ops) || !Array.isArray(trace.calls) || !Array.isArray(trace.callers)
			|| !Array.isArray(trace.forced) || !Array.isArray(row.page_?.us?.started) || !Array.isArray(row.scripts)) return false;
		const started = row.page_?.us?.started as string[];
		const marker = row.page_?.marker;
		if (!row.scripts.every((id) => started.includes(id))) return false;
		if (row.cond === "A") return started.length === 0 && trace.ops.length === 0;
		if (row.cond === "C_all" || row.cond === "C_before") return Boolean(marker) && trace.callers.some((caller) => caller.startsWith("CpToolkit/"));
		return true;
	});
}

export function hasCompleteTrace(path: string, identity: Pick<Identity, "steps" | "profile">): boolean {
	try {
		return missingTraceTrials(path, identity).length === 0;
	} catch (error) {
		if (error instanceof SyntaxError || (error instanceof Error && (error.message.startsWith("重複する試行") || error.message.startsWith("予定外の試行")))) return false;
		throw error;
	}
}

export function isValidTrial(row: TrialRow, step: Pick<Step, "mode" | "throttle" | "idleMs">, condition: Condition | undefined): boolean {
	if (row.mode !== "tm-" + step.mode || row.throttle !== step.throttle || !condition || !Object.hasOwn(PAGES, row.page)) return false;
	const expected = condition.scripts.filter((script) => matchesUrl(script, PAGES[row.page]));
	if (!expected.every((script) => row.ran?.includes(script.id)
		&& (script.id !== "CpToolkit" || row.page_?.marker === script.version))) return false;
	if (!validOfflineRow(row, step.mode, condition) || !validActionRow(row, step.mode)) return false;
	if (step.mode === "cpu") return !!row.byBucket;
	if (step.mode === "memory") return Number.isFinite(row.afterGc?.JSHeapUsedSize);
	if (step.idleMs) return row.idleMs === step.idleMs && Number.isFinite(row.idle?.TaskDuration) && Number.isInteger(row.idleRequests);
	return !!row.metrics;
}

export function readValidatedRun(root: string, identity: Pick<Identity, "steps" | "trace" | "profile">, conditions: Conditions): Group[] {
	const groups = identity.steps.map((step) => {
		const file = filename(step);
		const rows = read(join(root, file));
		const missing = missingTrials(step, rows, (row) => isValidTrial(row, step, conditions[row.cond]));
		if (missing.length) throw new Error(file + " に未完了の試行が " + missing.length + " 件あります: " + missing.slice(0, 5).join(", "));
		return {step, rows};
	});
	if (identity.trace) {
		const missing = missingTraceTrials(join(root, "trace.jsonl"), identity);
		if (missing.length) throw new Error("DOM 計測に未完了の試行が " + missing.length + " 件あります");
	}
	return groups;
}

const median = (data: number[]) => {
	const m = (data.length - 1) / 2;
	return (data[Math.floor(m)] + data[Math.ceil(m)]) / 2;
};
const startupMetrics = ["cpu", "userscript-cpu", "load", "layout"];
const regressionCpuMetrics = ["cpu", "v8-compile", "manager-cpu", "toolkit-cpu", "layout"];
const detailedPerf = ["page-task", "script-task", "perf-layout", "long-tasks"];
const metricLabels: Record<string, string> = {
	"browser-private-memory": "ブラウザ全体の専有メモリ（MiB）",
	"extension-private-memory": "拡張用のレンダラープロセスの専有メモリ（MiB）",
	memory: "JavaScript が読み込み後も使っているメモリ（MiB）",
	cpu: "起動時にページが処理に使った時間（ms）",
	"userscript-cpu": "起動時に Tampermonkey とスクリプトが処理に使った時間（ms）",
	load: "ページの読み込み完了までの時間（ms）",
	layout: "起動時に画面の配置とスタイルの計算に使った時間（ms）",
	hover: "メニューが開くまでの時間（ms）",
	paste: "貼り付けた Java コードが変換されるまでの時間（ms）",
	idle: "放置中にページが処理に使った時間（ms）",
	"idle-requests": "放置中のページの HTTPS 要求数",
	"idle-clar-responses": "放置中に質問（Clar）の件数を取得できた回数",
	"manager-cpu": "Tampermonkey が処理に使った時間（ms）",
	"page-task": "ページのメインスレッドが処理に使った時間（ms）",
	"script-task": "ページのメインスレッドで JavaScript が実行された時間（ms）",
	"perf-layout": "画面の配置とスタイルを計算した時間（ms）",
	"long-tasks": "50 ms以上続いた処理の合計時間（ms）",
	"browser-cpu": "ブラウザ全体が処理に使った時間（ms）",
	"extension-cpu": "拡張用のレンダラープロセスが処理に使った時間（ms）",
	"idle-script": "放置中にページで JavaScript が実行された時間（ms）",
	"idle-browser-cpu": "放置中にブラウザ全体が処理に使った時間（ms）",
	"idle-extension-cpu": "放置中に拡張用のレンダラープロセスが処理に使った時間（ms）",
};

function processMetric(buckets: Record<string, ProcBucket> | null | undefined, field: "cpu_ms" | "uss_kb", extensionOnly = false): number | null {
	if (!buckets || !Object.keys(buckets).length) return null;
	const parts: Array<ProcBucket | undefined> = extensionOnly ? [buckets.extension] : Object.values(buckets);
	const values = parts.map((part) => part?.[field]);
	return values.every(Number.isFinite) ? (values as number[]).reduce((sum, value) => sum + value, 0) : null;
}

function metricValue(row: TrialRow, mode: string): number | null | undefined {
	if (mode === "memory") return (row.afterGc as Metrics).JSHeapUsedSize / 1048576;
	if (mode === "hover") return row.hoverMs;
	if (mode === "paste") return row.pasteMs;
	if (mode === "idle") return (row.idle as Metrics).TaskDuration * 1000;
	if (mode === "idle-requests") return row.idleRequests;
	if (mode === "idle-clar-responses") return row.idleClarResponses;
	if (mode === "idle-script") return (row.idle?.ScriptDuration as number) * 1000;
	if (mode === "idle-browser-cpu") return processMetric(row.idleProcs, "cpu_ms");
	if (mode === "idle-extension-cpu") return processMetric(row.idleProcs, "cpu_ms", true);
	if (mode === "browser-cpu") return processMetric(row.procs, "cpu_ms");
	if (mode === "extension-cpu") return processMetric(row.procs, "cpu_ms", true);
	if (mode === "browser-private-memory" || mode === "extension-private-memory") {
		const kb = processMetric(row.procs, "uss_kb", mode === "extension-private-memory");
		return kb === null ? null : kb / 1024;
	}
	if (mode === "page-task") return (row.metrics?.TaskDuration as number) * 1000;
	if (mode === "script-task") return (row.metrics?.ScriptDuration as number) * 1000;
	if (mode === "long-tasks") return row.page_?.longtasks?.total ?? null;
	if (mode === "manager-cpu") return (row.byBucket as Record<string, number>).tampermonkey ?? 0;
	if (mode === "toolkit-cpu") return (row.byBucket as Record<string, number>)["us:CpToolkit"] ?? 0;
	if (mode === "v8-compile") return Number.isFinite(row.metrics?.V8CompileDuration) ? (row.metrics as Metrics).V8CompileDuration * 1000 : null;
	if (mode === "load") return (row.page_?.load as number) > 0 ? (row.page_?.load as number) : null;
	if (mode === "layout" || mode === "perf-layout") {
		const {LayoutDuration, RecalcStyleDuration} = row.metrics ?? ({} as Metrics);
		return Number.isFinite(LayoutDuration) && Number.isFinite(RecalcStyleDuration) ? (LayoutDuration + RecalcStyleDuration) * 1000 : null;
	}
	if (mode === "userscript-cpu") return Object.entries(row.byBucket as Record<string, number>)
		.filter(([key]) => key === "tampermonkey" || key.startsWith("us:"))
		.reduce((sum, [, value]) => sum + value, 0);
	return Object.entries(row.byBucket as Record<string, number>).filter(([key]) => key !== "(idle)").reduce((sum, [, value]) => sum + value, 0);
}

// ページごとの中央値の差を合計する。各ページの同じ巡はまとめて復元抽出する。
type ValueOf = (row: TrialRow, mode: string) => number | null | undefined;

function totals(group: Group, mode: string, valueOf: ValueOf): Difference[] | null {
	const {step, rows} = group;
	if (step.n < 2) return null;
	// 前の版の条件がない回の再集計では、その差を省く
	const pairs = ([["B_independent", "A"], ["C_all", "A"], ["C_all", "B_independent"], ["C_all", "C_before"],
		["C_default", "C_before"]] as Array<[string, string]>)
		.filter((pair) => pair.every((cond) => step.conds.includes(cond)));
	const values = step.pages.map((page) => step.conds.map((cond) => rows
		.filter((row) => row.page === page && row.cond === cond)
		.sort((a, b) => a.iteration - b.iteration)
		.map((row) => valueOf(row, mode) as number)));
	if (values.some((page) => page.some((sample) => sample.length !== step.n || !sample.every(Number.isFinite)))) return null;
	const indices = Array.from({length: step.n}, (_, index) => index);
	let seed = 12345;
	const randomIndex = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return Math.floor(seed / 4294967296 * step.n);
	};
	const differences = (sampleIndices: () => number[]) => {
		const sums = step.conds.map(() => 0);
		for (const page of values) {
			const sample = sampleIndices();
			page.forEach((condition, index) => {
				sums[index] += median(sample.map((i) => condition[i]).sort((a, b) => a - b));
			});
		}
		return pairs.map(([compared, reference]) => sums[step.conds.indexOf(compared)] - sums[step.conds.indexOf(reference)]);
	};
	const point = differences(() => indices);
	const samples = Array.from({length: 2000}, () => differences(() => indices.map(randomIndex)));
	return point.map((value, index) => {
		const distribution = samples.map((sample) => sample[index]).sort((a, b) => a - b);
		const [compared, reference] = pairs[index];
		return {compared, reference, value, low: distribution[50], high: distribution[1949]};
	});
}

export function writeSummary(root: string, identity: Identity, conditions: Conditions, groups: Group[]): SummaryRow[] | undefined {
	const equivalent = isEquivalent(identity.profile);
	const detail = identity.profile === "equivalent-full";
	const regression = identity.profile === "regression";
	const metrics = (step: Step, page: string): string[] => {
		if (regression && step.mode === "cpu") return regressionCpuMetrics;
		if (step.mode === "idle") return ["idle", "idle-requests", ...(detail ? ["idle-script", "idle-browser-cpu", "idle-extension-cpu"] : []),
			...(page === "offline-active" ? ["idle-clar-responses"] : [])];
		if (detail && step.mode === "perf") return [...detailedPerf, ...(step.throttle === 1
			? ["browser-cpu", "browser-private-memory", "extension-cpu", "extension-private-memory"] : [])];
		if (equivalent && step.mode === "cpu") return [...startupMetrics, ...(detail ? ["manager-cpu"] : [])];
		return [step.mode];
	};
	// 備えるはずの機能が動かなかった試行は、軽く見えるので比較に使わない
	const valueOf: ValueOf = (row, mode) => unconfirmedFeatures(row, conditions[row.cond]).length ? null : metricValue(row, mode);
	const summary = groups.flatMap(({step, rows}) => step.pages.flatMap((page) => metrics(step, page).flatMap((mode) => {
		const pageRows = rows.filter((row) => row.page === page);
		const stats: Array<Omit<SummaryRow, "page" | "mode" | "overhead">> = step.conds.map((cond) => {
			const trials = pageRows.filter((row) => row.cond === cond);
			const data = (trials.map((row) => valueOf(row, mode)).filter(Number.isFinite) as number[]).sort((a, b) => a - b);
			const scripts = [...new Set(trials.flatMap((row) => row.ran ?? []))].sort();
			const checks = Object.keys(trials[0]?.offline ?? {});
			return {
				cond, median: data.length ? median(data) : null, min: data[0] ?? null, max: data.at(-1) ?? null,
				runs: trials.length, ...((equivalent || regression) && {observations: data.length}), ...(equivalent && {scripts}),
				...(checks.length && {checks: Object.fromEntries(checks.map((name) => [name, trials.filter((row) => row.offline?.[name]).length]))})
			};
		});
		const baseline = (stats.find((row) => row.cond === "A") as {median: number | null}).median;
		return stats.map((row) => ({
			page, mode, ...(detail && {throttle: step.throttle}), ...row,
			overhead: row.median === null || baseline === null ? null : row.median - baseline
		}));
	})));
	writeFileSync(join(root, "summary.json"), JSON.stringify(summary, null, "\t") + "\n");
	const format = (value: number | null) => value === null ? "—" : value.toFixed(2);
	if (equivalent) {
		const lines = [
			"# CP Toolkit の性能計測", "",
			"対象コミット `" + identity.ref + "`。" + (identity.before ? "前の版のコミット `" + identity.before + "`。" : "")
			+ "検証済み " + identity.trials + " 試行。", "",
			"各値は観測した中央値、括弧内は最小値と最大値です。— は有効な値を観測できなかった条件を示します。",
			"時間・メモリの表では、全機能を有効にした現行版の CP Toolkit の値が個別スクリプトより小さかった箇所を太字にしています。",
			"起動時の処理時間はページが処理に使った時間です。読み込み完了までの時間には待ち時間も含まれます。",
			...(detail ? [
				"専有メモリは計測時点で各プロセスが単独で使用するメモリです。",
				"[19/20回] は、その指標の有効値が20試行中19回だったことを示します。計測中にプロセスが終了すると、その分の処理時間を回収できないため欠測にします。他の指標の値は、有効な場合はそのまま集計します。",
			] : []),
			"ページの JavaScript のメモリは、ブラウザが不要になったデータを2回回収した後の使用量です。",
			...unconfirmedNotes(groups, conditions, PAGE_NAMES),
		];
		const conditionIds = [...new Set(summary.map((row) => row.cond))];
		const aggregate = [];
		for (const [mode, throttle] of Object.keys(metricLabels).flatMap((mode) =>
			[...new Set(summary.filter((row) => row.mode === mode).map((row) => row.throttle))].map((rate): [string, number] => [mode, rate as number]))) {
			const selected = summary.filter((row) => row.mode === mode && row.throttle === throttle);
			if (!selected.length) continue;
			const lowerIsBetter = mode !== "idle-requests" && mode !== "idle-clar-responses";
			lines.push("", "## " + metricLabels[mode] + (throttle > 1 ? "・CPU " + throttle + "倍低速" : ""), "",
				"| ページ | " + conditionIds.map((id) => conditions[id].label).join(" | ") + " |",
				"|---|" + conditionIds.map(() => "---:|").join(""));
			for (const page of new Set(selected.map((row) => row.page))) {
				const individual = selected.find((row) => row.page === page && row.cond === "B_independent")?.median;
				const cells = conditionIds.map((id) => {
					const row = selected.find((item) => item.cond === id && item.page === page);
					if (!row || row.median === null) return "—";
					const value = format(row.median);
					const lower = id === "C_all" && lowerIsBetter
						&& Number.isFinite(individual) && Number(value) < Number(format(individual as number | null));
					const range = (row.observations as number) > 1 ? "（" + format(row.min) + "〜" + format(row.max) + "）" : "";
					const count = row.observations === row.runs ? "" : " [" + row.observations + "/" + row.runs + "回]";
					return (lower ? "**" + value + "**" : value) + range + count;
				});
				lines.push("| " + [PAGE_NAMES[page] ?? page, ...cells].join(" | ") + " |");
			}
			if (detail && ["cpu", "userscript-cpu", "memory", "page-task", "perf-layout", "browser-cpu", "browser-private-memory"].includes(mode)) {
				const group = groups.find(({step}) => step.throttle === throttle && metrics(step, step.pages[0]).includes(mode)) as Group;
				const differences = totals(group, mode, valueOf);
				if (differences) {
					aggregate.push({mode, throttle, pages: group.step.pages, differences});
					lines.push("", group.step.pages.length + "ページでの中央値の差の合計（95%区間）");
					for (const {compared, reference, value, low, high} of differences) {
						lines.push("- " + conditions[compared].label + " − " + conditions[reference].label + " は "
							+ format(value) + "（" + format(low) + "〜" + format(high) + "）。");
					}
				}
			}
		}
		if (detail) writeFileSync(join(root, "totals.json"), JSON.stringify(aggregate, null, "\t") + "\n");
		writeFileSync(join(root, "SUMMARY.md"), lines.join("\n") + "\n");
		return summary;
	}
	const lines = [
		"# CP Toolkit の性能計測",
		"",
		"- 計測: " + identity.profile,
		"- CP Toolkit: " + identity.ref,
		...(identity.before ? ["- 比較元: " + identity.before] : []),
		"- 試行数: " + identity.trials,
		"",
		"CPU はページのプロファイルからアイドルを除いた時間（ms）、メモリは GC 後の JS ヒープ（MiB）です。",
		...(regression ? [
			"manager-cpu は Tampermonkey、toolkit-cpu は CP Toolkit に割り当てた時間です。",
			"v8-compile は V8 のコンパイル、layout は配置とスタイルの再計算にかかった時間です。どちらもページ全体の値で、CPU の内訳と重なるため足し合わせません。",
			"時間の単位は ms です。欠測がある場合、回数は有効な試行数を分子、全試行数を分母にして示し、その指標の差の合計は省きます。",
		] : []),
		"増分は同じページのスクリプトなしとの差です。範囲は観測した最小値と最大値です。",
		"",
		"| ページ | 指標 | 条件 | 中央値 | 最小〜最大 | 増分 | 回数 |",
		"|---|---|---|---:|---:|---:|---:|",
		...summary.map((row) => "| " + [row.page, row.mode, conditions[row.cond].label, format(row.median),
			row.min === null ? "—" : format(row.min) + "〜" + format(row.max), format(row.overhead),
			regression && row.observations !== row.runs ? row.observations + "/" + row.runs : row.runs].join(" | ") + " |"),
	];
	const aggregate = [];
	if (regression) {
		for (const group of groups) {
			const {step} = group;
			for (const mode of metrics(step, step.pages[0])) {
				const differences = totals(group, mode, valueOf);
				if (differences) aggregate.push({mode, throttle: step.throttle, pages: step.pages, differences});
			}
		}
		writeFileSync(join(root, "totals.json"), JSON.stringify(aggregate, null, "\t") + "\n");
	}
	const changes = aggregate.flatMap(({mode, differences}) => differences.map(({value, low, high}) =>
		"| " + [mode, format(value), format(low) + "〜" + format(high)].join(" | ") + " |"));
	if (changes.length) lines.push("", "## 変更後 − 変更前", "",
		"ページごとの中央値の差を合計した値です。区間が 0 をまたぐ指標は、差があるとは言えません。", "",
		"| 指標 | 差の合計 | 95%区間 |", "|---|---:|---:|", ...changes);
	writeFileSync(join(root, "SUMMARY.md"), lines.join("\n") + "\n");
}
