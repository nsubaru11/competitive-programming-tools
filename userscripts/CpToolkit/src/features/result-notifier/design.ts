import {replacedToastPlaceOption} from "@domain/settings/toast-place";
import {defineFeature} from "@application/feature/definition";
import {resolveToastPlace} from "@ui/toast/toast";
import {announceOptions, notifyDesktop, showResultToast} from "./announce";

export const notificationDesign = defineFeature({
	id: "notification-design",
	title: "notificationDesign.title",
	description: "notificationDesign.description",
	category: "category.submission",
	// サイトがもともと出す通知を変えるので、選んだ人だけに適用する
	defaultEnabled: false,
	// yukicoder は、判定が出るまでに別のページへ移っても通知を置き換えられるよう、全ページで動かす
	routes: ["codeforces:page", "yukicoder:page"],
	phase: "ready",
	// 位置を「サイトの通知のまま」にしても、デスクトップ通知は使える
	options: {...announceOptions, notification: replacedToastPlaceOption},
	live: true,
	start({options, notifier, siteNotice}) {
		const source = siteNotice();
		if (!source) return () => undefined;
		let active = true;
		// サイトの通知を隠したらすぐに通知の文だけで出し、問題名や時間が読めたら同じ通知を書き換える。
		// デスクトップ通知は書き換えられないので、詳しい結果を待って出す
		const stop = source.watch(({summary, detail}) => {
			if (!active) return;
			const rewrite = showResultToast(summary, options);
			void detail.then((result) => {
				if (!active) return;
				rewrite(result);
				notifyDesktop(result, options, notifier, `notification-design:${result.url}`);
			});
		}, () => resolveToastPlace(options.notification) !== "off");
		return () => {
			active = false;
			stop();
		};
	},
});
