import {normalize} from "./label";

/** 検索の言葉。"" で囲んだものは isPhrase にし、英字1文字でも問題の記号とみなさない。 */
export type Word = {readonly text: string; readonly isPhrase: boolean};

/** 空白かカンマで区切る。"" で囲んだところは区切らない。閉じていなければ、最後までを1つとみなす。 */
export function wordsOf(input: string): readonly Word[] {
	return [...input.normalize("NFKC").matchAll(/["“”]([^"“”]*)["“”]?|[^\s,、"“”]+/g)]
		.map(([word, phrase]) => ({text: normalize(phrase ?? word), isPhrase: phrase !== undefined}))
		.filter(({text}) => text !== "");
}
