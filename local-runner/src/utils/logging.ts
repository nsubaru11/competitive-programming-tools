import fs from "node:fs";
import {errorDetails, errorText, isLevelAtLeast, type LogHandler, Logger, type LogRecord} from "@cp-tools/shared";
import {LOG_FILE_PATH, RUNNER_CONFIG, SETTINGS} from "../config";
import {colorizeError, colorizeWarning, stripAnsi} from "./color";

// サーバーの記録。画面には設定の server.logLevel 以上を、ファイルにはすべてを出す。

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 画面。例外は文と次にすることだけを出し、スタックはファイルに任せる。 */
const screenHandler: LogHandler = {
	minLevel: SETTINGS.server.logLevel,
	write(record) {
		const line = formatLogLine(record);
		if (isLevelAtLeast(record.level, "error")) process.stderr.write(`${colorizeError(line)}\n`);
		else if (isLevelAtLeast(record.level, "warn")) process.stderr.write(`${colorizeWarning(line)}\n`);
		else process.stdout.write(`${line}\n`);
	},
};

const fileHandler: LogHandler = {
	minLevel: "debug",
	write(record) {
		const details = record.error === undefined ? "" : `\n${errorDetails(record.error)}`;
		appendLogLine(formatLogLine(record) + details);
	},
};

/** サーバーの記録の窓口。CLI の表示には使わない。 */
export const logger = new Logger([screenHandler, fileHandler]);

export function trimForLog(text: string | null | undefined, maxLen = 72): string {
	if (!text) return "";
	if (text.length <= maxLen) return text;
	return `${text.slice(0, maxLen - 3)}...`;
}

/** 実行環境のタイムゾーンによらず JST で返す。JST に夏時間はないので固定オフセットでよい。 */
function formatJstTimestamp(time: Date): string {
	return new Date(time.getTime() + JST_OFFSET_MS).toISOString().replace("T", " ").replace("Z", "");
}

function formatLogLine({level, time, message, error}: LogRecord): string {
	const reason = error === undefined ? "" : `: ${errorText(error)}`;
	return `[${formatJstTimestamp(time)}] [${level.toUpperCase()}] ${message}${reason}`;
}

function rotateLogFileIfNeeded(): void {
	if (RUNNER_CONFIG.maxLogFileSize <= 0 || !fs.existsSync(LOG_FILE_PATH)) {
		return;
	}
	const currentSize = fs.statSync(LOG_FILE_PATH).size;
	if (currentSize < RUNNER_CONFIG.maxLogFileSize) {
		return;
	}
	const backupPath = `${LOG_FILE_PATH}.1`;
	try {
		if (fs.existsSync(backupPath)) {
			fs.rmSync(backupPath, {force: true});
		}
		fs.renameSync(LOG_FILE_PATH, backupPath);
	} catch {
	}
}

function appendLogLine(line: string): void {
	try {
		fs.mkdirSync(RUNNER_CONFIG.baseDir, {recursive: true});
		rotateLogFileIfNeeded();
		fs.appendFileSync(LOG_FILE_PATH, `${stripAnsi(line)}\n`, "utf8");
	} catch {
	}
}
