// ==UserScript==
// @name        AtCoder Rival AC Notifier
// @namespace   https://github.com/nsubaru11
// @version     1.2.0
// @description AtCoder のお気に入りの人が問題を AC すると通知します。コンテスト中とバーチャル参加に対応し、自分とレートの近い人のうち何人が AC したかも分かります。
// @author      nsubaru
// @license     0BSD
// @homepageURL https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderRivalACNotifier
// @supportURL  https://github.com/nsubaru11/competitive-programming-tools/issues
// @match       https://atcoder.jp/contests/*
// @grant       unsafeWindow
// @grant       GM_getValue
// @grant       GM_setValue
// @grant       GM_registerMenuCommand
// @grant       GM_notification
// @grant       GM_openInTab
// @run-at      document-idle
// @icon        https://atcoder.jp/favicon.ico
// @noframes
// @updateURL   https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/dist/AtCoderRivalACNotifier.user.js
// @downloadURL https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/dist/AtCoderRivalACNotifier.user.js
// ==/UserScript==

// @formatter:off
(() => {
	// AtCoderRivalACNotifier/src/rivals.ts
	var MIN_PEERS = 10;

	function createPeerGroup(peers, tasks) {
		if (peers.length < MIN_PEERS) return null;
		const timesOf = (id) => {
			return peers
				.flatMap(({solved: {[id]: result}}) => (result ? [result.elapsedMs] : []))
				.sort((a, b) => a - b);
		};
		return {size: peers.length, times: Object.fromEntries(tasks.map(({id}) => [id, timesOf(id)]))};
	}

	function peerNameOf({rating, gap}) {
		return `レート${rating}±${gap}`;
	}

	function peerSolves(range, {size, times}, tasks) {
		const count = Math.ceil(size / 2);
		return tasks.flatMap((task) => {
			const elapsedMs = times[task.id]?.[count - 1];
			return elapsedMs === undefined ? [] : [{user: peerNameOf(range), task, elapsedMs, penalty: 0, count}];
		});
	}

	function countSolved({times}, taskId, elapsedMs) {
		return times[taskId]?.filter((time) => time <= elapsedMs).length ?? 0;
	}

	function preferOfficial(official, virtual) {
		const entered = official.filter(({submitted}) => submitted);
		const names = new Set(entered.map(({name}) => name));
		return [...entered, ...virtual.filter(({name}) => !names.has(name))];
	}

	function solvesOf(people, tasks) {
		return people.flatMap(({name, solved}) =>
			tasks.flatMap((task) => {
				const result = solved[task.id];
				return result ? [{...result, user: name, task}] : [];
			}),
		);
	}

	function solvesUntil(elapsedMs, solves) {
		return solves.filter((solve) => solve.elapsedMs <= elapsedMs).sort((a, b) => a.elapsedMs - b.elapsedMs);
	}

	function solveKey({user, task}) {
		return `${user}/${task.id}`;
	}

	var MAX_SEPARATE = 3;
	var MAX_DESKTOP_LINES = 4;

	function formatElapsed(elapsedMs) {
		const seconds = Math.floor(elapsedMs / 1000);
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
	}

	function formatPenalty(penalty) {
		return penalty > 0 ? `(${penalty})` : "";
	}

	function solverOf({user, count}) {
		return count === undefined ? user : `${user}の${count}人がAC`;
	}

	function pageMessages(solves) {
		if (solves.length <= MAX_SEPARATE) return solves.map((solve) => [{task: solve.task, solves: [solve]}]);
		const byTask = Map.groupBy(solves, ({task}) => task.id);
		return [[...byTask.values()].flatMap((group) => (group[0] ? [{task: group[0].task, solves: group}] : []))];
	}

	function desktopMessage(solves) {
		const lineOf = (solve) => {
			return `${solve.task.label} ${solverOf(solve)} ${formatElapsed(solve.elapsedMs)}${formatPenalty(solve.penalty)}`;
		};
		const [first] = solves;
		if (!first) return null;
		if (solves.length === 1) return {title: lineOf(first), text: first.task.name, taskId: first.task.id};
		const rest = solves.length - MAX_DESKTOP_LINES;
		const lines = solves.slice(0, MAX_DESKTOP_LINES).map(lineOf);
		return {
			title: `${solves.length} 件の AC`,
			text: [...lines, ...(rest > 0 ? [`ほか ${rest} 件`] : [])].join(`
`),
		};
	}

	// AtCoderRivalACNotifier/src/storage.ts
	var DEFAULT_PEER_GAP = 100;
	var SETTINGS_KEY = "settings";
	var MAX_RATING = 4000;

	function isRating(value) {
		return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_RATING;
	}

	function toScenes(value) {
		const {live, virtual} = value ?? {};
		return {live: live !== false, virtual: virtual !== false};
	}

	function parseRating(text) {
		if (text.trim() === "") return null;
		const value = Number(text);
		return isRating(value) ? value : undefined;
	}

	function loadSettings() {
		const stored = GM_getValue(SETTINGS_KEY, {});
		return {
			favorites: toScenes(stored.favorites),
			peer: toScenes(stored.peer),
			desktop: stored.desktop !== false,
			peerRating: isRating(stored.peerRating) ? stored.peerRating : null,
			peerGap: isRating(stored.peerGap) ? stored.peerGap : DEFAULT_PEER_GAP,
			muted: Array.isArray(stored.muted) ? stored.muted.filter((name) => typeof name === "string") : [],
		};
	}

	function changeSettings(update) {
		const current = loadSettings();
		GM_setValue(SETTINGS_KEY, {...current, ...update(current)});
	}

	function readJson(key) {
		try {
			return JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined;
		} catch {
			return;
		}
	}

	class Records {
		key;
		lifetimeMs;

		constructor(name, lifetimeMs) {
			this.key = `atcoder-rival-ac-notifier:${name}`;
			this.lifetimeMs = lifetimeMs;
		}

		get(id) {
			return this.load()[id]?.value;
		}

		set(id, value, now) {
			const recent = Object.entries(this.load()).filter(([, {savedAt}]) => now - savedAt < this.lifetimeMs);
			localStorage.setItem(
				this.key,
				JSON.stringify({...Object.fromEntries(recent), [id]: {value, savedAt: now}}),
			);
		}

		load() {
			return readJson(this.key) ?? {};
		}
	}

	// AtCoderRivalACNotifier/src/site.ts
	var HOUR_MS = 60 * 60 * 1000;
	var RECORD_LIFETIME_MS = 30 * 24 * HOUR_MS;
	var OWN_RATING_FRESH_MS = 6 * HOUR_MS;
	var OWN_RATING_TIMEOUT_MS = 5000;
	var virtualStarts = new Records("virtual-starts", RECORD_LIFETIME_MS);
	var ownRatings = new Records("own-rating", RECORD_LIFETIME_MS);

	function pageGlobals() {
		return unsafeWindow;
	}

	function currentUser() {
		return pageGlobals().userScreenName ?? "";
	}

	function serverNow() {
		return pageGlobals().getServerTime?.().valueOf() ?? Date.now();
	}

	function contestPeriod() {
		const {startTime, endTime} = pageGlobals();
		return startTime && endTime ? {startMs: startTime.valueOf(), endMs: endTime.valueOf()} : null;
	}

	function contestIdOf(pathname) {
		const id = /^\/contests\/([^/?#]+)/.exec(pathname)?.[1];
		return id === undefined || id === "archive" ? null : id;
	}

	function taskIdOf(pathname) {
		return /^\/contests\/[^/]+\/tasks\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
	}

	function readFavorites() {
		const names = readJson("fav");
		return Array.isArray(names) ? names.filter((name) => typeof name === "string" && name !== currentUser()) : [];
	}

	function readOwnRating() {
		return ownRatings.get(currentUser())?.rating ?? null;
	}

	async function updateOwnRating() {
		const user = currentUser();
		const now = serverNow();
		const saved = ownRatings.get(user);
		if (user === "" || (saved && now - saved.readAt < OWN_RATING_FRESH_MS)) return;
		const url = `https://atcoder.jp/users/${user}/history/json`;
		try {
			const response = await fetch(url, {signal: AbortSignal.timeout(OWN_RATING_TIMEOUT_MS)});
			if (!response.ok) throw new Error(`Failed to read ${url}: HTTP ${response.status}`);
			const history = await response.json();
			ownRatings.set(
				user,
				{rating: history.findLast(({IsRated}) => IsRated)?.NewRating ?? null, readAt: now},
				now,
			);
		} catch (error) {
			console.warn("[AtCoder Rival AC Notifier]", error);
		}
	}

	function parseVirtualStart(page) {
		const startMs = Date.parse(page.querySelector("#main-container time.fixtime-second")?.textContent ?? "");
		return Number.isNaN(startMs) ? null : startMs;
	}

	async function fetchVirtualPage(contestId) {
		const url = `https://atcoder.jp/contests/${contestId}/virtual`;
		const response = await fetch(url);
		if (!response.ok) throw new Error(`Failed to read ${url}: HTTP ${response.status}`);
		return new DOMParser().parseFromString(await response.text(), "text/html");
	}

	async function findVirtualStart(contestId) {
		const saved = virtualStarts.get(contestId);
		const save = (startMs, stale) => virtualStarts.set(contestId, {startMs, stale}, serverNow());
		if (/^\/contests\/[^/]+\/virtual\/?$/.test(location.pathname)) {
			const startMs = parseVirtualStart(document);
			if (startMs !== null || saved) save(startMs, false);
			for (const form of document.querySelectorAll('#main-container form[action*="/virtual/"]')) {
				form.addEventListener("submit", () => save(startMs, true));
			}
			return startMs;
		}
		if (!saved?.stale) return saved?.startMs ?? null;
		try {
			const startMs = parseVirtualStart(await fetchVirtualPage(contestId));
			save(startMs, false);
			return startMs;
		} catch (error) {
			console.warn("[AtCoder Rival AC Notifier]", error);
			return saved.startMs;
		}
	}

	// AtCoderRivalACNotifier/src/worker.ts
	function startWorker(source, onMessage, onError) {
		const url = URL.createObjectURL(new Blob([source], {type: "text/javascript"}));
		const worker = new Worker(url);
		worker.onmessage = ({data}) => {
			URL.revokeObjectURL(url);
			onMessage(data);
		};
		worker.onerror = ({message}) => onError(message);
		return worker;
	}

	function startTicker(intervalMs, listener) {
		const source = `setInterval(() => postMessage(0), ${intervalMs});`;
		const worker = startWorker(
			source,
			() => {
				if (!listener()) worker.terminate();
			},
			() => worker.terminate(),
		);
	}

	// AtCoderRivalACNotifier/src/standings.ts
	function sliceStandings(raw, {names, peers: selection}) {
		const AC_STATUS = 1;
		const NANOSECONDS_PER_MS = 1e6;
		const MAX_PEERS = 1000;
		const hasSubmitted = (row) => Object.keys(row.TaskResults).length > 0;
		const toParticipant = (row) => {
			const solved = Object.entries(row.TaskResults).flatMap(([id, {Status, Elapsed, Penalty}]) => {
				return Status === AC_STATUS ? [[id, {elapsedMs: Elapsed / NANOSECONDS_PER_MS, penalty: Penalty}]] : [];
			});
			return {name: row.UserScreenName, submitted: hasSubmitted(row), solved: Object.fromEntries(solved)};
		};
		const rows = raw.StandingsData.filter((row) => !row.IsTeam);
		const rated = raw.Fixed || rows.some((row) => row.IsRated);
		const pick = (chosen) => {
			const wanted = new Set(chosen);
			return rows.filter((row) => wanted.has(row.UserScreenName));
		};
		const pickPeers = () => {
			if (!selection) return [];
			if (selection.by === "name") return pick(selection.names);
			const {by, range} = selection;
			if (by === "formerRating" && !rated) return [];
			const ratingOf = (row) => (by === "formerRating" && raw.Fixed ? row.OldRating : row.Rating);
			const near = rows
				.filter((row) => ratingOf(row) > 0 && Math.abs(ratingOf(row) - range.rating) <= range.gap)
				.filter((row) => by === "currentRating" || hasSubmitted(row))
				.sort((a, b) => ratingOf(a) - ratingOf(b));
			const step = Math.max(near.length / MAX_PEERS, 1);
			return near.filter((_, index) => Math.floor(index / step) !== Math.floor((index - 1) / step));
		};
		const people = pick(names);
		return {
			tasks: raw.TaskInfo.map((task) => ({id: task.TaskScreenName, label: task.Assignment, name: task.TaskName})),
			people: people.map(toParticipant),
			peers: pickPeers().map(toParticipant),
			ongoing: people.some((row) => Number(row.Additional?.["standings.virtualElapsed"] ?? -1) >= 0),
			rated,
			fixed: raw.Fixed,
		};
	}

	async function readStandings(contestId, board, query) {
		const url = `https://atcoder.jp/contests/${contestId}/standings/${board === "virtual" ? "virtual/" : ""}json`;
		const source = `
(async () => {
	try {
		const response = await fetch(${JSON.stringify(url)}, {credentials: "include"});
		if (!response.ok) throw new Error("HTTP " + response.status);
		postMessage({slice: (${sliceStandings.toString()})(await response.json(), ${JSON.stringify(query)})});
	} catch (error) {
		postMessage({error: String(error)});
	}
})();`;
		const {promise, resolve, reject} = Promise.withResolvers();
		const fail = (message) => reject(new Error(`Failed to read ${url}: ${message}`));
		const worker = startWorker(
			source,
			(data) => {
				const reply = data;
				if ("slice" in reply) resolve(reply.slice);
				else fail(reply.error);
			},
			fail,
		);
		try {
			return await promise;
		} finally {
			worker.terminate();
		}
	}

	// AtCoderRivalACNotifier/src/ui.css
	var ui_default = `:host {
	color-scheme: light dark;
	--rn-surface: #ffffff;
	--rn-text: #1f2328;
	--rn-text-muted: #59636e;
	--rn-border: #d0d7de;
	--rn-accent: #0969da;
	--rn-success: #1a7f37;
	--rn-danger: #cf222e;
	font: 14px/1.5 system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Yu Gothic UI", sans-serif;
	color: var(--rn-text);
}

@media (prefers-color-scheme: dark) {
	:host {
		--rn-surface: #1c2128;
		--rn-text: #e6edf3;
		--rn-text-muted: #9198a1;
		--rn-border: #3d444d;
		--rn-accent: #4493f8;
		--rn-success: #3fb950;
		--rn-danger: #f85149;
	}
}

*, *::before, *::after {
	box-sizing: border-box;
}

/* display を指定した要素でも hidden を優先する */
[hidden] {
	display: none !important;
}

a {
	color: var(--rn-accent);
}

:focus-visible {
	outline: 2px solid var(--rn-accent);
	outline-offset: 1px;
}

/* 右上の、サイトのヘッダーとコンテストのタブの下に出す */
.toasts {
	position: fixed;
	z-index: 2147483000;
	inset: 120px 20px auto auto;
	display: grid;
	gap: 8px;
}

.toast {
	position: relative;
	width: min(360px, calc(100vw - 40px));
	padding: 12px 36px 12px 12px;
	border: 1px solid var(--rn-border);
	border-radius: 8px;
	background: var(--rn-surface);
	box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
	cursor: pointer;
	overflow-wrap: anywhere;
}

.close {
	position: absolute;
	top: 4px;
	right: 4px;
	width: 24px;
	height: 24px;
	padding: 0;
	border: 0;
	color: var(--rn-text-muted);
	font-size: 16px;
	line-height: 1;
}

.entries {
	display: grid;
	gap: 10px;
	max-height: 60vh;
	overflow-y: auto;
}

.entry {
	display: flex;
	align-items: center;
	gap: 12px;
	font-size: 13px;
}

.badge {
	--rn-tone: var(--rn-success);
	flex: none;
	min-width: 36px;
	padding: 0 6px;
	border: 1.5px solid transparent;
	border-radius: 8px;
	background: color-mix(in srgb, var(--rn-tone) 14%, transparent);
	color: var(--rn-tone);
	font-size: 18px;
	font-weight: 600;
	line-height: 33px;
	text-align: center;
	text-decoration: none;
}

.badge.dashed {
	border: 1.5px dashed var(--rn-tone);
	background: transparent;
}

.badge.notice {
	--rn-tone: var(--rn-accent);
}

.toast-title {
	font-size: 15px;
	font-weight: 600;
}

.toast-detail {
	color: var(--rn-text-muted);
}

.toast-detail + button {
	margin-top: 6px;
}

.result {
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}

.penalty {
	color: var(--rn-danger);
}

/* ページに直接置くので、サイトの明るい背景に合わせ、暗い配色には変えない */
.meter {
	display: flex;
	align-items: center;
	gap: 8px;
	width: fit-content;
	margin-bottom: 4px;
	color: #333333;
	font-size: 14px;
	white-space: nowrap;
}

.meter-bar {
	position: relative;
	width: 120px;
	height: 10px;
	border-radius: 5px;
	background: #e3e6ea;
	overflow: hidden;
}

/* 通知を出す半数の位置 */
.meter-bar::after {
	content: "";
	position: absolute;
	inset: 0 auto 0 50%;
	width: 2px;
	margin-left: -1px;
	background: rgb(0 0 0 / 45%);
}

.meter-fill {
	height: 100%;
	background: #2da44e;
	transition: width 0.4s ease-out;
}

.meter-count {
	font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
	.meter-fill {
		transition: none;
	}
}

dialog {
	width: min(480px, calc(100vw - 32px));
	max-height: calc(100vh - 64px);
	padding: 16px 20px 20px;
	border: 1px solid var(--rn-border);
	border-radius: 12px;
	background: var(--rn-surface);
	color: var(--rn-text);
	overflow-y: auto;
	overscroll-behavior: contain;
}

dialog::backdrop {
	background: rgb(0 0 0 / 45%);
}

header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
}

h2, h3, p {
	margin: 0;
}

h2 {
	font-size: 16px;
}

h3 {
	margin: 16px 0 6px;
	font-size: 14px;
}

p {
	color: var(--rn-text-muted);
	font-size: 13px;
}

button {
	padding: 4px 12px;
	border: 1px solid var(--rn-border);
	border-radius: 6px;
	background: transparent;
	color: inherit;
	font: inherit;
	cursor: pointer;
}

label {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 3px 0;
}

.names {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
	gap: 0 12px;
	overflow-wrap: anywhere;
}

.row {
	display: flex;
	flex-wrap: wrap;
	gap: 0 16px;
}

input[type="checkbox"] {
	margin: 0;
	accent-color: var(--rn-accent);
}

input[type="text"] {
	width: 112px;
	padding: 4px 8px;
	border: 1px solid var(--rn-border);
	border-radius: 6px;
	background: transparent;
	color: inherit;
	font: inherit;
}

input[aria-invalid="true"] {
	border-color: var(--rn-danger);
}

.error {
	color: var(--rn-danger);
}
`;

	// AtCoderRivalACNotifier/src/ui.ts
	var TOAST_DURATION_MS = 1e4;
	var TITLE_ID = "settings-title";
	var FAVORITES_URL = "https://atcoder.jp/settings/fav";

	function h(tagName, props, ...children) {
		const element = document.createElement(tagName);
		Object.assign(element, props);
		element.append(...children);
		return element;
	}

	function createHost(element) {
		const host = h("div");
		host.attachShadow({mode: "open"}).append(h("style", {textContent: ui_default}), element);
		return host;
	}

	var toastList = null;

	function getToastList() {
		if (toastList?.isConnected) return toastList;
		toastList = h("div", {className: "toasts"});
		toastList.setAttribute("role", "status");
		document.body.append(createHost(toastList));
		return toastList;
	}

	function showToast(...entries) {
		const close = h("button", {type: "button", className: "close", textContent: "×", ariaLabel: "閉じる"});
		const toast = h("div", {className: "toast"}, h("div", {className: "entries"}, ...entries), close);
		const dismiss = () => {
			clearTimeout(timer);
			toast.remove();
		};
		const start = () => setTimeout(dismiss, TOAST_DURATION_MS);
		let timer = start();
		toast.addEventListener("pointerenter", () => clearTimeout(timer));
		toast.addEventListener("pointerleave", () => {
			clearTimeout(timer);
			timer = start();
		});
		toast.addEventListener("click", dismiss);
		getToastList().append(toast);
	}

	function createResult({elapsedMs, penalty}) {
		return h(
			"span",
			{className: "result"},
			formatElapsed(elapsedMs),
			h("span", {className: "penalty", textContent: formatPenalty(penalty)}),
		);
	}

	function showSolves(groups, hrefOf) {
		showToast(
			...groups.map(({task, solves}) => {
				const badge = h("a", {
					className: "badge",
					href: hrefOf(task.id),
					target: "_blank",
					rel: "noopener",
					title: task.name,
					textContent: task.label,
				});
				badge.classList.toggle(
					"dashed",
					solves.every(({count}) => count !== undefined),
				);
				const [first] = solves;
				const lines =
					groups.length === 1 && solves.length === 1 && first
						? [
								h("div", {className: "toast-title", textContent: solverOf(first)}),
								h("div", {className: "toast-detail"}, createResult(first)),
							]
						: solves.map((solve) => h("div", {}, `${solverOf(solve)} `, createResult(solve)));
				return h("div", {className: "entry"}, badge, h("div", {}, ...lines));
			}),
		);
	}

	function showNotice({title, detail, action}) {
		const body = h(
			"div",
			{},
			h("div", {className: "toast-title", textContent: title}),
			h("div", {className: "toast-detail", textContent: detail}),
		);
		if (action) {
			const button = h("button", {type: "button", textContent: action.label});
			button.addEventListener("click", action.onClick);
			body.append(button);
		}
		showToast(
			h(
				"div",
				{className: "entry"},
				h("span", {className: "badge notice", textContent: "i", ariaHidden: "true"}),
				body,
			),
		);
	}

	var meter = null;

	function createMeter(heading) {
		const label = h("span");
		const fill = h("div", {className: "meter-fill"});
		const bar = h("div", {className: "meter-bar", role: "meter", ariaValueMin: "0"}, fill);
		const count = h("span", {className: "meter-count"});
		const frame = h("div", {className: "meter"}, label, bar, count);
		const host = createHost(frame);
		heading.parentElement?.prepend(host);
		return {host, frame, label, bar, fill, count};
	}

	function showMeter(progress) {
		const heading = document.querySelector(".h2");
		if (!progress || !heading) {
			meter?.host.remove();
			meter = null;
			return;
		}
		if (!meter?.host.isConnected) meter = createMeter(heading);
		const {rating, gap, counted} = progress;
		const {size, solved} = counted ?? {size: 1, solved: 0};
		const name = peerNameOf(progress);
		meter.frame.title = `コンテスト前のレートが ${rating} ± ${gap} の人のうち、AC した人数です。中央の線は半数の位置です。`;
		meter.label.textContent = name;
		Object.assign(meter.bar, {
			ariaLabel: `${name}で AC した人数`,
			ariaValueMax: String(size),
			ariaValueNow: String(solved),
			ariaValueText: counted ? `${size}人中${solved}人` : "集計中",
		});
		meter.fill.style.width = `${(solved / size) * 100}%`;
		meter.count.textContent = counted ? `${solved}/${size}人` : "集計中";
	}

	function createToggle({label, checked, onChange}) {
		const input = h("input", {type: "checkbox", checked});
		input.addEventListener("change", () => onChange(input.checked));
		return h("label", {}, input, label);
	}

	function createScenes(scenes) {
		return h("div", {className: "row"}, ...scenes.map(createToggle));
	}

	function createPeople(people) {
		if (people.length > 0) {
			return [h("p", {textContent: "通知する相手"}), h("div", {className: "names"}, ...people.map(createToggle))];
		}
		return [
			h(
				"p",
				{},
				"お気に入りがありません。",
				h("a", {href: FAVORITES_URL, target: "_blank", rel: "noopener", textContent: "お気に入り管理"}),
				"を開いて登録してください。登録済みの場合も、一度開くとこのブラウザに読み込まれます。",
			),
		];
	}

	function createNumberFields(fields) {
		const error = h("p", {className: "error", textContent: "1〜4000 の整数を入力してください。", hidden: true});
		const invalid = new Set();
		const labels = fields.map(({label, value, placeholder, onChange}) => {
			const input = h("input", {type: "text", inputMode: "numeric", value, placeholder});
			input.addEventListener("change", () => {
				const saved = onChange(input.value);
				if (saved) invalid.delete(input);
				else invalid.add(input);
				input.setAttribute("aria-invalid", String(!saved));
				error.hidden = invalid.size === 0;
			});
			return h("label", {}, label, input);
		});
		return [h("div", {className: "row"}, ...labels), error];
	}

	var settingsHost = null;

	function openSettingsDialog({favorites, peer, desktop}) {
		if (settingsHost?.isConnected) return;
		const close = h("button", {type: "button", textContent: "閉じる"});
		const dialog = h(
			"dialog",
			{},
			h("header", {}, h("h2", {id: TITLE_ID, textContent: "AtCoder Rival AC Notifier の設定"}), close),
			h("h3", {textContent: "お気に入りの人"}),
			createScenes(favorites.scenes),
			...createPeople(favorites.people),
			h("h3", {textContent: "レートの近い人"}),
			createScenes(peer.scenes),
			h("p", {
				textContent:
					"コンテスト前のレートがこの範囲の人の、半数が AC した時刻に通知します。問題のページには、AC した人数をメーターで出します。レートが空欄なら自分のレートを使います。",
			}),
			...createNumberFields(peer.rating),
			h("h3", {textContent: "デスクトップ通知"}),
			createToggle(desktop),
		);
		dialog.setAttribute("aria-labelledby", TITLE_ID);
		dialog.setAttribute("closedby", "any");
		const host = createHost(dialog);
		document.body.append(host);
		settingsHost = host;
		close.addEventListener("click", () => dialog.close());
		dialog.addEventListener("close", () => host.remove());
		dialog.showModal();
	}

	// AtCoderRivalACNotifier/src/watcher.ts
	var DAY_MS = 24 * 60 * 60 * 1000;
	var HEURISTIC_PATTERN = /^ahc\d|heuristic/;
	var MIN_INTERVAL_MS = 80000;
	var MAX_INTERVAL_MS = 1e5;
	var OPENING_MS = 1e4;
	var MIN_SECOND_READ_MS = 55000;
	var MAX_SECOND_READ_MS = 70000;
	var OPENING_LIMIT_MS = 30000;
	var MAX_BACKOFF_MS = 10 * 60 * 1000;
	var UNREADABLE_FAILURES = 3;
	var FINAL_READ_DELAY_MS = 30000;
	var LIVE_GRACE_MS = 5 * 60 * 1000;
	var PROVISIONAL_MS = 10 * 60 * 1000;
	var LEASE_MS = 5000;
	var INITIAL_STATE = {nextReadAt: 0, seen: [], timeline: null, failures: 0, failureShown: false, finished: false};
	var sessions = new Records("sessions:2", 2 * DAY_MS);
	var results = new Records("results", 30 * DAY_MS);
	var leases = new Records("leases", DAY_MS);

	function isSupported(contestId, {startMs, endMs}) {
		return !HEURISTIC_PATTERN.test(contestId) && endMs - startMs <= DAY_MS;
	}

	function findSession(contestId, period, now, virtualStartMs) {
		if (!isSupported(contestId, period)) return null;
		const durationMs = period.endMs - period.startMs;
		if (now < period.endMs) return {...period, id: contestId, kind: "live", contestId};
		if (virtualStartMs === null || now >= virtualStartMs + durationMs) return null;
		return {
			id: `${contestId}@${virtualStartMs}`,
			kind: "virtual",
			contestId,
			startMs: virtualStartMs,
			endMs: virtualStartMs + durationMs,
		};
	}

	function holdLease(id, tab, now, {focused, visible}) {
		const lease = leases.get(id);
		const mine = lease?.tab === tab;
		const preferred = focused || (visible && !lease?.visible);
		if (lease && !mine && !preferred && now < lease.until) return false;
		if (!lease || !mine || lease.visible !== visible || lease.until - now < LEASE_MS / 2) {
			leases.set(id, {tab, until: now + LEASE_MS, visible}, now);
		}
		return true;
	}

	function peerRangeOf({peer, peerRating, peerGap}, kind, ownRating) {
		const rating = peerRating ?? ownRating;
		return peer[kind] && rating !== null ? {rating, gap: peerGap} : null;
	}

	function isSameRange(a, b) {
		return a?.rating === b?.rating && a?.gap === b?.gap;
	}

	function selectPeers(kind, range, chosen) {
		if (chosen) return {by: "name", names: chosen};
		return {by: kind === "live" ? "currentRating" : "formerRating", range};
	}

	function resultIdOf(contestId, {rating, gap}) {
		return `${contestId}/${rating}/${gap}`;
	}

	function saveResult(contestId, range, {tasks, peers, rated, fixed}, now) {
		const group = createPeerGroup(peers, tasks);
		results.set(
			resultIdOf(contestId, range),
			{
				counts: group && {
					size: group.size,
					solved: Object.fromEntries(tasks.map(({id}) => [id, countSolved(group, id, Infinity)])),
				},
				rereadAt: rated && !fixed ? now + PROVISIONAL_MS : null,
			},
			now,
		);
	}

	function randomBetween(min, max) {
		return min + Math.random() * (max - min);
	}

	class RivalWatcher {
		options;
		firstReadAt;
		reading = false;

		constructor(options) {
			this.options = options;
			const {kind, startMs} = options.session;
			this.firstReadAt = kind === "live" ? startMs + randomBetween(0, OPENING_MS) : startMs;
		}

		tick(now, attention) {
			const {session, tab, onUnreadable} = this.options;
			if (now < session.startMs) return true;
			if (now >= session.endMs + LIVE_GRACE_MS) return false;
			const settings = this.options.settings();
			const enabled = settings.favorites[session.kind] || settings.peer[session.kind];
			if (!enabled || !holdLease(session.id, tab, now, attention)) return true;
			if (attention.visible || settings.desktop) this.announce(now, settings);
			const {nextReadAt, failures, failureShown, finished} = this.state();
			if (attention.visible && failures >= UNREADABLE_FAILURES && !failureShown) {
				this.save(now, {failureShown: true});
				onUnreadable();
			}
			if (finished || (session.kind === "virtual" && now >= session.endMs)) return false;
			if (!this.reading && now >= Math.max(this.firstReadAt, nextReadAt)) this.update(now, settings);
			return true;
		}

		progress(taskId, now) {
			const {session, settings} = this.options;
			const state = this.state();
			const range = this.peerRange(settings(), state);
			if (!range || now < session.startMs) return null;
			const {timeline} = state;
			if (!timeline || !isSameRange(timeline.peerRange, range)) return {...range, counted: null};
			const {peers} = timeline;
			return (
				peers && {
					...range,
					counted: {size: peers.size, solved: countSolved(peers, taskId, this.elapsedMs(now))},
				}
			);
		}

		elapsedMs(now) {
			const {kind, startMs} = this.options.session;
			return kind === "live" ? Infinity : now - startMs;
		}

		state() {
			return sessions.get(this.options.session.id) ?? INITIAL_STATE;
		}

		favorites(settings) {
			const {session, favorites} = this.options;
			return settings.favorites[session.kind] ? favorites() : [];
		}

		peerRange(settings, state) {
			const {session, ownRating} = this.options;
			return peerRangeOf(settings, session.kind, state.ownRating ?? ownRating());
		}

		save(now, changes) {
			sessions.set(this.options.session.id, {...this.state(), ...changes}, now);
		}

		announce(now, settings) {
			const {onSolved} = this.options;
			const state = this.state();
			const {timeline, seen} = state;
			if (!timeline) return;
			const {tasks, peers, peerRange} = timeline;
			const enabled = new Set(this.favorites(settings).filter((name) => !settings.muted.includes(name)));
			const rivals = preferOfficial(timeline.official, timeline.virtual).filter(({name}) => enabled.has(name));
			const peerEnabled = isSameRange(peerRange, this.peerRange(settings, state));
			const solves = [
				...solvesOf(rivals, tasks),
				...(peers && peerRange && peerEnabled ? peerSolves(peerRange, peers, tasks) : []),
			];
			const known = new Set(seen);
			const fresh = solvesUntil(this.elapsedMs(now), solves).filter((solve) => !known.has(solveKey(solve)));
			if (fresh.length === 0) return;
			this.save(now, {seen: [...seen, ...fresh.map(solveKey)]});
			onSolved(fresh);
		}

		isOpening(now) {
			const {kind, startMs} = this.options.session;
			return kind === "live" && now < startMs + OPENING_LIMIT_MS;
		}

		async update(now, settings) {
			const {session} = this.options;
			const names = this.favorites(settings);
			const peerRange = this.peerRange(settings, this.state());
			if (names.length === 0 && !peerRange) return;
			this.reading = true;
			const opening = this.isOpening(now);
			try {
				this.save(now, {
					nextReadAt: opening
						? session.startMs + randomBetween(MIN_SECOND_READ_MS, MAX_SECOND_READ_MS)
						: now + randomBetween(MIN_INTERVAL_MS, MAX_INTERVAL_MS),
					...(peerRange && settings.peerRating === null ? {ownRating: peerRange.rating} : {}),
				});
				if (session.kind === "live") await this.readOfficial(names, peerRange, now);
				else await this.readBoth(names, peerRange, now);
				const finished = session.kind === "live" && now >= session.endMs + FINAL_READ_DELAY_MS;
				this.save(now, {failures: 0, failureShown: false, finished});
			} catch (error) {
				console.warn("[AtCoder Rival AC Notifier]", error);
				if (opening) return;
				const failures = this.state().failures + 1;
				this.save(now, {failures, nextReadAt: now + Math.min(MIN_INTERVAL_MS * 2 ** failures, MAX_BACKOFF_MS)});
			} finally {
				this.reading = false;
			}
		}

		async readOfficial(names, peerRange, now) {
			const {
				session: {kind, contestId},
				read,
				onPeerUnavailable,
			} = this.options;
			const stored = this.state().timeline;
			const live = kind === "live";
			const range = peerRange ?? stored?.peerRange ?? null;
			const chosen = live && stored && isSameRange(stored.peerRange, range) ? stored.peerNames : null;
			const slice = await read(contestId, "official", {names, peers: range && selectPeers(kind, range, chosen)});
			const {tasks, people, peers, rated} = slice;
			if (range && !live) saveResult(contestId, range, slice, now);
			const group = createPeerGroup(peers, tasks);
			if (peerRange && !group && !chosen) onPeerUnavailable(peerRange, live || rated ? "few" : "unrated");
			const timeline = {
				tasks,
				official: people,
				virtual: stored?.virtual ?? [],
				virtualPending: !live,
				peers: group,
				peerNames: live ? (chosen ?? peers.map(({name}) => name)) : [],
				names,
				peerRange: range,
			};
			this.save(now, {timeline});
			return timeline;
		}

		async readBoth(names, peerRange, now) {
			const {session, read} = this.options;
			const stored = this.state().timeline;
			const reusable =
				stored &&
				(!peerRange || isSameRange(stored.peerRange, peerRange)) &&
				names.every((name) => stored.names.includes(name));
			const timeline = reusable ? stored : await this.readOfficial(names, peerRange, now);
			if (!timeline.virtualPending) return;
			const entered = new Set(timeline.official.filter(({submitted}) => submitted).map(({name}) => name));
			const others = names.filter((name) => !entered.has(name));
			if (others.length === 0) return;
			const {people, ongoing} = await read(session.contestId, "virtual", {names: others, peers: null});
			this.save(now, {timeline: {...timeline, virtual: people, virtualPending: ongoing}});
		}
	}

	class ResultCounter {
		options;
		reading = new Set();
		failed = false;

		constructor(options) {
			this.options = options;
		}

		progress(taskId) {
			const range = this.range();
			if (!range) return null;
			const result = results.get(resultIdOf(this.options.contestId, range));
			if (!result) return this.failed ? null : {...range, counted: null};
			return (
				result.counts && {
					...range,
					counted: {size: result.counts.size, solved: result.counts.solved[taskId] ?? 0},
				}
			);
		}

		async update(now) {
			const {contestId, read} = this.options;
			const range = this.range();
			if (!range || this.failed) return false;
			const id = resultIdOf(contestId, range);
			const result = results.get(id);
			if (this.reading.has(id) || (result && (result.rereadAt === null || now < result.rereadAt))) return false;
			this.reading.add(id);
			try {
				saveResult(
					contestId,
					range,
					await read(contestId, "official", {names: [], peers: {by: "formerRating", range}}),
					now,
				);
			} catch (error) {
				console.warn("[AtCoder Rival AC Notifier]", error);
				this.failed = true;
			} finally {
				this.reading.delete(id);
			}
			return true;
		}

		range() {
			const settings = this.options.settings();
			const ownRating = this.options.ownRating();
			return peerRangeOf(settings, "live", ownRating) ?? peerRangeOf(settings, "virtual", ownRating);
		}
	}

	// AtCoderRivalACNotifier/src/main.ts
	var NOTIFICATION_TIMEOUT_MS = 1e4;
	var SCENES = [
		["live", "コンテスト中"],
		["virtual", "バーチャル参加中"],
	];
	var onSettingsChange = () => {
		return;
	};

	function saveSettings(update) {
		changeSettings(update);
		onSettingsChange();
	}

	async function prepareOwnRating() {
		const {peer, peerRating} = loadSettings();
		if (peerRating === null && (peer.live || peer.virtual)) await updateOwnRating();
	}

	async function openSettings() {
		await updateOwnRating();
		const settings = loadSettings();
		const ownRating = readOwnRating();
		const scenes = (target) =>
			SCENES.map(([scene, label]) => ({
				label,
				checked: settings[target][scene],
				onChange: (checked) => saveSettings((current) => ({[target]: {...current[target], [scene]: checked}})),
			}));
		const numberField = (label, value, placeholder, toChanges) => ({
			label,
			value: String(value ?? ""),
			placeholder,
			onChange(text) {
				const parsed = parseRating(text);
				if (parsed === undefined) return false;
				saveSettings(() => toChanges(parsed));
				return true;
			},
		});
		openSettingsDialog({
			favorites: {
				scenes: scenes("favorites"),
				people: readFavorites().map((name) => ({
					label: name,
					checked: !settings.muted.includes(name),
					onChange: (checked) =>
						saveSettings(({muted}) => {
							const others = muted.filter((other) => other !== name);
							return {muted: checked ? others : [...others, name]};
						}),
				})),
			},
			peer: {
				scenes: scenes("peer"),
				rating: [
					numberField(
						"レート",
						settings.peerRating,
						ownRating === null ? "例：1200" : `自分：${ownRating}`,
						(value) => ({peerRating: value}),
					),
					numberField("±", settings.peerGap, String(DEFAULT_PEER_GAP), (value) => ({
						peerGap: value ?? DEFAULT_PEER_GAP,
					})),
				],
			},
			desktop: {
				label: "コンテストのページを操作していないときに出す",
				checked: settings.desktop,
				onChange: (checked) => saveSettings(() => ({desktop: checked})),
			},
		});
	}

	function notify(contestId, solves) {
		const tasksUrl = `https://atcoder.jp/contests/${contestId}/tasks`;
		for (const groups of pageMessages(solves)) showSolves(groups, (taskId) => `${tasksUrl}/${taskId}`);
		const message = loadSettings().desktop && !document.hasFocus() ? desktopMessage(solves) : null;
		if (!message) return;
		const url = message.taskId ? `${tasksUrl}/${message.taskId}` : tasksUrl;
		GM_notification({
			title: message.title,
			text: message.text,
			timeout: NOTIFICATION_TIMEOUT_MS,
			onclick: () => GM_openInTab(url, {active: true}),
		});
	}

	async function watchSession(session, taskId) {
		await prepareOwnRating();
		const watcher = new RivalWatcher({
			session,
			tab: crypto.randomUUID(),
			read: readStandings,
			settings: loadSettings,
			favorites: readFavorites,
			ownRating: readOwnRating,
			onSolved: (solves) => notify(session.contestId, solves),
			onPeerUnavailable: ({rating, gap}, reason) =>
				showNotice({
					title: `レート ${rating} の相手を作れません`,
					...(reason === "few"
						? {
								detail: `±${gap} の範囲の参加者が10人未満です。範囲を広げてみてください。`,
								action: {label: "設定を開く", onClick: openSettings},
							}
						: {
								detail: "レートの付かないコンテストのバーチャル参加では、参加者の当時のレートが分かりません。",
							}),
				}),
			onUnreadable: () =>
				showNotice({
					title: "順位表を読めません",
					detail: "AtCoder にログインしているか確認してください。読めるようになると、通知を再開します。",
				}),
		});
		const updateMeter = (now) => {
			if (taskId !== null) showMeter(watcher.progress(taskId, now));
		};
		updateMeter(serverNow());
		startTicker(1000, () => {
			const now = serverNow();
			const active = watcher.tick(now, {focused: document.hasFocus(), visible: !document.hidden});
			updateMeter(now);
			return active;
		});
	}

	async function showResult(contestId, taskId, findCurrentSession) {
		const counter = new ResultCounter({
			contestId,
			read: readStandings,
			settings: loadSettings,
			ownRating: readOwnRating,
		});
		let ended = false;
		const show = () => {
			if (!ended) showMeter(counter.progress(taskId));
		};
		const update = async () => {
			show();
			if (ended || document.hidden) return;
			await prepareOwnRating();
			show();
			if (!ended && (await counter.update(serverNow()))) show();
		};
		onSettingsChange = () => void update();
		document.addEventListener("visibilitychange", async () => {
			if (ended || document.hidden) return;
			const session = await findCurrentSession();
			if (ended) return;
			if (!session) return update();
			ended = true;
			await watchSession(session, taskId);
		});
		await update();
	}

	async function start() {
		GM_registerMenuCommand("設定を開く", openSettings);
		const contestId = contestIdOf(location.pathname);
		const period = contestPeriod();
		if (!contestId || !period || currentUser() === "") return;
		const taskId = taskIdOf(location.pathname);
		const findCurrentSession = async () =>
			findSession(contestId, period, serverNow(), await findVirtualStart(contestId));
		const session = await findCurrentSession();
		if (session) await watchSession(session, taskId);
		else if (taskId !== null && isSupported(contestId, period))
			await showResult(contestId, taskId, findCurrentSession);
	}

	start();
})();
