import type {Command} from "./commands/Command";

/** ヘルプと、打ち間違いの案内の文章。出力先は呼び出し側が選ぶ。 */

export const CLI_NAME = "lr";

export type OptionHelp = readonly [flags: string, description: string];

type Option = {
	readonly flags: string;
	readonly description: string;
	readonly commands: readonly string[];
};

const SOURCE_COMMANDS = ["test", "submit", "run", "localtest", "crosscheck", "tomain", "toclip"];
const DIFF_COMMANDS = ["test", "submit", "localtest", "crosscheck"];

const OPTIONS: readonly Option[] = [
	{flags: "-f, --force", description: "submit even if a sample is not AC", commands: ["submit"]},
	{flags: "-f, --force", description: "overwrite outFile", commands: ["tomain"]},
	{flags: "-d, --debug[=true|false]", description: "turn DEBUG on or off (default: on)", commands: ["test", "run", "localtest"]},
	{flags: "--lang <name>", description: "choose the language by its name in the settings (default: by the file extension)", commands: SOURCE_COMMANDS},
	{flags: "--expected-lang <name>", description: "language of expectedSourceFile", commands: ["crosscheck"]},
	{flags: "--header <name>", description: "use a header set with lr setheader (default: the header of the language)", commands: SOURCE_COMMANDS},
	{flags: "--no-header", description: "do not add the header", commands: SOURCE_COMMANDS},
	{flags: "--full", description: "show the whole WA diff", commands: DIFF_COMMANDS},
	{flags: "--wa-only", description: "show only mismatched lines", commands: DIFF_COMMANDS},
	{flags: "--max-lines <n>", description: "lines of the WA diff to show (default: 20)", commands: DIFF_COMMANDS},
	{flags: "--time-limit <ms>", description: "time limit for the warning colors (default: 2000; the run is not stopped)", commands: ["run", "localtest", "crosscheck"]},
	{flags: "--random", description: "compare on inputs generated from gen.json", commands: ["crosscheck"]},
	{flags: "--gen <file>", description: "generator: a gen.json, or a program that prints an input for the seed on stdin", commands: ["crosscheck"]},
	{flags: "--count <n>", description: "number of generated inputs (default: 100)", commands: ["crosscheck"]},
	{flags: "--seed <n>", description: "first seed (default: 1)", commands: ["crosscheck"]},
	{flags: "--no-shrink", description: "do not make the failing input smaller", commands: ["crosscheck"]},
	{flags: "-f, --force", description: "make gen.json again", commands: ["gen"]},
	{flags: "-a, --all", description: "delete all cached samples", commands: ["cacheclear"]},
	{flags: "-t, --task <taskScreenName>", description: "delete the cache of one task", commands: ["cacheclear"]},
	{flags: "--clear", description: "remove the setting", commands: ["setlib", "setheader"]},
	{flags: "--check", description: "only show whether a newer release exists", commands: ["update"]},
];

export const GLOBAL_OPTIONS: readonly OptionHelp[] = [
	["-h, --help", "show help"],
	["--no-color", "do not color the output"],
	["--verbose", "show requests and error details on stderr"],
	["--offline", "block external requests by Local Runner for this command and any server it starts"],
];

/** そのコマンドだけが持つオプション。 */
export function commandOptions(name: string): OptionHelp[] {
	return OPTIONS.filter(option => option.commands.includes(name)).map(option => [option.flags, option.description] as const);
}

/** 2列にそろえた行にする。 */
function columns(rows: ReadonlyArray<readonly [string, string]>): string[] {
	const width = Math.max(...rows.map(([left]) => left.length));
	return rows.map(([left, right]) => right === "" ? `  ${left}` : `  ${left.padEnd(width)}   ${right}`);
}

/** ヘルプに載せるコマンド。書き方を持たないもの（daemon）は内部用。 */
function visible(commands: readonly Command[]): Command[] {
	return commands.filter(command => command.usage.length > 0);
}

/** コマンドの一覧と、共通のオプションのヘルプ。内部用のコマンドは載せない。 */
export function globalHelp(commands: readonly Command[]): string {
	return [
		"Run, test and submit competitive programming solutions.",
		"",
		"Usage:",
		`  ${CLI_NAME} <command> [options]`,
		"",
		"Commands:",
		...columns([
			...visible(commands).map(command => [command.name, command.summary] as const),
			["help", "show help for a command"],
			["version", "show the version"],
		]),
		"",
		"Options:",
		...columns([...GLOBAL_OPTIONS, ["-v, --version", "show the version"]]),
		"",
		"Examples:",
		`  ${CLI_NAME} test abc448_d D.java`,
		`  ${CLI_NAME} submit abc448_d D.java`,
		`  ${CLI_NAME} serve`,
		"",
		`Run '${CLI_NAME} <command> --help' for the options of a command.`,
	].join("\n");
}

export function commandHelp(command: Command): string {
	const options = commandOptions(command.name);
	const separator: ReadonlyArray<readonly [string, string]> = SOURCE_COMMANDS.includes(command.name)
		? [["--", "treat the following arguments as file names"]] : [];
	return [
		`${command.summary.charAt(0).toUpperCase()}${command.summary.slice(1)}.`,
		"",
		"Usage:",
		...columns(command.usage.map(([synopsis, description]) => [`${CLI_NAME} ${synopsis}`, description ?? ""] as const)),
		"",
		"Options:",
		...columns([...options, ...separator, ...GLOBAL_OPTIONS]),
	].join("\n");
}

/** 2つの文字列の編集距離。 */
function distance(a: string, b: string): number {
	let previous = Array.from({length: b.length + 1}, (_, index) => index);
	for (let i = 1; i <= a.length; i++) {
		const current = [i];
		for (let j = 1; j <= b.length; j++) {
			current.push(Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
		}
		previous = current;
	}
	return previous[b.length]!;
}

/** 無いコマンドの案内。gh と同じ形で、名前が近いものか、書き出しが同じものを挙げる。 */
export function unknownCommand(name: string, commands: readonly Command[]): string {
	const help = `Run '${CLI_NAME} --help' for usage.`;
	if (name.startsWith("-")) return [`unknown flag: ${name}`, "", help].join("\n");
	const names = [...visible(commands).map(command => command.name), "help", "version"];
	const typed = name.toLowerCase();
	const similar = names.filter(candidate => distance(typed, candidate) <= 2 || (typed !== "" && candidate.startsWith(typed)));
	const suggestion = similar.length > 0 ? ["Did you mean this?", ...similar.map(candidate => `\t${candidate}`), ""] : [];
	return [`unknown command "${name}" for "${CLI_NAME}"`, "", ...suggestion, help].join("\n");
}
