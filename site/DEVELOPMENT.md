# サイトの開発

[案内サイト](https://nsubaru11.github.io/competitive-programming-tools/)を変更する人と、[ほかのリポジトリのサイト](#ほかのリポジトリのサイト)を同じ処理で作る人に向けた文書です。作りを決めた理由は [D-15](../docs/DECISIONS.md#d-15-案内サイトの作り)、ツールの仕様は [Problem Atlas の開発](apps/problem-atlas/DEVELOPMENT.md)と [Solve Times の開発](apps/solve-times/DEVELOPMENT.md)、残りの作業は[サイトの計画](../docs/SITE_PLAN.md)にあります。

## コマンド

リポジトリのルートで実行します。

| コマンド                 | 内容                                                                                                                               |
|--------------------------|------------------------------------------------------------------------------------------------------------------------------------|
| `bun run --cwd site dev` | サイトを `http://localhost:4173/competitive-programming-tools/` に表示します。直した内容は、ページを再読み込みすると反映されます。 |
| `bun run typecheck:site` | 型を検査します。                                                                                                                   |
| `bun run test:site`      | テストを実行します。                                                                                                               |
| `bun run build:site`     | サイトを `out/site/`（Git の管理外）に書き出します。リンク切れなどがあれば失敗します。                                             |

スマートフォンで確かめるときは、`bun run --cwd site dev --host 0.0.0.0` で起動し、同じネットワークから `http://<コンピューターの IP アドレス>:4173/competitive-programming-tools/` を開きます。起動している間は、同じネットワークのほかの機器からも開けます。

画面はテストで確かめていません。変えたときは、PC とスマートフォンの幅、明るい配色と暗い配色をブラウザで見ます。

## 構成

```text
site/
├── build.ts      # 書き出し
├── dev.ts        # 手元での表示
├── data/         # サイトの内容（名前、ツールとページの一覧、トップページの文章、画像）
├── generator/    # 設定と Markdown から HTML を作る処理、共通の配色
├── apps/         # ブラウザで動くツール
└── tests/
```

- `generator/` には、ツールの名前や URL を書きません。内容は `data/` から受け取ります。ほかのリポジトリのサイトも、同じ処理で作れるようにするためです。入口は `site.ts` の `buildSite` です。
- コードのフォント（JetBrains Mono）は、`generator/` に置いたファイルをサイトから配ります。英数字だけのファイルなので、日本語は端末のフォントで表示します。ライセンスの原文も `licenses/OFL-1.1.txt` として配り、全ページの下部からリンクします。
- `apps/` のツールは、互いのファイルを参照しません。共通の処理は [shared](../shared/README.md) に置きます。
- トップページと説明ページは、HTML と CSS だけで表示します。JavaScript を使うのは `apps/` のツールだけです。
- 公開した URL は変えません。

## ページとツールの足し方

| 足すもの                   | 変える場所                                                                                                                                                                                            |
|----------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| トップページの項目         | `data/sections.yaml` に1項目を足します。画像（`image`）は PNG にします。省くこともできます。                                                                                                          |
| ツールの説明ページ         | `data/pages.yaml` に1項目を足します。                                                                                                                                                                 |
| フォルダの中のすべての文書 | `data/pages.yaml` の `pages` に、`folder` と `path` を書きます。`README.md` は、置いてあるフォルダのページになります。載せないファイルとフォルダは `except` に書きます。                              |
| CP Toolkit の機能の説明    | 変えるものはありません。機能の README を足して CP Toolkit の README からリンクすると、ページと一覧に入ります。                                                                                        |
| 説明ページの表から作る索引 | `data/sections.yaml` の項目に `index` を足します（[索引](#索引)）。                                                                                                                                   |
| ブラウザで動くツール       | `apps/<ツール>/` に `page.html`、`style.css`、`main.ts` を置き、`data/sections.yaml` の項目に `app` を足します。型検査の設定は、`tsconfig.json` と `tests/tsconfig.json` の `references` に足します。 |
| トップページに置くツール   | `data/site.yaml` に、`data/sections.yaml` の項目と同じ形の `app` を足します。説明と項目の一覧の間に入るので、`page.html` には `<main>` を書きません。                                                 |
| ツールが読むデータ         | `apps/<ツール>/` に `data.ts` を置きます（[ツールが読むデータ](#ツールが読むデータ)）。                                                                                                               |
| トップページと枠の文言     | トップページは `data/`、どのページにも出る枠は `generator/messages.ts` です。                                                                                                                         |
| ほかの言語の説明ページ     | `generator/messages.ts` に言語を足し、`data/pages.yaml` の `lang` に書きます。                                                                                                                        |

YAML の項目が足りないときと、知らない項目があるときは、場所を示すエラーになります。

### 索引

`index` を書いた項目は、説明ページの表を集めた索引になります。`source`、`guide`、`summary` には、列の見出しの名前を `[Guide, 共通ガイド]` のように並べて書きます。

- `folder` の中の説明ページから、`source` の列がある表を集めます。その列のリンク1つが、索引の1項目になります。
- 項目は、`guide` の列にある説明ページへつなぎます。無ければ、表のある場所へつなぎます。
- 1列目の名前の後ろに書いた「（未実装）」のような注記は、索引にも出ます。
- 同じソースが複数の表にあるときは、説明ページのある行を優先します。次に、`folder` の中で、項目の最初のページにある行を優先します。

### ツールが読むデータ

`data.ts` では、`readData` という名前の関数を公開します。リポジトリのルートを受け取り、JSON にできる値を返す関数です。サイトを作るときに実行し、返した値を `assets/<ツールのフォルダの名前>-<ハッシュ>.json` に書き出します。

ブラウザでは、`main.ts` を読み込む `<script>` の `data-json` 属性に、このファイルの URL が入ります。`document.querySelector("script[data-json]")` で読み、`fetch` で取得します。ファイルはスクリプトより先に読み始めるので、`fetch` には URL だけを渡します。オプションによっては、同じファイルをもう一度取得するためです。

## 説明ページの変換

説明ページは、README と機能のページから作ります。サイトのための文章は別に書かず、元の文書を直します。

- 同じリポジトリの文書へのリンクは、サイトにページがあればそのページに、なければ GitHub の URL に直します。UserScript のインストールに使う `raw.githubusercontent.com` の URL は変えません。
- 題（`#`）より前に並べたバッジ（ほかのサイトの画像だけの段落）は載せません。
- 画像はサイトに取り込みます。ほかのサイトの画像は読み込まず、代わりの文字を置きます。
- 見出しの ID は GitHub と同じ計算で付けます。`check:docs` と同じ関数（`shared` の `headingAnchor`）を使います。
- 表の `style` 属性と `&emsp;` は、GitHub と Greasy Fork のために書いたものなので外し、見た目はサイトの CSS で決めます。
- `data/pages.yaml` で `*` か `folder` を使ってまとめて足したページは、上の階層のページにあるリンクの順に並べます。先頭のページのすぐ下に並ぶページは、リンクの前にある見出しで分けます。リンクしていないページは最後に並べ、先頭のページのすぐ下では「そのほか」の見出しを付けます。
- Markdown の変換に使う `Bun.markdown` は、変更の可能性がある API です。使う場所を `generator/markdown.ts` だけにしています。

ほかのサイトへのリンクは、新しいタブで開きます。ページを出力するときに `generator/layout.ts` がまとめて属性を付けるので、文書と `page.html` には書きません。ただし `<noscript>` の中のリンクには付かないので、そこにだけ `target="_blank" rel="noopener"` を書きます。ツールがブラウザで作るリンクには、それぞれのコードで `target` を付けます。

ビルドは、出来上がったページを読み直し、無いページや見出しへのリンク、重なった ID、外から読み込むファイルがあれば失敗します。題の無い文書、同じ場所になるページ、変換できない数式があるときも失敗します。ほかのサイトへのリンクがつながるかどうかは確かめません。

### 数式

`$` で囲んだ数式は、ブラウザがそのまま表示できる MathML に変換します（`generator/mathml.ts`）。使える書き方は次のとおりです。

| 種類       | 書き方                                                                                                                |
|------------|-----------------------------------------------------------------------------------------------------------------------|
| 文字と数   | 英字、数、`\mathcal{O}`、`\alpha`、`\pi`、`\infty`、`\dots`                                                           |
| 演算子     | `+`、`-`、`*`、`/`、`=`、`<`、`>`、`,`、`.`、`!`、`:`、`\times`、`\cdot`、`\pm`、`\le`、`\ge`、`\ne`、`\sum`、`\prod` |
| 括弧       | `( )`、`[ ]`、`\lvert \rvert`、`\lfloor \rfloor`、`\lceil \rceil`                                                     |
| 関数       | `\log`、`\min`、`\max`、`\gcd`                                                                                        |
| 組み立て方 | `^`、`_`、`{ }`、`\sqrt`、`\frac`、`\binom`、`\text{…}`                                                               |

絶対値の縦線は、開く側と閉じる側を区別するため、`\lvert` と `\rvert` で書きます。表に無い書き方と、`$$` で囲んだ別行立ての数式は、ビルドが失敗します。記号と関数を増やすときは、`mathml.ts` の表に足します。

## ほかのリポジトリのサイト

`generator/` は、ほかのリポジトリのサイトも作れます。呼ぶ側のリポジトリに置くのは、設定と workflow、そのサイトだけで使うツールです。[Java のライブラリ](https://github.com/nsubaru11/competitive-programming-java-library)が見本になります。

1. `site/data/` に設定を置きます。`site.yaml`（名前と URL）、`sections.yaml`（トップページの項目）、`pages.yaml`（説明ページ。無ければ `[]`）、`top.md`（トップページの文章）、`icon.svg`（アイコン）が要ります。
2. 手元で表示します。このリポジトリを取得して `bun install` を実行し、呼ぶ側のリポジトリのルートで `bun <このリポジトリ>/site/dev.ts --root .` を実行します。ポートは `--port` で変えられます。`dev.ts` を `build.ts` に替えると、リンク切れなどを確かめ、このリポジトリの `out/site/` に書き出します。
3. GitHub の設定で、Pages の公開元を「GitHub Actions」にし、環境 `github-pages` で公開できるブランチを `main` だけにします。
4. workflow のジョブで、`actions/checkout` のあとに [build-site](../.github/actions/build-site/action.yml) を呼びます。Pages に書き込む権限は、`actions/deploy-pages` を呼ぶ別のジョブだけに付けます。

```yaml
- uses: nsubaru11/competitive-programming-tools/.github/actions/build-site@<コミットの SHA>
  with:
    # PR と作業ブランチでは、公開用のファイルを作らずに確かめるだけにする
    upload: ${{ github.ref_name == github.event.repository.default_branch }}
```

- SHA には、`main` のコミットを書きます。呼ぶ側の Dependabot（`github-actions`）が、`main` の最新のコミットへ上げる PR を作ります。Local Runner のタグが付いたコミットは避けます。次のタグが出るまで上がらなくなるためです。
- このリポジトリを submodule に持つリポジトリでは、`actions/checkout` に `submodules: true` を指定し、`uses: ./<submodule の場所>/.github/actions/build-site` と書きます。どの版を使うかは、submodule の参照で決まります。
- ブラウザで動くツールは、呼ぶ側のどのフォルダに置いてもかまいません。`app` の `folder` に、ルートからのパスを書きます。ツールの型検査とテストは、build-site では行いません。submodule で呼ぶ場合は、build-site の後の手順で、同じ Bun と submodule の `node_modules` を使って、`bun check` と `bun test` を実行できます。画面のテストに使う happy-dom も、`site/node_modules` に入ります。
- ツールの `data.ts` を直しながら見るときは、`bun --watch <このリポジトリ>/site/dev.ts --root .` で起動します。一度読み込んだ `data.ts` は、起動し直すまで替わらないためです。
- `generator/` を変えたら、呼ぶ側のサイトも `bun site/build.ts --root <呼ぶ側のリポジトリ>` で作って確かめます。

## 公開

`main` に push すると、[pages](../.github/workflows/pages.yml) がサイトを検査して公開します。作業ブランチへの push と PR では、CI の `site` が、公開の手前まで同じことをします。どちらも、[check-site](../.github/actions/check-site/action.yml) で型とテストを確かめ、[build-site](../.github/actions/build-site/action.yml) でサイトを作ります。

- 検査に失敗したときは公開されず、前のサイトがそのまま残ります。
- 公開をやり直すときは、GitHub の Actions で `pages` を手動で実行します。公開できるのは `main` だけです。

## GitHub Pages の制約

| 制約                                                     | 扱い                                                                                                                                                                                                    |
|----------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 応答ヘッダーを指定できません。                           | 読み込むものと通信先の制限（CSP）を、HTML の中に書きます。ブラウザで動くツールの通信先は、`app` の `connect` に書いた相手だけを許します。`data.ts` を置いたツールには、サイトと同じドメインも許します。 |
| ファイルが10分間キャッシュされます。                     | JavaScript、CSS、フォント、画像の名前に内容のハッシュを付け、新旧のファイルが混ざらないようにします。                                                                                                   |
| 同じ GitHub アカウントのサイトは、保存領域を共有します。 | ブラウザに保存するキーの先頭に、ツールの名前（ツールで共用するものは、中身を表す名前）を付けます。                                                                                                      |
| サイトは、リポジトリの名前のフォルダの下に置かれます。   | URL の先頭のパスは、`data/site.yaml` の `url` から決めます。                                                                                                                                            |
