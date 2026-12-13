/** 見出しの文字。見出しの中に足されたボタンなどは含めない。 */
export function headingText(selector: string): string {
	const heading = document.querySelector(selector);
	if (!heading) return "";
	return [...heading.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? "").join("").trim();
}

/** 表示中か、選択欄で選んでいる問題の見出し。 */
export function problemHeading(headingSelector: string | undefined, taskSelector: string | undefined): string {
	const control = taskSelector ? document.querySelector(taskSelector) : null;
	if (control instanceof HTMLSelectElement) return control.value ? control.selectedOptions[0]?.textContent ?? "" : "";
	return headingSelector ? headingText(headingSelector) : "";
}
