import {desktopMessage, pageMessages, type Solve} from "./rivals";
import {contestIdOf, contestPeriod, currentUser, findVirtualStart, readFavorites, serverNow} from "./site";
import {readStandings} from "./standings";
import {changeSettings, loadSettings, parseRating} from "./storage";
import {openSettingsDialog, showToast} from "./ui";
import {findSession, RivalWatcher} from "./watcher";
import {startTicker} from "./worker";

/** 指定しないと閉じるまで残る。 */
const NOTIFICATION_TIMEOUT_MS = 10_000;

function openSettings(): void {
	const settings = loadSettings();
	const toggle = (label: string, key: "live" | "virtual" | "desktop") => ({
		label,
		checked: settings[key],
		onChange: (checked: boolean) => changeSettings(() => ({[key]: checked})),
	});
	openSettingsDialog({
		people: readFavorites().map(name => ({
			label: name,
			checked: !settings.muted.includes(name),
			onChange: checked => changeSettings(({muted}) => {
				const others = muted.filter(other => other !== name);
				return {muted: checked ? others : [...others, name]};
			}),
		})),
		toggles: [
			toggle("コンテスト中", "live"),
			toggle("バーチャル参加中", "virtual"),
			toggle("コンテストのページを操作していないときは、デスクトップ通知も出す", "desktop"),
		],
		rating: {
			value: String(settings.peerRating ?? ""),
			onChange(text) {
				const peerRating = parseRating(text);
				if (peerRating === undefined) return false;
				changeSettings(() => ({peerRating}));
				return true;
			},
		},
	});
}

/** 画面内に通知し、このタブを操作していなければデスクトップにも通知する。 */
function notify(contestId: string, solves: readonly Solve[]): void {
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

	const watcher = new RivalWatcher({
		session,
		tab: crypto.randomUUID(),
		read: readStandings,
		settings: loadSettings,
		favorites: readFavorites,
		onSolved: solves => notify(contestId, solves),
		onPeerUnavailable: rating => showToast({
			title: `レート ${rating} の相手を作れません`,
			detail: "このコンテストには、レートの近い参加者が10人以上いません。",
			tone: "notice",
		}),
	});
	startTicker(1000, () => watcher.tick(serverNow(), {focused: document.hasFocus(), visible: !document.hidden}));
}

void start();
