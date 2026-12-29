// ソースから動かすときの、サーバーの入口。
import {SETTINGS} from "../config";
import {startServer} from "./lifecycle";

const args = process.argv.slice(2);
SETTINGS.offline ||= args.includes("--offline");
await startServer(args.includes("--auto-start"));
