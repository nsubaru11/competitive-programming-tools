import {h} from "@ui/element";
import themeCss from "@ui/theme.css" with {type: "text"};
import {openMenuRects, overlaps, watchMenus} from "./open-menus";
import {playToastSound} from "./sound";
import toastCss from "./toast.css" with {type: "text"};
import verdictCss from "./verdict.css" with {type: "text"};

export type ToastPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";
/** 通知を出す位置。off は表示しない。 */
export type ToastPlace = ToastPosition | "off";
export type ToastSize = "small" | "normal" | "large";
/** 判定の通知の配置。 */
export type VerdictDesign = "tile" | "badge" | "band";

export type Toast = {
	/** 出す側の機能の設定。inherit は全体の設定に従う。指定を忘れないよう、省略できない。 */
	readonly place: ToastPlace | "inherit";
	/** 省略するか inherit なら、全体の設定の大きさにする。 */
	readonly size?: ToastSize | "inherit";
	readonly title: string;
	readonly detail: string;
	/** info は更新や Clar などのお知らせで、音を付けない。neutral は、正解とも不正解とも言えない判定。 */
	readonly tone: "success" | "warning" | "neutral" | "info";
	/** お知らせでも、読み上げ中の内容に割り込ませる。警告は指定しなくても割り込む。 */
	readonly urgent?: boolean;
	/** 提出の判定。指定すると、アイコンの代わりに判定の文字を、選んだ配置で表示する。 */
	readonly verdict?: {readonly status: string; readonly design: VerdictDesign};
	readonly href?: string;
	/** 表示する長さ。brief は確認の一言で固定、normal は全体の設定の秒数、long は警告やお知らせでその2倍。 */
	readonly duration: "brief" | "normal" | "long";
	/** 閉じた状態で添える詳しい内容。開くと全文を読める。 */
	readonly more?: {readonly label: string; readonly text: string};
};

/** 通知を出した後で書き換えられる内容。 */
export type ToastUpdate = Pick<Toast, "title" | "detail" | "href">;

/** 出した通知。表示を待っている間も、表示した後も書き換えられる。 */
export type ToastHandle = {
	/** 題名、説明、リンクを書き換える。消えた後は何もしない。 */
	readonly update: (changes: ToastUpdate) => void;
};

/** 設定や変換の失敗など、利用者の対処が要る警告を長めに表示する。 */
export function showActionWarning(warning: Omit<Toast, "duration" | "tone">): void {
	showToast({...warning, tone: "warning", duration: "long"});
}

type ToastConfiguration = {
	/** 通知の領域の名前。支援技術が読み上げる。 */
	readonly region: string;
	/** 閉じるボタンの名前。ページの言語が決まってから求めるので、関数で受け取る。 */
	readonly close: () => string;
	/** サイトごとの設定の変更を、次の通知から反映する。 */
	readonly settings: () => {
		readonly place: ToastPlace;
		readonly size: ToastSize;
		/** normal の通知の表示秒数。 */
		readonly durationSeconds: number;
		readonly successSound: boolean;
		readonly errorSound: boolean;
	};
};

type Region = {readonly host: HTMLElement; readonly list: HTMLElement};
type PlacedToast = Toast & {readonly place: ToastPosition};
/** 表示を待っている通知。表示した後は、rewrite で書き換える。 */
type ToastEntry = {placed: PlacedToast; rewrite: ((changes: ToastUpdate) => void) | null};

const BRIEF_DURATION_MS = 2_000;

/** 通知の表示時間(ミリ秒)。 */
function durationMs(duration: Toast["duration"], seconds: number): number {
	if (duration === "brief") return BRIEF_DURATION_MS;
	return (duration === "long" ? 2 : 1) * seconds * 1000;
}

const TONE_ICONS = {success: "✓", warning: "!", neutral: "-", info: "i"} as const;

const DEFAULT_CONFIGURATION: ToastConfiguration = {
	region: "Notifications",
	close: () => "Close",
	// 設定を受け取る前の値。durationSeconds は、domain の通知の設定の既定値と同じにする（ui は domain を参照できない）
	settings: () => ({place: "top-left", size: "normal", durationSeconds: 5, successSound: false, errorSound: false}),
};

let configuration = DEFAULT_CONFIGURATION;
const regions = new Map<ToastPosition, Region>();
const blockers = new Set<() => boolean>();
const waiting: ToastEntry[] = [];
let stopWatchingMenus: (() => void) | null = null;

/** 表示中と待たせている通知、待たせる条件、文言の設定を捨てる。テストで、前のテストの状態を持ち越さないために使う。 */
export function clearToasts(): void {
	for (const {host} of regions.values()) host.remove();
	regions.clear();
	blockers.clear();
	waiting.length = 0;
	stopWatchingMenus?.();
	stopWatchingMenus = null;
	configuration = DEFAULT_CONFIGURATION;
}

/** サイトごとの通知設定と、支援技術に伝える文言を受け取る。 */
export function configureToasts(next: ToastConfiguration): void {
	configuration = next;
}

function ensureRegion(position: ToastPosition): Region {
	const current = regions.get(position);
	if (current?.list.isConnected) return current;
	const list = h("div", {className: "toasts"});
	list.setAttribute("role", "region");
	const element = h("div");
	element.dataset.position = position;
	// サイトの重なりより前に出すため、最前面の層(popover)に置く。対応していないブラウザでは、CSS の z-index で前に出す
	if (typeof element.showPopover === "function") element.setAttribute("popover", "manual");
	element.attachShadow({mode: "open"}).append(h("style", {textContent: `${themeCss}\n${toastCss}\n${verdictCss}`}), list);
	document.body.append(element);
	const region = {host: element, list};
	regions.set(position, region);
	return region;
}

/**
 * 通知の領域を、最前面の層に置くか、サイトの重なりの中に戻すかを切り替える。
 * 最前面の層に置いた要素は、サイトのどの要素よりも前に出るので、開いたドロップダウンにかぶってしまう。
 * 戻した間は、CSS の z-index でドロップダウンの後ろに出す。
 */
function setBehind(region: Region, behind: boolean): void {
	const {host} = region;
	if (typeof host.showPopover !== "function" || host.hasAttribute("data-behind") === behind) return;
	host.toggleAttribute("data-behind", behind);
	if (behind) {
		if (host.matches(":popover-open")) host.hidePopover();
		host.removeAttribute("popover");
	} else {
		host.setAttribute("popover", "manual");
		syncVisibility(region);
	}
}

/** サイトのドロップダウンが開いている間は、重なる通知をドロップダウンの後ろに回す。 */
function avoidOpenMenus(): void {
	const menus = openMenuRects();
	for (const region of regions.values()) {
		const toasts = [...region.list.querySelectorAll<HTMLElement>(".toast")];
		setBehind(region, menus.some((menu) => toasts.some((toast) => overlaps(menu, toast.getBoundingClientRect()))));
	}
}

/** 通知がある間だけ、サイトのドロップダウンの開閉を見張る。 */
function syncMenuWatch(): void {
	if ([...regions.values()].some(({list}) => list.childElementCount > 0)) {
		stopWatchingMenus ??= watchMenus(avoidOpenMenus);
	} else {
		stopWatchingMenus?.();
		stopWatchingMenus = null;
	}
}

/** 通知が1つでもあれば領域を表示し、無くなったら隠す。popover は、表示するまで描画されない。 */
function syncVisibility({host, list}: Region): void {
	if (!host.hasAttribute("popover")) return;
	const open = host.matches(":popover-open");
	const needed = list.childElementCount > 0;
	if (needed && !open) host.showPopover();
	if (!needed && open) host.hidePopover();
}

function moreElement({label, text}: NonNullable<Toast["more"]>): HTMLElement {
	return h("details", {className: "toast-more"}, h("summary", {textContent: label}), h("pre", {textContent: text}));
}

/** 左に置く目印。判定は文字を読み上げ、それ以外のアイコンは飾りとして扱う。 */
function markElement({tone, verdict}: PlacedToast): HTMLElement {
	const mark = h("span", {className: "toast-mark", textContent: verdict?.status ?? TONE_ICONS[tone]});
	if (!verdict) mark.setAttribute("aria-hidden", "true");
	return mark;
}

/** 通知を表示し、内容を書き換える関数を返す。 */
function present(placed: PlacedToast): (changes: ToastUpdate) => void {
	const {tone, urgent, duration, more, place, verdict} = placed;
	const settings = configuration.settings();
	const titleElement = h("div", {className: "toast-title"});
	const detailElement = h("div", {className: "toast-detail"});
	const render = ({title, detail, href}: ToastUpdate): void => {
		titleElement.replaceChildren(href ? h("a", {href, target: "_blank", rel: "noopener", textContent: title}) : title);
		// 判定の配置では題名を2行で切るので、全文をツールチップで読めるようにする
		if (verdict) titleElement.title = title;
		detailElement.textContent = detail;
	};
	render(placed);
	const closeButton = h("button", {type: "button", className: "toast-close", textContent: "×"});
	closeButton.setAttribute("aria-label", configuration.close());
	const toast = h(
		"div",
		{className: "toast"},
		markElement(placed),
		h(
			"div",
			{className: "toast-body"},
			titleElement,
			detailElement,
			...(more ? [moreElement(more)] : []),
		),
		closeButton,
	);
	toast.dataset.tone = tone;
	toast.dataset.size = placed.size === undefined || placed.size === "inherit" ? settings.size : placed.size;
	if (verdict) toast.dataset.design = verdict.design;
	// 追加した時点で読み上げさせる。注意を促すものは、読み上げ中の内容に割り込ませる
	toast.setAttribute("role", tone === "warning" || tone === "neutral" || urgent ? "alert" : "status");

	let remainingMs = durationMs(duration, settings.durationSeconds);
	let startedAt = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let holds = 0;
	const region = ensureRegion(place);
	const dismiss = (): void => {
		clearTimeout(timer);
		toast.remove();
		syncVisibility(region);
		syncMenuWatch();
	};
	const start = (): void => {
		startedAt = Date.now();
		timer = setTimeout(dismiss, remainingMs);
	};
	// 読んでいる間や、操作しようとしている間は消さない
	const hold = (): void => {
		if (holds++ > 0) return;
		clearTimeout(timer);
		remainingMs = Math.max(0, remainingMs - (Date.now() - startedAt));
	};
	const release = (): void => {
		if (holds > 0 && --holds === 0) start();
	};
	toast.addEventListener("pointerenter", hold);
	toast.addEventListener("pointerleave", release);
	toast.addEventListener("focusin", hold);
	toast.addEventListener("focusout", release);
	// 詳しい内容を開閉したり選んだりするクリックでは消さない
	toast.addEventListener("click", (event) => {
		if (!(event.target instanceof Element && event.target.closest(".toast-more"))) dismiss();
	});
	// タブと同じように、中ボタンのクリックで閉じる。自動スクロールを始めさせず、リンクも開かない
	toast.addEventListener("mousedown", (event) => {
		if (event.button === 1) event.preventDefault();
	});
	toast.addEventListener("auxclick", (event) => {
		if (event.button !== 1) return;
		event.preventDefault();
		dismiss();
	});

	region.list.setAttribute("aria-label", configuration.region);
	region.list.append(toast);
	syncVisibility(region);
	syncMenuWatch();
	avoidOpenMenus();
	start();
	if (tone !== "info" && (tone === "success" ? settings.successSound : settings.errorSound)) {
		void playToastSound(tone === "success" ? "success" : "warning");
	}
	return render;
}

/** 表示を止めている条件が残っているか。成り立たなくなった条件は、ここで外す。 */
function isHeld(): boolean {
	for (const isBlocking of blockers) {
		if (isBlocking()) return true;
		blockers.delete(isBlocking);
	}
	return false;
}

function flush(): void {
	if (isHeld()) return;
	for (const entry of waiting.splice(0)) entry.rewrite = present(entry.placed);
}

/**
 * 条件が成り立つ間、通知の表示を待たせる。待たせた通知は、条件が外れたときにまとめて表示する。
 * モーダルのダイアログが開いている間は、外側の内容を操作も読み上げもできないので、閉じるまで待たせるのに使う。
 * 返す関数は、条件が外れたことを知らせる。呼ばれないまま条件が成り立たなくなっても、次の通知のときに外れる。
 */
export function holdToastsWhile(isBlocking: () => boolean): () => void {
	blockers.add(isBlocking);
	return () => {
		blockers.delete(isBlocking);
		flush();
	};
}

/** 機能の指定と全体の設定から、通知を出す位置を決める。 */
export function resolveToastPlace(place: Toast["place"]): ToastPlace {
	return place === "inherit" ? configuration.settings().place : place;
}

/** 画面の隅に通知を表示する。クリックするか時間が経つと消える。カーソルやフォーカスがある間は消えない。 */
export function showToast(toast: Toast): ToastHandle {
	const place = resolveToastPlace(toast.place);
	if (place === "off") return {update: () => undefined};
	const entry: ToastEntry = {placed: {...toast, place}, rewrite: null};
	waiting.push(entry);
	flush();
	return {
		update(changes) {
			entry.placed = {...entry.placed, ...changes};
			entry.rewrite?.(entry.placed);
		},
	};
}
