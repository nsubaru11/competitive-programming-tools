import os from "node:os";
import {isPathLike} from "../settings/settingPath";
import {type CommandLanguageSettings, commandLanguageSettings, type Settings} from "../settings/settings";
import type {CommandLanguage} from "./commandEngine";
import {nativeGccSearchPath} from "./gccEnvironment";
import {kotlinCommands} from "./kotlinRuntime";
import {isExecutableFile} from "./processRunner";

const MEBIBYTE = 1024 * 1024;
const DEFAULT_STACK_MB = 1024;

/** サーバーが扱う言語。一覧の応答と、ヘッダーの既定の名前に使う。 */
export type RunnerLanguage = {
	readonly name: string;
	readonly family: string;
	/** 設定の name。言語の表記として一覧に載せる。 */
	readonly displayName: string;
	/** 実行環境の表示名。Java では JDK のバージョンと動いている場所を含む。 */
	readonly label: string;
	readonly match: readonly string[];
	/** コマンドで動かす言語の定義。常駐の JVM で動かす Java では null。 */
	readonly command: CommandLanguage | null;
};

export type ResolvedLanguages = {
	readonly languages: readonly RunnerLanguage[];
	readonly skipped: readonly SkippedLanguage[];
};

/** 処理系の場所が設定に無いか見つからず、使えない言語と理由。 */
export type SkippedLanguage = {
	readonly name: string;
	readonly reason: string;
	/** 設定に場所を書けば使えるか。 */
	readonly needsPath?: boolean;
};

/** 設定の command を実体の場所にする。使えなければ理由を返す。PATH には Windows のフォルダも入っていて遅いので、名前からは探さない。 */
function locateCommand(name: string, command: string | undefined, resolvePath: (value: string) => string): {file: string} | Omit<SkippedLanguage, "name"> {
	if (command === undefined) return {reason: `languages.${name}.command is not set`, needsPath: true};
	if (!isPathLike(command)) return {reason: `languages.${name}.command must be a path, not a name: ${command}`, needsPath: true};
	const file = resolvePath(command);
	return isExecutableFile(file) ? {file} : {reason: `${command} was not found`};
}

function toCommandLanguage(name: string, settings: CommandLanguageSettings, command: string): CommandLanguage {
	const {compile, run} = kotlinCommands(settings, command);
	let searchPath: string | undefined;
	if ((settings.family === "c" || settings.family === "cpp") && settings.compilePath !== "inherit"
		&& compile[0] === "{command}" && process.platform === "linux" && /microsoft/i.test(os.release())) {
		// cc や c++ のリンクをたどり、Clang や ccache を指定した場合は元の環境を使う。
		searchPath = nativeGccSearchPath(command);
	}
	return {
		name,
		family: settings.family,
		command,
		sourceFile: settings.sourceFile,
		compile: compile.length > 0 ? compile : null,
		...(searchPath !== undefined && {compileSearchPath: searchPath}),
		run,
		debugArgs: settings.debugArgs ?? [],
		debugFlag: settings.debugFlag ?? null,
		stackBytes: (settings.stackMb ?? DEFAULT_STACK_MB) * MEBIBYTE,
		setup: settings.setup,
		warmup: settings.warmup,
		bundle: settings.bundle && settings.bundle.length > 0 ? settings.bundle : null,
	};
}

/**
 * 設定の languages から、このサーバーで使える言語を決める。
 * 処理系の場所が設定に無い言語と、見つからない言語は、エラーにせず一覧から外す。
 */
export function resolveLanguages(
	settings: Settings,
	javaLabel: string,
	resolvePath: (value: string) => string,
	commandLanguagesSupported: boolean,
): ResolvedLanguages {
	const java = settings.languages.java;
	const languages: RunnerLanguage[] = [
		{name: "java", family: java.family, displayName: java.name, label: javaLabel, match: java.match ?? [], command: null},
	];
	const skipped: SkippedLanguage[] = [];
	for (const [name, language] of commandLanguageSettings(settings)) {
		if (!commandLanguagesSupported) {
			skipped.push({name, reason: "needs a server running on Linux or WSL"});
			continue;
		}
		const located = locateCommand(name, language.command, resolvePath);
		if ("reason" in located) {
			skipped.push({name, ...located});
			continue;
		}
		languages.push({
			name,
			family: language.family,
			displayName: language.name,
			label: language.name,
			match: language.match ?? [],
			command: toCommandLanguage(name, language, located.file),
		});
	}
	return {languages, skipped};
}
