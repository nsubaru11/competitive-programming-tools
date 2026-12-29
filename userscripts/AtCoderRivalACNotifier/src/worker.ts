/** コードの文字列を別スレッドで動かす。 */
export function startWorker(source: string, onMessage: (data: unknown) => void, onError: (message: string) => void): Worker {
	const url = URL.createObjectURL(new Blob([source], {type: "text/javascript"}));
	const worker = new Worker(url);
	worker.onmessage = ({data}) => {
		// 返事が来たなら、コードは読み込み終わっている
		URL.revokeObjectURL(url);
		onMessage(data);
	};
	worker.onerror = ({message}) => onError(message);
	return worker;
}

/**
 * 一定の間隔で listener を呼ぶ。false を返したら止める。
 * ブラウザは背景のタブのタイマーを1分に1回まで間引くので、間引かれない Worker のタイマーを使う。
 */
export function startTicker(intervalMs: number, listener: () => Promise<boolean>): void {
	const source = `setInterval(() => postMessage(0), ${intervalMs});`;
	let checking = false;
	const worker = startWorker(source, async () => {
		if (checking) return;
		checking = true;
		try {
			if (!await listener()) worker.terminate();
		} catch (error) {
			console.warn("[AtCoder Rival AC Notifier]", error);
		} finally {
			checking = false;
		}
	}, () => worker.terminate());
}
