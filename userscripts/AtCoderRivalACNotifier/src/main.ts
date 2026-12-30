import {createNotificationImage} from "@cp-tools/shared/notification-image";
import {desktopMessage, pageMessages, type Solve, STAGE_NAMES, STAGES} from "./rivals";
import {contestIdOf, contestPeriod, currentUser, findVirtualStart, readFavorites, readOwnRating, serverNow, taskIdOf, tasksUrlOf, updateOwnRating} from "./site";
import {readStandings, type UnreadableReason} from "./standings";
import {changeSettings, DEFAULT_PEER_GAP, loadSettings, parseRating, type Settings} from "./storage";
import {desktopBadge, openSettingsDialog, showMeter, showNotice, showSolves} from "./ui";
import {findSession, isSupported, ResultCounter, RivalWatcher, type Session} from "./watcher";
import {startTicker} from "./worker";

/** 指定しないと閉じるまで残る。 */
const NOTIFICATION_TIMEOUT_MS = 10_000;

const SCENES = [["live", "コンテスト中"], ["virtual", "バーチャル参加中"]] as const;

/** 順位表を読めない理由ごとの案内。 */
const UNREADABLE_DETAILS: Readonly<Record<UnreadableReason, string>> = {
	signedOut: "AtCoder からログアウトしています。ログインし直してください。",
	disconnected: "AtCoder に接続できません。ネットワークを確認してください。",
	busy: "AtCoder が混み合っているか、障害が起きています。",
	unexpected: "原因が分かりません。スクリプトを更新しても続くときは、GitHub の Issue で知らせてください。",
};

/** 設定を変えたときに呼ぶ。1秒ごとに設定を読み直さないページで使う。 */
let onSettingsChange = (): void => undefined;

function saveSettings(update: (current: Settings) => Partial<Settings>): void {
	changeSettings(update);
	onSettingsChange();
}

/** 相手のレートが空欄なら、代わりに使う自分のレートを調べておく。 */
async function prepareOwnRating(): Promise<void> {
	const {peer, peerRating} = loadSettings();
	if (peerRating === null && (peer.live || peer.virtual)) await updateOwnRating();
}

async function openSettings(): Promise<void> {
	await updateOwnRating();
	const settings = loadSettings();
	const ownRating = readOwnRating();
	const scenes = (target: "favorites" | "peer") => SCENES.map(([scene, label]) => ({
		label,
		checked: settings[target][scene],
		onChange: (checked: boolean) => saveSettings(current => ({[target]: {...current[target], [scene]: checked}})),
	}));
	const muteToggle = <K extends "muted" | "mutedStages">(key: K, value: Settings[K][number], label: string) => ({
		label,
		checked: !settings[key].some(other => other === value),
		onChange: (checked: boolean) => saveSettings(current => {
			const others = current[key].filter(other => other !== value);
			return {[key]: checked ? others : [...others, value]};
		}),
	});
	const numberField = (label: string, value: number | null, placeholder: string, toChanges: (value: number | null) => Partial<Settings>) => ({
		label,
		value: String(value ?? ""),
		placeholder,
		onChange(text: string): boolean {
			const parsed = parseRating(text);
			if (parsed === undefined) return false;
			saveSettings(() => toChanges(parsed));
			return true;
		},
	});
	openSettingsDialog({
		favorites: {
			scenes: scenes("favorites"),
			people: readFavorites().map(name => muteToggle("muted", name, name)),
		},
		peer: {
			scenes: scenes("peer"),
			rating: [
				numberField("レート", settings.peerRating, ownRating === null ? "例：1200" : `自分：${ownRating}`, value => ({peerRating: value})),
				numberField("±", settings.peerGap, String(DEFAULT_PEER_GAP), value => ({peerGap: value ?? DEFAULT_PEER_GAP})),
			],
			stages: STAGES.map(stage => muteToggle("mutedStages", stage, STAGE_NAMES[stage])),
		},
		desktop: {
			label: "コンテストのページを操作していないときに出す",
			checked: settings.desktop,
			onChange: checked => saveSettings(() => ({desktop: checked})),
		},
	});
}

/** 画面内に通知し、このタブを操作していなければデスクトップにも通知する。 */
async function notify(contestId: string, solves: readonly Solve[]): Promise<void> {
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
		// 通知のクリックはページの操作ではないので、window.open だとブロックされる
		onclick: () => GM_openInTab(url, {active: true}),
	});
}

/** 本番かバーチャル参加の間、相手の AC を知らせ、問題のページにメーターを出す。 */
async function watchSession(session: Session, taskId: string | null): Promise<void> {
	await prepareOwnRating();
	const watcher = new RivalWatcher({
		session,
		tab: crypto.randomUUID(),
		read: readStandings,
		settings: loadSettings,
		favorites: readFavorites,
		ownRating: readOwnRating,
		onSolved: solves => void notify(session.contestId, solves),
		onPeerUnavailable: ({rating, gap}, reason) => showNotice({
			title: `レート ${rating} の相手を作れません`,
			...(reason === "few"
				? {detail: `±${gap} の範囲の参加者が10人未満です。範囲を広げてみてください。`, action: {label: "設定を開く", onClick: openSettings}}
				: {detail: "レートの付かないコンテストのバーチャル参加では、参加者の当時のレートが分かりません。"}),
		}),
		onUnreadable: reason => showNotice({
			title: "順位表を読めません",
			detail: `${UNREADABLE_DETAILS[reason]}読めるようになると、通知を再開します。`,
		}),
	});
	const updateMeter = (now: number): void => {
		if (taskId !== null) showMeter(watcher.progress(taskId, now));
	};
	// 後から行を足すと本文が下にずれるので、最初の読み取りを待たずに出す
	updateMeter(serverNow());
	startTicker(1000, async () => {
		const active = await watcher.tick(() => ({now: serverNow(), attention: {focused: document.hasFocus(), visible: !document.hidden}}));
		updateMeter(serverNow());
		return active;
	});
}

/** 終わったコンテストの問題のページに、最終の人数のメーターを出す。バーチャル参加が始まったら、そちらに切り替える。 */
async function showResult(contestId: string, taskId: string, findCurrentSession: () => Promise<Session | null>): Promise<void> {
	const counter = new ResultCounter({contestId, read: readStandings, settings: loadSettings, ownRating: readOwnRating});
	let ended = false;
	const show = (): void => {
		if (!ended) showMeter(counter.progress(taskId));
	};
	const update = async (): Promise<void> => {
		show();
		// 開いただけでまだ見ていないタブでは、何も読まない
		if (ended || document.hidden) return;
		await prepareOwnRating();
		show();
		if (!ended && await counter.update(serverNow())) show();
	};
	onSettingsChange = () => void update();
	document.addEventListener("visibilitychange", async () => {
		if (ended || document.hidden) return;
		// 別のタブで登録したかもしれない
		const session = await findCurrentSession();
		if (ended) return;
		if (!session) return update();
		ended = true;
		await watchSession(session, taskId);
	});
	await update();
}

async function start(): Promise<void> {
	GM_registerMenuCommand("設定を開く", openSettings);
	const contestId = contestIdOf(location.pathname);
	const period = contestPeriod();
	// 順位表は、ログインしていないと読めない
	if (!contestId || !period || currentUser() === "") return;
	const taskId = taskIdOf(location.pathname);
	const findCurrentSession = async () => findSession(contestId, period, serverNow(), await findVirtualStart(contestId));
	const session = await findCurrentSession();
	if (session) await watchSession(session, taskId);
	else if (taskId !== null && isSupported(contestId, period)) await showResult(contestId, taskId, findCurrentSession);
}

void start();
