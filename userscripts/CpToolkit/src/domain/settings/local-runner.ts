import {isHttpUrl} from "@cp-tools/shared";
import {option, sharedAcrossSites} from "./option";

/** 接続先の設定と、実行先を選ぶ画面で同じ既定値を使う。 */
export const localRunnerSettings = {
	id: "local-runner",
	defaultEnabled: true,
	options: {
		url: sharedAcrossSites(option.text("http://localhost:8080", "localRunner.url", {validate: isHttpUrl, invalidMessage: "localRunner.urlInvalid" as const})),
	},
} as const;
