# 開発

このリポジトリのツールを変更する人向けの文書です。使い方は [README.md](../README.md) にあります。

## 構成

Bun のワークスペースで管理しています。

```text
competitive-programming-tools/
├── shared/         # ツールの共通コード
├── userscripts/    # UserScript
├── local-runner/   # CLI と Local Runner サーバー
└── site/           # 案内サイトと、ブラウザで動くツール
```

| 対象                      | 文書                                                                                                                                   |
|---------------------------|----------------------------------------------------------------------------------------------------------------------------------------|
| CP Toolkit                | [userscripts/CpToolkit/DEVELOPMENT.md](../userscripts/CpToolkit/DEVELOPMENT.md)                                                        |
| UserScript                | [userscripts/README.md](../userscripts/README.md)                                                                                      |
| AtCoder Rival AC Notifier | [userscripts/AtCoderRivalACNotifier/DEVELOPMENT.md](../userscripts/AtCoderRivalACNotifier/DEVELOPMENT.md)                              |
| Local Runner              | [local-runner/docs/DEVELOPMENT.md](../local-runner/docs/DEVELOPMENT.md)、[local-runner/java/README.md](../local-runner/java/README.md) |
| 案内サイト                | [site/DEVELOPMENT.md](../site/DEVELOPMENT.md)                                                                                          |
| Problem Atlas             | [site/apps/problem-atlas/DEVELOPMENT.md](../site/apps/problem-atlas/DEVELOPMENT.md)                                                    |
| Solve Times               | [site/apps/solve-times/DEVELOPMENT.md](../site/apps/solve-times/DEVELOPMENT.md)                                                        |
| 共通コード                | [shared/README.md](../shared/README.md)                                                                                                |

Easy Test+ の実行先を変更する場合は、[開発メモ](../userscripts/CpToolkit/docs/development/easy-test-handoff.md) に、確認済みの挙動、未検証の項目、検証の手順があります。

## 方針

- パッケージマネージャは Bun です。配布物は CI と同じバージョン（`package.json` の `packageManager`）でビルドします。バージョンが違うと出力が変わり、CI の配布物の検査が失敗します。CI の workflow は `bun-version` を省き、`setup-bun` が `packageManager` を読むので、バージョンを書く場所は `packageManager` だけです。上げるときは、[配布物と同梱物の表示](#bun-を上げるとき)も更新します。`bun run check:docs` は、固定版と一致するリテラル以外の `bun-version` と、別ファイルを参照する `bun-version-file` をエラーにします。
- `@ts-nocheck` と `@ts-ignore` は使いません。
- 型を消すだけで JS にならない構文（引数プロパティ、`enum`、`namespace`）は使いません。`tsconfig.base.json` の `erasableSyntaxOnly` で検査します。
- 共通の設定は `tsconfig.base.json` に置きます。
- 文字列に埋め込んだコードには、直前に言語のコメント（`/* language=JavaScript format=false */` など）を付けます。JetBrains の IDE が、その言語として色分けと補完をします。TypeScript では `format=false` も付け、IDE の整形で配布物の中身が変わるのを防ぎます。HTML は IDE が自動で判別するので付けません。
- `userscripts/*/dist/*.user.js` は生成物なので、`src/` を編集して再ビルドします。

### 複数タブでの処理

新しいブラウザーツール、UserScript、既存ツールの新機能で、タブ間の重複防止、取得間隔の調整、共有データの更新を行うときは、[Web Locks API](https://www.w3.org/TR/web-locks/) を必ず使います。同じ制限を受ける要求にはツールをまたいで同じロック名を使い、無関係な処理は分けます。

- 定期取得では、ロックを取った後で保存済みの時刻や結果を読み直し、ほかのタブが処理済みなら省きます。時刻の書き込みやランダムな待機だけでは同時実行を防げません。
- 利用者が個別に依頼した処理は、必要な分を順番に実行します（[コードテストの例](../userscripts/CpToolkit/src/adapters/runners/serial-queue.ts)）。複数ページに及ぶ取得は1要求ごとにロックを解放します。
- ロックを共有できるのは同じストレージ領域のタブです。別のオリジン、プロファイル、端末とは共有できません。非対応環境ではタブ内の待ち行列や保存時刻の判定を続けますが、タブ間の同時実行は防げません。厳密な上限がある場合は実行元を限定するか、処理を見送ります。
- 模擬通信で、2タブの同時開始、先行タブの終了、通信失敗、中断後の再開、Web Locks が使えない場合の要求数と間隔を確認します。

## 書き方

既存のコードに合わせます。次の決まりは、迷いやすいものだけを挙げています。`bun run lint` が調べるのは誤りやすいコードで、ここに挙げた書式は調べません。変更のときに自分で確かめます。

### TypeScript

- インデントはタブ、文字列は二重引用符、文末はセミコロンです。項目を1行に1つずつ並べたときは、最後の項目にもカンマを付けます。
- 引数が1つのアロー関数は、括弧を付けずに `x => …` と書きます。型注釈、分割代入、型引数があるときだけ `(x: number) => …` のように付けます。
- 公開する関数は `export function` で宣言し、戻り値の型を書きます。返すオブジェクトに複数の操作があるときは、型に名前を付け、操作の説明も型に書きます。
- export は名前付きだけを使います。
- クラスが実装するものと、外部との境界は `interface`、データの形は `type` で書きます。性能計測のコード（`userscripts/CpToolkit/bench/`）は、データの形にも `interface` を使っています。
- エラーの文言は英語で書きます。性能計測のコードは日本語です。

import は間を空けずに、次の順に並べます。同じ組の中は、モジュールの指定の名前順です。

1. Bun と Node.js の標準モジュール（`bun:test`、`node:fs` など。Node.js のものは `node:` を付けます）
2. パッケージ（`@cp-tools/shared`、`turndown` など）
3. CP Toolkit の層の別名（`@catalog`、`@data`、`@domain`、`@application`、`@adapters`、`@features`、`@ui`、`@app` の順）
4. 上のフォルダ（`../`）
5. 同じフォルダと下のフォルダ（`./`）

### ファイル名

| 場所                                           | 書き方                                                                             |
|------------------------------------------------|------------------------------------------------------------------------------------|
| `local-runner/src/`                            | キャメルケース（`runResponse.ts`）です。コマンドのクラスはパスカルケースにします。 |
| `userscripts/`、`shared/`、`site/`、`scripts/` | ケバブケース（`runner-order.ts`）                                                  |

### Java

- import は標準の型もオンデマンド（`java.util.*`）で書きます。同じ名前の型とぶつかるときだけ、型を指定します。
- 引数とローカル変数には、書き換えないかぎり `final` を付けます。

### コメントとテスト

- コメントは日本語の常体で書きます。`/** */` は句点で終えます。
- 説明は、名前と型から分からないこと（理由、制約、失敗したときの動き）に書きます。長い関数とクラスには、役割の説明を1文は付けます。
- テスト名は、確かめる動きを日本語の文で書きます。関数名やクラス名をそのまま使う `describe` は英語のままです。

### 文書

- 利用者が読む文に書くことと書かないことは、[USER_TEXT.md](USER_TEXT.md) にあります。
- 日本語の文章の括弧とコロンは、コードのコメントも含めて、全角の「（）」「：」にします。コードスパン、URL、英語の名前、画面の文言は元のまま書きます。

## 変更後の確認

変更した場所ごとのコマンドは、[AGENTS.md の「検証」](../AGENTS.md#検証)の表にあります。リポジトリを取得した直後は、先に `bun install` を実行します。

`check:docs` は、AGENTS.md、README、docs などの文書にあるリンク切れ（tools 自身の GitHub 上の URL を含む）、存在しない `bun run` のスクリプト、AGENTS.md の行数、workflow が入れる Bun と `packageManager` の一致を確かめます（`scripts/check-docs.ts`）。

判断済みの事項は [DECISIONS.md](DECISIONS.md) にあります。

## GitHub Actions

| ワークフロー                                                          | 役割                                                                                                                                                                                                               |
|-----------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| [CI](../.github/workflows/ci.yml)                                     | ブランチへの push と PR で文書、Bun の設定、サイトを検査し、変更に関係するツールを検証します。手動実行では、どちらのツールも検証します。lint はいつも全体を調べます。                                              |
| [cptoolkit-bench](../.github/workflows/cptoolkit-bench.yml)           | 配布物、計測コード、関連設定の変更時に、計測コードを型検査してテストします。`cp-toolkit/**` への push と手動実行では[変更前後の比較](../userscripts/CpToolkit/bench/README.md#github-actions-での比較)も行います。 |
| [local-runner-release](../.github/workflows/local-runner-release.yml) | タグを検査し、[配布用の zip と Release の下書き](../local-runner/docs/DEVELOPMENT.md#配布)を作ります。配布に関わるファイルを変えたブランチの push では、zip を作れることだけを確かめます。                         |
| [pages](../.github/workflows/pages.yml)                               | `main` への push と手動実行で、サイトを検査して[公開](../site/DEVELOPMENT.md#公開)します。                                                                                                                         |

[検査対象の判定](../.github/scripts/select-checks.sh)では、作業ブランチは既定ブランチとの分岐点、PR はマージ先、既定ブランチは push 直前の状態と比べます。共通コード、依存設定、言語一覧（`languages.yaml`）を変えると両方の検査が動きます。文書だけの変更ではツールのビルドを省きます。CP Toolkit の機能一覧の順番と、Local Runner の同梱物の表示は、文書を検査するジョブがいつも照合します。サイトは README から作るので、変更の内容によらず検査します。

Local Runner は通常の CI と配布で[同じ検査](../.github/actions/check-local-runner/action.yml)を、サイトは通常の CI と公開で、同じ[型とテストの検査](../.github/actions/check-site/action.yml)と[書き出し](../.github/actions/build-site/action.yml)を使います。書き出しは、[ほかのリポジトリのサイト](../site/DEVELOPMENT.md#ほかのリポジトリのサイト)も使います。UserScript はビルド後の `dist` に未追跡のファイル、変更、削除があると検査に失敗します。

通常の CI は、テストをいつもの順で実行した後に、ランダムな順でもう一度実行します。前のテストが残した状態に頼るテストを見つけるためです。失敗したときは、同じコマンドの `--randomize` を、出力にある `--seed=<数>` に替えて実行すると、同じ順で再現できます。

## 依存の定期確認

Dependabot が更新候補を知らせるのは、`.github/workflows/` の Action だけです。月に1回、その候補を見るときと、配布の前に、次の依存も確かめます。

| 対象                                                                                                                                                 | 確かめ方                                                                                                                                                              |
|------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| npm のパッケージ                                                                                                                                     | リポジトリのルートと `userscripts/CpToolkit/bench` の両方で、`bun outdated` と `bun audit` を実行します。                                                             |
| Bun                                                                                                                                                  | [Release](https://github.com/oven-sh/bun/releases) と `packageManager` を比べます。上げるときは[下の手順](#bun-を上げるとき)に従います。                              |
| `.github/actions/` の Action                                                                                                                         | `.github/workflows/` で使うものと同じ SHA にそろえます。ここだけで使うものは、配布元の Release と比べます。                                                           |
| 配布物に同梱する部品（[一覧](../local-runner/release/licenses/COMPONENTS.md)）                                                                       | crates.io と npm の部品を、バージョンを指定して [OSV](https://osv.dev/) で調べます。脆弱性が見つかったら、Local Runner がその機能を使うかを確かめます。               |
| CDN から読むライブラリ（[libraries.yaml](../userscripts/CpToolkit/data/libraries.yaml)、[runners.yaml](../userscripts/CpToolkit/data/runners.yaml)） | 配布元の Release と比べます。ruby.wasm と Pyodide は、内蔵する Ruby と Python のバージョンと脆弱性も調べます。上げたら integrity を計算し直し、ブラウザで動かします。 |
| AtCoder Library（`runners.yaml` の `aclBaseUrl`）                                                                                                    | コミットを変えるときに、読み込むヘッダーをすべて配布元のリポジトリの同じコミットと比べます。コミットで固定しているので、変えない間は比べません。                      |

照会に失敗したものは「問題なし」とせず、確かめられなかったものとして分けます。

### Bun を上げるとき

1. `package.json` の `packageManager` を変え、同じバージョンの Bun を使います。
2. UserScript をビルドし、`dist` に差があれば、[バージョンの付け方](../userscripts/CpToolkit/DEVELOPMENT.md#バージョンの付け方)に従って、変わったスクリプトのバージョンを上げます。
3. Local Runner の[同梱物の表示](../local-runner/docs/DEVELOPMENT.md#同梱物の表示)を作り直します。古いままだと、Local Runner のテストと配布物の作成が失敗します。
4. 変更後の確認を行い、push した後に、CI の Linux と Windows の結果を確かめます。

## 品質の計測

```powershell
bun run quality
```

追加のパッケージなしで次の指標を測り、`scripts/quality-baseline.json` の値と比べます。配布物は今ある `dist` を測るので、コードを変えた後は先にビルドします。UserScript の指標は、CP Toolkit だけを測ります。

| 指標                                          | 悪化とする条件                                                                               |
|-----------------------------------------------|----------------------------------------------------------------------------------------------|
| UserScript と Local Runner の行の網羅率       | 1ポイントを超える低下です。OS で実行できるテストが違うので、基準値と同じ OS でだけ比べます。 |
| UserScript のランダムな順のテスト（5回）      | 基準値にないテストの失敗                                                                     |
| shared と Local Runner の厳しい型検査のエラー | 件数の増加                                                                                   |
| 配布物の大きさ                                | 5% を超える増加                                                                              |
| 依存の脆弱性                                  | 件数の増加                                                                                   |

`--check` を付けると、悪化があれば失敗します。計測できない指標があれば、`--check` の有無にかかわらず失敗します。意図した変化は `--update` で基準値にし、理由が分かるコミットに含めます。

品質を調べる手順と、調べるときの決まりは [QUALITY_REVIEW.md](QUALITY_REVIEW.md) にあります。
