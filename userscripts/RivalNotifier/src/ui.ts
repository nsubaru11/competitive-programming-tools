import css from "./ui.css" with {type: "text"};

export type Toast = {
	readonly title: string;
	readonly detail: string;
	/** 題名のリンク。新しいタブで開く。 */
	readonly href?: string | undefined;
	/** 「一覧」を開くと読める、1行ずつの内容。 */
	readonly lines?: readonly string[] | undefined;
	/** solved は相手の AC、notice は設定などのお知らせ。 */
	readonly tone: "solved" | "notice";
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

/** サイトの CSS と干渉しないよう、Shadow DOM の中に入れてページに足す。取り除くときは、返した要素を消す。 */
function appendToPage(element: HTMLElement): HTMLElement {
	const host = h("div");
	host.attachShadow({mode: "open"}).append(h("style", {textContent: css}), element);
	document.body.append(host);
	return host;
}

let toastList: HTMLElement | null = null;

function getToastList(): HTMLElement {
	if (toastList?.isConnected) return toastList;
	toastList = h("div", {className: "toasts"});
	toastList.setAttribute("role", "status");
	appendToPage(toastList);
	return toastList;
}

/** 画面の左下に通知を出す。クリックするか時間が経つと消える。カーソルを乗せている間は消えない。 */
export function showToast({title, detail, href, lines, tone}: Toast): void {
	const heading = href === undefined ? title : h("a", {href, target: "_blank", rel: "noopener", textContent: title});
	const toast = h(
		"div",
		{className: "toast"},
		h("div", {className: "toast-title"}, heading),
		h("div", {className: "toast-detail", textContent: detail}),
	);
	toast.dataset.tone = tone;
	if (lines) {
		toast.append(h("details", {}, h("summary", {textContent: "一覧"}), h("ul", {}, ...lines.map(line => h("li", {textContent: line})))));
	}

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
	// 一覧を開閉したり、文字を選んだりするクリックでは消さない
	toast.addEventListener("click", event => {
		if (!(event.target instanceof Element && event.target.closest("details"))) dismiss();
	});
	getToastList().append(toast);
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
		h("p", {textContent: "コンテスト前のレートがこの範囲の人の、半数が AC した時刻に通知します。レートが空欄なら作りません。"}),
		...createNumberFields(peer.rating),
		h("h3", {textContent: "デスクトップ通知"}),
		createToggle(desktop),
	);
	dialog.setAttribute("aria-labelledby", TITLE_ID);
	// 枠の外を押すと閉じる
	dialog.setAttribute("closedby", "any");
	const host = appendToPage(dialog);
	settingsHost = host;
	close.addEventListener("click", () => dialog.close());
	dialog.addEventListener("close", () => host.remove());
	dialog.showModal();
}
