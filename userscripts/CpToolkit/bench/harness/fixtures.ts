// 通信の録画と再生。録画した応答だけを返し、計測中は外へ出ない。
import {createHash} from "node:crypto";
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import type {BrowserContext, Route} from "playwright";
import {BLOCK} from "./pages.ts";
import {FIXTURES} from "./paths.ts";
import {isOfflineUrl, offlineResponse} from "./offline.ts";

const DIR = FIXTURES;
const INDEX = join(DIR, "index.json");
const BODY_DIR = join(DIR, "bodies");

const normalize = (url: string) => {
	const u = new URL(url);
	u.searchParams.delete("_"); // jQuery のキャッシュよけ
	u.hash = "";
	return u.href;
};
const keyOf = (method: string, url: string) => `${method} ${normalize(url)}`;
const DROP_HEADERS = new Set(["content-encoding", "content-length", "transfer-encoding", "set-cookie", "strict-transport-security", "content-security-policy", "cache-control", "expires", "pragma", "etag", "last-modified"]);

export function readOnlyRequest(method: string, url: string): boolean {
	if (!["GET", "HEAD"].includes(method)) return false;
	if (!URL.canParse(url)) return false;
	const target = new URL(url);
	let path: string;
	try {
		path = decodeURIComponent(target.pathname);
	} catch {
		return false;
	}
	return target.protocol === "https:" && !target.username && !target.password
		&& !/^\/(?:login|logout|register|settings)(?:\/|$)/i.test(path)
		&& !/^\/contests\/[^/]+\/submit(?:\/|$)/i.test(path);
}

interface Fixture {
	status: number;
	headers: Record<string, string>;
	body: string;
}

export class FixtureStore {
	index: Record<string, Fixture>;
	misses: Map<string, number>;
	requiredFailures: number;

	constructor() {
		mkdirSync(BODY_DIR, {recursive: true});
		this.index = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, "utf8")) : {};
		this.misses = new Map();
		this.requiredFailures = 0;
	}

	save() {
		const next = INDEX + ".tmp";
		writeFileSync(next, JSON.stringify(this.index, null, 1));
		renameSync(next, INDEX);
	}

	put(method: string, url: string, status: number, headers: Record<string, string>, body: Buffer): void {
		const sha = createHash("sha1").update(body).digest("hex");
		writeFileSync(join(BODY_DIR, sha), body);
		const kept = Object.fromEntries(Object.entries(headers).filter(([k]) => !DROP_HEADERS.has(k.toLowerCase())));
		this.index[keyOf(method, url)] = {status, headers: kept, body: sha};
	}

	get(method: string, url: string): (Omit<Fixture, "body"> & {body: Buffer}) | null {
		const e = this.index[keyOf(method, url)];
		if (!e) return null;
		return {...e, body: readFileSync(join(BODY_DIR, e.body))};
	}

	/** context のすべての通信をここで扱う。record なら実際に取りに行き、保存する。 */
	async attach(context: BrowserContext, {record, offline = false}: {record: boolean; offline?: boolean}): Promise<void> {
		const handle = async (route: Route, targetUrl?: string | null): Promise<void> => {
			const req = route.request();
			const url = targetUrl ?? req.url();
			if (BLOCK.test(url) || url.startsWith("data:") || url.startsWith("blob:")) return route.abort();
			const method = req.method();
			if (!readOnlyRequest(method, url)) return route.abort("blockedbyclient");
			const offlineDirectory = process.env.BENCH_EQUIVALENT_DIR;
			if (offlineDirectory && isOfflineUrl(url)) {
				const response = offlineResponse(normalize(url), offlineDirectory);
				if (response) return route.fulfill(response);
				return route.fulfill({status: 404, body: "offline fixture not found"});
			}
			if (offline) return route.abort("blockedbyclient");
			if (record && !this.get(method, url)) {
				try {
					const res = await context.request.fetch(url, {method, headers: targetUrl ? {} : req.headers(), maxRedirects: 0, failOnStatusCode: false});
					this.put(method, url, res.status(), res.headers(), await res.body());
				} catch (e) {
					this.put(method, url, 599, {}, Buffer.from(String(e)));
				}
			}
			const hit = this.get(method, url);
			const required = ["document", "script", "stylesheet"].includes(req.resourceType());
			if (required && (!hit || hit.status >= 400)) this.requiredFailures++;
			if (!hit) {
				this.misses.set(keyOf(method, url), (this.misses.get(keyOf(method, url)) || 0) + 1);
				return route.fulfill({status: 404, body: "not recorded", headers: {"access-control-allow-origin": "*"}});
			}
			const headers = {...hit.headers};
			if (!Object.keys(headers).some((k) => k.toLowerCase() === "access-control-allow-origin")) headers["access-control-allow-origin"] = "*";
			if (hit.status >= 300 && hit.status < 400) return route.fulfill({status: hit.status, headers});
			return route.fulfill({status: hit.status, headers, body: hit.body});
		};
		await context.route("https://gmxhr.invalid/**", (route) => handle(route, new URL(route.request().url()).searchParams.get("u")));
		await context.route(/^(?!https:\/\/gmxhr\.invalid\/).*/, (route) => handle(route));
		await context.routeWebSocket(/.*/, (socket) => socket.close());
	}
}
