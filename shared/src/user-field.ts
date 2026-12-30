import type {RecentUsers} from "./recent-users";

function button(text: string, className: string, onClick: () => void): HTMLButtonElement {
	const element = document.createElement("button");
	element.type = "button";
	element.className = className;
	element.textContent = text;
	element.addEventListener("click", onClick);
	return element;
}

/**
 * ID の欄に、履歴から選ぶ候補を付ける。返す要素を、欄の代わりにフォームの中へ置く。見た目は、サイトの共通の CSS で決める。
 * ブラウザの候補（datalist）には消すボタンを付けられないので、自分で作る。
 */
export function createUserField(input: HTMLInputElement, recent: RecentUsers): HTMLElement {
	const list = document.createElement("ul");
	const popup = document.createElement("div");
	popup.className = "suggestions";
	popup.id = `${input.id}-suggestions`;
	popup.setAttribute("role", "dialog");
	popup.setAttribute("aria-label", "入力した ID の履歴");
	const field = document.createElement("div");
	field.className = "user-field";
	field.append(input, popup);
	for (const [name, value] of [["role", "combobox"], ["aria-haspopup", "dialog"], ["aria-controls", popup.id]] as const) input.setAttribute(name, value);

	const buttons = (className: string): readonly HTMLButtonElement[] => [...list.querySelectorAll<HTMLButtonElement>(`.${className}`)];
	const setOpen = (isOpen: boolean): void => {
		popup.hidden = !isOpen;
		input.setAttribute("aria-expanded", String(isOpen));
	};
	/** query を含む ID を並べる。1件も無ければ閉じる。 */
	const open = (query: string): void => {
		const users = recent.users().filter(user => user.toLowerCase().includes(query.toLowerCase()));
		list.replaceChildren(...users.map((user, i) => {
			const remove = button("×", "remove", () => {
				change(() => recent.remove(user), () => buttons("remove")[i] ?? buttons("remove").at(-1), query);
			});
			remove.setAttribute("aria-label", `${user} を履歴から消す`);
			const row = document.createElement("li");
			row.append(button(user, "user", () => {
				input.value = user;
				input.focus();
				setOpen(false);
				input.form!.requestSubmit();
			}), remove);
			return row;
		}));
		setOpen(users.length > 0);
	};
	/** 履歴を変えて並べ直す。候補の中をキーボードで操作していたら、next か欄から続けられるようにする。 */
	const change = (update: () => void, next: () => HTMLElement | undefined, query = ""): void => {
		const hadFocus = popup.contains(document.activeElement);
		update();
		open(query);
		if (hadFocus) (next() ?? input).focus();
	};
	popup.append(list, button("履歴をすべて消す", "clear-all", () => change(recent.clear, () => undefined)));
	setOpen(false);

	input.addEventListener("click", () => open(""));
	input.addEventListener("input", () => open(input.value.trim()));
	// 候補を押したときに、欄からフォーカスを外さない。外れると、打ちかけの ID を確定したことになる
	popup.addEventListener("mousedown", event => event.preventDefault());
	field.addEventListener("focusout", event => {
		if (!field.contains(event.relatedTarget as Node | null)) setOpen(false);
	});
	field.addEventListener("keydown", event => {
		// 日本語入力の変換を操作している間は、何もしない
		if (event.isComposing) return;
		if (event.key === "Enter" && event.target === input) setOpen(false);
		else if (event.key === "Escape" && !popup.hidden) {
			input.focus();
			setOpen(false);
		} else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (popup.hidden) open("");
			const users = buttons("user");
			const current = users.findIndex(user => user.parentElement!.contains(document.activeElement));
			const next = current + (event.key === "ArrowDown" ? 1 : -1);
			if (next >= 0) users[Math.min(next, users.length - 1)]?.focus();
			else input.focus();
		}
	});
	return field;
}
