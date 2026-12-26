# shared

`local-runner`、`userscripts`、`site` から使う TypeScript 共通ライブラリです。ワークスペース名は `@cp-tools/shared` です。

## モジュール一覧

| ファイル              | 内容                                                                              |
|-----------------------|-----------------------------------------------------------------------------------|
| `atcoder-url.ts`      | 問題 URL の解析・生成、提出一覧 URL、提出詳細 URL                                 |
| `atcoder-samples.ts`  | AtCoder の入出力例の見出しの判定（`atCoderSampleHeading`）                        |
| `atcoder-problems.ts` | AtCoder Problems からの提出などの読み取り（`createProblemsReader`）と、失敗の案内 |
| `browser-storage.ts`  | ブラウザの保存領域。使えないときの代わりも含みます（`openStorage`）。             |
| `local-runner.ts`     | Local Runner HTTP API の型、`isStaleProgramResponse`、`toEasyTestStatus`          |
| `easy-test-judge.ts`  | Easy Test 互換の出力比較（trim / split / 誤差許容）                               |
| `java-transform.ts`   | Local Runner がないときの Java ソースの字句変換                                   |
| `java-lex.ts`         | 簡易変換と import の検出で共通して使う Java の字句とソース位置                    |
| `java-imports.ts`     | Java の import の判定（`importsPackage`、`unresolvedImports`）                    |
| `debug-flag.ts`       | デバッグ用の変数の書き換え（`rewriteDebugFlag`）                                  |
| `json.ts`             | `safeJsonParse`、`parseStoredObject`                                              |
| `query.ts`            | `buildQueryString`                                                                |
| `heading-anchor.ts`   | GitHub と同じ見出しのアンカー（`headingAnchor`）                                  |
| `laps.ts`             | 経過時間の表記とラップタイム（`formatElapsed`、`lapTimes`）                       |
| `task-level.ts`       | 問題の記号から決める、難しさの目安の色（`taskLevelOf`）                           |
| `utils.ts`            | `normalizeNewlines`、`isIdentifier`、`isPlainObject`                              |
| `version.ts`          | バージョンの解析と比較（`parseVersion`、`compareVersionNumbers`）                 |
| `async.ts`            | `sleep`                                                                           |
| `logger.ts`           | 記録の重大度と、出力先への振り分け（`Logger`）                                    |
| `errors.ts`           | 失敗の種類（`AppError`）と、利用者に見せる文、調査用の詳細                        |
| `types.ts`            | `AtCoderTaskId` など                                                              |

## 利用例

```ts
import {
  parseAtCoderTaskUrl,
  buildAtCoderSubmissionsQuery,
  isStaleProgramResponse,
  evaluateEasyTestOutput,
  modifyJavaCode,
  parseStoredObject,
} from "@cp-tools/shared";
```

## 設計方針

- **ここに置くもの**：2つ以上のワークスペースが必要とするロジック（URL、ジャッジ、Local Runner プロトコル、Java 変換、設定 JSON、ラップタイム、記録の振り分け、AtCoder Problems の読み取り）と、`site` の2つ以上のツールが使う処理
- **ここに置かないもの**：DOM 操作、Tampermonkey UI、記録の出力先（ファイル、標準エラー出力、console）、JVM 常駐プロセスなど環境依存の処理。`site` のツールが共用する `browser-storage.ts` だけは例外です。

`userscripts`、`local-runner`、`site` は、どれも workspace 依存の `@cp-tools/shared` として import します。`userscripts` のビルドは、使っているコードを配布物に含めます。`userscripts/CpToolkit` と `site` はプロジェクト参照で利用するので、`tsconfig.json` の `composite` は外さないでください。
