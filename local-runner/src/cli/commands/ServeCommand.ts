import {AppError} from "@cp-tools/shared";
import {SETTINGS} from "../../config";
import * as ensureServer from "../ensureServer";
import {CliUsageError, type Command} from "./Command";

/** Local Runner サーバーだけを先に起動して ready まで待つ（先回り起動）。 */
export class ServeCommand implements Command {
	readonly name = "serve";
	readonly summary = "start the Local Runner server";
	readonly usage = [
		["serve"],
	] as const;

	async execute(args: readonly string[]): Promise<number> {
		if (args.length > 0) throw new CliUsageError("serve takes no arguments.");
		const server = await ensureServer.ensureLocalRunnerReady(true);
		if ((server.offline ?? false) !== SETTINGS.offline) {
			throw new AppError("environment", "The server is running with a different offline setting.", {
				hint: "Run lr stop, then start the server again with the desired settings.",
			});
		}
		console.log(SETTINGS.offline ? "Local Runner is up in offline mode." : "Local Runner is up. lr test, lr submit and lr localtest will now start immediately.");
		return 0;
	}
}
