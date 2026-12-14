import type {Command} from "./Command";
import {TestCommand} from "./TestCommand";
import {SubmitCommand} from "./SubmitCommand";
import {TomainCommand} from "./TomainCommand";
import {ToclipCommand} from "./ToclipCommand";
import {LocalTestCommand} from "./LocalTestCommand";
import {RunCommand} from "./RunCommand";
import {ServeCommand} from "./ServeCommand";
import {StopCommand} from "./StopCommand";
import {StatusCommand} from "./StatusCommand";
import {CacheClearCommand} from "./CacheClearCommand";
import {SetLibCommand} from "./SetLibCommand";
import {SetHeaderCommand} from "./SetHeaderCommand";
import {SetSessionCommand} from "./SetSessionCommand";
import {SettingsCommand} from "./SettingsCommand";
import {UpdateCommand} from "./UpdateCommand";
import {CrossCheck} from "./CrossCheck";
import {GenCommand} from "./GenCommand";
import {CompletionCommand} from "./CompletionCommand";
import {DaemonCommand} from "./DaemonCommand";

/**
 * 登録済みコマンド一覧。
 * 新しいコマンドを追加するときは、Command を実装したクラスを作ってこの配列に1行足すだけでよい。
 * 表示順は usage の出力順を兼ねる。
 */
const COMMAND_LIST: readonly Command[] = [
	new TestCommand(),
	new SubmitCommand(),
	new TomainCommand(),
	new ToclipCommand(),
	new LocalTestCommand(),
	new RunCommand(),
	new ServeCommand(),
	new StopCommand(),
	new StatusCommand(),
	new SetLibCommand(),
	new SetHeaderCommand(),
	new SetSessionCommand(),
	new SettingsCommand(),
	new UpdateCommand(),
	new CacheClearCommand(),
	new CrossCheck(),
	new GenCommand(),
	new CompletionCommand(),
	new DaemonCommand(),
];

/** 名前 → コマンドの索引。 */
const REGISTRY: ReadonlyMap<string, Command> = new Map(COMMAND_LIST.map((c) => [c.name, c]));

/** コマンド名から該当コマンドを引く（無ければ undefined）。 */
export function getCommand(name: string): Command | undefined {
	return REGISTRY.get(name);
}

/** 登録済みのコマンドを、ヘルプに出す順で返す。 */
export function allCommands(): readonly Command[] {
	return COMMAND_LIST;
}
