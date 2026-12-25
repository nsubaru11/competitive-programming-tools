import {type AceEditor, enableFontFamily} from "./font";
import {addFontRows} from "./settings-panel";

/** Ace は、エディタにした要素の env に自分を入れる。 */
type AceElement = HTMLElement & {readonly env?: {readonly editor?: AceEditor}};

const element = document.querySelector<AceElement>("#editor, #submission-code");
const editor = element?.env?.editor;
if (element && editor) {
	const siteFont = getComputedStyle(element).fontFamily;
	enableFontFamily(editor, siteFont);
	addFontRows(editor, siteFont);
}
