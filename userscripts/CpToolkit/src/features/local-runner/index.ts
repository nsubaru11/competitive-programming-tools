import {localRunnerSettings} from "@domain/settings/local-runner";
import {defineFeature} from "@application/feature/definition";

/** Java の変換と EasyTest が共用する接続先。ここを OFF にすると Local Runner を使わない。 */
export const localRunner = defineFeature({
	...localRunnerSettings,
	title: "localRunner.title",
	description: "localRunner.description",
	category: "category.execution",
	routes: ["atcoder:contest", "codeforces:page", "yukicoder:problem", "aoj:page", "libraryChecker:page", "paiza:page"],
	phase: "ready",
	live: true,
	start() {
		return () => undefined;
	},
});
