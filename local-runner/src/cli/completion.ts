import type {Command} from "./commands/Command";
import {isGlobalFlag} from "./globalOptions";
import {commandOptions, GLOBAL_OPTIONS, type OptionHelp} from "./help";

/** タブ補完の候補。何も返さないときは、シェルがファイル名を補完する。 */

export type Candidate = {readonly value: string; readonly description?: string};

/** 設定やキャッシュから読む候補。 */
export type CompletionSources = {
	languages(): readonly string[];
	headers(): readonly string[];
	cachedTasks(): readonly string[];
};

export const SHELLS = ["powershell", "bash"] as const;

/** ファイル名などの引数を取らないので、何も打たなくてもオプションを候補にするコマンド。 */
const OPTION_ONLY = ["cacheclear", "update"];

function plain(values: readonly string[]): Candidate[] {
	return values.map(value => ({value}));
}

/** "-f, --force" のような表記を、オプションの名前ごとの候補にする。 */
function optionCandidates(options: readonly OptionHelp[]): Candidate[] {
	return options.flatMap(([flags, description]) => flags.split(", ").map(flag => ({value: flag.split(/[ [<]/)[0]!, description})));
}

/** 値を取るオプションの、値の候補。値を取らないか、候補を出せないものは null。 */
function optionValues(flag: string, command: Command, sources: CompletionSources): readonly string[] | null {
	if (!optionCandidates(commandOptions(command.name)).some(({value}) => value === flag)) return null;
	switch (flag) {
		case "--lang":
		case "--expected-lang":
			return sources.languages();
		case "--header":
			return sources.headers();
		case "-t":
		case "--task":
			return sources.cachedTasks();
		default:
			return null;
	}
}

function candidatesFor(args: readonly string[], current: string, commands: readonly Command[], sources: CompletionSources): Candidate[] {
	const [name, ...rest] = args;
	const names: Candidate[] = [
		...commands.filter(command => command.usage.length > 0).map(command => ({value: command.name, description: command.summary})),
		{value: "help", description: "show help for a command"},
		{value: "version", description: "show the version"},
	];
	if (name === undefined) return current.startsWith("-") ? optionCandidates([...GLOBAL_OPTIONS, ["-v, --version", "show the version"]]) : names;
	if (name === "help") return rest.length === 0 ? names : [];
	const command = commands.find(candidate => candidate.name === name);
	if (!command) return [];

	const assigned = /^(--[a-z-]+)=/.exec(current);
	if (assigned) return plain((optionValues(assigned[1]!, command, sources) ?? []).map(value => `${assigned[1]}=${value}`));
	const previous = rest.at(-1);
	const values = previous === undefined ? null : optionValues(previous, command, sources);
	if (values) return plain(values);

	if (current.startsWith("-")) return optionCandidates([...commandOptions(name), ...GLOBAL_OPTIONS]);
	if (OPTION_ONLY.includes(name)) return optionCandidates(commandOptions(name));
	if (rest.length > 0) return [];
	if (name === "completion") return plain(SHELLS);
	if (name === "setheader") return plain([...new Set([...sources.languages(), ...sources.headers()])]);
	return [];
}

/**
 * words はコマンド名の後ろから打ちかけの語の手前まで、current は打ちかけの語。
 * bash は --lang=py を "--lang"、"="、"py" に分けるので、"=" は読み飛ばす。
 */
export function complete(words: readonly string[], current: string, commands: readonly Command[], sources: CompletionSources): Candidate[] {
	const typed = current === "=" ? "" : current;
	const args = words.filter(word => word !== "=" && !isGlobalFlag(word));
	if (args.includes("--")) return [];
	return candidatesFor(args, typed, commands, sources).filter(({value}) => value.startsWith(typed));
}
