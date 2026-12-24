import path from "node:path";
import {AppError} from "@cp-tools/shared";
import type {Task} from "../types";
import {createTask} from "./task";
import {resolveContestId, resolveTaskScreenName, taskIndexFromSourceArg} from "./taskScreenName";

// 通常は問題IDの接頭辞にもなるコンテスト名（例：ABC463, typical90）。
const CONVENTIONAL_CONTEST_DIR_PATTERN = /^[A-Za-z]+\d+$/;
// AtCoder のコンテストURLに使えるフォルダ名。`src` の親に限って採用し、範囲フォルダ等は弾く。
const CONTEST_SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

/** startDir から上へたどり、コンテストのフォルダを返す。原則として `src` の親とする。無ければ null。 */
function findContestDir(startDir: string): string | null {
	for (let dir = path.resolve(startDir); ;) {
		const name = path.basename(dir);
		const parent = path.dirname(dir);
		if (name.toLowerCase() === "src" && CONTEST_SLUG_PATTERN.test(path.basename(parent))) return parent;
		// 従来どおり、コンテスト直下で実行した場合も ABC463 等は認識する。
		if (CONVENTIONAL_CONTEST_DIR_PATTERN.test(name)) return dir;
		if (parent === dir) return null;
		dir = parent;
	}
}

/** folder が dir か、その中のフォルダか。 */
function contains(dir: string, folder: string): boolean {
	const relative = path.relative(dir, folder);
	return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== "..";
}

/**
 * ソースのフォルダからコンテスト ID を決める。ソースの側で見つからなければ、今のフォルダから決める。
 * ソースの側で見つけたフォルダの中に、今のフォルダのコンテストがあるときも、今のフォルダから決める。
 * コンテストの外のファイルで、user1 のような上のフォルダをコンテストとみなさないため。
 */
export function detectContestId(sourceDir: string, cwd = sourceDir): string {
	const fromSource = findContestDir(sourceDir);
	const fromCwd = findContestDir(cwd);
	const contestDir = fromSource === null || (fromCwd !== null && contains(fromSource, fromCwd)) ? fromCwd : fromSource;
	if (contestDir !== null) return resolveContestId(path.basename(contestDir));
	throw new AppError("input", `Could not find the contest name from the folder: ${path.resolve(sourceDir)}`, {
		hint: "Run the command in a contest folder (e.g. ABC448 or ABC448/src/java), or write the task before the source file (e.g. abc448_d D.java).",
	});
}

/** 旧コンテスト・同時開催・別名コンテストの問題IDを復元する。 */
export function resolveShortTask(contestId: string, taskLetter: string): Task {
	contestId = resolveContestId(contestId);
	return createTask(contestId, resolveTaskScreenName(contestId, taskLetter));
}

/** フォルダから開催回、ファイル名から問題記号を決める。 */
export function inferTask(sourceArg: string): Task {
	const contestId = detectContestId(path.dirname(path.resolve(sourceArg)), process.cwd());
	return resolveShortTask(contestId, taskIndexFromSourceArg(sourceArg));
}
