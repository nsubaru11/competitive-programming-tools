import {AppError, errorMessage} from "@cp-tools/shared";
import {CLI_CONFIG} from "../../config";
import {postToRunner} from "../../runnerClient";
import {CliUsageError, type Command} from "./Command";

const STOP_TIMEOUT_MS = 3000;

/** Local Runner サーバーを停止する（mode:shutdown を投げて graceful 終了させる）。 */
export class StopCommand implements Command {
	readonly name = "stop";
	readonly summary = "stop the Local Runner server";
	readonly usage = [
		["stop"],
	] as const;

	async execute(args: readonly string[]): Promise<number> {
		if (args.length > 0) throw new CliUsageError("stop takes no arguments.");
		try {
			const res = await postToRunner({mode: "shutdown"}, STOP_TIMEOUT_MS);
			if (res.ok) {
				console.log("Local Runner stopped.");
				return 0;
			}
			throw new AppError("environment", `The server at ${CLI_CONFIG.defaultLocalRunnerUrl} did not accept the request (status ${res.status}).`, {
				hint: 'Another program may be using the port ("server.port").',
			});
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ECONNREFUSED") {
				console.log("Local Runner is not running.");
				return 0;
			}
			if (error instanceof Error && error.name === "TimeoutError") {
				throw new AppError("environment", `Local Runner did not respond within ${STOP_TIMEOUT_MS / 1000}s.`, {
					hint: "Run lr stop again, or end its process.",
					cause: error,
				});
			}
			if (error instanceof AppError) throw error;
			throw new AppError("environment", `Could not stop Local Runner: ${errorMessage(error)}`, {hint: "Check it with lr status.", cause: error});
		}
	}
}
