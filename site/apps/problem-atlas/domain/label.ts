/** 解法やデータ構造の名前。分野から細かい技法へ、木の形に並べる。 */
export type Label = {
	/** URL に使う名前。公開した後は変えない。 */
	readonly id: string;
	readonly name: string;
	/** 別の呼び方と、含むもの。 */
	readonly aliases: readonly string[];
	/** 親の id。先頭が主な親で、いちばん上のラベルには無い。 */
	readonly parents: readonly string[];
};

/** ラベルの親子の関係。 */
export interface LabelTree {
	/** いちばん上のラベル。 */
	readonly roots: readonly Label[];

	find(id: string): Label | undefined;

	/** すぐ下のラベル。親が2つあるラベルは、どちらの親からも返す。 */
	childrenOf(id: string): readonly Label[];

	/** 自分と、すべての先祖の id。 */
	lineageOf(id: string): ReadonlySet<string>;

	/** いちばん上から主な親までの名前。 */
	pathOf(id: string): readonly string[];

	/** 選んだラベルに1つ足す。親子を両方選んでも条件は変わらないので、足すラベルの先祖と子孫は外す。 */
	add(selected: readonly string[], id: string): readonly string[];

	/** 名前か別名に text を含むラベル。名前が text で始まるもの、名前に含むもの、別名に含むものの順に並べる。 */
	search(text: string): readonly Label[];
}

/** 全角と半角、大文字と小文字の違いと、空白やハイフンの有無の違いを無くす。 */
export function normalize(text: string): string {
	return text.normalize("NFKC").toLowerCase().replaceAll(/[\s\-–・'’]+/g, "");
}

export function createLabelTree(labels: readonly Label[]): LabelTree {
	const byId = new Map(labels.map(label => [label.id, label]));
	const children = new Map<string, Label[]>(labels.map(({id}) => [id, []]));
	for (const label of labels) for (const parent of label.parents) children.get(parent)!.push(label);
	const names = labels.map(label => ({label, name: normalize(label.name), others: [label.id, ...label.aliases].map(normalize)}));

	const lineages = new Map<string, ReadonlySet<string>>();
	const lineageOf = (id: string): ReadonlySet<string> => {
		const known = lineages.get(id);
		if (known) return known;
		const lineage = new Set([id, ...(byId.get(id)?.parents ?? []).flatMap(parent => [...lineageOf(parent)])]);
		lineages.set(id, lineage);
		return lineage;
	};
	const pathOf = (id: string): readonly string[] => {
		const parent = byId.get(byId.get(id)?.parents[0] ?? "");
		return parent ? [...pathOf(parent.id), parent.name] : [];
	};
	return {
		roots: labels.filter(({parents}) => parents.length === 0),
		find: id => byId.get(id),
		childrenOf: id => children.get(id) ?? [],
		lineageOf,
		pathOf,
		add: (selected, id) => [...selected.filter(other => !lineageOf(id).has(other) && !lineageOf(other).has(id)), id],
		search: text => {
			const word = normalize(text);
			if (word === "") return [];
			const rankOf = ({name, others}: typeof names[number]): number => name.startsWith(word) ? 0 : name.includes(word) ? 1 : others.some(other => other.includes(word)) ? 2 : 3;
			return names.map(entry => ({label: entry.label, rank: rankOf(entry)})).filter(({rank}) => rank < 3).toSorted((a, b) => a.rank - b.rank).map(({label}) => label);
		},
	};
}
