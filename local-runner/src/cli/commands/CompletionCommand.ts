import {SHELLS} from "../completion";
import {COMPLETION_SCRIPTS} from "../completionScripts";
import {CliUsageError, type Command} from "./Command";

/** タブ補完のスクリプトを標準出力へ出す。プロファイルから読み込んで使う。 */
export class CompletionCommand implements Command {
	readonly name = "completion";
	readonly summary = "print the shell completion script";
	readonly usage = [
		["completion powershell", "in $PROFILE: lr completion powershell | Out-String | Invoke-Expression"],
		["completion bash", "in ~/.bashrc: source <(lr completion bash)"],
	] as const;

	execute(args: readonly string[]): number {
		const [requested, extra] = args;
		const shell = SHELLS.find((name) => name === requested);
		if (shell === undefined || extra !== undefined) throw new CliUsageError(`completion needs a shell name: ${SHELLS.join(" or ")}.`);
		process.stdout.write(COMPLETION_SCRIPTS[shell]);
		return 0;
	}
}
