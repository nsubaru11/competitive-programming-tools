import {safeJsonParse} from "@atcoder-tools/shared";
import {type ContestHistoryEntry, parseRecentRange, ratedPerformances} from "@domain/rating/history";
import {asButtons, option} from "@domain/settings/option";
import {defineFeature} from "@application/feature/definition";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {h} from "@ui/element";

function createGraphButton(textContent: string, onClick: () => void): HTMLButtonElement {
	return h("button", {className: `btn btn-default ${PAGE_BUTTON_CLASS}`, type: "button", textContent, onclick: onClick});
}

export const ratingGraph = defineFeature({
	id: "rating-graph",
	title: "ratingGraph.title",
	description: "ratingGraph.description",
	category: "category.rating",
	defaultEnabled: true,
	routes: ["atcoder:user"],
	phase: "load",
	options: {
		recentByDefault: asButtons(option.boolean(true, "ratingGraph.recentByDefault"), {
			off: "ratingGraph.showAll",
			on: "ratingGraph.showRecent",
		}),
		recentRange: option.text("20", "ratingGraph.recentRange", {
			validate: (value) => parseRecentRange(value) !== null,
			invalidMessage: "ratingGraph.recentRangeInvalid",
		}),
	},
	async start({options, ratingGraph: graph, site, translate}) {
		const userName = /^\/users\/([^/?#]+)/.exec(location.pathname)?.[1];
		const buttonGroup = [...document.querySelectorAll(".btn-text-group")].at(-1);
		if (!userName || !buttonGroup) return;

		const heuristic = new URLSearchParams(location.search).get("contestType") === "heuristic";
		const url = `/users/${userName}/history/json${heuristic ? "?contestType=heuristic" : ""}`;
		const response = await site.send({url});
		const history = safeJsonParse<ContestHistoryEntry[]>(response.text, []);
		if (!(await graph.prepare(ratedPerformances(history)))) return;

		const recentRange = parseRecentRange(options.recentRange);
		const view = {showPerformance: true, recentOnly: options.recentByDefault};
		const redraw = (): void => {
			for (const {button, recentOnly} of periods) {
				const selected = view.recentOnly === recentOnly;
				button.classList.toggle("btn-success", selected);
				button.setAttribute("aria-pressed", String(selected));
			}
			graph.draw({showPerformance: view.showPerformance, recent: view.recentOnly ? recentRange : null});
		};
		const periods = [false, true].map((recentOnly) => ({
			recentOnly,
			button: createGraphButton(translate(recentOnly ? "ratingGraph.showRecent" : "ratingGraph.showAll"), () => {
				view.recentOnly = recentOnly;
				redraw();
			}),
		}));
		const performanceButton = createGraphButton(translate("ratingGraph.togglePerformance"), () => {
			view.showPerformance = !view.showPerformance;
			redraw();
		});
		const periodGroup = h("div", {className: "btn-group"}, ...periods.map(({button}) => button));
		periodGroup.setAttribute("role", "group");
		// グラフの下の Rating / Rating分布 の行に並べる。行が無ければ、下のリンクの行に置く
		const tabs = document.querySelector("#ratingGraph")?.parentElement?.querySelector(".btn-group");
		(tabs?.parentElement ?? buttonGroup).append(h("span", {className: "cp-graph-controls"}, performanceButton, periodGroup));
		redraw();
	},
});
