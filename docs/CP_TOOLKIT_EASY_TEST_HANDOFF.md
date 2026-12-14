# Easy Test+ 3.6.0 の開発引き継ぎ

2026年12月14日時点。対象は CP Toolkit 3.6.0 の作業中の変更です。確認時の tools は `main` の `a0d40d7` に未コミットの変更と新規ファイルがある状態です。このコミットだけを取得しても以下の実装は含まれません。再開前に `git status --short` で新規ファイルも確認してください。

**次の作業は、実行先を外した後やサイトを切り替えた後に、どこへコードが送られるかの検証です。** 速度比較はその後に行います。現時点で最速のサービスは決まっていません。以下の改善案は未実装です。

## 目的と維持する仕様

- 利用者がローカル環境を用意しなくても、主要言語でサンプル実行の待ち時間を短くします。全利用者向けの初期動作と、本人が実行先を指定した場合の速度を分けて評価します。
- サンプル番号の出力や入力の一括処理を解答に埋め込みません。編集欄、提出用コード、エラーの行番号を保ちます。Wandbox の Java には後述の互換処理があります。
- サイトと言語ごとに優先順を設定します。全言語共通の順序や「設定を追加」はありません。Python3 の CPython・PyPy・Codon など、同じ言語の処理系は優先順を共有します。
- 3.6.0 を維持します。実ページで使うのは「Run」「Test All Samples」だけです。「提出」「Test & Submit」は押しません。提出抑止の検証は模擬環境で行います。

着手前に [AGENTS.md](../AGENTS.md)、[開発手順](DEVELOPMENT.md)、[CP Toolkit の開発文書](../userscripts/CpToolkit/DEVELOPMENT.md)、[判断記録の D-09・D-10](DECISIONS.md#d-09-tampermonkey-の通信は直列になる) を確認してください。画面の操作手順は [Easy Test+](../userscripts/CpToolkit/docs/features/easy-test.md) にあります。

## 現在の実装

1. 下部パネル右下の「Easy Test+ の設定」またはサイト別の「詳細設定」から専用画面を開きます。言語を選ぶと、番号付きの実行先と無効の候補が同じ一覧に並びます。変更した言語は別途列挙されます。
2. 自動選択は初期状態で連携先サーバー、AtCoder のコードテスト、対応言語の Pyodide または Text の順です。使えない候補は飛ばします。AtCoder のコードテストは AtCoder だけで表示します。
3. PaizaIO、Wandbox、Judge0、Compiler Explorer は対応言語で「自動で使う」を押すと末尾に加わります。未選択の外部サービスへの送信は [1.0.8](../userscripts/CpToolkit/CHANGELOG.md#108) で修正した問題です。一覧に表示するだけでは自動送信を許可しません。手動指定は再試行も同じ実行先に固定します。
4. 自分のサーバーは言語ごとに URL だけで追加します。例として `localhost:8081` は `http://localhost:8081/` に正規化します。通常は [Local Runner 互換の通信方式](../userscripts/CpToolkit/docs/features/local-runner.md) の `list` で処理系を選び、`run` で実行します。Local Runner は製品名です。自前の Judge0 と Compiler Explorer は処理系を含む専用の URL も受け付けます。任意の問題ページや認証必須の API は対象外です。
5. 保存後は再読み込みして「自動」に戻します。「外す」は組み込みの候補を無効にし、追加 URL は削除します。「既定に戻す」もその言語の追加 URL を削除します。旧開発版の全言語用の空キーは読み飛ばし、妥当な言語別設定を引き継ぎます。

### 変更時に見落としやすい点

- Wandbox は Java を `prog.java` として保存します。送信用のコピーで最上位の型からだけ `public` を外します。入れ子の型は保持します。[1.1.4](../userscripts/CpToolkit/CHANGELOG.md#114)、`51a8097`、`a43b18d`、[変換処理](../userscripts/CpToolkit/src/domain/source/java-public.ts) と [テスト](../userscripts/CpToolkit/tests/domain/source.test.ts) を参照してください。
- 連携先への事前コンパイルが有効な場合、実行先を別にしても編集コードを連携先に送ります。追加 URL は事前コンパイルに使いません。自動実行から外す操作と事前コンパイルの停止は別です。
- AtCoder は [タブ間のキュー](../userscripts/CpToolkit/src/adapters/runners/serial-queue.ts) でコードテストを直列化します。D-09 には Chrome と Tampermonkey で応答ヘッダー待ちにより通信が直列になる記録もあります。複数の Promise を開始しても、通信や実行が同時に進むとは限りません。

## 優先順に確認する問題

### 1. 送信先の取り違えと設定の反映

**模擬確認済み**　[RunnerSelection](../userscripts/CpToolkit/src/application/execution/runner-selection.ts) は手動指定を `easy-test:runner-selection` の言語 ID だけで保存します。同じ保存先を使う二つの選択処理を用意し、片方で ID `1` に `paiza:java` を記憶させると、もう片方でも同じ ID の手動指定として復元されました。[サイト別設定](../userscripts/CpToolkit/src/app/bootstrap.ts) と [手動指定の保存先](../userscripts/CpToolkit/src/app/container.ts) は別です。実サイトでの ID 衝突や誤送信は未確認です。

**コードで確認済み**　[実行画面](../userscripts/CpToolkit/src/features/easy-test/index.ts) は起動時に優先順を読み取ります。設定を保存しても、再読み込み前の実行画面は古い優先順を保持します。「実行環境を再取得」は設定の再読込を行いません。自動選択から外しても手動指定は残り得ます。

**改善案と合格条件**

1. サイト ID と言語 ID の組で手動指定を保存します。旧データの帰属が不明な外部指定は自動復元せず、再選択できるようにします。サイト A の選択が同じ言語 ID のサイト B に影響しないことを検証します。
2. 実行先の削除・無効化後に、実行中の画面、別タブ、次回起動での動作を確かめます。次のテストから変更を反映するか、再読み込みまで古い設定での実行を止めます。手動固定が優先される場合は実際の送信先を明示します。
3. 事前コンパイル、手動実行、自動実行、内部エラー後の再試行を分けて、模擬 HTTP の送信先と本文を検査します。許可していない外部宛てのコード送信が 0 件であることを確認します。

### 2. 再試行と判定の正確さ

- **模擬確認済み**　[実行先の選択と再試行](../userscripts/CpToolkit/src/application/execution/runner-catalog.ts) は試行数を `max(maxRetry, 候補数)` とし、候補を循環します。2 候補で最初の 2 回が内部エラー、3 回目が成功の場合、連携先 → AtCoder → 連携先となり、結果は AC、`switched` は false でした。この値は最終結果と初回の実行先を比較します。D-10 の「別の環境の結果を採用した場合」は抑止されます。一度でも変更したら止めるかは追加の判断事項です。
- **要検証**　サンプルごとに失敗したサーバーへ再送し、待ち時間と負荷が増える可能性があります。試行上限の意味を [設定表](../userscripts/CpToolkit/data/runners.yaml) とそろえ、接続不能、429、タイムアウト、コンパイルエラーを区別します。サンプル群での失敗共有、総待ち時間の上限、中止後の再送停止を検討します。
- **要検証**　[外部 API の応答変換](../userscripts/CpToolkit/src/adapters/runners/endpoint.ts) は Compiler Explorer の `didExecute` と終了コードを中心に判定します。コンパイル失敗時の `buildResult`、時間切れ、標準出力の切り詰め、Judge0 の異常終了と長いポーリングを実応答または保存した模擬応答で確認します。出力が欠落しても AC にならず、診断と行番号が読めることが合格条件です。

### 3. 優先順と URL の管理

- **模擬確認済み**　[設定の読み取り](../userscripts/CpToolkit/src/domain/execution/runner-order.ts) に `{"java":["judge"],"rust":[]}` を渡すと全体が無効になります。言語ごとに検証し、正常な設定を残し、不正な外部指定は送信対象から除外する案があります。保存し直したときに他言語の設定を失わないことを確認します。
- **コードで確認済み**　[登録画面](../userscripts/CpToolkit/src/features/settings-panel/endpoint.ts) は URL 形式を検査します。実行時までサーバーの稼働や対応言語は分かりません。登録済み、接続確認済み、利用不可の違いを表示し、コードを送らずに接続を確認できる操作を検討します。設定画面を開いただけで外部へ一斉に問い合わせる必要はありません。
- **改善案**　[優先順の画面](../userscripts/CpToolkit/src/features/settings-panel/runner-order.ts) で追加 URL の一時無効化と削除を分け、修正や他言語への再利用を可能にします。再利用しても自動送信の許可は言語ごとに行います。連携が OFF の候補しかない場合、同じホストでパスが違う場合、HTTP と HTTPS が違う場合の表示も確認します。
- **保守上の注意**　公開サーバーの URL と処理系 ID は有効化時に保存されます。設定表の更新後に旧 ID が残る場合を検証します。Wandbox の表示対象は固定の言語表、実行候補は取得したコンパイラ一覧です。対応のずれを検知し、同一サービスの重複表示や意図しない送信先変更を避けます。

### 4. 速度と読み込み

同じ言語の候補を再利用し、選択時に Pyodide を先読みします。Wandbox の一覧は必要時だけ取得し、24 時間保存します。一方、優先順の末尾に Wandbox がある場合も初回の候補収集は全プロバイダーの完了を待ちます。上位候補がすぐ使える場合の遅延を測り、下位候補の取得を後に回す案があります。実行開始後の候補更新で送信先を変えないことが条件です。

1. **全利用者向け**　追加設定なし、連携先なしで、ページを開いてすぐの実行と準備済みの再実行を分けて測ります。AtCoder の待ち時間、候補取得、Pyodide の初期化、各サンプルの判定完了を区別します。
2. **個人向け**　本人が有効にしたサーバーや外部サービスで、同じ言語、入力、サンプル数、確認用コードを使います。通信時間、処理系の違い、失敗率、利用制限も記録します。Wandbox が遅いという利用者の報告を、全言語の順位決定には使いません。
3. C、C++、Java、Python、Rust、Go、C#、JavaScript、TypeScript、Kotlin を比較対象の候補とします。これは実行保証の一覧ではありません。[計測方針](CP_TOOLKIT_PERFORMANCE.md) に従って複数回測り、中央値とばらつきを比較します。長時間の計測は依頼時に行います。

## 検証記録と残作業

| 対象 | 2026年12月14日に確認した範囲 |
|---|---|
| 3.6.0 の開発用ビルド | 12時33分11秒（日本時間）。Chrome の `data-userscript-build` は `2026-12-14T03:33:11.432Z` と一致しました。 |
| 自動検証 | 型チェック 3 種とビルドが成功し、UserScript テストは 765 件成功しました。引き継ぎ文書作成前の結果です。 |
| 実ページ | AtCoder ABC488 A で Rust の Judge0 有効化、`localhost:8081` の追加、並べ替え、解除を確認しました。追加 URL への実通信は未確認です。 |
| 実行時間 | 最新ビルドの Pyodide 手動指定は 4 件合計 266 ms でした。以前の開発ビルドの自動選択では 354 ms、358 ms でした。先読み済みの時間は含みません。入力をそのまま出力する確認用コードで全件 WA です。条件が異なるため高速化率は算出できません。 |
| 公開 API | Bun から確認用コードで Judge0 の Python と Compiler Explorer の C、C++、Java、Python、Rust の実行を確認しました。C++ は直接の HTTP 要求です。Tampermonkey 経由の確認、全処理系の動作、PaizaIO と Wandbox の今回の実通信、速度比較は未完了です。 |
| 未確認 | AtCoder 以外のサイト、複数タブ、狭い画面、英語表示、外部サービスの障害時、権限拒否時、配布用スクリプトでの移行です。実提出は行っていません。 |

### 再開手順

1. [設定画面のテスト](../userscripts/CpToolkit/tests/features/settings-panel.test.ts)、[実行先選択のテスト](../userscripts/CpToolkit/tests/application/execution.test.ts)、[通信のテスト](../userscripts/CpToolkit/tests/adapters/runners.test.ts)、[提出抑止のテスト](../userscripts/CpToolkit/tests/features/easy-test.test.ts) に上記の再現条件を追加します。
2. TypeScript を変更したら tools のルートで `bun run typecheck:userscripts`、`bun run typecheck:runner`、`bun run typecheck:shared` を実行します。UserScript は `bun run build:userscripts` の後に `bun run test:userscripts` を実行します。文書は `bun run check:docs` で確認します。配布物は直接編集しません。
3. 最後の実装変更後に `bun run --cwd userscripts build:dev` を実行します。今回は `@connect` に `ce.judge0.com` と `godbolt.org` を追加しました。[ブラウザでの確認](../userscripts/README.md#ブラウザでの確認) に従い、古い開発用ローダーを使っている場合は `dist-dev/CpToolkit.dev.user.js` のヘッダーも更新します。本体の時刻一致だけでは権限の反映を確認できません。
4. 元の設定と編集欄を確認し、未変更の言語で検証します。実行先を確認し、外部通信には専用の確認用コードだけを使います。終了後は一時設定、手動指定、編集欄、開いたタブを元に戻します。
