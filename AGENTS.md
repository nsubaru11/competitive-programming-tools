# AGENTS.md

## リポジトリの概要

- 解答を手元で実行・判定・提出する Local Runner と、ジャッジサイトの機能を補う UserScript（CP Toolkit、AtCoder Rival AC Notifier、AtCoder Editor Font）と、案内サイトのソースを管理する。
- Bun のワークスペースは `shared/`（共通コード）、`local-runner/`（CLI とサーバー）、`userscripts/`（UserScript）、`site/`（案内サイトと、ブラウザで動くツール）に分かれる。
- 開発の入口は [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。CP Toolkit は [userscripts/CpToolkit/DEVELOPMENT.md](userscripts/CpToolkit/DEVELOPMENT.md)、AtCoder Rival AC Notifier は [userscripts/AtCoderRivalACNotifier/DEVELOPMENT.md](userscripts/AtCoderRivalACNotifier/DEVELOPMENT.md)、Local Runner は [local-runner/docs/DEVELOPMENT.md](local-runner/docs/DEVELOPMENT.md)、サイトは [site/DEVELOPMENT.md](site/DEVELOPMENT.md) を読む。
- このリポジトリ単独でビルドとテストができる。

## 守ること

- 開発の方針（配布物は生成物で直接編集しない、`erasableSyntaxOnly`、`@ts-ignore` を使わない、Bun のバージョン）は [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) の「方針」に従う。
- コードの書き方（アロー関数、import の順、戻り値の型、コメント、テスト名）は [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) の「書き方」に従う。
- UserScript の配布物が変わる変更では、そのスクリプトの `meta.json` の `version` を上げる。バージョン番号と同じコミットで変更履歴を更新する。どのスクリプトも、CP Toolkit の [DEVELOPMENT.md](userscripts/CpToolkit/DEVELOPMENT.md) の「バージョンの付け方」と「変更履歴の書き方」に従う。英語の変更履歴があるのは CP Toolkit だけ。文書、テスト、画像だけの変更では上げない。
- Local Runner を配布するバージョンは、`local-runner/package.json` の `version` を上げ、`local-runner-v<バージョン>` のタグを push する。手順は [local-runner/docs/DEVELOPMENT.md](local-runner/docs/DEVELOPMENT.md) の「配布」に従う。
- 判断済みの事項は [docs/DECISIONS.md](docs/DECISIONS.md) にある。提案の前に、見出しと本文を関連する語で検索し、見つけた項目を最後まで読む。覆す根拠があるときだけ理由を添えて示す。
- コードと文書が食い違うときは、コードを正とし、文書を直す。
- 大きな変更をした作業では、終える前に、変更した範囲の重複と役割の混ざったファイルを見直し、挙動を変えないリファクタリングを別のコミットにする。
- パッケージの導入・更新は、利用者と合意してから行う。
- `SCRIPT_NAMESPACE`（`userscripts/build.ts`）は `https://github.com/nsubaru11` のまま変えない。変えると、インストール済みの UserScript が別物として扱われるおそれがある。

## 文書の書き方

- 利用者向けの説明と操作手順は「です・ます」で書き、AI 向けの指示は「〜する」「〜しない」で書く。見出しや項目名には名詞を使える。
- 同じ箇条書きでは項目の形をそろえる。文には句点を付け、短い名称には付けない。理由や条件が続く説明は段落にまとめ、操作の順番には番号を付ける。
- 利用者が読む文（README、機能のページ、サイトの説明、画面の文言）を足す・直すときは、[docs/USER_TEXT.md](docs/USER_TEXT.md) の手順で一文ずつ見直し、省いた項目を報告する。
- 概要には要点を書き、設定や例外の詳細は該当ページへ相対リンクで案内する。

## 検証

変更した場所に合うものだけを実行する。時間のかかるビルドや全件の実行は、頼まれたときだけ行う。最後の編集の後に同じ検証を済ませていれば、やり直さない。

| 変更した場所                 | コマンド                                                                                                                                                                                       |
|------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| TypeScript                   | `bun run lint` と、変えたワークスペースの `bun run typecheck:userscripts`、`bun run typecheck:runner`、`bun run typecheck:shared`、`bun run typecheck:site`。`shared/` を変えたら4つすべて     |
| UserScript                   | `bun run build:userscripts` のあと `bun run test:userscripts`                                                                                                                                  |
| UserScript の画面や動き      | 上に加えて、下の「ブラウザでの確認」                                                                                                                                                           |
| Local Runner                 | `bun run test:runner`（JDK 24 以降の `java` と `javac` が PATH に必要）                                                                                                                        |
| 性能計測（`bench/`）         | `bun run typecheck:bench` と `bun test userscripts/CpToolkit/bench/harness`                                                                                                                    |
| サイト（`site/`）            | `bun run test:site` と `bun run build:site`（リンク切れも調べる）。画面を変えたらブラウザで見る                                                                                                |
| README、機能のページ         | `bun run check:docs` と `bun run build:site`（サイトの説明ページになる）                                                                                                                       |
| CP Toolkit の README（日英） | 上に加えて `bun test --cwd userscripts CpToolkit/tests/app/registry.test.ts`（機能の並び順）                                                                                                   |
| 同梱物の表示                 | `bun test --cwd local-runner src/notices.test.ts`（`local-runner/release/` の `THIRD_PARTY_NOTICES.md` と `licenses/COMPONENTS.md` のバージョンの一致）                                        |
| 文書（AGENTS.md、docs）      | `bun run check:docs`（リンク切れ、存在しないスクリプト、AGENTS.md の行数、Bun のバージョンの一致）                                                                                             |
| コード全体の品質             | ビルドしたあと `bun run quality --check`（約1分半）。品質の評価や改善を頼まれたとき、公開の前、共通コードや依存を大きく変えた後に行う。手順は [docs/QUALITY_REVIEW.md](docs/QUALITY_REVIEW.md) |

- フォルダを指定するときは `bun run --cwd <フォルダ> <スクリプト>` と書く。`bun --cwd <フォルダ> run <スクリプト>` は何も実行せずに正常終了する。
- 配布物の一致検査（CI）は、`package.json` の `packageManager` の Bun でビルドした出力と比べる（workflow は `bun-version` を省き、`setup-bun` が `packageManager` を読む）。手元のバージョンが違うときは `bunx --bun bun@<バージョン> run build:userscripts` でビルドする。Bun のバージョンを書く場所は `packageManager` だけ。上げたら、[開発文書](docs/DEVELOPMENT.md#bun-を上げるとき)の手順で、配布物と同梱物の表示も更新する。
- `node_modules` は消さない。消えたら `bun install` で戻す。
- `userscripts/*/dist-dev/` は作者が常用する開発版なので、クリーンアップでも削除しない。Tampermonkey が参照する本体とローダーを両方残す。

### ブラウザでの確認

UserScript の実装・設定・文言など、開発版に反映される変更をした作業では、push の予定にかかわらず、最後の変更後に `bun run --cwd userscripts build:dev` を実行する。利用者が手元でデバッグできるよう、更新した開発版の場所とビルド時刻を報告する。画面や動きを変えたら、push の前に実ページで確かめる。使うのは、開発用のビルド（`dist-dev/`）をローカルのファイルから読むように準備した Tampermonkey で、準備の内容は [userscripts/README.md](userscripts/README.md#ブラウザでの確認) にある。

1. `bun run --cwd userscripts build:dev` を実行する。`build` では `dist-dev/` が更新されない。
2. 準備したブラウザで対象のページを開き直し、`<html>` の `data-userscript-build` がビルドの時刻と同じことを確かめる。属性が無ければ開発版が動いていないので、利用者に伝える。
3. 変えた項目を、代表の1ページで確かめる。状態は JavaScript で DOM を読み（画面は `shadowRoot` の中にもある）、画面の撮影は見た目を確かめるときだけにする。
4. 「提出」「Test & Submit」は押さない。実行の確認に Local Runner が要るときは、起動していれば使う。起動していなければ、環境変数 `LOCAL_RUNNER_SETTINGS_FILE` に一時ファイルを指定して `bun local-runner/src/daemon/main.ts` で起動し、確認の後に止める。
5. 編集欄に入れたコードと開いたタブを元に戻す。確かめていない項目は、そう報告する。

## Git

- 公開リポジトリなので、コミットの前に、差分にセッション、パスワード、トークン、メールアドレスがないか確かめる。
- コミットメッセージは日本語で `feat:`・`fix:`・`perf:`・`refactor:`・`docs:`・`chore:` を付ける。CP Toolkit や Local Runner のバージョンを上げたときは、「1.2.0 にする」のように書く。
- push は頼まれたときだけ行う。force push はせず、push 済みの履歴は書き換えない。
- `main` は公開中の状態だけを置き、直接コミットしない。作業は `cp-toolkit/<バージョン>`、`atcoder-rival-ac-notifier/<バージョン>`、`atcoder-editor-font/<バージョン>`、`local-runner/<バージョン>`、`site/<内容>` のブランチで行う。バージョンを上げない文書や CI の修正は、`docs/<内容>` や `chore/<内容>` のブランチで行う。
- 公開は、`main` をブランチの先端まで fast-forward して push する。squash と rebase はしない。
- PR を `main` にマージした後は、`git fetch origin` で最新の状態を取得し、作業ブランチをリモートとローカルから削除する。バージョンごとのブランチも対象にする。各ブランチの先端が `origin/main` に含まれていない場合や、別の作業で使用中の場合は残す。
