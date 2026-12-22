/**
 * 別スレッドで ruby.wasm を動かすコード。実行ごとに新しい VM を使い、次の VM は先に作っておく。
 * 読み込むファイルは integrity を確かめる。
 */
export const RUBY_WORKER_SOURCE = /* language=JavaScript format=false */ String.raw`
let module;
let spare = null;

async function createVm() {
	const {vm} = await self["ruby-wasm-wasi"].DefaultRubyVM(module, {consolePrint: false});
	vm.eval('require "stringio"');
	const run = vm.eval([
		"lambda do |source, input|",
		"  $stdin = StringIO.new(input.to_s)",
		"  $stdout = StringIO.new",
		"  $stderr = StringIO.new",
		"  Object.send(:remove_const, :STDIN); Object.const_set(:STDIN, $stdin)",
		"  Object.send(:remove_const, :STDOUT); Object.const_set(:STDOUT, $stdout)",
		"  status = 0",
		"  begin",
		"    eval(source.to_s, TOPLEVEL_BINDING.dup, 'Main.rb')",
		"  rescue SystemExit => e",
		"    status = e.status",
		"  rescue Exception => e",
		"    status = 1",
		"    $stderr.puts e.full_message(highlight: false)",
		"  end",
		"  [status, $stdout.string, $stderr.string]",
		"end",
	].join("\n"));
	return {vm, run};
}

self.onmessage = async ({data}) => {
	if (data.type === "load") {
		try {
			const script = await fetch(data.scriptUrl, {integrity: data.scriptIntegrity});
			const url = URL.createObjectURL(await script.blob());
			try { importScripts(url); } finally { URL.revokeObjectURL(url); }
			const wasm = await fetch(data.wasmUrl, {integrity: data.wasmIntegrity});
			module = await WebAssembly.compile(await wasm.arrayBuffer());
			spare = createVm();
			await spare;
			self.postMessage({type: "ready"});
		} catch (error) {
			self.postMessage({type: "failed", error: String(error)});
		}
		return;
	}
	try {
		const {vm, run} = await (spare ?? createVm());
		spare = null;
		self.postMessage({type: "started"});
		const startedAt = performance.now();
		const result = run.call("call", vm.wrap(data.source), vm.wrap(data.input));
		const at = index => result.call("[]", vm.eval(String(index))).toString();
		const code = Number(at(0));
		self.postMessage({
			type: "result",
			status: code === 0 ? "OK" : "RE",
			exitCode: String(code),
			execTime: Math.round(performance.now() - startedAt),
			output: at(1),
			error: at(2),
		});
	} catch (error) {
		self.postMessage({type: "result", status: "RE", exitCode: "1", error: String(error)});
	}
	// 次の指示は、この VM ができるのを待つ
	spare = createVm();
	spare.catch(() => { spare = null; });
};
`;
