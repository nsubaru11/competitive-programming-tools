import * as shared from "@cp-tools/shared";
import type {Task} from "../types";
import {parseLocalTaskScreenName} from "./taskScreenName";

export function parseTask(taskScreenName: string): Task {
	const task = parseLocalTaskScreenName(taskScreenName);
	if (!task) {
		throw new shared.AppError("input", `Invalid taskScreenName: ${taskScreenName} (use the last part of the task URL, e.g. abc448_d).`);
	}
	return createTask(task.contestId, task.taskId);
}

/** コンテストIDと問題IDが異なる別名コンテスト向けに、両者を明示して Task を作る。 */
export function createTask(contestId: string, taskScreenName: string): Task {
	if (!/^[A-Za-z0-9_-]+$/.test(contestId) || !/^[A-Za-z0-9_]+$/.test(taskScreenName)) {
		throw new shared.AppError("input", `Invalid AtCoder task: contest "${contestId}", task "${taskScreenName}".`, {hint: "Write the task before the source file (e.g. abc448_d D.java)."});
	}
	const task = {contestId, taskId: taskScreenName};
	return {
		contestId: task.contestId,
		taskScreenName: task.taskId,
		taskUrl: shared.buildAtCoderTaskUrl(task),
		submitUrl: shared.buildAtCoderSubmitUrl(task),
		submitPostUrl: shared.buildAtCoderSubmitPostUrl(task.contestId),
	};
}
