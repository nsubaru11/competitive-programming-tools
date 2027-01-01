# shared

`local-runner`、`userscripts`、`site` から使う TypeScript 共通ライブラリです。ワークスペース名は `@cp-tools/shared` です。

`site` のツールだけで使うもの（`atcoder-problems.ts`、`browser-storage.ts`、`user-cache.ts`、`submission-history.ts`、`recent-users.ts`、`user-field.ts`、`user-id.ts`）は、`@cp-tools/shared/site` から読み込みます。`index.ts` に入れると、使っていなくても UserScript の配布物が変わるためです。

## モジュール一覧

| ファイル                | 内容                                                                                      |
|-------------------------|-------------------------------------------------------------------------------------------|
| `atcoder-url.ts`        | 問題 URL の解析・生成、提出一覧 URL、提出詳細 URL                                         |
| `atcoder-samples.ts`    | AtCoder の入出力例の見出しの判定（`atCoderSampleHeading`）                                |
| `atcoder-problems.ts`   | AtCoder Problems からの提出などの読み取り（`createProblemsReader`）と、失敗の案内         |
| `browser-storage.ts`    | ブラウザの保存領域。使えないときの代わりも含みます（`openStorage`）。                     |
| `user-cache.ts`         | ユーザーごとのデータの保存。容量が足りなければ、古い人から消します（`createUserCache`）。 |
| `submission-history.ts` | 1人分の提出の読み取りと保存（`readHistory`、`createHistoryCache`）                        |
| `recent-users.ts`       | 入力した ID の履歴。提出とは別に保存し、消せます（`createRecentUsers`）。                 |
| `user-field.ts`         | ID の欄に付ける、履歴から選ぶ候補（`createUserField`）                                    |
| `user-id.ts`            | ID の文字の検査（`isUserId`）と、使えない ID の案内                                       |
| `local-runner.ts`       | Local Runner HTTP API の型、`isStaleProgramResponse`、`toEasyTestStatus`                  |
| `easy-test-judge.ts`    | Easy Test 互換の出力比較（trim / split / 誤差許容）                                       |
| `java-transform.ts`     | Local Runner がないときの Java ソースの字句変換                                           |
| `java-lex.ts`           | 簡易変換と import の検出で共通して使う Java の字句とソース位置                            |
| `java-imports.ts`       | Java の import の判定（`importsPackage`、`unresolvedImports`）                            |
| `debug-flag.ts`         | デバッグ用の変数の書き換え（`rewriteDebugFlag`）                                          |
| `json.ts`               | `safeJsonParse`、`parseStoredObject`                                                      |
| `query.ts`              | `buildQueryString`                                                                        |
| `heading-anchor.ts`     | GitHub と同じ見出しのアンカー（`headingAnchor`、`createAnchorNamer`）                     |
| `split-url.ts`          | URL の、ファイルの場所、検索条件、見出しへの分割（`splitUrl`）                            |
| `laps.ts`               | 経過時間の表記とラップタイム（`formatElapsed`、`lapTimes`）                               |
| `task-level.ts`         | 問題の記号から決める、難しさの目安の色（`taskLevelOf`）                                   |
| `notification-image.ts` | デスクトップ通知の画像（`createNotificationImage`）                                       |
| `tab-lock.ts`           | 同じサイトを開いたタブどうしの調整（`withTabLock`、`SharedDeadline`）                     |
| `utils.ts`              | `normalizeNewlines`、`isIdentifier`、`isPlainObject`                                      |
| `version.ts`            | バージョンの解析と比較（`parseVersion`、`compareVersionNumbers`）                         |
| `async.ts`              | `sleep`                                                                                   |
| `logger.ts`             | 記録の重大度と、出力先への振り分け（`Logger`）                                            |
| `errors.ts`             | 失敗の種類（`AppError`）と、利用者に見せる文、調査用の詳細                                |
| `types.ts`              | `AtCoderTaskId` など                                                                      |

## 提出の保存

`site` のツールは、AtCoder Problems から読んだ1人分のすべての提出を、同じ形で同じ場所に保存します（`submission-history.ts`）。一方で読んだ人は、もう一方では続きだけを読みます。

- 保存先はブラウザの `localStorage` で、キーは `atcoder-submissions:` で始まります。1件が20文字ほどになるように縮めます。
- 続きがある間は、500件ずつ、1.1秒の間隔を空けて読みます。1回読むたびに保存するので、途中で止まっても、次は続きから読めます。
- 反映の遅れとジャッジのやり直しに備えて、前に読んだ時刻の3日前から読み直し、その期間の提出を新しい結果に入れ替えます。
- ID の大文字と小文字は区別しません。違っていても同じ人の提出を読み、提出に書かれた正しい表記で保存します。画面の ID も、正しい表記に置き換えます。
- 保存領域が足りなくなったら、データの古い人から消します。提出が1件も無い人は、ID の打ち間違いとみなして保存しません。
- 保存する形を変えたら、`createHistoryCache` の `format` を上げます。前の番号のデータは捨てて、読み直します。

## 入力した ID の履歴

`site` のツールは、入力した AtCoder の ID を `atcoder-recent-users` に新しい順で保存し、どのツールの入力欄にも候補として出します。

- 候補は、1件ずつ消せます。消すのは履歴だけで、保存した提出は残します。同じ ID をまた入力すると、続きだけを読み、履歴にも戻ります。
- 履歴に入れるのは、利用者が入力したときだけです。URL から開いた人と、自動で読み足した人は入れません。消した ID が戻らないようにするためです。
- 候補に出すのは、提出を保存してある人だけです。打ち間違えた ID は出ません。
- 履歴をまだ保存していないブラウザでは、提出を保存してある人を最初の履歴にします。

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

- **ここに置くもの**：2つ以上のワークスペースが必要とするロジック（URL、ジャッジ、Local Runner プロトコル、Java 変換、設定 JSON、ラップタイム、記録の振り分け）と、`site` の2つ以上のツールが使う処理（AtCoder Problems の読み取りなど）
- **ここに置かないもの**：DOM 操作、Tampermonkey UI、記録の出力先（ファイル、標準エラー出力、console）、JVM 常駐プロセスなど環境依存の処理。例外は、`site` のツールが共用するブラウザの保存領域の処理と ID の欄の候補、複数のツールが使うタブの調整とデスクトップ通知の画像だけです。

`userscripts`、`local-runner`、`site` は、どれも workspace 依存の `@cp-tools/shared` として import します。`site` は `@cp-tools/shared/site` も使います。`userscripts` のビルドは、使っているコードを配布物に含めます。`userscripts/CpToolkit` と `site` はプロジェクト参照で利用するので、`tsconfig.json` の `composite` は外さないでください。
