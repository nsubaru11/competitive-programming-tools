import {defineFeature} from "@application/feature/definition";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {placeSampleButton} from "@ui/button/sample-buttons";
import {h} from "@ui/element";

const COPIED_MARK_MS = 1500;

export const sampleCopy = defineFeature({
	id: "sample-copy",
	title: "sampleCopy.title",
	description: "sampleCopy.description",
	category: "category.statement",
	defaultEnabled: true,
	routes: ["aoj:page", "libraryChecker:page", "yukicoder:problem"],
	phase: "ready",
	options: {},
	live: true,
	start({clipboard, translate, watchSampleBlocks}) {
		const buttons = new Map<Element, HTMLButtonElement>();

		const createButton = (block: Element, label: string, newlineAtEnd = false): HTMLButtonElement => {
			const button = h("button", {type: "button", className: `btn btn-default btn-sm cp-sample-copy cp-copy ${PAGE_BUTTON_CLASS}`, textContent: label});
			button.addEventListener("click", (event) => {
				event.preventDefault();
				// 画面の中身だけが書き換わることがあるので、押した時点の内容を写す
				const text = block.textContent ?? "";
				clipboard.write(newlineAtEnd && !text.endsWith("\n") ? `${text}\n` : text);
				// 文字を変えると幅が広がって隣の Run がずれるので、記号だけを変える
				button.classList.add("cp-copied");
				setTimeout(() => button.classList.remove("cp-copied"), COPIED_MARK_MS);
			});
			return button;
		};

		const stop = watchSampleBlocks((found) => {
			const blocks = new Set(found.map(({block}) => block as Element));
			for (const [block, button] of buttons) {
				if (blocks.has(block) && button.isConnected) continue;
				button.remove();
				buttons.delete(block);
			}
			for (const {heading, block, part, newlineAtEnd} of found) {
				if (buttons.has(block as Element)) continue;
				// 見出しが入力と出力で同じサイトは、ボタンの名前でどちらを写すか分ける
				const shared = found.filter((other) => other.heading === heading).length > 1;
				const key = !shared ? "statementCopy.copy" : part === "input" ? "sampleCopy.input" : "sampleCopy.output";
				const button = createButton(block as Element, translate(key), newlineAtEnd);
				placeSampleButton(heading as Element, button);
				buttons.set(block as Element, button);
			}
		});

		return () => {
			stop();
			for (const button of buttons.values()) button.remove();
		};
	},
});
