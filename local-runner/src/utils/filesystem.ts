import fs from "node:fs";

export function ensureDirectory(targetDir: string): void {
	fs.mkdirSync(targetDir, {recursive: true});
}

export function removeDirectory(targetDir: string): void {
	try {
		fs.rmSync(targetDir, {recursive: true, force: true});
	} catch {
	}
}
