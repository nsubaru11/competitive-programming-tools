import {h} from "@ui/element";

/** 末尾の環境名と、入れ子を含む処理系の表記を分ける。 */
export function environmentColumns(label: string): [string, string, string] {
	const suffix = /\s+\[(.+)\]$/.exec(label);
	const body = suffix ? label.slice(0, suffix.index) : label;
	const version = /^(.+?)\s+\((.+)\)$/.exec(body) ?? /^([^()]+)\((.+)\)$/.exec(body) ?? /^(.+?)\s+(\d.*)$/.exec(body)
		?? (suffix?.[1] === "Wandbox" ? /^(\S+)\s+(.+)$/.exec(body) : null);
	return [version?.[1]?.trim() || body, version?.[2] ?? "", suffix?.[1] ?? ""];
}

export function replaceEnvironments(select: HTMLSelectElement, options: HTMLOptionElement[]): void {
	if (typeof CSS !== "undefined" && CSS.supports?.("appearance", "base-select")) {
		select.replaceChildren(h("button", {type: "button"}, document.createElement("selectedcontent")), ...options);
	} else select.replaceChildren(...options);
}

export function environmentOption(value: string, label: string, mode = "", status = ""): HTMLOptionElement {
	const [language, version, host] = environmentColumns(label);
	const title = [mode, label, status].filter(Boolean).join(" · ");
	const option = h("option", {value, className: "runner-choice", title, ariaLabel: title});
	if (typeof CSS !== "undefined" && CSS.supports?.("appearance", "base-select")) {
		for (const textContent of [mode, language, version, host, status]) option.append(h("span", {textContent: textContent && textContent + " "}));
	} else {
		const pad = (text: string, size: number) => text + "\u00a0".repeat(Math.max(1, size - text.replace(/[^\x20-\x7e]/g, "xx").length));
		option.textContent = pad(mode, 7) + pad(language, 24) + pad(version, 30) + host + (status ? " · " + status : "");
	}
	return option;
}
