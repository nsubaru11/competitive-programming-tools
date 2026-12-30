/** デスクトップ通知の画像に描く、色の帯と文字。 */
export type NotificationBadge = {
	readonly text: string;
	readonly color: string;
	/** 帯の中央に付ける光沢の色。 */
	readonly shine?: string;
	/** 文字の色。省くと白。 */
	readonly ink?: string;
};

const SIZE = 256;
const RADIUS = 40;
const BAND_HEIGHT = 92;
const ICON_MARGIN = 12;
const BAND_FONT_SIZE = 64;
const PLAIN_FONT_SIZE = 128;
const MAX_TEXT_WIDTH = SIZE - 32;
/** AtCoder のアイコンは、上から 216/280 が紋章で、その下が「AtCoder」の文字。帯が文字の代わりになるので、紋章だけを使う。 */
const ATCODER_CREST_RATIO = 216 / 280;
const ICON_TIMEOUT_MS = 1000;

/** 開いているページと同じサイトのアイコン。読めないか、時間がかかれば null。 */
function loadIcon(): Promise<HTMLImageElement | null> {
	return new Promise(resolve => {
		const image = new Image();
		setTimeout(() => resolve(null), ICON_TIMEOUT_MS);
		image.onload = () => resolve(image);
		image.onerror = () => resolve(null);
		image.src = new URL("/favicon.ico", location.origin).href;
	});
}

/** 白い下地の上側にアイコン、下側に色の帯を描く。アイコンが無ければ、全体を帯の色で塗る。 */
function draw({text, color, shine, ink = "#ffffff"}: NotificationBadge, icon: HTMLImageElement | null): string {
	const canvas = document.createElement("canvas");
	canvas.width = SIZE;
	canvas.height = SIZE;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas is not available.");
	context.beginPath();
	context.roundRect(0, 0, SIZE, SIZE, RADIUS);
	context.clip();

	const top = icon ? SIZE - BAND_HEIGHT : 0;
	if (icon) {
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, SIZE, SIZE);
		const width = icon.naturalWidth;
		const height = icon.naturalHeight * (location.hostname === "atcoder.jp" ? ATCODER_CREST_RATIO : 1);
		const scale = Math.min((SIZE - ICON_MARGIN * 2) / width, (top - ICON_MARGIN * 2) / height);
		context.imageSmoothingQuality = "high";
		context.drawImage(icon, 0, 0, width, height, (SIZE - width * scale) / 2, (top - height * scale) / 2, width * scale, height * scale);
	}

	const band = context.createLinearGradient(0, top, SIZE, SIZE);
	band.addColorStop(0.1, color);
	band.addColorStop(0.5, shine ?? color);
	band.addColorStop(0.9, color);
	context.fillStyle = band;
	context.fillRect(0, top, SIZE, SIZE - top);

	const setFontSize = (size: number): void => {
		context.font = `700 ${size}px "Segoe UI", system-ui, sans-serif`;
	};
	const fontSize = icon ? BAND_FONT_SIZE : PLAIN_FONT_SIZE;
	setFontSize(fontSize);
	setFontSize(fontSize * Math.min(1, MAX_TEXT_WIDTH / context.measureText(text).width));
	context.fillStyle = ink;
	context.textAlign = "center";
	// 文字の種類で高さがずれないよう、描かれる範囲の中央を帯の中央に合わせる
	const {actualBoundingBoxAscent, actualBoundingBoxDescent} = context.measureText(text);
	context.fillText(text, SIZE / 2, (top + SIZE + actualBoundingBoxAscent - actualBoundingBoxDescent) / 2);
	return canvas.toDataURL("image/png");
}

/** デスクトップ通知の画像を data URL で返す。アイコンを使えなければ色と文字だけで描き、それも描けなければ undefined を返す。 */
export async function createNotificationImage(badge: NotificationBadge): Promise<string | undefined> {
	const icon = await loadIcon();
	for (const candidate of icon ? [icon, null] : [null]) {
		try {
			return draw(badge, candidate);
		} catch {
			// 画像が無くても、通知は出す
		}
	}
	return undefined;
}
