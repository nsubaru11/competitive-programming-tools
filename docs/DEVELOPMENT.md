# 開発

このリポジトリのツールを変更する人向けの文書です。使い方は [README.md](../README.md) にあります。

## 構成

Bun のワークスペースで管理しています。

```text
competitive-programming-tools/
├── shared/         # Local Runner と CP Toolkit の共通コード
├── userscripts/    # UserScript
└── local-runner/   # CLI と Local Runner サーバー
```

| 対象         | 文書                                                                                                                                   |
|--------------|----------------------------------------------------------------------------------------------------------------------------------------|
| CP Toolkit   | [userscripts/CpToolkit/DEVELOPMENT.md](../userscripts/CpToolkit/DEVELOPMENT.md)                                                        |
| UserScript   | [userscripts/README.md](../userscripts/README.md)                                                                                      |
| Local Runner | [local-runner/docs/DEVELOPMENT.md](../local-runner/docs/DEVELOPMENT.md)、[local-runner/java/README.md](../local-runner/java/README.md) |
| 共通コード   | [shared/README.md](../shared/README.md)                                                                                                |

Easy Test+ 3.6.0 の実行先設定と速度検証を再開する場合は、[開発引き継ぎ](../userscripts/CpToolkit/docs/development/easy-test-handoff.md) に確認済みの挙動、未検証の項目、再現手順があります。

## 方針

- パッケージマネージャは Bun。配布物は CI と同じ版（`package.json` の `packageManager`）でビルドします。版が違うと出力が変わり、CI の配布物の検査が失敗します。CI の workflow は `bun-version` を省き、`setup-bun` が `packageManager` を読むので、版を上げるときは `packageManager` だけを変えます。`bun run check:docs` は、固定版と一致するリテラル以外の `bun-version` と、別ファイルを参照する `bun-version-file` をエラーにします。
- `@ts-nocheck` と `@ts-ignore` は使いません。
- 型を消すだけで JS にならない構文(引数プロパティ、`enum`、`namespace`)は使いません。`tsconfig.base.json` の `erasableSyntaxOnly` で検査します。
- 共通の設定は `tsconfig.base.json` に置きます。
- 文字列に埋め込んだコードには、直前に言語のコメント（`/* language=JavaScript format=false */` など）を付けます。JetBrains の IDE が、その言語として色分けと補完をします。TypeScript では `format=false` も付け、IDE の整形で配布物の中身が変わるのを防ぎます。HTML は IDE が自動で判別するので付けません。
- `userscripts/*/dist/*.user.js` は生成物なので、`src/` を編集して再ビルドします。

## 変更後の確認

```powershell
bun install
bun run --cwd userscripts typecheck
bun run --cwd userscripts build
bun run --cwd userscripts test
bun run --cwd local-runner typecheck
bun run check:docs
```

`check:docs` は、AGENTS.md、README、docs などの文書にあるリンク切れ（tools 自身の GitHub 上の URL を含む）、存在しない `bun run` のスクリプト、AGENTS.md の行数、workflow が入れる Bun と `packageManager` の一致を確かめます（`scripts/check-docs.ts`）。

判断済みの事項は [DECISIONS.md](DECISIONS.md) にあります。

## GitHub Actions

| ワークフロー                                                          | 役割                                                                                                                                                                                                               |
|-----------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| [CI](../.github/workflows/ci.yml)                                     | ブランチへの push と PR で文書と Bun の設定を検査し、変更に関係するツールを検証します。手動実行では両方を検証します。                                                                                              |
| [cptoolkit-bench](../.github/workflows/cptoolkit-bench.yml)           | 配布物、計測コード、関連設定の変更時に、計測コードを型検査してテストします。`cp-toolkit/**` への push と手動実行では[変更前後の比較](../userscripts/CpToolkit/bench/README.md#github-actions-での比較)も行います。 |
| [local-runner-release](../.github/workflows/local-runner-release.yml) | タグを検査し、[配布用の zip と Release の下書き](../local-runner/docs/DEVELOPMENT.md#配布)を作ります。                                                                                                             |

[検査対象の判定](../.github/scripts/select-checks.sh)では、作業ブランチは既定ブランチとの分岐点、PR はマージ先、既定ブランチは push 直前の状態と比べます。共通コード、依存設定、言語一覧（`languages.yaml`）を変えると両方の検査が動きます。文書だけの変更ではツールのビルドを省きます。

Local Runner は通常の CI と配布で[同じ検査](../.github/actions/check-local-runner/action.yml)を使います。UserScript はビルド後の `dist` に未追跡のファイル、変更、削除があると検査に失敗します。

## 品質の計測

```powershell
bun run quality
```

追加のパッケージなしで次の指標を測り、`scripts/quality-baseline.json` の値と比べます。配布物は今ある `dist` を測るので、コードを変えた後は先にビルドします。

| 指標                                          | 悪化とする条件                                                                         |
|-----------------------------------------------|----------------------------------------------------------------------------------------|
| UserScript と Local Runner の行の網羅率       | 1ポイントを超える低下。OS で実行できるテストが違うので、基準値と同じ OS でだけ比べます |
| UserScript のランダムな順のテスト（5回）      | 基準値にないテストの失敗                                                               |
| shared と Local Runner の厳しい型検査のエラー | 件数の増加                                                                             |
| 配布物の大きさ                                | 5% を超える増加                                                                        |
| 依存の脆弱性                                  | 件数の増加                                                                             |

`--check` を付けると、悪化があれば失敗します。計測できない指標があれば、`--check` の有無にかかわらず失敗します。意図した変化は `--update` で基準値にし、理由が分かるコミットに含めます。

品質を調べる手順と、調べるときの決まりは [QUALITY_REVIEW.md](QUALITY_REVIEW.md) にあります。
