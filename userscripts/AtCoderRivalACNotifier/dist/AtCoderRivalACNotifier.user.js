// ==UserScript==
// @name        AtCoder Rival AC Notifier
// @namespace   https://github.com/nsubaru11
// @version     1.0.0
// @description AtCoder のお気に入りの人が問題を AC すると通知します。コンテスト中とバーチャル参加に対応し、指定したレートの相手も作れます。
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

	function peerName(rating) {
		return `レート ${rating} の相手`;
	}

	function createPeer(rating, peers, tasks) {
		if (peers.length < MIN_PEERS) return null;
		const half = Math.ceil(peers.length / 2);
		const solved = tasks.flatMap(({id}) => {
			const times = peers
				.flatMap(({solved: {[id]: result}}) => (result ? [result.elapsedMs] : []))
				.sort((a, b) => a - b);
			const elapsedMs = times[half - 1];
			return elapsedMs === undefined ? [] : [[id, {elapsedMs, penalty: 0}]];
		});
		return {name: peerName(rating), submitted: true, solved: Object.fromEntries(solved)};
	}

	function preferOfficial(official, virtual) {
		const entered = official.filter(({submitted}) => submitted);
		const names = new Set(entered.map(({name}) => name));
		return [...entered, ...virtual.filter(({name}) => !names.has(name))];
	}

	function solvesUntil(elapsedMs, people, tasks) {
		return people
			.flatMap(({name, solved}) =>
				tasks.flatMap((task) => {
					const result = solved[task.id];
					return result && result.elapsedMs <= elapsedMs ? [{...result, user: name, task}] : [];
				}),
			)
			.sort((a, b) => a.elapsedMs - b.elapsedMs);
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

	function titleOf({user, task}) {
		return `${user} が ${task.label} を AC`;
	}

	function resultOf({elapsedMs, penalty}) {
		return [formatElapsed(elapsedMs), ...(penalty > 0 ? [`ペナルティ ${penalty}`] : [])].join("・");
	}

	function lineOf(solve) {
		return `${titleOf(solve)}（${resultOf(solve)}）`;
	}

	function summaryTitle(solves) {
		return `${solves.length} 件の AC`;
	}

	function pageMessages(solves) {
		if (solves.length > MAX_SEPARATE) {
			const users = [...new Set(solves.map(({user}) => user))];
			return [{title: summaryTitle(solves), detail: users.join("、"), lines: solves.map(lineOf)}];
		}
		return solves.map((solve) => ({
			title: titleOf(solve),
			detail: `${solve.task.name}・${resultOf(solve)}`,
			taskId: solve.task.id,
		}));
	}

	function desktopMessage(solves) {
		const [first] = pageMessages(solves);
		if (!first || solves.length === 1) return first ?? null;
		const rest = solves.length - MAX_DESKTOP_LINES;
		const lines = solves.slice(0, MAX_DESKTOP_LINES).map(lineOf);
		return {
			title: summaryTitle(solves),
			detail: [...lines, ...(rest > 0 ? [`ほか ${rest} 件`] : [])].join(`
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
	var VIRTUAL_START_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
	var virtualStarts = new Records("virtual-starts", VIRTUAL_START_LIFETIME_MS);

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

	function readFavorites() {
		const names = readJson("fav");
		return Array.isArray(names) ? names.filter((name) => typeof name === "string" && name !== currentUser()) : [];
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
	width: min(360px, calc(100vw - 40px));
	padding: 10px 14px;
	border: 1px solid var(--rn-border);
	border-left: 4px solid var(--rn-success);
	border-radius: 8px;
	background: var(--rn-surface);
	box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
	cursor: pointer;
	overflow-wrap: anywhere;
}

.toast[data-tone="notice"] {
	border-left-color: var(--rn-accent);
}

.toast-title {
	font-size: 15px;
	font-weight: 600;
}

.toast-detail, .toast details {
	color: var(--rn-text-muted);
	font-size: 13px;
}

.toast summary {
	width: fit-content;
	color: var(--rn-accent);
	cursor: pointer;
}

.toast ul {
	max-height: 40vh;
	margin: 4px 0 0;
	padding: 0;
	overflow-y: auto;
	list-style: none;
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
	width: 96px;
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

	function appendToPage(element) {
		const host = h("div");
		host.attachShadow({mode: "open"}).append(h("style", {textContent: ui_default}), element);
		document.body.append(host);
		return host;
	}

	var toastList = null;

	function getToastList() {
		if (toastList?.isConnected) return toastList;
		toastList = h("div", {className: "toasts"});
		toastList.setAttribute("role", "status");
		appendToPage(toastList);
		return toastList;
	}

	function showToast({title, detail, href, lines, tone}) {
		const heading =
			href === undefined ? title : h("a", {href, target: "_blank", rel: "noopener", textContent: title});
		const toast = h(
			"div",
			{className: "toast"},
			h("div", {className: "toast-title"}, heading),
			h("div", {className: "toast-detail", textContent: detail}),
		);
		toast.dataset.tone = tone;
		if (lines) {
			toast.append(
				h(
					"details",
					{},
					h("summary", {textContent: "一覧"}),
					h("ul", {}, ...lines.map((line) => h("li", {textContent: line}))),
				),
			);
		}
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
		toast.addEventListener("click", (event) => {
			if (!(event.target instanceof Element && event.target.closest("details"))) dismiss();
		});
		getToastList().append(toast);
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
			h("h3", {textContent: "指定したレートの相手"}),
			createScenes(peer.scenes),
			h("p", {
				textContent:
					"コンテスト前のレートがこの範囲の人の、半数が AC した時刻に通知します。レートが空欄なら作りません。",
			}),
			...createNumberFields(peer.rating),
			h("h3", {textContent: "デスクトップ通知"}),
			createToggle(desktop),
		);
		dialog.setAttribute("aria-labelledby", TITLE_ID);
		dialog.setAttribute("closedby", "any");
		const host = appendToPage(dialog);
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
	var LEASE_MS = 5000;
	var INITIAL_STATE = {nextReadAt: 0, seen: [], timeline: null, failures: 0, failureShown: false, finished: false};
	var sessions = new Records("sessions", 2 * DAY_MS);
	var leases = new Records("leases", DAY_MS);

	function findSession(contestId, period, now, virtualStartMs) {
		const durationMs = period.endMs - period.startMs;
		if (HEURISTIC_PATTERN.test(contestId) || durationMs > DAY_MS) return null;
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

	function peerRangeOf({peer, peerRating, peerGap}, kind) {
		return peer[kind] && peerRating !== null ? {rating: peerRating, gap: peerGap} : null;
	}

	function isSameRange(a, b) {
		return a?.rating === b?.rating && a?.gap === b?.gap;
	}

	function selectPeers(kind, range, chosen) {
		if (chosen) return {by: "name", names: chosen};
		return {by: kind === "live" ? "currentRating" : "formerRating", range};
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

		state() {
			return sessions.get(this.options.session.id) ?? INITIAL_STATE;
		}

		favorites(settings) {
			const {session, favorites} = this.options;
			return settings.favorites[session.kind] ? favorites() : [];
		}

		save(now, changes) {
			sessions.set(this.options.session.id, {...this.state(), ...changes}, now);
		}

		announce(now, settings) {
			const {session, onSolved} = this.options;
			const {timeline, seen} = this.state();
			if (!timeline) return;
			const enabled = new Set(this.favorites(settings).filter((name) => !settings.muted.includes(name)));
			const rivals = preferOfficial(timeline.official, timeline.virtual).filter(({name}) => enabled.has(name));
			const peers =
				timeline.peer && isSameRange(timeline.peerRange, peerRangeOf(settings, session.kind))
					? [timeline.peer]
					: [];
			const elapsedMs = session.kind === "live" ? Infinity : now - session.startMs;
			const known = new Set(seen);
			const fresh = solvesUntil(elapsedMs, [...rivals, ...peers], timeline.tasks).filter(
				(solve) => !known.has(solveKey(solve)),
			);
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
			const peerRange = peerRangeOf(settings, session.kind);
			if (names.length === 0 && !peerRange) return;
			this.reading = true;
			const opening = this.isOpening(now);
			try {
				this.save(now, {
					nextReadAt: opening
						? session.startMs + randomBetween(MIN_SECOND_READ_MS, MAX_SECOND_READ_MS)
						: now + randomBetween(MIN_INTERVAL_MS, MAX_INTERVAL_MS),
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
			const {tasks, people, peers, rated} = await read(contestId, "official", {
				names,
				peers: range && selectPeers(kind, range, chosen),
			});
			const peer = range && createPeer(range.rating, peers, tasks);
			if (peerRange && !peer && !chosen) onPeerUnavailable(peerRange, live || rated ? "few" : "unrated");
			const timeline = {
				tasks,
				official: people,
				virtual: stored?.virtual ?? [],
				virtualPending: !live,
				peer,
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

	// AtCoderRivalACNotifier/src/main.ts
	var NOTIFICATION_TIMEOUT_MS = 1e4;
	var SCENES = [
		["live", "コンテスト中"],
		["virtual", "バーチャル参加中"],
	];

	function openSettings() {
		const settings = loadSettings();
		const scenes = (target) =>
			SCENES.map(([scene, label]) => ({
				label,
				checked: settings[target][scene],
				onChange: (checked) =>
					changeSettings((current) => ({[target]: {...current[target], [scene]: checked}})),
			}));
		const numberField = (label, value, placeholder, toChanges) => ({
			label,
			value: String(value ?? ""),
			placeholder,
			onChange(text) {
				const parsed = parseRating(text);
				if (parsed === undefined) return false;
				changeSettings(() => toChanges(parsed));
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
						changeSettings(({muted}) => {
							const others = muted.filter((other) => other !== name);
							return {muted: checked ? others : [...others, name]};
						}),
				})),
			},
			peer: {
				scenes: scenes("peer"),
				rating: [
					numberField("レート", settings.peerRating, "例：1200", (value) => ({peerRating: value})),
					numberField("±", settings.peerGap, String(DEFAULT_PEER_GAP), (value) => ({
						peerGap: value ?? DEFAULT_PEER_GAP,
					})),
				],
			},
			desktop: {
				label: "コンテストのページを操作していないときに出す",
				checked: settings.desktop,
				onChange: (checked) => changeSettings(() => ({desktop: checked})),
			},
		});
	}

	function notify(contestId, solves) {
		const tasksUrl = `https://atcoder.jp/contests/${contestId}/tasks`;
		for (const {title, detail, lines, taskId} of pageMessages(solves)) {
			showToast({title, detail, lines, tone: "solved", href: taskId && `${tasksUrl}/${taskId}`});
		}
		const message = loadSettings().desktop && !document.hasFocus() ? desktopMessage(solves) : null;
		if (!message) return;
		const url = message.taskId ? `${tasksUrl}/${message.taskId}` : tasksUrl;
		GM_notification({
			title: message.title,
			text: message.detail,
			timeout: NOTIFICATION_TIMEOUT_MS,
			onclick: () => GM_openInTab(url, {active: true}),
		});
	}

	async function start() {
		GM_registerMenuCommand("設定を開く", openSettings);
		const contestId = contestIdOf(location.pathname);
		const period = contestPeriod();
		if (!contestId || !period || currentUser() === "") return;
		const session = findSession(contestId, period, serverNow(), await findVirtualStart(contestId));
		if (!session) return;
		const watcher = new RivalWatcher({
			session,
			tab: crypto.randomUUID(),
			read: readStandings,
			settings: loadSettings,
			favorites: readFavorites,
			onSolved: (solves) => notify(contestId, solves),
			onPeerUnavailable: ({rating, gap}, reason) =>
				showToast({
					title: `レート ${rating} の相手を作れません`,
					detail:
						reason === "few"
							? `レートが ±${gap} の範囲の参加者が10人に足りません。設定で幅を広げると、作れることがあります。`
							: "レートの付かないコンテストのバーチャル参加では、参加者の当時のレートが分かりません。",
					tone: "notice",
				}),
			onUnreadable: () =>
				showToast({
					title: "順位表を読めません",
					detail: "AtCoder にログインしているか確認してください。読めるようになると、通知を再開します。",
					tone: "notice",
				}),
		});
		startTicker(1000, () => watcher.tick(serverNow(), {focused: document.hasFocus(), visible: !document.hidden}));
	}

	start();
})();
