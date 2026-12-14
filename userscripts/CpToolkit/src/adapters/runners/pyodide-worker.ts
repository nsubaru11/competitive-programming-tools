/** 別スレッドの Pyodide へ送る指示。 */
export type PyodideRequest =
	| {readonly type: "load"; readonly baseUrl: string; readonly integrity: string; readonly setup: string}
	| {readonly type: "run"; readonly source: string; readonly input: string};

/** 別スレッドの Pyodide から届く知らせ。 */
export type PyodideResponse =
	| {readonly type: "ready"}
	/** 提出のコードを動かし始めた。打ち切りの時間はここから数える。 */
	| {readonly type: "started"}
	| {readonly type: "result"; readonly status: "OK" | "RE"; readonly exitCode: string; readonly execTime?: number; readonly output?: string; readonly error: string}
	| {readonly type: "failed"; readonly error: string};

export type PyodideWorker = {
	onmessage: ((event: {data: PyodideResponse}) => void) | null;
	onerror: ((event: {message?: string}) => void) | null;
	postMessage(message: PyodideRequest): void;
	terminate(): void;
};

// ページと別のスレッドで動かすので、無限ループでもページは固まらず、打ち切れる。
// pyodide.js は integrity を確かめてから読み込む。
const WORKER_SOURCE = `
let pyodide;
self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const response = await fetch(data.baseUrl + "pyodide.js", {integrity: data.integrity});
			importScripts(URL.createObjectURL(await response.blob()));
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
			output: pyodide.globals.get("__stdout").getvalue(),
			error: pyodide.globals.get("__stderr").getvalue(),
		});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "-1", error: error.message ?? String(error)});
	}
};
`;

export function createPyodideWorker(): PyodideWorker {
	const url = URL.createObjectURL(new Blob([WORKER_SOURCE], {type: "text/javascript"}));
	return new Worker(url) as unknown as PyodideWorker;
}
