import {desktopMessage, pageMessages, type Solve} from "./rivals";
import {contestIdOf, contestPeriod, currentUser, findVirtualStart, readFavorites, serverNow, taskIdOf} from "./site";
import {readStandings} from "./standings";
import {changeSettings, DEFAULT_PEER_GAP, loadSettings, parseRating, type Settings} from "./storage";
import {openSettingsDialog, showMeter, showNotice, showSolves} from "./ui";
import {findSession, RivalWatcher} from "./watcher";
import {startTicker} from "./worker";

/** 指定しないと閉じるまで残る。 */
const NOTIFICATION_TIMEOUT_MS = 10_000;

const SCENES = [["live", "コンテスト中"], ["virtual", "バーチャル参加中"]] as const;

function openSettings(): void {
	const settings = loadSettings();
	const scenes = (target: "favorites" | "peer") => SCENES.map(([scene, label]) => ({
		label,
		checked: settings[target][scene],
		onChange: (checked: boolean) => changeSettings(current => ({[target]: {...current[target], [scene]: checked}})),
	}));
	const numberField = (label: string, value: number | null, placeholder: string, toChanges: (value: number | null) => Partial<Settings>) => ({
		label,
		value: String(value ?? ""),
		placeholder,
		onChange(text: string): boolean {
			const parsed = parseRating(text);
			if (parsed === undefined) return false;
			changeSettings(() => toChanges(parsed));
			return true;
		},
	});
	openSettingsDialog({
		favorites: {
			scenes: scenes("favorites"),
			people: readFavorites().map(name => ({
				label: name,
				checked: !settings.muted.includes(name),
				onChange: checked => changeSettings(({muted}) => {
					const others = muted.filter(other => other !== name);
					return {muted: checked ? others : [...others, name]};
				}),
			})),
		},
		peer: {
			scenes: scenes("peer"),
			rating: [
				numberField("レート", settings.peerRating, "例：1200", value => ({peerRating: value})),
				numberField("±", settings.peerGap, String(DEFAULT_PEER_GAP), value => ({peerGap: value ?? DEFAULT_PEER_GAP})),
			],
		},
		desktop: {
			label: "コンテストのページを操作していないときに出す",
			checked: settings.desktop,
			onChange: checked => changeSettings(() => ({desktop: checked})),
		},
	});
}

/** 画面内に通知し、このタブを操作していなければデスクトップにも通知する。 */
function notify(contestId: string, solves: readonly Solve[]): void {
	const tasksUrl = `https://atcoder.jp/contests/${contestId}/tasks`;
	for (const groups of pageMessages(solves)) showSolves(groups, taskId => `${tasksUrl}/${taskId}`);
	const message = loadSettings().desktop && !document.hasFocus() ? desktopMessage(solves) : null;
	if (!message) return;
	const url = message.taskId ? `${tasksUrl}/${message.taskId}` : tasksUrl;
	GM_notification({
		title: message.title,
		text: message.text,
		timeout: NOTIFICATION_TIMEOUT_MS,
		// 通知のクリックはページの操作ではないので、window.open だとブロックされる
		onclick: () => GM_openInTab(url, {active: true}),
	});
}

/** コンテストのページで、本番かバーチャル参加の間、相手の AC を知らせる。 */
async function start(): Promise<void> {
	GM_registerMenuCommand("設定を開く", openSettings);
	const contestId = contestIdOf(location.pathname);
	const period = contestPeriod();
	// 順位表は、ログインしていないと読めない
	if (!contestId || !period || currentUser() === "") return;
	const session = findSession(contestId, period, serverNow(), await findVirtualStart(contestId));
	if (!session) return;

	const taskId = taskIdOf(location.pathname);
	const watcher = new RivalWatcher({
		session,
		tab: crypto.randomUUID(),
		read: readStandings,
		settings: loadSettings,
		favorites: readFavorites,
		onSolved: solves => notify(contestId, solves),
		onPeerUnavailable: ({rating, gap}, reason) => showNotice({
			title: `レート ${rating} の相手を作れません`,
			...(reason === "few"
				? {detail: `±${gap} の範囲の参加者が10人未満です。範囲を広げてみてください。`, action: {label: "設定を開く", onClick: openSettings}}
				: {detail: "レートの付かないコンテストのバーチャル参加では、参加者の当時のレートが分かりません。"}),
		}),
		onUnreadable: () => showNotice({
			title: "順位表を読めません",
			detail: "AtCoder にログインしているか確認してください。読めるようになると、通知を再開します。",
		}),
	});
	const updateMeter = (now: number): void => {
		if (taskId !== null) showMeter(watcher.progress(taskId, now));
	};
	// 後から行を足すと本文が下にずれるので、最初の読み取りを待たずに出す
	updateMeter(serverNow());
	startTicker(1000, () => {
		const now = serverNow();
		const active = watcher.tick(now, {focused: document.hasFocus(), visible: !document.hidden});
		updateMeter(now);
		return active;
	});
}

void start();
