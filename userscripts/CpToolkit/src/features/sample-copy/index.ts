import {defineFeature} from "@application/feature/definition";
import {PAGE_BUTTON_CLASS} from "@ui/button/page-button";
import {h} from "@ui/element";

const COPIED_LABEL_MS = 1500;

export const sampleCopy = defineFeature({
	id: "sample-copy",
	title: "sampleCopy.title",
	description: "sampleCopy.description",
	category: "category.statement",
	defaultEnabled: true,
	routes: ["aoj:page", "libraryChecker:page"],
	phase: "ready",
	options: {},
	live: true,
	start({clipboard, translate, watchSampleBlocks}) {
		const buttons = new Map<Element, HTMLButtonElement>();

		const createButton = (block: Element): HTMLButtonElement => {
			const label = translate("statementCopy.copy");
			const button = h("button", {type: "button", className: `btn btn-default btn-sm cp-sample-copy ${PAGE_BUTTON_CLASS}`, textContent: label});
			button.addEventListener("click", (event) => {
				event.preventDefault();
				// 画面の中身だけが書き換わることがあるので、押した時点の内容を写す
				clipboard.write(block.textContent ?? "");
				button.textContent = translate("statementCopy.copied");
				setTimeout(() => {
					button.textContent = label;
				}, COPIED_LABEL_MS);
			});
			return button;
		};

		const stop = watchSampleBlocks((found) => {
			const blocks = new Set(found as readonly Element[]);
			for (const [block, button] of buttons) {
				if (blocks.has(block) && button.isConnected) continue;
				button.remove();
				buttons.delete(block);
			}
			for (const block of blocks) {
				if (buttons.has(block)) continue;
				const button = createButton(block);
				block.before(button);
				buttons.set(block, button);
			}
		});

		return () => {
			stop();
			for (const button of buttons.values()) button.remove();
		};
	},
});
