import {beforeEach, describe, expect, mock, test} from "bun:test";
import {judges} from "@catalog/judges";
import {createTranslator} from "@catalog/messages";
import {readRunnerOrders} from "@domain/execution/runner-order";
import {matchPage} from "@domain/page/route";
import {asButtons, onSites, option, sharedAcrossSites, shownWhen} from "@domain/settings/option";
import {defineFeature, type Feature} from "@application/feature/definition";
import {FeatureRuntime} from "@application/feature/runtime";
import {SettingsService} from "@application/settings/settings-service";
import type {UpdateChecker} from "@application/update/update-checker";
import {easyTest} from "@features/easy-test/index";
import {parseEndpoint} from "@features/settings-panel/endpoint";
import {createSettingsPanel} from "@features/settings-panel/index";
import {addNavigationEntry} from "@features/settings-panel/navigation-entry";
import {createRunnerOrder} from "@features/settings-panel/runner-order";
import {stringCopy} from "@features/string-copy/index";
import {registerShortcut} from "@ui/shortcuts";
import {pressKey, wait} from "../support/dom";
import {createFakeServices, createFakeUpdates, FakeHttpClient, immediateLifecycle, MemoryStore, RecordingLogger} from "../support/fakes";

const translate = createTranslator(() => "ja");

function expandOptions(root: ShadowRoot): void {
	for (const section of root.querySelectorAll<HTMLDetailsElement>("details.feature-options")) {
		section.open = true;
		section.dispatchEvent(new Event("toggle"));
	}
}

const metadata = {
	description: "wideLayout.description",
	category: "category.layout",
	routes: ["atcoder:page"],
	phase: "start",
	defaultEnabled: true,
} as const;

const liveFeature = defineFeature({
	...metadata,
	id: "live",
	title: "wideLayout.title",
	options: {width: option.text("50%", "wideLayout.width", {validate: value => value.endsWith("%")})},
	live: true,
	start: () => () => {
	},
});

const reloadFeature = defineFeature({
	...metadata,
	id: "reload",
	title: "wideLayout.title",
	options: {},
	start: () => {
	},
});

const failingFeature = defineFeature({
	...metadata,
	id: "failing",
	title: "wideLayout.title",
	options: {},
	start: () => {
		throw new Error("boom");
	},
});

describe("設定画面", () => {
	let settings: SettingsService;
	let runtime: FeatureRuntime;

	test("画面内の通知の表示先とサイズ、成功音とエラー音を個別に保存する", async () => {
		const root = await openPanel([liveFeature]);
		const select = root.querySelector<HTMLSelectElement>(".toast-settings select")!;
		expect(select.value).toBe("top-left");
		expect([...select.options].map(({value}) => value)).toEqual(["top-left", "top-right", "bottom-left", "bottom-right", "off"]);
		select.value = "off";
		select.dispatchEvent(new Event("change"));
		expect(settings.storedOptions("toast")).toEqual({place: "off"});
		const size = query<HTMLSelectElement>(root, ".toast-settings .field-select:nth-child(2) select");
		expect(size.value).toBe("normal");
		expect([...size.options].map(({value}) => value)).toEqual(["small", "normal", "large"]);
		size.value = "large";
		size.dispatchEvent(new Event("change"));

		const sounds = [...root.querySelectorAll<HTMLInputElement>(".toast-settings input[type=checkbox]")];
		expect(sounds.map(input => input.checked)).toEqual([false, false]);
		toggle(sounds[0]!);
		expect(settings.storedOptions("toast")).toEqual({place: "off", size: "large", successSound: true});
		toggle(sounds[1]!);
		toggle(sounds[0]!);
		expect(settings.storedOptions("toast")).toEqual({place: "off", size: "large", successSound: false, errorSound: true});
	});

	test("通知の表示秒数は既定が5秒で、1〜60の整数だけを保存する", async () => {
		const root = await openPanel([liveFeature]);
		const input = query<HTMLInputElement>(root, ".toast-settings input[type=number]");
		expect(input.valueAsNumber).toBe(5);
		for (const [value, saved] of [[1, 1], [60, 60], [7, 7], [0, 7], [61, 7], [1.5, 7]] as const) {
			input.value = String(value);
			input.dispatchEvent(new Event("change"));
			expect(settings.storedOptions("toast")).toEqual({durationSeconds: saved});
		}
	});

	test("コピー機能の詳細設定の最後に、共通の通知先を非表示の既定値で出す", async () => {
		const root = await openPanel([stringCopy]);
		const field = root.querySelector(".feature-fields")?.lastElementChild;
		const select = field?.querySelector("select");
		expect(field?.querySelector(".field-label")?.textContent).toBe(translate("toast.place"));
		expect(select?.value).toBe("off");
		expect([...(select?.options ?? [])].map(({value}) => value)).toEqual([
			"inherit", "top-left", "top-right", "bottom-left", "bottom-right", "off",
		]);
	});

	async function openPanel(features: readonly Feature[], expand = true): Promise<ShadowRoot> {
		settings = new SettingsService(new MemoryStore());
		runtime = new FeatureRuntime({
			features,
			page: matchPage(judges, "https://atcoder.jp/home"),
			lifecycle: immediateLifecycle,
			settings,
			services: createFakeServices(),
			logger: new RecordingLogger(),
		});
		runtime.start();
		await runtime.settled();
		createSettingsPanel({features, settings, runtime, translate, updates: createFakeUpdates()}).open();
		const host = document.body.lastElementChild;
		if (!host?.shadowRoot) throw new Error("設定画面が表示されていません");
		if (expand) expandOptions(host.shadowRoot);
		return host.shadowRoot;
	}

	test("Easy Test+ の専用画面は登録した接続先のホストとポートだけを表示する", async () => {
		const root = await openPanel([easyTest]);
		settings.setOption("local-runner", "url", "https://example.org:8123/path?item=hidden");
		query<HTMLButtonElement>(root, ".feature-options button").click();
		const dialog = document.body.lastElementChild!.shadowRoot!.querySelector("dialog")!;
		expect(dialog.textContent).toContain("example.org:8123");
		expect(dialog.textContent).not.toContain("hidden");
		expect(dialog.querySelector(".runner-order")).not.toBeNull();
		dialog.close();
	});

	test("詳細設定は初めて開いた時点の値で作り、再び開いても作り直さない", async () => {
		const root = await openPanel([liveFeature], false);
		expect(root.querySelector(".feature-fields")).toBeNull();
		settings.setOption("live", "width", "80%");
		expandOptions(root);
		const input = query<HTMLInputElement>(root, ".feature-fields input");
		expect(input.value).toBe("80%");
		query<HTMLDetailsElement>(root, ".feature-options").open = false;
		expandOptions(root);
		expect(root.querySelector(".feature-fields input")).toBe(input);
		expect(root.querySelectorAll(".feature-fields")).toHaveLength(1);
	});

	const query = <T extends Element>(root: ParentNode, selector: string): T => {
		const element = root.querySelector<T>(selector);
		if (!element) throw new Error(`${selector} が見つかりません`);
		return element;
	};

	const toggle = (input: HTMLInputElement): void => {
		input.checked = !input.checked;
		input.dispatchEvent(new Event("change", {bubbles: true}));
	};

	test("機能の一覧と状態を表示する", async () => {
		const root = await openPanel([liveFeature]);
		expect(query(root, "h3").textContent).toBe(translate("category.layout"));
		expect(query(root, ".feature-title").textContent).toBe(translate("wideLayout.title"));
		expect(query(root, ".status").textContent).toBe(translate("status.running"));
		expect(query(root, ".footer-version .version-text").textContent).toBe("v1.2.3");
		expect(query<HTMLDialogElement>(root, "dialog").open).toBe(true);
	});

	const UPDATE_HOST = {updateUrl: "https://updates.example/tool.meta.js", downloadUrl: "https://updates.example/tool.user.js"};
	const DAY_MS = 24 * 60 * 60 * 1000;

	const openPanelWith = (updates: UpdateChecker): {root: ShadowRoot; reopen: () => void} => {
		const features = [liveFeature];
		settings = new SettingsService(new MemoryStore());
		runtime = new FeatureRuntime({
			features,
			page: matchPage(judges, "https://atcoder.jp/home"),
			lifecycle: immediateLifecycle,
			settings,
			services: createFakeServices(),
			logger: new RecordingLogger(),
		});
		const panel = createSettingsPanel({features, settings, runtime, translate, updates});
		panel.open();
		const root = document.body.lastElementChild?.shadowRoot;
		if (!root) throw new Error("設定画面が表示されていません");
		return {
			root,
			reopen: () => {
				query<HTMLDialogElement>(root, "dialog").close();
				panel.open();
			},
		};
	};

	test("自動確認で見つけた更新を設定画面の下部に出し、開く操作では通信しない", async () => {
		let status = 200;
		const http = new FakeHttpClient(() => ({status, text: "// @version 1.3.0\n"}));
		const updates = createFakeUpdates({host: UPDATE_HOST, http});
		const {root, reopen} = openPanelWith(updates);
		const feedback = query<HTMLElement>(root, ".update-feedback");

		// 確認していない間は、案内も確認のボタンも出さない
		expect(http.requests).toEqual([]);
		expect(feedback.hidden).toBe(true);
		expect(feedback.textContent).toBe("");
		expect(root.querySelector(".footer-version button")).toBeNull();
		const versionLink = query<HTMLAnchorElement>(root, ".footer-version .changelog-link");
		expect(versionLink.textContent).toBe(translate("update.changelog"));
		expect(versionLink.href).toBe(`${translate("update.changelogUrl")}#123`);

		// 開いたまま自動確認が終わっても反映する
		await updates.check(DAY_MS);
		expect(feedback.hidden).toBe(false);
		expect(feedback.textContent).toContain(`${translate("update.available")} v1.3.0`);
		const link = query<HTMLAnchorElement>(feedback, "a.primary");
		expect(link.textContent).toBe(translate("update.install"));
		expect(link.href).toBe(UPDATE_HOST.downloadUrl);
		expect(link.target).toBe("_blank");
		const changes = query<HTMLAnchorElement>(feedback, ".changes-link");
		expect(changes.textContent).toBe(translate("update.changes"));
		expect(changes.href).toBe(`${translate("update.changelogUrl")}#130`);

		// 知らせた後も、次の確認に失敗した後も、更新するまで残す
		expect(updates.claimNotification()).toBe(true);
		status = 503;
		expect((await updates.check(2 * DAY_MS)).outcome).toBe("failed");
		reopen();
		expect(feedback.textContent).toContain("v1.3.0");
		expect(http.requests).toHaveLength(2);
	});

	test("開くたびに、記憶しているバージョンと比べ直す", () => {
		const state = new MemoryStore();
		const {root, reopen} = openPanelWith(createFakeUpdates({host: UPDATE_HOST, state}));
		const feedback = query<HTMLElement>(root, ".update-feedback");
		state.set("update:state", {latest: "1.3.0", checkedAt: 0, notified: ""});
		reopen();
		expect(feedback.textContent).toContain("v1.3.0");
		state.set("update:state", {latest: "1.2.3", checkedAt: 0, notified: ""});
		reopen();
		expect(feedback.hidden).toBe(true);
	});

	test("入手先が分からなければ、更新の案内だけを出す", async () => {
		const updates = createFakeUpdates({
			host: {updateUrl: UPDATE_HOST.updateUrl},
			http: new FakeHttpClient(() => ({status: 200, text: "// @version 1.3.0\n"})),
		});
		await updates.check(DAY_MS);
		const feedback = query(openPanelWith(updates).root, ".update-feedback");
		expect(feedback.textContent).toBe(`${translate("update.available")} v1.3.0`);
		expect(feedback.querySelector("a")).toBeNull();
	});

	test("開発版は、手元のビルドを確かめるボタンを出す", async () => {
		const builtAt = "2026-12-04T02:00:00.000Z";
		let latest = builtAt;
		let status = 0;
		const http = new FakeHttpClient(() => ({status, text: `// @buildTime ${latest}\n`}));
		const {root} = openPanelWith(createFakeUpdates({developmentBuild: {url: "file:///C:/dev/CpToolkit.body.js", builtAt}, http}));
		const feedback = query<HTMLElement>(root, ".update-feedback");
		const button = query<HTMLButtonElement>(root, ".footer-version button");
		expect(button.textContent).toBe(translate("update.check"));

		button.focus();
		button.click();
		button.click();
		expect(http.requests).toHaveLength(1);
		expect(button.getAttribute("aria-disabled")).toBe("true");
		expect(feedback.textContent).toBe(translate("update.checking"));
		await wait(0);
		expect(feedback.textContent).toBe(translate("update.upToDate"));
		expect(button.hasAttribute("aria-disabled")).toBe(false);
		expect(root.activeElement).toBe(button);

		latest = "2026-12-04T02:00:00.001Z";
		button.click();
		await wait(0);
		expect(feedback.textContent).toBe(translate("update.localBuildAvailable"));

		status = 404;
		button.click();
		await wait(0);
		expect(feedback.textContent).toBe(translate("update.failed"));
	});

	test("画面を作った後にページの言語が決まっても、開いた時点の言語で表示する", async () => {
		// document-start の時点ではページの言語を読めず、ブラウザの言語になる
		let locale: "ja" | "en" = "en";
		const features = [reloadFeature];
		settings = new SettingsService(new MemoryStore());
		runtime = new FeatureRuntime({
			features,
			page: matchPage(judges, "https://atcoder.jp/home"),
			lifecycle: immediateLifecycle,
			settings,
			services: createFakeServices(),
			logger: new RecordingLogger(),
		});
		const panel = createSettingsPanel({
			features,
			settings,
			runtime,
			translate: createTranslator(() => locale),
			updates: createFakeUpdates(),
		});
		locale = "ja";
		panel.open();

		const root = document.body.lastElementChild?.shadowRoot;
		if (!root) throw new Error("設定画面が表示されていません");
		expect(query(root, ".notice").textContent).toBe(translate("settings.reloadNotice"));
		expect(query(root, ".error").textContent).toBe(translate("settings.importFailed"));
	});

	test("機能がなければその旨を表示する", async () => {
		const root = await openPanel([]);
		expect(query(root, ".empty").textContent).toBe(translate("settings.empty"));
	});

	test("スイッチで ON/OFF を保存し、状態を更新する", async () => {
		const root = await openPanel([liveFeature]);
		const input = query<HTMLInputElement>(root, "input[role=switch]");
		expect(input.checked).toBe(true);

		toggle(input);
		await runtime.settled();
		expect(settings.isEnabled("live", true)).toBe(false);
		expect(query(root, ".status").textContent).toBe(translate("status.disabled"));
	});

	test("再読み込みが必要になると、足元の再読み込みボタンの横に案内を表示する", async () => {
		const root = await openPanel([reloadFeature]);
		const notice = query<HTMLElement>(root, ".notice");
		expect(notice.hidden).toBe(true);
		expect(notice.closest(".modal-body")).toBeNull();
		expect(notice.previousElementSibling?.textContent).toBe(translate("settings.reload"));

		toggle(query<HTMLInputElement>(root, "input[role=switch]"));
		await runtime.settled();
		expect(notice.hidden).toBe(false);
		expect(query(root, ".status").textContent).toBe(translate("status.reloadRequired"));
	});

	test("起動に失敗した機能は原因を確認できる", async () => {
		const root = await openPanel([failingFeature]);
		const status = query<HTMLElement>(root, ".status");
		expect(status.textContent).toBe(translate("status.failed"));
		expect(status.title).toBe("Error: boom");
	});

	test("正しい値は保存し、不正な値は保存せずに知らせる", async () => {
		const root = await openPanel([liveFeature]);
		const input = query<HTMLInputElement>(root, ".feature-fields input");
		const error = query<HTMLElement>(root, ".field-error");
		expect(input.value).toBe("50%");

		input.value = "1200px";
		input.dispatchEvent(new Event("change", {bubbles: true}));
		expect(error.hidden).toBe(false);
		expect(settings.storedOptions("live")).toBeUndefined();

		input.value = "80%";
		input.dispatchEvent(new Event("change", {bubbles: true}));
		expect(error.hidden).toBe(true);
		expect(settings.storedOptions("live")).toEqual({width: "80%"});
	});

	test("入力の途中でも不正な値を知らせ、保存はしない", async () => {
		const root = await openPanel([liveFeature]);
		const input = query<HTMLInputElement>(root, ".feature-fields input");
		const error = query<HTMLElement>(root, ".field-error");

		input.value = "1200px";
		input.dispatchEvent(new Event("input", {bubbles: true}));
		expect(error.hidden).toBe(false);
		expect(input.getAttribute("aria-invalid")).toBe("true");

		input.value = "80%";
		input.dispatchEvent(new Event("input", {bubbles: true}));
		expect(error.hidden).toBe(true);
		expect(settings.storedOptions("live")).toBeUndefined();
	});

	test("チェックボックスは見出しの前に置き、条件付きの項目は指定の値のときだけ出す", async () => {
		const root = await openPanel([defineFeature({
			...metadata,
			id: "conditional",
			title: "wideLayout.title",
			options: {
				custom: option.boolean(false, "stringCopy.mathNumbers"),
				prefix: shownWhen(option.text("", "stringCopy.customBefore", {paired: true}), "custom", true),
				suffix: shownWhen(option.text("", "stringCopy.largeIntegerSuffix"), "custom", true),
			},
			live: true,
			start: () => () => {
			},
		})]);
		const checkbox = query<HTMLInputElement>(root, ".field-boolean input");
		const prefix = query<HTMLElement>(root, ".field-paired");
		const suffix = query<HTMLElement>(root, ".field-text:not(.field-paired)");
		expect(suffix.querySelector(".field-label")?.textContent).toBe(translate("stringCopy.largeIntegerSuffix"));
		expect(checkbox.nextElementSibling?.textContent).toBe(translate("stringCopy.mathNumbers"));
		expect(prefix.hidden).toBe(true);
		expect(suffix.hidden).toBe(true);

		checkbox.checked = true;
		checkbox.dispatchEvent(new Event("change", {bubbles: true}));
		expect(prefix.hidden).toBe(false);
		expect(suffix.hidden).toBe(false);
	});

	test("ボタンで選ぶ ON/OFF の項目は、押した方を保存し、項目名では切り替えない", async () => {
		const root = await openPanel([defineFeature({
			...metadata,
			id: "toggle",
			title: "wideLayout.title",
			options: {
				recent: asButtons(option.boolean(true, "ratingGraph.recentByDefault"), {
					off: "ratingGraph.showAll",
					on: "ratingGraph.showRecent",
				}),
			},
			live: true,
			start: () => () => {
			},
		})]);
		const [all, recent] = [...root.querySelectorAll<HTMLButtonElement>(".segmented button")];
		expect(recent?.getAttribute("aria-pressed")).toBe("true");
		query<HTMLElement>(root, ".feature-fields .field-label").click();
		expect(settings.storedOptions("toggle")).toBeUndefined();

		all?.click();
		expect(all?.getAttribute("aria-pressed")).toBe("true");
		expect(recent?.getAttribute("aria-pressed")).toBe("false");
		expect(settings.storedOptions("toggle")).toEqual({recent: false});
	});

	test("機能が用意した案内があれば、不正な値のときに表示する", async () => {
		const root = await openPanel([defineFeature({
			...metadata,
			id: "messaged",
			title: "wideLayout.title",
			options: {
				range: option.text("20", "ratingGraph.recentRange", {invalidMessage: "ratingGraph.recentRangeInvalid"}),
			},
			live: true,
			start: () => () => {
			},
		})]);
		expect(query<HTMLElement>(root, ".field-error").textContent).toBe(translate("ratingGraph.recentRangeInvalid"));
	});

	test("初期化すると入力欄も既定値に戻る", async () => {
		const confirmMock = mock(() => true);
		const originalConfirm = window.confirm;
		window.confirm = confirmMock;
		try {
			const root = await openPanel([liveFeature]);
			settings.setOption("live", "width", "80%");
			const resetButton = [...root.querySelectorAll("button")]
				.find(button => button.textContent === translate("settings.reset"));
			resetButton?.click();
			expandOptions(root);

			expect(confirmMock).toHaveBeenCalledTimes(1);
			expect(query<HTMLInputElement>(root, ".feature-fields input").value).toBe("50%");
		} finally {
			window.confirm = originalConfirm;
		}
	});
});

describe("サイトごとの設定画面", () => {
	const sites = [{id: "atcoder", name: "AtCoder"}, {id: "codeforces", name: "Codeforces"}, {id: "paiza", name: "paiza"}];
	const both = defineFeature({
		...metadata,
		id: "both",
		title: "keyboardShortcuts.title",
		routes: ["atcoder:page", "codeforces:page"],
		options: {
			key: option.text("Ctrl+I", "keyboardShortcuts.openSettings"),
			editorial: onSites(option.text("Ctrl+E", "keyboardShortcuts.openEditorial"), ["atcoder"]),
			url: sharedAcrossSites(option.text("http://localhost:8080", "localRunner.url")),
		},
		live: true,
		start: () => () => {
		},
	});

	async function open(): Promise<{root: ShadowRoot; settings: SettingsService}> {
		const settings = new SettingsService(new MemoryStore());
		const features = [both, liveFeature];
		const runtime = new FeatureRuntime({
			features,
			page: matchPage(judges, "https://atcoder.jp/home"),
			lifecycle: immediateLifecycle,
			settings: settings.forSite("atcoder"),
			services: createFakeServices(),
			logger: new RecordingLogger(),
		});
		runtime.start();
		await runtime.settled();
		createSettingsPanel({features, settings, sites, currentSite: "atcoder", runtime, translate, updates: createFakeUpdates()}).open();
		const root = document.body.lastElementChild?.shadowRoot;
		if (!root) throw new Error("設定画面が表示されていません");
		return {root, settings};
	}

	const titles = (root: ShadowRoot) => [...root.querySelectorAll(".feature-title")].map(({textContent}) => textContent);
	const labels = (root: ShadowRoot) => [...root.querySelectorAll(".feature-fields label")].map(label => label.textContent);
	const tab = (root: ShadowRoot, name: string) => [...root.querySelectorAll<HTMLButtonElement>(".site-tabs button")].find(({textContent}) => textContent === name);

	test("表示中のサイトを選んで開き、機能が動くサイトのタブだけを出す", async () => {
		const {root} = await open();
		expect([...root.querySelectorAll(".site-tabs button")].map(({textContent}) => textContent)).toEqual(["AtCoder", "Codeforces"]);
		expect(tab(root, "AtCoder")?.getAttribute("aria-selected")).toBe("true");
		expect(titles(root)).toEqual([translate("keyboardShortcuts.title"), translate("wideLayout.title")]);
	});

	test("ほかのサイトでは、そのサイトで動く機能と項目だけを出し、動作の状態は出さない", async () => {
		const {root} = await open();
		expandOptions(root);
		expect(labels(root).some(label => label?.includes(translate("keyboardShortcuts.openEditorial")))).toBe(true);
		tab(root, "Codeforces")?.click();
		expandOptions(root);
		expect(titles(root)).toEqual([translate("keyboardShortcuts.title")]);
		expect(labels(root).some(label => label?.includes(translate("keyboardShortcuts.openEditorial")))).toBe(false);
		expect(root.querySelector<HTMLElement>(".status")?.hidden).toBe(true);
	});

	test("バックアップの操作は機能の一覧の一番下に置き、下の欄には再読み込みのボタンを置く", async () => {
		const {root} = await open();
		const last = [...root.querySelectorAll(".category")].at(-1);
		expect(last?.querySelector("h3")?.textContent).toBe(translate("settings.backup"));
		expect([...last!.querySelectorAll("button")].map(({textContent}) => textContent))
			.toEqual([translate("settings.export"), translate("settings.import"), translate("settings.reset")]);
		tab(root, "Codeforces")?.click();
		expect([...root.querySelectorAll(".category")].at(-1)?.querySelector("h3")?.textContent).toBe(translate("settings.backup"));
		expect([...root.querySelectorAll(".modal-footer button, footer button")].some(({textContent}) => textContent === translate("settings.reload"))).toBe(true);
	});

	test("値と ON/OFF はサイトごとに保存し、共通の項目は全サイトに保存する", async () => {
		const {root, settings} = await open();
		tab(root, "Codeforces")?.click();
		expandOptions(root);
		const [key, url] = [...root.querySelectorAll<HTMLInputElement>(".feature-fields input")];
		key!.value = "Alt+S";
		key!.dispatchEvent(new Event("change", {bubbles: true}));
		url!.value = "http://localhost:9000";
		url!.dispatchEvent(new Event("change", {bubbles: true}));
		const toggle = root.querySelector<HTMLInputElement>("input[role=switch]")!;
		toggle.checked = false;
		toggle.dispatchEvent(new Event("change", {bubbles: true}));

		expect(settings.forSite("codeforces").storedOptions("both")).toEqual({key: "Alt+S", url: "http://localhost:9000"});
		expect(settings.forSite("codeforces").isEnabled("both", true)).toBe(false);
		expect(settings.forSite("atcoder").storedOptions("both")).toEqual({url: "http://localhost:9000"});
		expect(settings.forSite("atcoder").isEnabled("both", true)).toBe(true);
	});
});

describe("ショートカットキーの設定", () => {
	const global = {title: "keyboardShortcuts.groupGlobal"} as const;
	const problem = {
		title: "keyboardShortcuts.groupProblem",
		note: {message: "keyboardShortcuts.groupProblemNote", sites: ["atcoder"]},
	} as const;
	const keys = defineFeature({
		...metadata,
		id: "keys",
		title: "keyboardShortcuts.title",
		options: {
			open: option.shortcut("Ctrl+I", "keyboardShortcuts.openSettings", {group: global}),
			testAll: option.shortcut("Alt+Enter", "keyboardShortcuts.testAll", {group: problem}),
			copy: option.shortcut("Ctrl+Alt", "keyboardShortcuts.copyInput", {group: problem, suffixes: ["1", "2"]}),
		},
		live: true,
		start: () => () => {
		},
	});

	async function open() {
		const settings = new SettingsService(new MemoryStore());
		const features = [keys];
		const runtime = new FeatureRuntime({
			features,
			page: matchPage(judges, "https://atcoder.jp/home"),
			lifecycle: immediateLifecycle,
			settings,
			services: createFakeServices(),
			logger: new RecordingLogger(),
		});
		createSettingsPanel({features, settings, runtime, translate, updates: createFakeUpdates()}).open();
		const root = document.body.lastElementChild?.shadowRoot;
		if (!root) throw new Error("設定画面が表示されていません");
		expandOptions(root);
		const rows = [...root.querySelectorAll<HTMLButtonElement>(".shortcut-row")];
		const caps = (row: Element | undefined) => [...row?.querySelectorAll("kbd") ?? []].map(({textContent}) => textContent);
		/** 開いている入力画面。 */
		const editor = () => {
			const shadow = document.body.lastElementChild?.shadowRoot;
			const dialog = shadow?.querySelector("dialog");
			const input = shadow?.querySelector<HTMLInputElement>(".shortcut-input");
			if (!dialog || !input) throw new Error("キーの入力画面が表示されていません");
			const click = (label: "settings.shortcutOk" | "settings.shortcutCancel" | "settings.shortcutRemove") => {
				[...dialog.querySelectorAll("button")].find(({textContent}) => textContent === translate(label))?.click();
			};
			return {dialog, input, click};
		};
		const doubleClick = (element: Element | undefined) => element?.dispatchEvent(new MouseEvent("dblclick", {bubbles: true}));
		return {root, settings, rows, caps, editor, doubleClick};
	}

	test("見出しごとにまとめ、割り当てたキーを枠に分けて表示する", async () => {
		const {root, rows, caps} = await open();
		expect([...root.querySelectorAll(".shortcut-group summary")].map(({textContent}) => textContent))
			.toEqual([translate("keyboardShortcuts.groupGlobal"), translate("keyboardShortcuts.groupProblem")]);
		expect(root.querySelector(".shortcut-note")?.textContent).toBe(translate("keyboardShortcuts.groupProblemNote"));
		expect(rows.map(caps)).toEqual([["Ctrl", "I"], ["Alt", "Enter"], ["Ctrl", "Alt"]]);
	});

	test("ダブルクリックで開き、押したキーを OK で保存する", async () => {
		const {settings, rows, caps, editor, doubleClick} = await open();
		doubleClick(rows[0]);
		const {dialog, input, click} = editor();
		expect(input.value).toBe("Ctrl+I");
		pressKey("ArrowLeft", {ctrlKey: true, shiftKey: true}, input);
		expect(input.value).toBe("Ctrl+Shift+Left");
		expect(settings.storedOptions("keys")).toBeUndefined();
		click("settings.shortcutOk");
		expect(dialog.open).toBe(false);
		expect(settings.storedOptions("keys")).toEqual({open: "Ctrl+Shift+Left"});
		expect(caps(rows[0])).toEqual(["Ctrl", "Shift", "Left"]);
	});

	test("Space を割り当てて検索し、割り当てを削除すると検索結果から消える", async () => {
		const {root, rows, caps, editor, doubleClick} = await open();
		doubleClick(rows[0]);
		pressKey(" ", {ctrlKey: true, code: "Space"}, editor().input);
		editor().click("settings.shortcutOk");
		expect(caps(rows[0])).toEqual(["Ctrl", "Space"]);

		root.querySelector<HTMLButtonElement>(".shortcut-search")?.click();
		pressKey(" ", {ctrlKey: true, code: "Space"}, editor().input);
		editor().click("settings.shortcutOk");
		expect(rows.map(row => row.hidden)).toEqual([false, true, true]);
		doubleClick(rows[0]);
		editor().click("settings.shortcutRemove");
		expect(rows.every(row => row.hidden)).toBe(true);
		expect(root.querySelector<HTMLElement>(".shortcut-list .empty")?.hidden).toBe(false);
	});

	test("右クリックで開き、削除すると空欄にする。キャンセルと Esc では変えない", async () => {
		const {settings, rows, caps, editor} = await open();
		const rightClick = () => rows[1]?.dispatchEvent(new MouseEvent("contextmenu", {bubbles: true, cancelable: true}));
		expect(rightClick()).toBe(false);
		pressKey("s", {altKey: true, code: "KeyS"}, editor().input);
		editor().click("settings.shortcutCancel");
		rightClick();
		expect(editor().input.value).toBe("Alt+Enter");
		pressKey("s", {altKey: true, code: "KeyS"}, editor().input);
		pressKey("Escape", {}, editor().input);
		expect(editor().dialog.open).toBe(false);
		expect(settings.storedOptions("keys")).toBeUndefined();

		rightClick();
		editor().click("settings.shortcutRemove");
		expect(settings.storedOptions("keys")).toEqual({testAll: ""});
		expect(caps(rows[1])).toEqual([]);
	});

	test("修飾キーだけの項目は、ほかのキーを押しても修飾キーだけを入れる", async () => {
		const {rows, editor, doubleClick} = await open();
		doubleClick(rows[2]);
		const {input} = editor();
		pressKey("Control", {ctrlKey: true}, input);
		pressKey("Shift", {ctrlKey: true, shiftKey: true}, input);
		expect(input.value).toBe("Ctrl+Shift");
		pressKey("a", {altKey: true, code: "KeyA"}, input);
		expect(input.value).toBe("Alt");
		pressKey("a", {code: "KeyA"}, input);
		expect(input.value).toBe("Alt");
	});

	test("Mac の option で文字が変わっても押したキーの位置で読み、command は Cmd にする", async () => {
		const {rows, editor, doubleClick} = await open();
		doubleClick(rows[0]);
		const {input} = editor();
		pressKey("å", {altKey: true, code: "KeyA"}, input);
		expect(input.value).toBe("Alt+A");
		pressKey("Dead", {altKey: true, code: "KeyE"}, input);
		expect(input.value).toBe("Alt+E");
		pressKey("i", {metaKey: true, code: "KeyI"}, input);
		expect(input.value).toBe("Cmd+I");
	});

	test("入力している間は、登録済みのショートカットを実行しない", async () => {
		const {rows, editor, doubleClick} = await open();
		const run = mock(() => true);
		registerShortcut("Ctrl+Enter", run, {inTextFields: true});
		doubleClick(rows[0]);
		const {input, click} = editor();
		pressKey("Enter", {ctrlKey: true}, input);
		expect(run).not.toHaveBeenCalled();
		click("settings.shortcutCancel");
		await wait();
		pressKey("Enter", {ctrlKey: true});
		expect(run).toHaveBeenCalledTimes(1);
	});

	test("押したキーを割り当てた操作に絞り込み、削除で戻す", async () => {
		const {root, rows, editor} = await open();
		const visible = () => rows.map(row => !row.hidden);
		const noMatch = () => root.querySelector<HTMLElement>(".shortcut-list .empty")?.hidden;
		root.querySelector<HTMLButtonElement>(".shortcut-search")?.click();
		const {input, click} = editor();
		pressKey("1", {ctrlKey: true, altKey: true, code: "Digit1"}, input);
		expect(visible()).toEqual([false, false, true]);
		expect([...root.querySelectorAll<HTMLElement>(".shortcut-group")].map(({hidden}) => hidden)).toEqual([true, false]);
		pressKey("z", {altKey: true, code: "KeyZ"}, input);
		expect(visible()).toEqual([false, false, false]);
		expect(noMatch()).toBe(false);
		click("settings.shortcutOk");

		root.querySelector<HTMLButtonElement>(".shortcut-searching button")?.click();
		expect(visible()).toEqual([true, true, true]);
		expect(noMatch()).toBe(true);
	});
});

describe("addNavigationEntry", () => {
	beforeEach(() => {
		document.body.innerHTML = '<ul class="first"></ul><ul class="second"></ul>';
	});

	test("最初に見つかったメニューにリンクを追加する", () => {
		const onOpen = mock(() => {
		});
		addNavigationEntry([".missing", ".second", ".first"], "CP Toolkit", onOpen);

		const link = document.querySelector<HTMLAnchorElement>(".second a");
		expect(link?.textContent).toBe("CP Toolkit");
		// 歯車は中身のない飾りにして、読み上げられないようにする
		expect(link?.querySelector(".cp-settings-entry > .cp-gear")?.textContent).toBe("");
		expect(document.querySelector(".first a")).toBeNull();
		link?.click();
		expect(onOpen).toHaveBeenCalledTimes(1);
	});

	test("メニューが見つからなければ何もしない", () => {
		addNavigationEntry([".missing"], "CP Toolkit", () => {
		});
		expect(document.querySelector("a")).toBeNull();
	});
});

const orderRows = (field: HTMLElement) => [...field.querySelectorAll<HTMLElement>("li:not(.inactive)")];
const orderNames = (field: HTMLElement) => orderRows(field).map(row => row.querySelector("strong")!.textContent);
const enableButtons = (field: HTMLElement) => [...field.querySelectorAll<HTMLButtonElement>("li.inactive button")];

function openOrder(family: string, commit: (value: string) => void): HTMLElement {
	const field = createRunnerOrder("{}", key => key, commit, {host: "localhost:8080", enabled: true, judge: "AtCoder"});
	const language = field.querySelector("select")!;
	language.value = family;
	language.dispatchEvent(new Event("change"));
	return field;
}

test("言語を選ぶと外部サービスを含む既定の順が並び、外した実行先の追加し直しと URL の追加ができる", () => {
	let saved = "{}";
	const field = openOrder("java", value => { saved = value; });
	expect(orderNames(field).toSorted()).toEqual(["AtCoder", "Compiler Explorer", "Judge0", "PaizaIO", "Wandbox", "localhost:8080"]);
	expect(enableButtons(field)).toHaveLength(0);
	orderRows(field).find(row => row.querySelector("strong")!.textContent === "Wandbox")!
		.querySelector<HTMLButtonElement>("button:last-child")!.click();
	expect(enableButtons(field).map(button => button.ariaLabel)).toEqual(["Wandbox easyTest.enableRunner"]);
	expect(readRunnerOrders(saved)?.java).not.toContain("wandbox");
	enableButtons(field)[0]!.click();
	expect(readRunnerOrders(saved)?.java?.at(-1)).toBe("wandbox");
	expect(field.querySelector(".endpoint select")).toBeNull();
	const count = readRunnerOrders(saved)!.java!.length;
	const url = field.querySelector<HTMLInputElement>(".endpoint input")!;
	const add = field.querySelector<HTMLButtonElement>(".endpoint button")!;
	url.value = "https://user:pass@example.org/";
	add.click();
	expect(readRunnerOrders(saved)?.java).toHaveLength(count);
	url.value = "localhost:8081";
	add.click();
	expect(readRunnerOrders(saved)?.java?.at(-1)).toEqual({api: "local", compiler: "", url: "http://localhost:8081/"});
	expect(field.querySelector(".override")?.textContent).toContain("localhost:8081");
	url.value = "http://localhost:8081/";
	add.click();
	expect(readRunnerOrders(saved)?.java).toHaveLength(count + 1);
	expect(readRunnerOrders(saved)?.python3).toBeUndefined();
});

test("言語ごとに実行先を外して末尾に追加し直せる。最後の1件は残す", () => {
	let saved = "{}";
	const field = openOrder("java", value => { saved = value; });
	const remove = () => field.querySelector<HTMLButtonElement>("li:not(.inactive) button:last-child")!;
	while (!remove().disabled) remove().click();
	expect(orderRows(field)).toHaveLength(1);
	const first = orderNames(field)[0]!;
	enableButtons(field)[0]!.click();
	expect(orderRows(field)).toHaveLength(2);
	expect(orderNames(field)[0]).toBe(first);
	expect(readRunnerOrders(saved)?.java?.length).toBeGreaterThanOrEqual(2);
});

test("サイトが提供しない環境を除き、一覧から直接編集・解除できる", () => {
	let saved = '{"python3":["browser","judge","local"]}';
	const field = createRunnerOrder(saved, key => key, value => { saved = value; }, {
		host: "127.0.0.1:9000", enabled: true, judge: null,
	});
	const select = field.querySelector("select")!;
	const row = field.querySelector(".override")!;
	expect(row.textContent).toContain("Pyodide → 127.0.0.1:9000");
	row.querySelector("button")!.click();
	expect(select.value).toBe("python3");
	expect(field.querySelectorAll("li:not(.inactive)")).toHaveLength(2);
	field.querySelectorAll("li")[1]!.querySelector("button")!.click();
	expect(readRunnerOrders(saved)?.python3).toEqual(["local", "judge", "browser"]);
	field.querySelectorAll<HTMLButtonElement>(".override button")[1]!.click();
	expect(field.querySelector(".override")).toBeNull();
	expect(saved).toBe("{}");
});

test("自分のサーバーの URL のパスを保ち、処理系指定の URL も読み取る", () => {
	expect(parseEndpoint("https://runner.example.org/run/")).toEqual({api: "local", url: "https://runner.example.org/run/", compiler: ""});
	expect(parseEndpoint("https://runner.example.org/v1/languages/91")).toEqual({api: "judge0", url: "https://runner.example.org/v1", compiler: "91"});
	expect(parseEndpoint("https://runner.example.org/api/compiler/g152/compile")).toEqual({api: "godbolt", url: "https://runner.example.org", compiler: "g152"});
	expect(parseEndpoint("https://runner.example.org/languages/abc")).toBeUndefined();
});

test("別タブで外した送信先を復活させず、同じ言語の競合を検出する", () => {
	let saved = "{}";
	const open = (key: string) => {
		const field = createRunnerOrder(saved, k => k, v => { saved = v; }, {
			host: "localhost:8080", enabled: true, judge: "AtCoder", latest: () => saved,
		});
		const language = field.querySelector("select")!;
		language.value = key;
		language.dispatchEvent(new Event("change"));
		return field;
	};
	const a = open("java"), b = open("rust"), c = open("java");
	for (const field of [a, b, c]) orderRows(field)[1]!.querySelector<HTMLButtonElement>("button:last-child")!.click();
	expect(readRunnerOrders(saved)?.java).not.toContain("godbolt");
	expect(readRunnerOrders(saved)?.rust).not.toContain("godbolt");
	expect(c.textContent).toContain("easyTest.conflict");
});

test("追加した URL の接続を確認し、無効化してから再利用できる", async () => {
	let saved = JSON.stringify({java: ["judge", parseEndpoint("localhost:8081")]});
	const field = createRunnerOrder(saved, key => key, value => { saved = value; }, {
		host: "localhost:8080", enabled: true, judge: "AtCoder",
		check: async (target, family) => family + " @ " + target.url,
	});
	field.querySelector<HTMLButtonElement>(".override button")!.click();
	const click = (label: string) => Array.from(field.querySelectorAll<HTMLButtonElement>("li button")).find(button => button.textContent === label)!.click();
	click("easyTest.checkUrl");
	await Promise.resolve();
	expect(field.textContent).toContain("java @ http://localhost:8081/");
	orderRows(field)[1]!.querySelector<HTMLButtonElement>(":scope > button:last-child")!.click();
	expect(readRunnerOrders(saved)?.java?.[1]).toMatchObject({disabled: "yes"});
	field.querySelector<HTMLButtonElement>("li.inactive:has([role=status]) > button")!.click();
	expect(readRunnerOrders(saved)?.java?.[1]).toEqual(parseEndpoint("localhost:8081"));
});
