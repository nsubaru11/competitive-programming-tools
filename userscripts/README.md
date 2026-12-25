# userscripts

UserScript の開発環境です。TypeScript で開発し、Bun で1ファイルの `.user.js` にまとめて、[Tampermonkey](https://www.tampermonkey.net/) 向けに配布します。

使うだけなら、[CP Toolkit](./CpToolkit/README.md)、[AtCoder Rival AC Notifier](./AtCoderRivalACNotifier/README.md)、[AtCoder Editor Font](./AtCoderEditorFont/README.md) の説明を参照してください。

## 開発の流れ

1. `userscripts/<ScriptName>/src/main.ts` を編集します。必要に応じて `@cp-tools/shared` を import します。
2. `meta.json` で UserScript のヘッダー（`@match` など）を定義します。
3. `bun run build` で `dist/<ScriptName>.user.js` を生成します。
4. Tampermonkey に `dist/*.user.js` の URL を登録します。

ソースは複数のモジュールに分け、`shared` を使っても構いません。配布物だけが1ファイルの `.user.js` になります。

`build` は `scripts/format-output.ts` で配布物をソースと同じ書式に整形します。IDE で整形し直す必要はありません。配布物の先頭の `@formatter:off` が、IDE の整形の対象から外します。

問題を解くときの便利ツールは CP Toolkit に追加します。手順は [CpToolkit/DEVELOPMENT.md](./CpToolkit/DEVELOPMENT.md) を参照してください。それ以外の機能は、[AtCoder Rival AC Notifier](./AtCoderRivalACNotifier/DEVELOPMENT.md) のように独立したスクリプトにします（[P-14](../docs/DECISIONS.md#p-14-cp-toolkit-は便利ツールに徹し最低限の装備にする)）。

どのスクリプトの README も、Greasy Fork の説明文を兼ねます。書き方は、CP Toolkit の[文書の分担](./CpToolkit/DEVELOPMENT.md#文書の分担)にある「リンクと表」に従います。

```text
<ScriptName>/
├── meta.json
├── src/main.ts
└── dist/<ScriptName>.user.js   # 生成物（直接編集しない）
```

## コマンド

リポジトリのルートで実行します。型検査、ビルド、テストのコマンドは、[AGENTS.md の「検証」](../AGENTS.md#検証)の表にあります。

ソースを変えるたびに自動でビルドするには、次のコマンドを使います。

```powershell
bun run --cwd userscripts watch
```

特定のスクリプトだけをビルドするときは、名前を指定します。

```powershell
bun run --cwd userscripts ./build.ts CpToolkit
```

## ブラウザでの確認

開発用のビルドを使うと、スクリプトを導入し直さずに、ページの再読み込みだけで変更を確かめられます。出力先の `<ScriptName>/dist-dev/` は Git に含めません。

最初に1回だけ、次の準備をします。

1. ブラウザの拡張機能の詳細画面で、Tampermonkey の「ファイルの URL へのアクセスを許可する」をオンにします。
2. Tampermonkey の設定のモードを「上級者」にし、「外部」の更新間隔を「常に」、「スクリプトによるローカル ファイルへのアクセスを許可」を「外部 (@require と @resource)」にします。
3. `bun run --cwd userscripts build:dev` を実行します。
4. `<ScriptName>.dev.user.js` の内容を、Tampermonkey の新規スクリプトに貼り付けて保存します。
5. 配布版の同じスクリプトを無効にします。

UserScript の実装・設定・文言など開発版に反映される内容を変更したら、作業の最後に `bun run --cwd userscripts build:dev` を実行します。push の予定がない作業でも更新するので、利用者は対象ページを再読み込みしてデバッグできます。`build` は配布物だけを作るので、`dist-dev/` は古いままです。保存のたびに開発用のビルドをするときは、次を実行します。

```powershell
bun run --cwd userscripts dev
```

読み込まれたビルドの時刻は、ページの `<html>` の `data-userscript-build` とコンソールで確認できます。同じページで2本の開発版が動くときは、属性には後から動いたほうの時刻だけが残るので、コンソールで確認します。スクリプトの画面に出るバージョンは、本体をビルドした時点の `meta.json` の値です。Tampermonkey の一覧のバージョンは、貼り付けたときのままです。開発版は配布版と別のスクリプトなので、設定は引き継ぎません。CP Toolkit の設定画面の「更新を確認」では、ローカルの本体に新しいビルドがあるかを時刻で確かめます。新しいビルドがあるときは「ページを再読み込み」で反映できます。`@match`、`@grant`、`@connect` が変わったときは、4 をやり直します。

## 型定義

- `tsconfig.json`：`build.ts` と `scripts/` を型チェックします。
- `CpToolkit/src/*/tsconfig.json`：CP Toolkit を層ごとに型チェックします。
- `AtCoderRivalACNotifier/tsconfig.json`、`AtCoderEditorFont/tsconfig.json`：それぞれのソースとテストを型チェックします。
- `CpToolkit/types/`：型の無いライブラリと、CSS の読み込みの型定義です。

## shared との関係

CP Toolkit は `@cp-tools/shared` の Local Runner API、ジャッジ、提出一覧のクエリ、Java の変換を使います。Local Runner の CLI と共通なのは、Local Runner API の型と、AtCoder の URL の生成などの補助関数です。

AtCoder Rival AC Notifier は、問題の色の決め方（`@cp-tools/shared/task-level`）だけを使います。AtCoder Editor Font は、shared を使いません。

## 更新を終了したスクリプト

次の8本は CP Toolkit へ統合しました。今後は更新しません。最終版は [Release](https://github.com/nsubaru11/competitive-programming-tools/releases/tag/legacy-userscripts-final) から入手できます。利用者向けの手順は [旧スクリプトからの移行](./CpToolkit/README.md#7-旧スクリプトからの移行) にあります。

| スクリプト                         | CP Toolkit の機能                         |
|------------------------------------|-------------------------------------------|
| AtCoder Custom Default Submissions | AC 提出へのボタン（既定の絞り込みは廃止） |
| AtCoder Easy Test for Java         | Easy Test+、連携サーバー                  |
| AtCoder Highlighter                | 問題文の強調表示                          |
| AtCoder Listing Tasks              | 問題のドロップダウン                      |
| AtCoder Markdown Copier            | 問題文のコピー                            |
| AtCoder Performance Overlay        | レーティンググラフにパフォーマンスを表示  |
| AtCoder Widen Container            | ページ幅の拡張                            |
| Java Code Submitter                | 提出補助                                  |

別リポジトリの [Paiza Language Selector](https://github.com/nsubaru11/userscripts/blob/main/src/paiza-language-selector.user.js) も paiza の言語選択へ統合しました。

最終版は次のように動きます。

- ページの `data-cp-toolkit` の印で CP Toolkit の動作を判定し、動いていれば本体を実行しません。
- 動いていなければ本体を今までどおり実行し、CP Toolkit への移行を1回だけ案内します。
- 引き継ぐ設定をサイトの `localStorage` の `cp-toolkit:legacy:<スクリプト名>` へ書き出します。スクリプトごとの保存領域は CP Toolkit から読めないためです。
- CP Toolkit は起動時にこれを読み、設定へ取り込んで受け渡し場所を空にします。
