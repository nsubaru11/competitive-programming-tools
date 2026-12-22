/**
 * 別スレッドで JavaScript を Node.js の提出に近い形で動かすコード。
 * 標準入力を読む `fs`、`readline`、`process.stdin` と、`console.log` の出力を代わりに用意する。
 */
export const JAVASCRIPT_WORKER_SOURCE = /* language=JavaScript format=false */ String.raw`
const realSetTimeout = self.setTimeout.bind(self);
const realClearTimeout = self.clearTimeout.bind(self);
const channel = new MessageChannel();
let wake = null;
/** ほかの処理に順番を譲る。setTimeout は連続すると遅くなるので使わない */
const tick = () => new Promise(resolve => { wake = resolve; channel.port2.postMessage(0); });

class Exit {}

/** Node.js の console.log に近い書き方で値を文字にする */
function inspect(value, depth, seen) {
	if (typeof value === "string") return depth ? "'" + value.replace(/'/g, "\\'") + "'" : value;
	if (typeof value === "bigint") return value + "n";
	if (Object.is(value, -0)) return "-0";
	if (typeof value === "function") return "[Function: " + (value.name || "(anonymous)") + "]";
	if (typeof value !== "object" || value === null) return String(value);
	if (value instanceof Error) return value.stack || String(value);
	if (seen.has(value)) return "[Circular *1]";
	if (depth > 2) return Array.isArray(value) ? "[Array]" : "[Object]";
	seen.add(value);
	const item = child => inspect(child, depth + 1, seen);
	const wrap = (open, items, close) => items.length ? open + " " + items.join(", ") + " " + close : open + close;
	let text;
	if (Array.isArray(value)) text = wrap("[", value.map(item), "]");
	else if (ArrayBuffer.isView(value)) text = value.constructor.name + "(" + value.length + ") " + wrap("[", Array.from(value, item), "]");
	else if (value instanceof Set) text = "Set(" + value.size + ") " + wrap("{", Array.from(value, item), "}");
	else if (value instanceof Map) text = "Map(" + value.size + ") " + wrap("{", Array.from(value, ([key, child]) => item(key) + " => " + item(child)), "}");
	else text = wrap("{", Object.keys(value).map(key => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : "'" + key + "'") + ": " + item(value[key])), "}");
	seen.delete(value);
	return text;
}

function format(args) {
	let rest = args;
	if (typeof args[0] === "string" && args[0].includes("%") && args.length > 1) {
		let index = 1;
		const head = args[0].replace(/%([sdifoOj%])/g, (match, type) => {
			if (type === "%") return "%";
			if (index >= args.length) return match;
			const value = args[index++];
			if (type === "s") return typeof value === "string" ? value : inspect(value, 1, new Set());
			if (type === "d" || type === "i") return typeof value === "bigint" ? value + "n" : String(type === "i" ? Math.trunc(Number(value)) : Number(value));
			if (type === "f") return String(Number(value));
			return inspect(value, 1, new Set());
		});
		rest = [head, ...args.slice(index)];
	}
	return rest.map(value => inspect(value, 0, new Set())).join(" ");
}

function emitter(call) {
	const map = {};
	return {
		on(event, listener) { (map[event] ??= []).push(listener); return this; },
		once(event, listener) {
			const wrapped = (...args) => { map[event] = map[event].filter(item => item !== wrapped); listener(...args); };
			return this.on(event, wrapped);
		},
		emit(event, ...args) { for (const listener of [...(map[event] ?? [])]) call(listener, ...args); },
		has(event) { return (map[event]?.length ?? 0) > 0; },
	};
}

async function execute(source, input) {
	let out = "";
	let err = "";
	let exited = false;
	let failure = null;
	const timers = new Set();
	const interfaces = [];
	const fail = error => {
		if (!(error instanceof Exit)) failure ??= {error};
		exited = true;
	};
	const call = (listener, ...args) => {
		if (exited) return;
		try {
			listener(...args);
		} catch (error) {
			fail(error);
		}
	};
	self.onunhandledrejection = event => {
		event.preventDefault();
		fail(event.reason);
	};

	const write = text => { out += text; return true; };
	const output = (chunk, encoding, done) => {
		write(typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk));
		if (typeof encoding === "function") encoding();
		else done?.();
		return true;
	};
	const stdin = emitter(call);
	let consumed = false;
	let delivered = false;
	Object.assign(stdin, {
		fd: 0, isTTY: false,
		setEncoding() { return this; }, resume() { return this; }, pause() { return this; },
		read() {
			if (consumed || !input) return null;
			consumed = true;
			return input;
		},
		async *[Symbol.asyncIterator]() {
			delivered = true;
			if (input) yield input;
		},
	});

	const process = {
		stdin,
		stdout: {write: output, on() { return this; }, once() { return this; }},
		stderr: {write(chunk) { err += chunk; return true; }, on() { return this; }},
		argv: ["node", "Main.js"],
		env: {},
		exitCode: undefined,
		exit(code) { if (code !== undefined) process.exitCode = code; exited = true; throw new Exit(); },
		on() { return process; },
		once() { return process; },
		nextTick(listener, ...args) { queueMicrotask(() => call(listener, ...args)); },
		hrtime: {bigint: () => BigInt(Math.round(performance.now() * 1e6))},
		memoryUsage: () => ({rss: 0, heapUsed: 0, heapTotal: 0, external: 0}),
	};

	const lines = () => {
		const list = input.split("\n").map(line => line.replace(/\r$/, ""));
		if (list.at(-1) === "") list.pop();
		return list;
	};
	const readline = {
		createInterface() {
			const rl = Object.assign(emitter(call), {
				lines: lines(), questions: [], iterating: false, closed: false,
				question(prompt, options, listener) {
					write(prompt);
					rl.questions.push(listener ?? options);
				},
				close() {
					if (rl.closed) return;
					rl.closed = true;
					rl.emit("close");
				},
				setPrompt() {}, prompt() {}, resume() { return rl; }, pause() { return rl; },
				async *[Symbol.asyncIterator]() {
					rl.iterating = true;
					while (rl.lines.length) yield rl.lines.shift();
					rl.iterating = false;
					rl.close();
				},
			});
			interfaces.push(rl);
			return rl;
		},
	};

	const missing = path => Object.assign(new Error("ENOENT: no such file or directory, open '" + path + "'"), {code: "ENOENT"});
	const fs = {
		readFileSync(path) {
			if (path === 0 || path === "/dev/stdin") return input;
			throw missing(path);
		},
		writeFileSync(path, data) {
			if (path !== 1 && path !== "/dev/stdout") throw missing(path);
			write(data);
		},
		writeSync(fd, data) {
			if (fd === 2) err += data;
			else write(data);
			return data.length;
		},
	};
	const util = {format: (...args) => format(args), inspect: value => inspect(value, 1, new Set())};
	const modules = {fs, readline, util, process};
	const require = name => {
		const key = String(name).replace(/^node:/, "");
		if (Object.hasOwn(modules, key)) return modules[key];
		throw Object.assign(new Error("Cannot find module '" + name + "'"), {code: "MODULE_NOT_FOUND"});
	};

	const log = (...args) => write(format(args) + "\n");
	const warn = (...args) => { err += format(args) + "\n"; };
	const console = {log, info: log, debug: log, dir: log, table: log, trace: warn, warn, error: warn};

	const later = (listener, delay, args, repeat) => {
		const timer = {};
		const fire = () => {
			if (!repeat) timers.delete(timer);
			call(listener, ...args);
			if (repeat && timers.has(timer)) timer.id = realSetTimeout(fire, delay);
		};
		timers.add(timer);
		timer.id = realSetTimeout(fire, delay);
		return timer;
	};
	const cancel = timer => {
		if (timers.delete(timer)) realClearTimeout(timer.id);
	};
	const module = {exports: {}};
	const scope = {
		require, process, console, module, exports: module.exports,
		setTimeout: (listener, delay, ...args) => later(listener, delay, args, false),
		setInterval: (listener, delay, ...args) => later(listener, delay, args, true),
		setImmediate: (listener, ...args) => later(listener, 0, args, false),
		clearTimeout: cancel, clearInterval: cancel, clearImmediate: cancel,
	};

	let main;
	try {
		// 提出は内側の関数に置く。Node.js と同じく、const process = require("process") のように同じ名前を宣言できる
		main = new Function(...Object.keys(scope), "return (function () {\n" + source + "\n}).call(exports);");
	} catch (error) {
		return {status: "CE", exitCode: "1", error: String(error)};
	}
	self.postMessage({type: "started"});
	const startedAt = performance.now();
	call(main, ...Object.values(scope));

	/** 入力を待っている相手に届ける。何か届けたら true */
	const deliver = () => {
		let progressed = false;
		if (!delivered && (stdin.has("data") || stdin.has("end") || stdin.has("readable"))) {
			delivered = true;
			progressed = true;
			if (stdin.has("readable")) stdin.emit("readable");
			if (input && !consumed) stdin.emit("data", input);
			stdin.emit("end");
			stdin.emit("close");
		}
		for (const rl of interfaces) {
			if (rl.closed || rl.iterating) continue;
			if (rl.lines.length && rl.has("line")) {
				while (rl.lines.length && !rl.closed && !exited) rl.emit("line", rl.lines.shift());
			} else if (rl.lines.length && rl.questions.length) {
				call(rl.questions.shift(), rl.lines.shift());
			} else {
				rl.close();
			}
			progressed = true;
		}
		return progressed;
	};

	channel.port1.onmessage = () => wake();
	for (let idle = 0; !exited && idle < 3;) {
		await tick();
		if (exited) break;
		if (deliver()) idle = 0;
		else if (timers.size) {
			idle = 0;
			await new Promise(resolve => realSetTimeout(resolve, 1));
		} else idle++;
	}
	for (const timer of timers) realClearTimeout(timer.id);
	channel.port1.onmessage = null;

	const code = failure ? 1 : Number(process.exitCode ?? 0);
	if (failure) err += (failure.error?.stack ?? String(failure.error)) + "\n";
	return {status: code === 0 ? "OK" : "RE", exitCode: String(code), execTime: Math.round(performance.now() - startedAt), output: out, error: err};
}

self.onmessage = async ({data}) => {
	if (data.type === "load") {
		// ページの制限で文字列からコードを作れないときは、ほかの実行先に任せる
		try {
			new Function("");
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		self.postMessage({type: "result", ...await execute(data.source, data.input)});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "1", error: String(error)});
	}
};
`;
