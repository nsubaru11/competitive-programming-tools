import {defineFeature} from "@application/feature/definition";
import {announceOptions, announceResult} from "./announce";

export const notificationDesign = defineFeature({
	id: "notification-design",
	title: "notificationDesign.title",
	description: "notificationDesign.description",
	category: "category.submission",
	// サイトがもともと出す通知を変えるので、選んだ人だけに適用する
	defaultEnabled: false,
	routes: ["codeforces:page", "yukicoder:problem", "yukicoder:submission"],
	phase: "ready",
	options: announceOptions,
	live: true,
	start({options, notifier, siteNotice}) {
		const source = siteNotice();
		if (!source) return () => undefined;
		let active = true;
		const stop = source.watch((result) => void result.then((value) => {
			if (active) announceResult(value, options, notifier, `notification-design:${value.url}`);
		}));
		return () => {
			active = false;
			stop();
		};
	},
});
