/** 別スレッドで TypeScript を JavaScript に変換するコード。型は検査せず、文法の誤りだけを CE にする。 */
export const TYPESCRIPT_WORKER_SOURCE = /* language=JavaScript format=false */ String.raw`
self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const response = await fetch(data.url, {integrity: data.integrity});
			const url = URL.createObjectURL(await response.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		const {outputText, diagnostics = []} = ts.transpileModule(data.source, {
			compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
			fileName: "Main.ts",
			reportDiagnostics: true,
		});
		const errors = diagnostics.map(({file, start, messageText}) => {
			const line = file ? "Main.ts(" + (file.getLineAndCharacterOfPosition(start).line + 1) + "): " : "";
			return line + ts.flattenDiagnosticMessageText(messageText, "\n");
		});
		self.postMessage(errors.length
			? {type: "result", status: "CE", exitCode: "1", error: errors.join("\n")}
			: {type: "result", status: "OK", exitCode: "0", output: outputText, error: ""});
	} catch (error) {
		self.postMessage({type: "result", status: "CE", exitCode: "1", error: String(error)});
	}
};
`;
