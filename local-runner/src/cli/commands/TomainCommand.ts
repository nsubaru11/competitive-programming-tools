import fs from "node:fs";
import path from "node:path";
import {AppError} from "@cp-tools/shared";
import {CliUsageError, type Command} from "./Command";
import * as options from "./options";
import * as source from "./source";

/** ソースを提出用に変換し、Main.java など言語ごとの名前（または指定パス）に書き出す。DEBUG は無効（本番想定）。 */
export class TomainCommand implements Command {
	readonly name = "tomain";
	readonly summary = "write the source to submit to a file";
	readonly usage = [
		["tomain [options] <sourceFile> [outFile]"],
	] as const;

	async execute(args: readonly string[]): Promise<number> {
		let force = false;
		const {positionals, lang, header} = options.parseSourceArgs(args, 2, arg => {
			if (arg !== "-f" && arg !== "--force") return false;
			force = true;
			return true;
		});
		const [sourceFilePath, outFilePath] = positionals;
		if (!sourceFilePath) throw new CliUsageError();

		const {resolvedSourcePath, transformed, language} = await source.transformSource(sourceFilePath, {header, lang});
		const outPath = outFilePath
			? path.resolve(outFilePath)
			: path.join(path.dirname(resolvedSourcePath), language.runtimeFileName);

		const exists = fs.existsSync(outPath);
		// 大文字と小文字だけが違う名前やシンボリックリンクでも、同じファイルなら元の解答を失う
		if (exists && fs.realpathSync.native(outPath) === fs.realpathSync.native(resolvedSourcePath)) {
			throw new AppError("input", `Output is the source file itself: ${outPath}`, {hint: "Write another file name: lr tomain <sourceFile> <outFile>"});
		}
		if (exists && !force) {
			throw new AppError("input", `Output already exists: ${outPath}`, {hint: "Use -f/--force to overwrite it."});
		}

		fs.mkdirSync(path.dirname(outPath), {recursive: true});
		fs.writeFileSync(outPath, transformed, "utf8");
		console.log(`Converted: ${resolvedSourcePath} -> ${outPath}`);
		return 0;
	}
}
