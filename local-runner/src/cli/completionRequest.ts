import {SETTINGS} from "../config";
import {allCommands} from "./commands/registry";
import {complete, type CompletionSources} from "./completion";
import {languageNames} from "./language";
import {listCachedTasks} from "./sampleCache";

/** 補完のスクリプトが呼ぶ、内部用の名前。 */
export const COMPLETE_REQUEST = "__complete";

const SOURCES: CompletionSources = {
	languages: () => languageNames(SETTINGS),
	headers: () => Object.keys(SETTINGS.headers),
	cachedTasks: listCachedTasks,
};

/** `--current=<打ちかけの語> <手前の語...>` を受け取り、1行に1候補を「値、タブ、説明」で出す。 */
export function printCompletions(args: readonly string[]): void {
	const [currentArg = "", ...words] = args;
	const current = currentArg.replace(/^--current=/, "");
	for (const {value, description} of complete(words, current, allCommands(), SOURCES)) {
		console.log(description === undefined ? value : `${value}\t${description}`);
	}
}
