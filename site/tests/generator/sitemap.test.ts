import {expect, test} from "bun:test";
import {createSitemap, lostPages, readSitemap, SITEMAP} from "../../generator/sitemap";
import {build} from "./sample-site";

const SITE = "https://someone.github.io/tools/";

test("404 を除く全ページの URL を、sitemap.xml に書く", async () => {
	const {files} = await build();
	expect(readSitemap(String(files.get(SITEMAP)))).toEqual(["", "hammer/", "hammer/nail/", "clock/"].map(path => SITE + path));
});

test("記号を含む URL も、書いたとおりに読み戻す", () => {
	const urls = [`${SITE}a&b/`, `${SITE}it's/`, `${SITE}&amp;/`];
	expect(readSitemap(createSitemap(urls))).toEqual(urls);
});

test("公開中のページが消えることを知らせ、わざと消したページは知らせない", () => {
	const published = ["", "a/", "b/", "c/"].map(path => SITE + path);
	const next = ["", "a/", "new/"].map(path => SITE + path);
	expect(lostPages(published, next, {url: SITE, removed: []})).toEqual([`${SITE}b/`, `${SITE}c/`]);
	expect(lostPages(published, next, {url: SITE, removed: [{path: "b/", reason: "a に統合"}]})).toEqual([`${SITE}c/`]);
});
