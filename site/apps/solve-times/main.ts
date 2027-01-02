import {createHistoryCache, createRecentUsers, INVALID_USER, isUserId, openStorage, READING} from "@cp-tools/shared/site";
import {createContestCache} from "./adapters/contest-cache";
import {createProblemsApi} from "./adapters/problems-api";
import type {UserRecords} from "./domain/record";
import {loadUser, type Progress} from "./load-user";
import {checkText, failureText, notFoundText, readingText, resultText} from "./ui/messages";
import {createResults} from "./ui/results";
import {createSearchForm} from "./ui/search-form";
import {createStatus} from "./ui/status";

const app = document.querySelector("#app")!;
const api = createProblemsApi();
const storage = openStorage("solve-times");
const contests = createContestCache(storage);
const histories = createHistoryCache(storage);
const status = createStatus();
const results = createResults();
const form = createSearchForm(createRecentUsers(storage, histories), {onSearch: user => void search(user), onInvalid: rejectInput});

let running = new AbortController();
let shown: UserRecords | null = null;

function show(data: UserRecords | null, isComplete: boolean): void {
	shown = data;
	results.show(data, isComplete);
}

function showProgress({data, reading}: Progress): void {
	show(data, false);
	if (!reading) status.show(checkText(data));
	// 1回で読み終えるときに、バーが一瞬だけ出ないようにする
	else if (reading.ratio < 1) status.progress(readingText(reading.until), reading.ratio);
}

/** 開き直しても同じ人を表示できるようにする。# の後ろは、サーバーに送られない。 */
function linkUser(user: string): void {
	history.replaceState(null, "", `#user=${user}`);
}

/** 記録を読んで表示する。前の検索がまだ終わっていなければ、やめる。提出が見つかるまでは、前の人の表示と URL を残す。 */
async function search(user: string): Promise<void> {
	running.abort();
	running = new AbortController();
	const {signal} = running;
	/** 見つかった人の URL にする。入力した ID の大文字と小文字が違っていたら、欄も正しい表記にする。 */
	const adopt = ({user: id}: UserRecords): void => {
		form.correct(user, id);
		linkUser(id);
	};
	// 提出を保存してある人は、読む前に見つかったと分かる
	if (histories.get(user) !== null) {
		linkUser(user);
		if (shown?.user.toLowerCase() !== user.toLowerCase()) show(null, false);
	}
	status.progress(READING, null);
	// 記録が届いたときに下の説明が動かないように、画面1つ分の場所を空ける。記録が無くても、縮めると説明が動くので、そのままにする
	app.classList.add("searched");
	try {
		const data = await loadUser(user, {
			api, contests, histories, signal, onProgress: progress => {
				adopt(progress.data);
				showProgress(progress);
			}
		});
		if (!data.isFound) {
			show(shown, true);
			status.show(notFoundText(data), true);
			return;
		}
		adopt(data);
		show(data, true);
		status.show(resultText(data));
	} catch (error) {
		if (signal.aborted) return;
		// 画面には文だけを出すので、原因を調べられるように、スタックを console に残す
		console.error(error);
		show(shown, true);
		status.show(failureText(error), true);
	}
}

/** ID に使えない文字が入っていることを伝える。前の検索の結果で消えないように、読んでいる途中ならやめる。 */
function rejectInput(): void {
	running.abort();
	show(shown, true);
	status.show(INVALID_USER, true);
}

/** URL に ID があれば、その人を表示する。 */
function openLinkedUser(): void {
	const user = new URLSearchParams(location.hash.slice(1)).get("user");
	if (user === null || !isUserId(user)) return;
	form.fill(user);
	void search(user);
}

app.replaceChildren(form.element, status.element, results.element);
addEventListener("hashchange", openLinkedUser);
openLinkedUser();
