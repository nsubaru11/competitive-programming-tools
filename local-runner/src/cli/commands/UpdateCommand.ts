import fs from "node:fs";
import path from "node:path";
import {AppError, sleep} from "@cp-tools/shared";
import {PROJECT_ROOT, SETTINGS} from "../../config";
import {getRunnerStatus, postToRunner, requireOnline} from "../../runnerClient";
import {findNewerRelease, installRelease} from "../../update/update";
import * as color from "../../utils/color";
import {VERSION} from "../../version";
import {type Command, CliUsageError} from "./Command";

const MEBIBYTE = 1024 * 1024;
const SERVER_STOP_WAIT_MS = 10_000;

/** リポジトリのソースから動いているか。配布物には package.json が無い。 */
function isSourceCheckout(): boolean {
	return fs.existsSync(path.join(PROJECT_ROOT, "local-runner", "package.json"));
}

function megabytes(bytes: number): string {
	return `${(bytes / MEBIBYTE).toFixed(1)} MB`;
}

function stopFailed(cause?: unknown): AppError {
	return new AppError("environment", "The Local Runner server did not stop.", {hint: "Stop it with lr stop, and run lr update again.", cause});
}

/** サーバーが動いていれば止め、終わるまで待つ。実行ファイルを入れ替える前に呼ぶ。 */
async function stopServer(): Promise<void> {
	if (!await getRunnerStatus(1000)) return;
	console.log("Stopping the Local Runner server...");
	await postToRunner({mode: "shutdown"}, 3000).catch((error: unknown) => {
		throw stopFailed(error);
	});
	const deadline = Date.now() + SERVER_STOP_WAIT_MS;
	while (await getRunnerStatus(1000)) {
		if (Date.now() > deadline) throw stopFailed();
		await sleep(200);
	}
}

/** 配布元の新しいバージョンへ入れ替える。設定ファイルには触れない。 */
export class UpdateCommand implements Command {
	readonly name = "update";
	readonly summary = "update Local Runner to the latest release";
	readonly usage = [
		["update"],
		["update --check", "only show whether a newer release exists"],
	] as const;

	async execute(args: readonly string[]): Promise<number> {
		const [option, extra] = args;
		if (extra !== undefined || (option !== undefined && option !== "--check")) throw new CliUsageError(`Unknown argument: ${extra ?? option}`);
		await requireOnline("check GitHub for updates");
		const release = await findNewerRelease(SETTINGS.update.repository, VERSION);
		if (release === null) {
			console.log(`Local Runner ${VERSION} is the latest version.`);
			return 0;
		}
		console.log(color.colorizeWarning(`Local Runner ${release.version} is available (installed: ${VERSION}).`, "cli"));
		const majorChange = release.version.split(".")[0] !== VERSION.split(".")[0];
		console.log(majorChange ? "Major update: review the release migration notes before installing." : "No major-version migration is required.");
		if (option === "--check") {
			console.log("Run lr update to install it.");
			return 0;
		}
		if (isSourceCheckout()) {
			throw new AppError("environment", "This Local Runner runs from the source of the repository, so lr update does not replace it.", {hint: "Update the repository instead (git pull)."});
		}

		const showProgress = process.stdout.isTTY === true;
		let shownMegabytes = -1;
		await installRelease(release, {
			installRoot: PROJECT_ROOT,
			progress: (received, total) => {
				const current = Math.floor(received / MEBIBYTE);
				if (!showProgress || current === shownMegabytes) return;
				shownMegabytes = current;
				process.stdout.write(`\rDownloading: ${megabytes(received)} / ${megabytes(total)}`);
			},
			beforeInstall: async fileCount => {
				if (showProgress) process.stdout.write("\n");
				await stopServer();
				console.log(`Installing ${fileCount} files into ${PROJECT_ROOT}...`);
			},
		});
		console.log(color.colorizeSuccess(`Updated Local Runner to ${release.version}. The settings file was not changed.`, "cli"));
		return 0;
	}
}
