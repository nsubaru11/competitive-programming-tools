import type {Feature} from "@application/feature/definition";
import {averageResult} from "@features/average-result/index";
import {clarNotifier} from "@features/clar-notifier/index";
import {contestCalendar} from "@features/contest-calendar/index";
import {easyTest} from "@features/easy-test/index";
import {editorialDropdown} from "@features/editorial-dropdown/index";
import {editorialList} from "@features/editorial-list/index";
import {efficientLayout} from "@features/efficient-layout/index";
import {firstTaskButton} from "@features/first-task-button/index";
import {hoverMenu} from "@features/hover-menu/index";
import {keyboardShortcuts} from "@features/keyboard-shortcuts/index";
import {languageButtons} from "@features/language-buttons/index";
import {latestContests} from "@features/latest-contests/index";
import {localRunner} from "@features/local-runner/index";
import {paizaLanguage} from "@features/paiza-language/index";
import {ratingGraph} from "@features/rating-graph/index";
import {notificationDesign} from "@features/result-notifier/design";
import {resultNotifier} from "@features/result-notifier/index";
import {sampleCopy} from "@features/sample-copy/index";
import {sourceComments} from "@features/source-comments/index";
import {standingsLap} from "@features/standings-lap/index";
import {statementCopy} from "@features/statement-copy/index";
import {statementHighlight} from "@features/statement-highlight/index";
import {stringCopy} from "@features/string-copy/index";
import {submissionHelper} from "@features/submission-helper/index";
import {submissionQuery} from "@features/submission-query/index";
import {submissionShortcuts} from "@features/submission-shortcuts/index";
import {submissionTimer} from "@features/submission-timer/index";
import {taskDropdown} from "@features/task-dropdown/index";
import {taskStatus} from "@features/task-status/index";
import {taskTitle} from "@features/task-title/index";
import {tessokuDifficulty} from "@features/tessoku-difficulty/index";
import {topLinks} from "@features/top-links/index";
import {variableHover} from "@features/variable-hover/index";
import {virtualTimer} from "@features/virtual-timer/index";
import {wideLayout} from "@features/wide-layout/index";

/** 設定画面にはこの順に表示する。README の機能一覧と同じ順にする。 */
export const features: readonly Feature[] = [
	wideLayout,
	hoverMenu,
	efficientLayout,
	statementHighlight,
	variableHover,
	statementCopy,
	stringCopy,
	sampleCopy,
	resultNotifier,
	notificationDesign,
	languageButtons,
	sourceComments,
	submissionShortcuts,
	submissionQuery,
	averageResult,
	submissionTimer,
	taskDropdown,
	taskStatus,
	editorialList,
	editorialDropdown,
	tessokuDifficulty,
	virtualTimer,
	firstTaskButton,
	taskTitle,
	standingsLap,
	clarNotifier,
	contestCalendar,
	topLinks,
	latestContests,
	ratingGraph,
	easyTest,
	keyboardShortcuts,
	submissionHelper,
	paizaLanguage,
	// ほかの機能の付属なので、最後に並べる
	localRunner,
];
