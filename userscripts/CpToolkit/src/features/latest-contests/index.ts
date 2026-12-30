import {contestCatalog} from "@catalog/tables";
import {type ContestMark, type LatestContest, type ScheduledContest, splitByTime} from "@domain/contest/latest";
import {loadLatestContests} from "@application/contest/latest-contests";
import {defineFeature} from "@application/feature/definition";
import {h, injectStyle} from "@ui/element";
import css from "./latest-contests.css" with {type: "text"};

const CONTEST_LIST_PATH = "/contests/";
const SCHEDULE_ROWS = ["action", "upcoming", "daily"].map(name => `#contest-table-${name} tbody tr`).join();
const MINUTE_MS = 60 * 1000;

/** リンクの直前に並ぶ印を読む。ADT は1つのセルに複数のコンテストがあり、`br` で区切られる。 */
function marksBefore(link: Element): readonly ContestMark[] {
	const marks: ContestMark[] = [];
	for (let mark = link.previousElementSibling; mark?.tagName === "SPAN"; mark = mark.previousElementSibling) {
		marks.unshift({
			text: mark.textContent ?? "",
			className: mark.className,
			title: mark.getAttribute("title") ?? "",
		});
	}
	return marks;
}

function parseContests(row: Element): readonly LatestContest[] {
	return [...row.querySelectorAll('a[href^="/contests/"]')].flatMap(link => {
		const id = link.getAttribute("href")?.split("/")[2];
		return id ? [{id, name: link.textContent?.trim() ?? id, marks: marksBefore(link)}] : [];
	});
}

/** 「次のコンテスト」の表だけが、行の先頭に見出しのセルを持つ。 */
function parseNextContests(html: string): readonly LatestContest[] {
	const page = new DOMParser().parseFromString(html, "text/html");
	return [...page.querySelectorAll("tbody tr")]
		.filter(row => row.firstElementChild?.tagName === "TH")
		.flatMap(parseContests);
}

/** コンテスト一覧の、開催中、予定、デイリーの表を読む。長さは「01:40」や「240:00」の形。 */
function parseSchedule(html: string): readonly ScheduledContest[] {
	const page = new DOMParser().parseFromString(html, "text/html");
	return [...page.querySelectorAll(SCHEDULE_ROWS)].flatMap(row => {
		const startMs = Date.parse(row.querySelector("time")?.textContent ?? "");
		const [, hours, minutes] = /^(\d+):(\d\d)$/.exec(row.children[2]?.textContent?.trim() ?? "") ?? [];
		if (Number.isNaN(startMs) || !hours || !minutes) return [];
		const endMs = startMs + (Number(hours) * 60 + Number(minutes)) * MINUTE_MS;
		return parseContests(row).map(contest => ({...contest, startMs, endMs}));
	});
}

function createContestItem({id, name, marks}: LatestContest): HTMLElement {
	return h("li", {}, h(
		"a",
		{href: `${CONTEST_LIST_PATH}${id}`},
		...marks.map(({text, className, title}) => h("span", {textContent: text, className, title})),
		" ",
		h("span", {className: "cp-latest-name", textContent: name}),
	));
}

/** 開催中の印を先頭に付ける。サイトが付けていれば足さない。 */
function markRunning(contest: LatestContest, text: string): LatestContest {
	if (contest.marks.some(({className}) => className.split(" ").includes("label"))) return contest;
	return {...contest, marks: [{text, className: "label label-success", title: ""}, ...contest.marks]};
}

function createMessage(text: string): HTMLElement {
	return h("li", {className: "cp-latest-message", textContent: text});
}

export const latestContests = defineFeature({
	id: "latest-contests",
	title: "latestContests.title",
	description: "latestContests.description",
	category: "category.contest",
	defaultEnabled: true,
	routes: ["atcoder:page", "atcoder:home"],
	phase: "ready",
	options: {},
	live: true,
	start({logger, site, state, translate, locale}) {
		const {menuTargets, cacheMinutes} = contestCatalog.latest;
		const target = menuTargets.map(selector => document.querySelector(selector)).find(Boolean);
		if (!target) return () => undefined;

		const style = injectStyle(css);
		const toggle = h("a", {href: CONTEST_LIST_PATH}, h("span", {textContent: translate("latestContests.menu")}));
		const menu = h("ul", {className: "cp-latest-menu"}, createMessage(translate("latestContests.loading")));
		const item = h("li", {className: "cp-latest"}, toggle, menu);
		target.append(item);

		// 表示のたびに通信しないよう、メニューを開くまで取得しない
		let loading = false;
		const resolve = async (): Promise<void> => {
			loading = true;
			menu.replaceChildren(createMessage(translate("latestContests.loading")));
			const lists = await loadLatestContests(cacheMinutes, {
				site,
				state,
				logger,
				parseNext: parseNextContests,
				parseSchedule,
				now: Date.now(),
				locale: locale(),
			});
			const {running, next} = splitByTime(lists, Date.now());
			const items = [...running.map(contest => markRunning(contest, translate("latestContests.running"))), ...next];
			menu.replaceChildren(...items.length > 0 ? items.map(createContestItem) : [createMessage(translate("latestContests.failed"))]);
			loading = false;
		};
		item.addEventListener("mouseenter", () => {
			if (!loading) void resolve();
		});

		return () => {
			item.remove();
			style.remove();
		};
	},
});
