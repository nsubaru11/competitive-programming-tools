import {runnerCatalog} from "@catalog/tables";
import type {Endpoint} from "@domain/execution/runner-order";

/** 組み込みの公開サーバーと同じ接続先なら、その設定。 */
export function publicServerAt({api, url}: Endpoint) {
	return runnerCatalog.servers.find(server => server.api === api && server.url === url.replace(/\/$/, ""));
}

/** URL で追加した実行先の版。分かるのは、組み込みの公開サーバーの、同じ処理系を指すものだけ。 */
export function endpointVersion(target: Endpoint, family: string): string | undefined {
	const server = publicServerAt(target);
	return server?.compilers[family] === target.compiler ? server.names[family] : undefined;
}
