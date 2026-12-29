import {type Command, CliUsageError} from "./Command";

/** サーバーをこのプロセスで動かす。起動スクリプトが使う内部用のコマンドなので、使い方には載せない。 */
export class DaemonCommand implements Command {
	readonly name = "daemon";
	readonly summary = "";
	readonly usage = [];

	async execute(args: string[]): Promise<number> {
		if (args.length > 1 || (args.length === 1 && args[0] !== "--auto-start")) throw new CliUsageError("Unexpected daemon argument.");
		// サーバーの処理は読み込んだ時点で java を探すので、このコマンドのときだけ読み込む。
		const {startServer} = await import("../../daemon/lifecycle");
		await startServer(args.includes("--auto-start"));
		return 0;
	}
}
