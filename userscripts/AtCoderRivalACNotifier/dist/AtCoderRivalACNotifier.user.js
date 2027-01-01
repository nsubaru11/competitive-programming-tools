// ==UserScript==
// @name        AtCoder Rival AC Notifier
// @namespace   https://github.com/nsubaru11
// @version     1.3.0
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
	// ../shared/src/notification-image.ts
	var SIZE = 256;
	var RADIUS = 40;
	var BAND_HEIGHT = 92;
	var ICON_MARGIN = 12;
	var BAND_FONT_SIZE = 64;
	var PLAIN_FONT_SIZE = 128;
	var MAX_TEXT_WIDTH = SIZE - 32;
	var ATCODER_CREST_RATIO = 216 / 280;
	var ICON_TIMEOUT_MS = 1000;

	function loadIcon() {
		return new Promise((resolve) => {
			const image = new Image();
			setTimeout(() => resolve(null), ICON_TIMEOUT_MS);
			image.onload = () => resolve(image);
			image.onerror = () => resolve(null);
			image.src = new URL("/favicon.ico", location.origin).href;
		});
	}

	function draw({text, color, shine, ink = "#ffffff"}, icon) {
		const canvas = document.createElement("canvas");
		canvas.width = SIZE;
		canvas.height = SIZE;
		const context = canvas.getContext("2d");
		if (!context) throw new Error("Canvas is not available.");
		context.beginPath();
		context.roundRect(0, 0, SIZE, SIZE, RADIUS);
		context.clip();
		const top = icon ? SIZE - BAND_HEIGHT : 0;
		if (icon) {
			context.fillStyle = "#ffffff";
			context.fillRect(0, 0, SIZE, SIZE);
			const width = icon.naturalWidth;
			const height = icon.naturalHeight * (location.hostname === "atcoder.jp" ? ATCODER_CREST_RATIO : 1);
			const scale = Math.min((SIZE - ICON_MARGIN * 2) / width, (top - ICON_MARGIN * 2) / height);
			context.imageSmoothingQuality = "high";
			context.drawImage(
				icon,
				0,
				0,
				width,
				height,
				(SIZE - width * scale) / 2,
				(top - height * scale) / 2,
				width * scale,
				height * scale,
			);
		}
		const band = context.createLinearGradient(0, top, SIZE, SIZE);
		band.addColorStop(0.1, color);
		band.addColorStop(0.5, shine ?? color);
		band.addColorStop(0.9, color);
		context.fillStyle = band;
		context.fillRect(0, top, SIZE, SIZE - top);
		const setFontSize = (size) => {
			context.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
		};
		const fontSize = icon ? BAND_FONT_SIZE : PLAIN_FONT_SIZE;
		setFontSize(fontSize);
		setFontSize(fontSize * Math.min(1, MAX_TEXT_WIDTH / context.measureText(text).width));
		context.fillStyle = ink;
		context.textAlign = "center";
		const {actualBoundingBoxAscent, actualBoundingBoxDescent} = context.measureText(text);
		context.fillText(text, SIZE / 2, (top + SIZE + actualBoundingBoxAscent - actualBoundingBoxDescent) / 2);
		return canvas.toDataURL("image/png");
	}

	async function createNotificationImage(badge) {
		const icon = await loadIcon();
		for (const candidate of icon ? [icon, null] : [null]) {
			try {
				return draw(badge, candidate);
			} catch {
			}
		}
		return;
	}

	// AtCoderRivalACNotifier/src/rivals.ts
	var STAGES = [1, 2, 3];
	var STAGE_NAMES = {1: "1/4", 2: "半数", 3: "3/4"};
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

	function countFor(stage, size) {
		return Math.ceil((size * stage) / 4);
	}

	function stageOf(solved, size) {
		return STAGES.findLast((stage) => solved >= countFor(stage, size)) ?? 0;
	}

	function peerSolves(range, {size, times}, tasks) {
		return tasks.flatMap((task) =>
			STAGES.flatMap((stage) => {
				const elapsedMs = times[task.id]?.[countFor(stage, size) - 1];
				return elapsedMs === undefined ? [] : [{user: peerNameOf(range), task, elapsedMs, penalty: 0, stage}];
			}),
		);
	}

	function latestStages(solves) {
		return solves.filter(
			({task, stage}) =>
				!stage || !solves.some((other) => other.task.id === task.id && (other.stage ?? 0) > stage),
		);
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

	function solveKey({user, task, stage}) {
		return stage ? `${user}/${task.id}/${stage}` : `${user}/${task.id}`;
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

	function solverOf({user, stage}) {
		return stage ? `${user}の${STAGE_NAMES[stage]}がAC` : user;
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
		const {mutedStages} = stored;
		return {
			favorites: toScenes(stored.favorites),
			peer: toScenes(stored.peer),
			desktop: stored.desktop !== false,
			peerRating: isRating(stored.peerRating) ? stored.peerRating : null,
			peerGap: isRating(stored.peerGap) ? stored.peerGap : DEFAULT_PEER_GAP,
			mutedStages: STAGES.filter((stage) => Array.isArray(mutedStages) && mutedStages.includes(stage)),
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

	function tasksUrlOf(contestId) {
		return `https://atcoder.jp/contests/${contestId}/tasks`;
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
		let checking = false;
		const worker = startWorker(
			source,
			async () => {
				if (checking) return;
				checking = true;
				try {
					if (!(await listener())) worker.terminate();
				} catch (error) {
					console.warn("[AtCoder Rival AC Notifier]", error);
				} finally {
					checking = false;
				}
			},
			() => worker.terminate(),
		);
	}

	// AtCoderRivalACNotifier/src/standings.ts
	class StandingsError extends Error {
		reason;

		constructor(message, reason) {
			super(message);
			this.name = "StandingsError";
			this.reason = reason;
		}
	}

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

	async function fetchSlice(url, query, slice) {
		let response;
		let body;
		try {
			response = await fetch(url, {credentials: "include"});
			body = await response.text();
		} catch (error) {
			return {reason: "disconnected", error: String(error)};
		}
		const {ok, status} = response;
		if (response.url.startsWith("https://atcoder.jp/login"))
			return {reason: "signedOut", error: "Redirected to the login page"};
		if (!ok) return {reason: status === 429 || status >= 500 ? "busy" : "unexpected", error: `HTTP ${status}`};
		try {
			return {slice: slice(JSON.parse(body), query)};
		} catch (error) {
			return {reason: "unexpected", error: String(error)};
		}
	}

	async function readStandings(contestId, board, query) {
		const url = `https://atcoder.jp/contests/${contestId}/standings/${board === "virtual" ? "virtual/" : ""}json`;
		const source = `(${fetchSlice.toString()})(${JSON.stringify(url)}, ${JSON.stringify(query)}, ${sliceStandings.toString()}).then(reply => postMessage(reply));`;
		const {promise, resolve, reject} = Promise.withResolvers();
		const fail = (reason, message) => reject(new StandingsError(`Failed to read ${url}: ${message}`, reason));
		const worker = startWorker(
			source,
			(data) => {
				const reply = data;
				if ("slice" in reply) resolve(reply.slice);
				else fail(reply.reason, reply.error);
			},
			(message) => fail("unexpected", message),
		);
		try {
			return await promise;
		} finally {
			worker.terminate();
		}
	}

	// ../shared/src/task-level.ts
	var LEVELS = [
		"black",
		"gray",
		"brown",
		"green",
		"cyan",
		"blue",
		"yellow",
		"orange",
		"red",
		"bronze",
		"silver",
		"gold",
	];
	var FIRST = {ABC: "black", ARC: "green", AGC: "yellow", AWC: "black"};

	function taskLevelOf(kind, letter) {
		const index = LEVELS.indexOf(FIRST[kind]) + letter.charCodeAt(0) - 65;
		return LEVELS[Math.min(index, LEVELS.length - 1)];
	}

	// AtCoderRivalACNotifier/src/ui.css
	var ui_default = `:host {
	color-scheme: light dark;
	--rn-surface: #ffffff;
	--rn-text: #1f2328;
	--rn-text-muted: #59636e;
	--rn-border: #d0d7de;
	--rn-accent: #0969da;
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
	padding: 10px 14px 10px 12px;
	border: 1px solid var(--rn-border);
	border-radius: 8px;
	background: var(--rn-surface);
	box-shadow: 0 4px 12px rgb(0 0 0 / 20%);
	cursor: pointer;
	overflow-wrap: anywhere;
}

/* 時刻と重ならないように角の外に置き、使うときだけ出す。通知のどこを押しても閉じるので、無くても困らない */
.close {
	position: absolute;
	top: -9px;
	right: -9px;
	width: 22px;
	height: 22px;
	padding: 0;
	border-radius: 50%;
	background: var(--rn-surface);
	color: var(--rn-text-muted);
	font-size: 14px;
	line-height: 1;
	opacity: 0;
}

.toast:hover .close, .close:focus-visible {
	opacity: 1;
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
}

.entry > :last-child, .single > :first-child {
	flex: 1;
	min-width: 0;
}

.single, .line {
	display: flex;
	align-items: center;
	gap: 12px;
}

.line {
	justify-content: space-between;
}

.stage {
	display: grid;
	grid-template-columns: 1fr 54px;
	align-items: center;
	gap: 8px;
	color: var(--rn-text-muted);
	font-size: 13px;
	white-space: nowrap;
}

.stage .bar {
	background: light-dark(#e3e6ea, #444c56);
}

/* 色は、solve-times と同じ。種類の分からないコンテストは、後ろの問題ほど濃い青にする */
.badge {
	--rn-tone: light-dark(hsl(213 75% calc(58% - var(--rn-depth) * 5%)), hsl(213 85% calc(82% - var(--rn-depth) * 4%)));
	flex: none;
	min-width: 36px;
	padding: 0 6px;
	border-radius: 8px;
	background: var(--rn-tone);
	color: light-dark(#ffffff, #1c2128);
	font-size: 18px;
	font-weight: 600;
	line-height: 36px;
	text-align: center;
	text-decoration: none;
}

.badge[data-level="black"] { --rn-tone: light-dark(#1b1f24, #f2f4f7); }
.badge[data-level="gray"] { --rn-tone: light-dark(#808080, #9a9a9a); }
.badge[data-level="brown"] { --rn-tone: light-dark(#804000, #c68b57); }
.badge[data-level="green"] { --rn-tone: light-dark(#008000, #3fbf5a); }
.badge[data-level="cyan"] { --rn-tone: light-dark(#0099a8, #35c7d1); }
.badge[data-level="blue"] { --rn-tone: light-dark(#1f4fe0, #7da2ff); }
.badge[data-level="yellow"] { --rn-tone: light-dark(#949400, #d5dc3c); }
.badge[data-level="orange"] { --rn-tone: light-dark(#e55f00, #ff8f33); }
.badge[data-level="red"] { --rn-tone: light-dark(#d90000, #ff6258); }
.badge[data-level="bronze"] { --rn-tone: #b87440; --rn-shine: #f3cfae; }
.badge[data-level="silver"] { --rn-tone: #9aa3ae; --rn-shine: #f4f7fa; }
.badge[data-level="gold"] { --rn-tone: #d9a514; --rn-shine: #fff0b0; }

/* 茶、灰、黄と見分けられるように、光沢を付ける */
.badge:is([data-level="bronze"], [data-level="silver"], [data-level="gold"]) {
	background: linear-gradient(135deg, var(--rn-tone) 10%, var(--rn-shine) 50%, var(--rn-tone) 90%) var(--rn-tone);
	color: #1b1f24;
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

.single .result {
	font-size: 18px;
	font-weight: 600;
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

.meter .bar {
	width: 120px;
}

.bar {
	--rn-tick: linear-gradient(rgb(0 0 0 / 45%) 0 0);
	position: relative;
	height: 10px;
	border-radius: 5px;
	background: #e3e6ea;
	overflow: hidden;
}

/* 段階の区切り */
.bar::after {
	content: "";
	position: absolute;
	inset: 0;
	background: var(--rn-tick) 25% 0 / 2px 100%, var(--rn-tick) 50% 0 / 2px 100%, var(--rn-tick) 75% 0 / 2px 100%;
	background-repeat: no-repeat;
}

/* 解いた人が増えるほど、目立つ色にする */
.bar-fill {
	height: 100%;
	background: #8c959f;
	transition: width 0.4s ease-out, background-color 0.4s ease-out;
}

.bar-fill[data-stage="1"] { background: #2da44e; }
.bar-fill[data-stage="2"] { background: #e08700; }
.bar-fill[data-stage="3"] { background: #d1242f; }

.meter-count {
	font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
	.bar-fill {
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

	function createBadge(contestId, {id, label, name}) {
		const badge = h("a", {
			className: "badge",
			href: `${tasksUrlOf(contestId)}/${id}`,
			target: "_blank",
			rel: "noopener",
			title: name,
			textContent: label,
		});
		const kind = /^(abc|arc|agc|awc)\d/.exec(contestId)?.[1]?.toUpperCase();
		const letter = label === "Ex" ? "H" : label;
		if (kind) badge.dataset.level = taskLevelOf(kind, letter);
		else badge.style.setProperty("--rn-depth", String(Math.max(0, Math.min(letter.charCodeAt(0) - 65, 7))));
		return badge;
	}

	function desktopBadge(contestId, solves) {
		const [first] = solves;
		if (!first || solves.length > 1) return {text: `${solves.length}件`, color: "#0969da"};
		const badge = createBadge(contestId, first.task);
		const host = createHost(badge);
		host.style.colorScheme = "light";
		document.body.append(host);
		const style = getComputedStyle(badge);
		const shine = style.getPropertyValue("--rn-shine").trim();
		const band = {text: first.task.label, color: style.backgroundColor, ink: style.color, ...(shine && {shine})};
		host.remove();
		return band;
	}

	function createBar() {
		const fill = h("div", {className: "bar-fill"});
		return {
			bar: h("div", {className: "bar"}, fill),
			setProgress(ratio, stage) {
				fill.style.width = `${ratio * 100}%`;
				fill.dataset.stage = String(stage);
			},
		};
	}

	function createResult({elapsedMs, penalty}) {
		return h(
			"span",
			{className: "result"},
			formatElapsed(elapsedMs),
			h("span", {className: "penalty", textContent: formatPenalty(penalty)}),
		);
	}

	function createSingle(solve) {
		const {user, stage} = solve;
		const body = h(
			"div",
			{className: "single"},
			h("div", {}, h("div", {className: "toast-title", textContent: user})),
			createResult(solve),
		);
		if (stage) {
			const {bar, setProgress} = createBar();
			setProgress(stage / 4, stage);
			body.firstElementChild?.append(h("div", {className: "stage"}, bar, `${STAGE_NAMES[stage]}がAC`));
		}
		return body;
	}

	function showSolves(contestId, groups) {
		const isSingle = groups.length === 1 && groups[0]?.solves.length === 1;
		showToast(
			...groups.map(({task, solves}) =>
				h(
					"div",
					{className: "entry"},
					createBadge(contestId, task),
					h(
						"div",
						{},
						...solves.map((solve) =>
							isSingle
								? createSingle(solve)
								: h(
										"div",
										{className: "line"},
										h("span", {textContent: solverOf(solve)}),
										createResult(solve),
									),
						),
					),
				),
			),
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
		const {bar, setProgress} = createBar();
		Object.assign(bar, {role: "meter", ariaValueMin: "0"});
		const count = h("span", {className: "meter-count"});
		const frame = h("div", {className: "meter"}, label, bar, count);
		const host = createHost(frame);
		heading.parentElement?.prepend(host);
		return {host, frame, label, bar, setProgress, count};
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
		meter.frame.title = `コンテスト前のレートが ${rating} ± ${gap} の人のうち、AC した人数です。線は 1/4、半数、3/4 の位置です。`;
		meter.label.textContent = name;
		Object.assign(meter.bar, {
			ariaLabel: `${name}で AC した人数`,
			ariaValueMax: String(size),
			ariaValueNow: String(solved),
			ariaValueText: counted ? `${size}人中${solved}人` : "集計中",
		});
		meter.setProgress(solved / size, stageOf(solved, size));
		meter.count.textContent = counted ? `${solved}/${size}人` : "集計中";
	}

	function createToggle({label, checked, onChange}) {
		const input = h("input", {type: "checkbox", checked});
		input.addEventListener("change", () => onChange(input.checked));
		return h("label", {}, input, label);
	}

	function createToggles(toggles) {
		return h("div", {className: "row"}, ...toggles.map(createToggle));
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
			createToggles(favorites.scenes),
			...createPeople(favorites.people),
			h("h3", {textContent: "レートの近い人"}),
			createToggles(peer.scenes),
			h("p", {
				textContent:
					"コンテスト前のレートがこの範囲の人のうち、何人が AC したかをメーターと通知で知らせます。レートが空欄なら自分のレートを使います。",
			}),
			...createNumberFields(peer.rating),
			h("p", {textContent: "通知する段階"}),
			createToggles(peer.stages),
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

	// ../shared/src/tab-lock.ts
	async function withTabLock(name, task, signal) {
		signal?.throwIfAborted();
		let started = false;
		try {
			if (globalThis.navigator?.locks) {
				return await navigator.locks.request(name, signal ? {signal} : {}, () => {
					started = true;
					signal?.throwIfAborted();
					return task();
				});
			}
		} catch (error) {
			if (started || signal?.aborted) throw error;
		}
		return task();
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

		tick(current) {
			return withTabLock("atcoder-rival-ac-notifier:leases", () => {
				const {now, attention} = current();
				return this.check(now, attention);
			});
		}

		check(now, attention) {
			const {session, tab, onUnreadable} = this.options;
			if (now < session.startMs) return true;
			if (now >= session.endMs + LIVE_GRACE_MS) return false;
			const settings = this.options.settings();
			const enabled = settings.favorites[session.kind] || settings.peer[session.kind];
			if (!enabled || !holdLease(session.id, tab, now, attention)) return true;
			if (attention.visible || settings.desktop) this.announce(now, settings);
			const {nextReadAt, failures, failureReason = "unexpected", failureShown, finished} = this.state();
			if (attention.visible && failures >= UNREADABLE_FAILURES && !failureShown) {
				this.save(now, {failureShown: true});
				onUnreadable(failureReason);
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
			const shown = latestStages(fresh.filter(({stage}) => !stage || !settings.mutedStages.includes(stage)));
			if (shown.length > 0) onSolved(shown);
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
				const failureReason = error instanceof StandingsError ? error.reason : "unexpected";
				this.save(now, {
					failures,
					failureReason,
					nextReadAt: now + Math.min(MIN_INTERVAL_MS * 2 ** failures, MAX_BACKOFF_MS),
				});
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
	var UNREADABLE_DETAILS = {
		signedOut: "AtCoder からログアウトしています。ログインし直してください。",
		disconnected: "AtCoder に接続できません。ネットワークを確認してください。",
		busy: "AtCoder が混み合っているか、障害が起きています。",
		unexpected: "原因が分かりません。スクリプトを更新しても続くときは、GitHub の Issue で知らせてください。",
	};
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
		const muteToggle = (key, value, label) => ({
			label,
			checked: !settings[key].some((other) => other === value),
			onChange: (checked) =>
				saveSettings((current) => {
					const others = current[key].filter((other) => other !== value);
					return {[key]: checked ? others : [...others, value]};
				}),
		});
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
				people: readFavorites().map((name) => muteToggle("muted", name, name)),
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
				stages: STAGES.map((stage) => muteToggle("mutedStages", stage, STAGE_NAMES[stage])),
			},
			desktop: {
				label: "コンテストのページを操作していないときに出す",
				checked: settings.desktop,
				onChange: (checked) => saveSettings(() => ({desktop: checked})),
			},
		});
	}

	async function notify(contestId, solves) {
		const tasksUrl = tasksUrlOf(contestId);
		for (const groups of pageMessages(solves)) showSolves(contestId, groups);
		const message = loadSettings().desktop && !document.hasFocus() ? desktopMessage(solves) : null;
		if (!message) return;
		const url = message.taskId ? `${tasksUrl}/${message.taskId}` : tasksUrl;
		const image = await createNotificationImage(desktopBadge(contestId, solves));
		GM_notification({
			title: message.title,
			text: message.text,
			...(image !== undefined && {image}),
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
			onSolved: (solves) => void notify(session.contestId, solves),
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
			onUnreadable: (reason) =>
				showNotice({
					title: "順位表を読めません",
					detail: `${UNREADABLE_DETAILS[reason]}読めるようになると、通知を再開します。`,
				}),
		});
		const updateMeter = (now) => {
			if (taskId !== null) showMeter(watcher.progress(taskId, now));
		};
		updateMeter(serverNow());
		startTicker(1000, async () => {
			const active = await watcher.tick(() => ({
				now: serverNow(),
				attention: {focused: document.hasFocus(), visible: !document.hidden},
			}));
			updateMeter(serverNow());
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
