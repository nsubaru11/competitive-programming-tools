import {pathToFileURL} from "node:url";
import {SETTINGS} from "../config";
import {migrateFromEarlierVersions} from "../migration";
import {removeStaleFile} from "../update/installer";
import {VERSION} from "../version";
import {type Command, CliUsageError} from "./commands/Command";
import * as registry from "./commands/registry";
import {COMPLETE_REQUEST, printCompletions} from "./completionRequest";
import {extractGlobalFlags, hasHelpFlag, joinOptionValues} from "./globalOptions";
import {CLI_NAME, commandHelp, globalHelp, unknownCommand} from "./help";
import {enableVerbose} from "./logger";
import {printError, printWarning} from "./messages";

/** ヘルプ、バージョン、無いコマンドの指定はここで処理して終了コードを返す。実行するコマンドがあれば、それを返す。 */
function resolveCommand(name: string | undefined, rest: readonly string[]): Command | number {
	if (name === undefined || name === "-h" || name === "--help" || (name === "help" && (rest[0] === undefined || rest[0] === "help" || rest[0] === "version" || hasHelpFlag(rest)))) {
		console.log(globalHelp(registry.allCommands()));
		return 0;
	}
	if (name === "-v" || name === "--version" || name === "version") {
		console.log(`${CLI_NAME} version ${VERSION}`);
		return 0;
	}
	const target = name === "help" ? rest[0]! : name;
	const command = registry.getCommand(target);
	if (!command) {
		console.error(unknownCommand(target, registry.allCommands()));
		return 1;
	}
	if (name === "help" || hasHelpFlag(rest)) {
		console.log(commandHelp(command));
		return 0;
	}
	return command;
}

/**
 * エントリポイント。
 * コマンド名でレジストリを引き、見つかったコマンドの execute() に残り引数を渡すだけ。
 * 引数の検証・実行は各コマンドクラスの内部に閉じている。
 */
export async function main(rawArgs = process.argv.slice(2)): Promise<number> {
	// 補完の問い合わせは打ちかけの引数を含むので、ほかの解釈も後始末もしないで答える。
	if (rawArgs[0] === COMPLETE_REQUEST) {
		printCompletions(rawArgs.slice(1));
		return 0;
	}

	const {args, noColor, verbose, offline} = extractGlobalFlags(rawArgs);
	if (noColor) process.env.NO_COLOR = "1";
	if (verbose) enableVerbose();
	const [name, ...rest] = args;
	const command = resolveCommand(name, rest);
	if (typeof command === "number") return command;

	// update が入れ替えた実行ファイルの古いものは、動いている間は消せないので、次の起動で消す。
	removeStaleFile(process.execPath);

	// daemon はサーバーが行って記録に残すので、ここでは行わない。
	if (command.name !== "daemon") {
		migrateFromEarlierVersions({warn: printWarning, info: message => console.error(message)});
	}

	// この呼び出しと、そこから起動するサーバーにだけ適用する。設定ファイルには書かない。
	const configuredOffline = SETTINGS.offline;
	SETTINGS.offline ||= offline;
	try {
		return await command.execute(joinOptionValues(rest));
	} catch (error) {
		if (error instanceof CliUsageError) {
			if (error.message) console.error(`${error.message}\n`);
			console.error(commandHelp(command));
			return 1;
		}
		printError(error);
		return 1;
	} finally {
		SETTINGS.offline = configuredOffline;
	}
}

const isDirectRun = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;
const isBunEntry = Boolean(import.meta.main);

if (isDirectRun || isBunEntry) process.exit(await main());
