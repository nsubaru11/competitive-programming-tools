/** 別スレッドで Pyodide を動かすコード。pyodide.js は integrity を確かめてから読み込む。 */
export const PYODIDE_WORKER_SOURCE = /* language=JavaScript format=false */ `
let pyodide;
self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const response = await fetch(data.baseUrl + "pyodide.js", {integrity: data.integrity});
			const url = URL.createObjectURL(await response.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			pyodide = await self.loadPyodide({indexURL: data.baseUrl});
			await pyodide.runPythonAsync(data.setup);
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		pyodide.globals.set("__stdin", data.input);
		pyodide.globals.set("__source", data.source);
		await pyodide.loadPackagesFromImports(data.source);
		self.postMessage({type: "started"});
		const startedAt = Date.now();
		pyodide.runPython("__run(__source)");
		const execTime = Date.now() - startedAt;
		const code = pyodide.globals.get("__code");
		self.postMessage({
			type: "result",
			status: typeof code === "number" && code !== 0 ? "RE" : "OK",
			exitCode: String(code ?? 0),
			execTime,
			output: pyodide.globals.get("__output"),
			error: pyodide.globals.get("__error"),
		});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "-1", error: error.message ?? String(error)});
	}
};
`;
