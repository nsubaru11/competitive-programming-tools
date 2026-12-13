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
		await ensureServer.ensureLocalRunnerReady(true);
		console.log("Local Runner is up. lr test, lr submit and lr localtest will now start immediately.");
		return 0;
	}
}
