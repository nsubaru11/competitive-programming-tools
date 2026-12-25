import {runnerCatalog} from "@catalog/tables";
import {aclPaths} from "@domain/execution/cpp-libraries";
import {httpFailure} from "@application/ports/request-failure";
import type {HttpClient} from "@application/ports/services";

/** テストのたびに取り直さないように、取得したヘッダーを通信の窓口ごとにキャッシュする。 */
const loaded = new WeakMap<HttpClient, Map<string, Promise<string>>>();

function header(http: HttpClient, path: string): Promise<string> {
	const cache = loaded.get(http) ?? new Map<string, Promise<string>>();
	loaded.set(http, cache);
	let request = cache.get(path);
	if (!request) {
		request = http.send({url: runnerCatalog.wandbox.aclBaseUrl + path, timeoutMs: 15_000}).then(response => {
			if (response.status >= 300) throw httpFailure(`HTTP ${response.status}: ${path}`, response.status);
			return response.text;
		});
		cache.set(path, request);
		// 失敗はキャッシュせずに、次の実行で取り直す
		request.catch(() => cache.delete(path));
	}
	return request;
}

/** 読み込んでいる AtCoder Library のヘッダーを、そこから読み込む分も含めて集める。 */
export async function collectAclFiles(http: HttpClient, source: string, files = new Map<string, string>()): Promise<Map<string, string>> {
	const paths = aclPaths(source);
	const missing = paths.filter(path => !files.has(path));
	const found = await Promise.all(missing.map(async path => [path, await header(http, path)] as const));
	for (const [path, code] of found) files.set(path, code);
	for (const [, code] of found) await collectAclFiles(http, code, files);
	return files;
}
