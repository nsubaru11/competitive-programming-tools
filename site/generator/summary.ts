import {Html} from "./html";
import {plainText} from "./tables";

/** 段落の文字。数式の中の空きは空白にし、文書での改行は、英数字の間でだけ空白にする。 */
function textOf(paragraph: string): string {
	return plainText(new Html(paragraph.replace(/<mspace\b[^>]*>/g, " ")))
		.replace(/([!-~])\s*\n\s*(?=[!-~])/g, "$1 ")
		.replace(/\s*\n\s*/g, "");
}

/**
 * 変換した本文の冒頭から、ページの概要にする段落を選ぶ。概要のための文章は、文書とは別に書かない。
 * 探すのは、2つ目の h2 の前まで。リンクを並べただけの段落、画像の説明、箇条書きは選ばず、文が無ければ null にする。
 */
export function readSummary({text}: Html): Html | null {
	const second = [...text.matchAll(/<h2\b/g)][1];
	const paragraphs = text.slice(0, second?.index).matchAll(/(?<!<li>\s*)<p>([\s\S]*?)<\/p>/g);
	for (const [, content = ""] of paragraphs) {
		const isSentence = /[。.!?！？]$/.test(textOf(content.replace(/<a\b[\s\S]*?<\/a>/g, "")));
		if (isSentence && !content.includes("<img")) return new Html(textOf(content));
	}
	return null;
}
