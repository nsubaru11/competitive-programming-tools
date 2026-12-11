import {afterAll} from "bun:test";
import fs from "node:fs";
import path from "node:path";
import {TEST_SETTINGS_FILE} from "./testSettings";

// bun test は process の exit を呼ばないので、すべてのテストの後に1回だけ動く afterAll で一時フォルダを消す。
// テストのファイルから読むと、そのファイルの後で消えるので、bunfig.toml の preload から読む
afterAll(() => fs.rmSync(path.dirname(TEST_SETTINGS_FILE), {recursive: true, force: true}));
