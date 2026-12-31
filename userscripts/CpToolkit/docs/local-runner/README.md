# 連携サーバー

[機能一覧へ戻る](../../README.md#4-機能一覧) ・ [English](README.en.md)

> 提出補助、ヘッダーの取得、Easy Test+ で使うサーバーの接続先を設定します。

## 使い方

接続先は全サイト共通で、次の機能が使います。

- [Easy Test+](../easy-test/README.md) の実行
- [提出補助](../submission-helper/README.md) の提出用の変換
- 提出用のヘッダーの追加（[テンプレートとヘッダー・フッター](../source-comments/README.md)。paiza では提出補助）

接続先には、サーバーの URL を指定します。

- サーバーは、下の API に対応していれば使えます。手元のコンピュータで動かすものに限りません。
- このリポジトリの [Local Runner](../../../../local-runner/README.md) は、この API に対応しています。別途導入が必要です。
- 手元の Local Runner を既定の設定で起動した場合、URL は `http://localhost:8080` です。

接続先にはコードと入力を送るので、信頼できるサーバーを指定してください。`localhost` 以外の URL では、Tampermonkey が接続の許可を求める場合があります。

Easy Test+ の実行は Local Runner 1.x でも使えます。提出補助の変換と、ヘッダーの取得には 2.0.0 以降が必要です。

## 詳細設定

| 項目         | 既定値                  |
|--------------|-------------------------|
| 接続先の URL | `http://localhost:8080` |

<p><img src="local-runner.png" alt="接続先の URL の設定"><br><sub>設定画面の「詳細設定」にある、接続先の URL の欄。</sub></p>

## サーバーに必要な API

- 詳細設定の URL へ、JSON の本文で `POST` します。応答も JSON で、HTTP のステータスは200番台で返します。
- 処理できないリクエストには、HTTP のステータスを400番台か500番台にし、理由を `stderr` に入れて返します。任意の `error` に `kind`（`usage`、`input`、`environment`、`external`、`internal` のいずれか）、`message`（起きたこと）、`hint`（任意。次にすること）を入れると、`stderr` の代わりに `message` と `hint` を表示します。
- リクエストの `mode` で処理を分けます。Easy Test+ だけを使うなら `list`、`precompile`、`run` の3つで足ります。

| `mode`       | 使う機能                                           | リクエストの項目                                                                | 応答                                                                                                                                                                                                                                                                                           |
|--------------|----------------------------------------------------|---------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `list`       | Easy Test+、提出補助・ヘッダー                     | なし                                                                            | `{language, compilerName, label}` の配列です。`language` は言語名（例：`Java`、`C++`、`Python`）で、提出言語と同じ系統のものが実行環境の候補になります。`label` は画面に出す名前です。                                                                                                         |
| `precompile` | Easy Test+                                         | `sourceCode`、`compilerName`、`debug`                                           | `{status: "accepted"}` です。リクエストを受け付けたら返し、バックグラウンドでコンパイルします。                                                                                                                                                                                                |
| `run`        | Easy Test+                                         | `sourceCode`、`stdin`、`compilerName`、`debug`                                  | `status`、`exitCode`、`stdout`、`stderr`、`time`（ミリ秒）、`memory`（累積メモリの割り当て量。KB。0 なら表示しません）、`peakMemory`（任意。使用量の最大値。KB）、`lineOffset`（任意。変換で増えた行数）、`stdoutTruncated`・`stderrTruncated`（標準出力・標準エラー出力を途中で切り詰めたか） |
| `transform`  | 提出補助                                           | `sourceCode`、`compilerName`、`header: false`、`debug: false`、`validate: true` | `status`（`success` または `compileError`）、`sourceCode`、`diagnostics`、`diagnosticItems`、`inlinedClasses` です。import の診断には `importName` を含められます。                                                                                                                            |
| `status`     | 提出補助・ヘッダー                                 | なし                                                                            | `{status: "running", version: "2.0.0"}` です。実行中のサーバーのバージョンを返します。                                                                                                                                                                                                         |
| `header`     | テンプレートとヘッダー・フッター、paiza の提出補助 | `compilerName`、`header`                                                        | `{status: "success", header}` です。`header` は提出物に付けるヘッダーの文で、無ければ `null` です。リクエストの `header` は、`true` なら言語の既定、文字列ならその名前のヘッダーです。                                                                                                         |

- `compilerName` は `list` で返した値です。複数の言語を扱うサーバーは、これで言語を選びます。
- `list` の各要素には、任意で `family` と `match` を付けられます。
    - `family` は言語の種類の ID（`cpp`、`python3`、`java` など）です。あれば、`language` からの判定の代わりに使います。
    - `match` は語の配列です。同じ種類の実行環境が複数あるとき、ページの言語の表記にその語を含むものを先頭にし、残りは `list` の順に並べます。たとえば PyPy の実行環境に `["PyPy"]` を付けると、PyPy のページで先に選ばれます。
- メモリは、`peakMemory` があれば使用量として、`memory` があれば累積メモリの割り当て量として表示します。
- `lineOffset` の `header` と `transform` の和が 0 でなければ、エラーの欄に、エディタの行よりずれている行数を表示します。`transform` が `null`（bundle を通したか、Java の字句を読み切れず分からない）なら表示しません。コンパイルエラーの応答にも付けます。
- `run` の `status` は `success`、`compileError`、`timeLimitExceeded`、`runtimeError`、`internalError`、`badRequest` のいずれかです。
- 標準出力を切り詰めたときは、`stdoutTruncated` を `true` にしてください。Easy Test+ は出力を比べずに OLE とします。`stderrTruncated` は判定に使いません。
- `run` は、そのソースのコンパイルが終わるのを待ってから実行します。コンパイルエラーなら、`status` を `compileError`、`stderr` をエラーの内容にして返してください。
- Easy Test+ は最後の編集から約180 ms 後に `precompile` を送ります。応答を待つ間は CP Toolkit のほかのリクエストも止まるので、コンパイルを待たずに返してください。同じソースの `run` が来たら、その結果を使えます。
- `run` もコンパイルを待つ間に、ほかのリクエストを止めます。待つ前に応答のヘッダーだけを先に返すと、止めずに済みます。
- テストを中止すると、Easy Test+ は `run` の応答を待たずに接続を切ります。サーバーは、切断されたら実行を止めて構いません。

詳しい型は [local-runner.ts](https://github.com/nsubaru11/competitive-programming-tools/blob/main/shared/src/local-runner.ts) にあります。

## 動くページ

- AtCoder のコンテストのページ
- Codeforces、AOJ、Library Checker、paiza
- yukicoder の問題ページ
