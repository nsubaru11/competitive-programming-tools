import {defineFeature} from "@application/feature/definition";
import type {SampleBlockRef} from "@application/ports/judge-site";
import {PAGE_BUTTON_CLASS, showCopied} from "@ui/button/page-button";
import {placeSampleButton} from "@ui/button/sample-buttons";
import {h} from "@ui/element";

export const sampleCopy = defineFeature({
	id: "sample-copy",
	title: "sampleCopy.title",
	description: "sampleCopy.description",
	category: "category.statement",
	defaultEnabled: true,
	routes: ["aoj:page", "libraryChecker:page", "yukicoder:problem", "codeforces:problem"],
	phase: "ready",
	options: {},
	live: true,
	start({clipboard, translate, watchSampleBlocks}) {
		const buttons = new Map<Element, HTMLButtonElement>();

		const createButton = ({block, read, newlineAtEnd}: SampleBlockRef, label: string): HTMLButtonElement => {
			const button = h("button", {type: "button", className: `btn btn-default btn-sm cp-sample-copy cp-copy ${PAGE_BUTTON_CLASS}`, textContent: label});
			button.addEventListener("click", (event) => {
				event.preventDefault();
				// 画面の中身だけが書き換わることがあるので、押した時点の内容を写す
				const text = read ? read() : (block as Element).textContent ?? "";
				clipboard.write(newlineAtEnd && !text.endsWith("\n") ? `${text}\n` : text);
				showCopied(button);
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
			for (const ref of found) {
				const {heading, block, part} = ref;
				if (buttons.has(block as Element)) continue;
				// 見出しが入力と出力で同じサイトは、ボタンの名前でどちらを写すか分ける
				const shared = found.filter((other) => other.heading === heading).length > 1;
				const key = !shared ? "statementCopy.copy" : part === "input" ? "sampleCopy.input" : "sampleCopy.output";
				const button = createButton(ref, translate(key));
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
