import {AppError, errorMessage} from "@cp-tools/shared";
import {timeoutFailure} from "@application/ports/request-failure";
import type {HttpClient, HttpRequest, HttpResponse} from "@application/ports/services";

/** ログイン状態を保ったまま、表示中のサイトと通信する。別のサイトへは送らない。 */
export class SameOriginHttpClient implements HttpClient {
	async send({url, method = "GET", headers, body, timeoutMs}: HttpRequest): Promise<HttpResponse> {
		if (new URL(url, location.href).origin !== location.origin) throw new Error(`Cross-origin request: ${url}`);
		const signal = timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined;
		try {
			const response = await fetch(url, {
				method,
				credentials: "include",
				...(signal && {signal}),
				...(headers && {headers: {...headers}}),
				...(body !== undefined && {body}),
			});
			return {status: response.status, text: await response.text()};
		} catch (error) {
			if (signal?.aborted) throw timeoutFailure(`Request timed out: ${url}`, error);
			throw new AppError("external", `Request failed: ${url} (${errorMessage(error)})`, {cause: error});
		}
	}
}
