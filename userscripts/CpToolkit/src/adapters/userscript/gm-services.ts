import {AppError} from "@cp-tools/shared";
import {createNotificationImage} from "@cp-tools/shared/notification-image";
import {timeoutFailure} from "@application/ports/request-failure";
import {
	type Clipboard,
	type HttpClient,
	type HttpRequest,
	type HttpResponse,
	type Notification,
	type Notifier,
	RequestStoppedError,
} from "@application/ports/services";

export class GmClipboard implements Clipboard {
	write(text: string): void {
		GM_setClipboard(text);
	}
}

/** 指定しないと閉じるまで残るので、画面の内側の通知と同じ程度で閉じる。 */
const NOTIFICATION_TIMEOUT_MS = 10_000;

export class GmNotifier implements Notifier {
	notify(notification: Notification): void {
		void this.show(notification);
	}

	private async show({title, text, badge, url, tag}: Notification): Promise<void> {
		const image = await createNotificationImage(badge);
		GM_notification({
			title,
			text,
			...(image !== undefined && {image}),
			timeout: NOTIFICATION_TIMEOUT_MS,
			...(tag !== undefined && {tag}),
			// 通知のクリックはページの操作ではないので、window.open だとブロックされる
			...(url !== undefined && {onclick: () => GM_openInTab(url, {active: true})}),
		});
	}
}

/** ページの CORS や Local Network Access の制限を受けない通信。Cookie は送らない。 */
export class GmHttpClient implements HttpClient {
	send({url, method = "GET", headers, body, timeoutMs, onStop}: HttpRequest): Promise<HttpResponse> {
		let unsubscribe: (() => void) | undefined;
		return new Promise<HttpResponse>((resolve, reject) => {
			const request = GM_xmlhttpRequest({
				url,
				method,
				anonymous: true,
				...(headers && {headers: {...headers}}),
				...(body !== undefined && {data: body}),
				...(timeoutMs !== undefined && {timeout: timeoutMs}),
				onload: ({status, responseText}) => resolve({status, text: responseText}),
				// 理由には、@connect に無い、接続を拒まれた、などが入る
				onerror: ({error}) => reject(new AppError("external", `Request failed: ${url}${error ? ` (${error})` : ""}`)),
				ontimeout: () => reject(timeoutFailure(`Request timed out: ${url}`)),
			});
			unsubscribe = onStop?.(() => {
				reject(new RequestStoppedError());
				request.abort();
			});
		}).finally(() => unsubscribe?.());
	}
}
