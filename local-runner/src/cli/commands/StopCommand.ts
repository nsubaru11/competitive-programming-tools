import {postToRunner} from "../../runnerClient";
import {CliUsageError, type Command} from "./Command";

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
			const res = await postToRunner({mode: "shutdown"}, 3000);
			if (res.ok) {
				console.log("Local Runner stopped.");
				return 0;
			}
			console.error(`Could not stop Local Runner (status=${res.status}).`);
			return 1;
		} catch {
			console.log("Local Runner is not running.");
			return 0;
		}
	}
}
