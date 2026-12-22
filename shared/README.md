# shared

`local-runner` と `userscripts` の両方から使う TypeScript 共通ライブラリです。ワークスペース名は `@cp-tools/shared` です。

## モジュール一覧

| ファイル             | 内容                                                                     |
|----------------------|--------------------------------------------------------------------------|
| `atcoder-url.ts`     | 問題 URL の解析・生成、提出一覧 URL、提出詳細 URL                        |
| `atcoder-samples.ts` | AtCoder の入出力例の見出しの判定（`atCoderSampleHeading`）               |
| `local-runner.ts`    | Local Runner HTTP API の型、`isStaleProgramResponse`、`toEasyTestStatus` |
| `easy-test-judge.ts` | Easy Test 互換の出力比較（trim / split / 誤差許容）                      |
| `java-transform.ts`  | Local Runner がないときの Java ソースの字句変換                          |
| `java-lex.ts`        | 簡易変換と import の検出で共通して使う Java の字句とソース位置           |
| `java-imports.ts`    | Java の import の判定（`importsPackage`、`unresolvedImports`）           |
| `debug-flag.ts`      | デバッグ用の変数の書き換え（`rewriteDebugFlag`）                         |
| `json.ts`            | `safeJsonParse`、`parseStoredObject`                                     |
| `query.ts`           | `buildQueryString`                                                       |
| `utils.ts`           | `normalizeNewlines`、`isIdentifier`、`isPlainObject`                     |
| `version.ts`         | バージョンの解析と比較（`parseVersion`、`compareVersionNumbers`）        |
| `async.ts`           | `sleep`                                                                  |
| `types.ts`           | `AtCoderTaskId` など                                                     |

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

- **ここに置くもの**：Local Runner と userscript の両方が必要とするロジック（URL、ジャッジ、Local Runner プロトコル、Java 変換、設定 JSON）
- **ここに置かないもの**：DOM 操作、Tampermonkey UI、CLI のログ表示、JVM 常駐プロセスなど環境依存の処理

`userscripts` と `local-runner` は、どちらも workspace 依存の `@cp-tools/shared` として import します。`userscripts` のビルドは、使っているコードを配布物に含めます。`userscripts/CpToolkit` はプロジェクト参照で利用するので、`tsconfig.json` の `composite` は外さないでください。
