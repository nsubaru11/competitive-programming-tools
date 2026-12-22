import {h} from "@ui/element";

type Site = {readonly id: string; readonly name: string};

type SiteTabsOptions = {
	readonly label: string;
	/** 表示中のページのサイト。タブに印を付ける。 */
	readonly current: string | null;
	readonly onSelect: (id: string) => void;
};

type SiteTabs = {
	readonly element: HTMLElement;
	render(sites: readonly Site[], selected: string | null): void;
};

/** サイトを切り替えるタブ。設定画面とテンプレートの画面で使う。見た目は site-tabs.css。 */
export function createSiteTabs({label, current, onSelect}: SiteTabsOptions): SiteTabs {
	const element = h("div", {className: "site-tabs", role: "tablist"});
	element.setAttribute("aria-label", label);
	return {
		element,
		render(sites: readonly Site[], selected: string | null): void {
			element.replaceChildren(...sites.map(({id, name}) => {
				const tab = h("button", {type: "button", role: "tab", textContent: name, onclick: () => onSelect(id)});
				tab.dataset.site = id;
				tab.setAttribute("aria-selected", String(id === selected));
				if (id === current) tab.setAttribute("aria-current", "page");
				return tab;
			}));
		},
	};
}
