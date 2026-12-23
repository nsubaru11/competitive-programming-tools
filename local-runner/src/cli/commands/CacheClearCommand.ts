import * as sampleCache from "../sampleCache";
import {type Command, CliUsageError} from "./Command";

/**
 * サンプルキャッシュを削除する。独自フラグ（-a / -t）を自前で解釈する。
 *   cacheclear -a                  … 全削除
 *   cacheclear -t <taskScreenName> … 指定タスクのみ削除
 */
export class CacheClearCommand implements Command {
	readonly name = "cacheclear";
	readonly summary = "delete cached samples";
	readonly usage = [
		["cacheclear --all", "delete all cached samples"],
		["cacheclear --task <taskScreenName>", "delete the cache of one task, e.g. abc456_a"],
	] as const;

	execute(args: readonly string[]): number {
		const [flag, value, extra] = args.flatMap(arg => arg.startsWith("--task=") ? ["--task", arg.slice("--task=".length)] : [arg]);
		if ((flag === "-a" || flag === "--all") && value === undefined) {
			const removed = sampleCache.clearSampleCache();
			console.log(`Deleted all cached samples (${removed}).`);
			return 0;
		}
		if ((flag === "-t" || flag === "--task") && value && extra === undefined) {
			const removed = sampleCache.clearSampleCacheForTask(value);
			console.log(removed ? `Deleted the cached samples: ${value}` : `No cached samples found: ${value}`);
			return 0;
		}
		if ((flag === "-t" || flag === "--task") && !value) throw new CliUsageError(`${flag} needs a task name (e.g. ${flag} abc456_a).`);
		throw new CliUsageError(flag === undefined ? "" : `Unknown argument: ${args.join(" ")}`);
	}
}
