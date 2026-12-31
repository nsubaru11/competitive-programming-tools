import fs from "node:fs";
import path from "node:path";
import {AppError} from "@cp-tools/shared";
import {SETTINGS_FILE, updateUserSettings} from "../../config";
import {deleteSetting, invalidHeaderName, isHeaderName, loadSettings, setSetting} from "../../settings/settings";
import {type Command, CliUsageError} from "./Command";

/** 提出物の先頭に付けるヘッダーのファイルを、言語ごとに設定する。サーバーはリクエストごとに読むので再起動はいらない。 */
export class SetHeaderCommand implements Command {
	readonly name = "setheader";
	readonly summary = "set the header files added to submissions";
	readonly usage = [
		["setheader <language> <file>", "set the default header of a language, e.g. lr setheader java header.txt"],
		["setheader <name> <file>", "set a named header, used with --header <name>"],
		["setheader [language|name]", "show the current header files"],
		["setheader <language|name> --clear", "stop using the header (the file is not deleted)"],
	] as const;

	async execute(args: string[]): Promise<number> {
		const [name, target, extra] = args;
		if (extra !== undefined) throw new CliUsageError("setheader takes two arguments.");
		const headerFiles = loadSettings(SETTINGS_FILE).headers;
		if (name === undefined) {
			const entries = Object.entries(headerFiles);
			if (entries.length === 0) console.log("No header files are set.");
			for (const [language, file] of entries) console.log(`${language}: ${file}`);
			return 0;
		}
		if (!isHeaderName(name)) throw new CliUsageError(invalidHeaderName(name));
		if (target === undefined) {
			console.log(`${name}: ${headerFiles[name] ?? "not set"}`);
			return 0;
		}
		if (target === "--clear") {
			updateUserSettings(user => deleteSetting(user, ["headers", name]));
			console.log(`${name}: not set`);
		} else {
			if (target.startsWith("-")) throw new CliUsageError(`Unknown option: ${target}`);
			const file = path.resolve(target);
			if (!fs.statSync(file, {throwIfNoEntry: false})?.isFile()) throw new AppError("input", `Header file not found: ${file}`);
			updateUserSettings(user => setSetting(user, ["headers", name], file));
			console.log(`${name}: ${file}`);
		}
		return 0;
	}
}
