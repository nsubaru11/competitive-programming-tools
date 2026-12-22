import {formatElapsed, formatPenalty, peerNameOf, type Solve, solverOf, type TaskSolves} from "./rivals";
import css from "./ui.css" with {type: "text"};
import type {PeerProgress} from "./watcher";

/** AC 以外のお知らせ。 */
export type Notice = {
	readonly title: string;
	readonly detail: string;
	/** 対処の画面を開くボタン。 */
	readonly action?: {readonly label: string; readonly onClick: () => void};
};

/** 画面で切り替える項目。 */
export type Toggle = {
	readonly label: string;
	readonly checked: boolean;
	readonly onChange: (checked: boolean) => void;
};

export type NumberField = {
	readonly label: string;
	readonly value: string;
	readonly placeholder: string;
	/** 保存できたら true、数として読めなければ false を返す。 */
	readonly onChange: (text: string) => boolean;
};

export type SettingsDialogContent = {
	readonly favorites: {
		readonly scenes: readonly Toggle[];
		/** 人ごとの切り替え。空なら、お気に入りの登録を案内する。 */
		readonly people: readonly Toggle[];
	};
	readonly peer: {
		readonly scenes: readonly Toggle[];
		/** 仮想の相手のレートと、その幅。 */
		readonly rating: readonly NumberField[];
	};
	readonly desktop: Toggle;
};

const TOAST_DURATION_MS = 10_000;
const TITLE_ID = "settings-title";
const FAVORITES_URL = "https://atcoder.jp/settings/fav";

/** HTML の文字列を解釈するプロパティは受け付けない。文字は textContent で入れる。 */
type ElementProps<K extends keyof HTMLElementTagNameMap> = Omit<
	Partial<HTMLElementTagNameMap[K]>,
	"style" | "dataset" | "innerHTML" | "outerHTML"
>;

function h<K extends keyof HTMLElementTagNameMap>(
	tagName: K,
	props?: ElementProps<K>,
	...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
	const element = document.createElement(tagName);
	Object.assign(element, props);
	element.append(...children);
	return element;
}

/** サイトの CSS や、見出しの文字を読む他のスクリプトと干渉しないよう、Shadow DOM の中に入れる。返した要素をページに足す。 */
function createHost(element: HTMLElement): HTMLElement {
	const host = h("div");
	host.attachShadow({mode: "open"}).append(h("style", {textContent: css}), element);
	return host;
}

let toastList: HTMLElement | null = null;

function getToastList(): HTMLElement {
	if (toastList?.isConnected) return toastList;
	toastList = h("div", {className: "toasts"});
	toastList.setAttribute("role", "status");
	document.body.append(createHost(toastList));
	return toastList;
}

/** 画面の右上に通知を出す。クリックするか時間が経つと消える。カーソルを乗せている間は消えない。 */
function showToast(...entries: readonly HTMLElement[]): void {
	const close = h("button", {type: "button", className: "close", textContent: "×", ariaLabel: "閉じる"});
	const toast = h("div", {className: "toast"}, h("div", {className: "entries"}, ...entries), close);
	const dismiss = (): void => {
		clearTimeout(timer);
		toast.remove();
	};
	const start = (): ReturnType<typeof setTimeout> => setTimeout(dismiss, TOAST_DURATION_MS);
	let timer = start();
	toast.addEventListener("pointerenter", () => clearTimeout(timer));
	toast.addEventListener("pointerleave", () => {
		clearTimeout(timer);
		timer = start();
	});
	toast.addEventListener("click", dismiss);
	getToastList().append(toast);
}

/** 時刻と、赤いペナルティ。 */
function createResult({elapsedMs, penalty}: Solve): HTMLElement {
	return h("span", {className: "result"}, formatElapsed(elapsedMs), h("span", {className: "penalty", textContent: formatPenalty(penalty)}));
}

/** 相手の AC を知らせる。左に問題の記号を大きく出し、押すと問題を開く。 */
export function showSolves(groups: readonly TaskSolves[], hrefOf: (taskId: string) => string): void {
	showToast(...groups.map(({task, solves}) => {
		const badge = h("a", {className: "badge", href: hrefOf(task.id), target: "_blank", rel: "noopener", title: task.name, textContent: task.label});
		// 1人の AC と見分けられるように、レートの近い人たちだけなら点線で囲む
		badge.classList.toggle("dashed", solves.every(({count}) => count !== undefined));
		const [first] = solves;
		const lines = groups.length === 1 && solves.length === 1 && first
			? [h("div", {className: "toast-title", textContent: solverOf(first)}), h("div", {className: "toast-detail"}, createResult(first))]
			: solves.map(solve => h("div", {}, `${solverOf(solve)} `, createResult(solve)));
		return h("div", {className: "entry"}, badge, h("div", {}, ...lines));
	}));
}

/** AC 以外のことを知らせる。 */
export function showNotice({title, detail, action}: Notice): void {
	const body = h("div", {}, h("div", {className: "toast-title", textContent: title}), h("div", {className: "toast-detail", textContent: detail}));
	if (action) {
		const button = h("button", {type: "button", textContent: action.label});
		button.addEventListener("click", action.onClick);
		body.append(button);
	}
	showToast(h("div", {className: "entry"}, h("span", {className: "badge notice", textContent: "i", ariaHidden: "true"}), body));
}

type Meter = {
	readonly host: HTMLElement;
	readonly frame: HTMLElement;
	readonly label: HTMLElement;
	readonly bar: HTMLElement;
	readonly fill: HTMLElement;
	readonly count: HTMLElement;
};

let meter: Meter | null = null;

/** 問題名の長さやブラウザの幅に左右されないよう、問題名の上に専用の行を作る。 */
function createMeter(heading: Element): Meter {
	const label = h("span");
	const fill = h("div", {className: "meter-fill"});
	const bar = h("div", {className: "meter-bar", role: "meter", ariaValueMin: "0"}, fill);
	const count = h("span", {className: "meter-count"});
	const frame = h("div", {className: "meter"}, label, bar, count);
	const host = createHost(frame);
	heading.parentElement?.prepend(host);
	return {host, frame, label, bar, fill, count};
}

/** 問題名の上に、レートの近い人のうち何人が AC したかをメーターで出す。null なら片付ける。 */
export function showMeter(progress: PeerProgress | null): void {
	const heading = document.querySelector(".h2");
	if (!progress || !heading) {
		meter?.host.remove();
		meter = null;
		return;
	}
	if (!meter?.host.isConnected) meter = createMeter(heading);
	const {rating, gap, counted} = progress;
	const {size, solved} = counted ?? {size: 1, solved: 0};
	const name = peerNameOf(progress);
	meter.frame.title = `コンテスト前のレートが ${rating} ± ${gap} の人のうち、AC した人数です。中央の線は、通知を出す半数です。`;
	meter.label.textContent = name;
	Object.assign(meter.bar, {
		ariaLabel: `${name}で AC した人数`,
		ariaValueMax: String(size),
		ariaValueNow: String(solved),
		ariaValueText: counted ? `${size}人中${solved}人` : "集計中",
	});
	meter.fill.style.width = `${(solved / size) * 100}%`;
	meter.count.textContent = counted ? `${solved}/${size}人` : "集計中";
}

function createToggle({label, checked, onChange}: Toggle): HTMLElement {
	const input = h("input", {type: "checkbox", checked});
	input.addEventListener("change", () => onChange(input.checked));
	return h("label", {}, input, label);
}

function createScenes(scenes: readonly Toggle[]): HTMLElement {
	return h("div", {className: "row"}, ...scenes.map(createToggle));
}

function createPeople(people: readonly Toggle[]): HTMLElement[] {
	if (people.length > 0) {
		return [h("p", {textContent: "通知する相手"}), h("div", {className: "names"}, ...people.map(createToggle))];
	}
	return [h(
		"p",
		{},
		"お気に入りがありません。",
		h("a", {href: FAVORITES_URL, target: "_blank", rel: "noopener", textContent: "お気に入り管理"}),
		"を開いて登録してください。登録済みの場合も、一度開くとこのブラウザに読み込まれます。",
	)];
}

/** 数の入力欄を横に並べる。読めない値があれば、下に理由を表示する。 */
function createNumberFields(fields: readonly NumberField[]): HTMLElement[] {
	const error = h("p", {className: "error", textContent: "1〜4000 の整数を入力してください。", hidden: true});
	const invalid = new Set<HTMLElement>();
	const labels = fields.map(({label, value, placeholder, onChange}) => {
		const input = h("input", {type: "text", inputMode: "numeric", value, placeholder});
		input.addEventListener("change", () => {
			const saved = onChange(input.value);
			if (saved) invalid.delete(input);
			else invalid.add(input);
			input.setAttribute("aria-invalid", String(!saved));
			error.hidden = invalid.size === 0;
		});
		return h("label", {}, label, input);
	});
	return [h("div", {className: "row"}, ...labels), error];
}

let settingsHost: HTMLElement | null = null;

/** 設定の画面を開く。変えた内容はすぐに保存し、閉じると画面を片付ける。もう開いていれば何もしない。 */
export function openSettingsDialog({favorites, peer, desktop}: SettingsDialogContent): void {
	if (settingsHost?.isConnected) return;
	const close = h("button", {type: "button", textContent: "閉じる"});
	const dialog = h(
		"dialog",
		{},
		h("header", {}, h("h2", {id: TITLE_ID, textContent: "AtCoder Rival AC Notifier の設定"}), close),
		h("h3", {textContent: "お気に入りの人"}),
		createScenes(favorites.scenes),
		...createPeople(favorites.people),
		h("h3", {textContent: "指定したレートの相手"}),
		createScenes(peer.scenes),
		h("p", {textContent: "コンテスト前のレートがこの範囲の人の、半数が AC した時刻に通知します。問題のページには、AC した人数をメーターで出します。レートが空欄なら、どちらも出しません。"}),
		...createNumberFields(peer.rating),
		h("h3", {textContent: "デスクトップ通知"}),
		createToggle(desktop),
	);
	dialog.setAttribute("aria-labelledby", TITLE_ID);
	// 枠の外を押すと閉じる
	dialog.setAttribute("closedby", "any");
	const host = createHost(dialog);
	document.body.append(host);
	settingsHost = host;
	close.addEventListener("click", () => dialog.close());
	dialog.addEventListener("close", () => host.remove());
	dialog.showModal();
}
