// サーバー、テスト、スクリプトは Bun で動く。使う範囲だけを宣言し、型のパッケージは足さない。
type BunSubprocess = {
	readonly pid: number;
	readonly stdout: ReadableStream<Uint8Array>;
	readonly stderr: ReadableStream<Uint8Array>;
	readonly exited: Promise<number>;
	readonly exitCode: number | null;
	readonly signalCode: string | null;
	kill(signal?: string | number): void;
	/** プロセスの終了後に値を返す。maxRSS はバイト。 */
	resourceUsage(): {maxRSS: number} | undefined;
};

declare const Bun: {
	/** バージョンとコミット。例：v1.5.0 (9749a871)。 */
	readonly version_with_sha: string;
	/** 実行ファイルに埋め込んだファイル。ソースから動かすときは空。 */
	readonly embeddedFiles: ReadonlyArray<Blob & {readonly name: string}>;
	/** tar（gzip も可）の読み出し。scripts/collect-licenses.ts だけが使う。 */
	readonly Archive: new (data: ArrayBuffer) => {files(): Promise<Map<string, File>>};
	spawn(options: {
		cmd: string[];
		cwd?: string;
		env?: Record<string, string | undefined>;
		stdin: Uint8Array | "ignore";
		stdout: "pipe";
		stderr: "pipe";
		/** 新しいプロセスグループで起動する。子プロセスもまとめて止められるようにする。 */
		detached?: boolean;
	}): BunSubprocess;
};
