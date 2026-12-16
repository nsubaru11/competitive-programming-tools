# CP Toolkit の性能計測

[運用手順](../docs/development/performance.md) に、変更に応じた計測の選び方があります。[PERFORMANCE.md](../PERFORMANCE.md) には最新の版の要約と、版ごとの報告への案内があります。

## 準備

Linux または macOS で、git、対象コミットと同じ版の Bun、unzip を使います。Playwright と Chromium はこのディレクトリの専用依存です。Linux で Chromium の実行ライブラリが必要な場合は、導入内容を確認します。ブラウザのプロセス統計は Linux の `/proc` を使います。

```bash
bash setup.sh --core-only
```

`--core-only` は Chromium と Tampermonkey を用意します。旧スクリプト群と比較する場合は `bash setup.sh` を実行します。依存の準備後に Tampermonkey だけを取得し直す場合は `bun harness/setup.ts --core-only --refresh-tampermonkey` を実行します。旧スクリプトと `@require` は `legacy.lock.json` で照合し、実際の Tampermonkey にも確認済みのファイルを渡します。

## 計測

このディレクトリで実行します。比較する版は手元に存在する Git コミットで指定します。`--plan` は入力、対象ページ、条件、試行数、計測の待機時間の合計、出力先を確認します。待機時間に録画、ページ遷移、スクリプト導入の時間は含まれません。依存を取得せず、ブラウザを起動しません。

```bash
bash run.sh --plan
bash run.sh --profile quick --id smoke
bash run.sh --profile regression --before HEAD~1 --pages top,task --id regression HEAD
bash run.sh --plan --profile equivalent-full HEAD
bash run.sh --profile equivalent-full --pages top,task --repeats 1 --id detailed-smoke HEAD
bash run.sh --profile equivalent-full --recording PREVIOUS_ID --id current HEAD
```

| プロファイル      | 計測する条件と指標                                                                                                                                                                                                                                           |
|-------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `quick`           | 問題文ページでスクリプトなし・現行版を各1回。CPU とメモリの計測手順を確認します。                                                                                                                                                                            |
| `regression`      | スクリプトなし・変更前・変更後。既定はトップと問題文の2ページ、各9回で CPU とメモリを測ります。                                                                                                                                                              |
| `equivalent-full` | スクリプトなし・個別スクリプト・公開機能を有効にした CP Toolkit（`--before` を指定すると前の版の条件を足す）。従来の9ページで起動時の処理とメモリ、等倍・4倍低速での画面の処理を各20回、放置時は4ページで各20回測ります。DOM 操作回数はシムで各1回測ります。 |
| `equivalent`      | スクリプトなし・個別スクリプト・公開機能を有効にした現行版の3条件で、メニュー操作や架空ページの動作も調べる補足の計測です。                                                                                                                                  |
| `publication`     | 過去の比較を再現する条件です。スクリプトなし・旧スクリプト群・対応する設定の CP Toolkit を9ページで各20回測ります。                                                                                                                                          |
| `full`            | 旧スクリプトの本数別、CPU の倍率、放置時、DOM などを追加します。以前のフル構成では約11時間かかりました。                                                                                                                                                     |

`--pages` と `--repeats` で対象と回数を指定します。`--seed` を指定すると順序を変更できます。`quick` は1回で、性能差を判断するには複数回測ります。詳細レポートは指定したページ数を表示します。既定の問題文ページは ABC400 C です。`horizon` を指定すると ABC239 A を測れます。

計測の前に公開ページを録画し、各条件の測定では同じ録画を再生します。ログイン情報や提出操作は使いません。生データ、録画、出力は `BENCH_WORK`（既定は `.work`）の `results/<ID>/` に置きます。`run.json` は比較するコミット、計測順の種、条件、環境、録画のハッシュを記録します。計測済みの試行は、終了コードと予定した行を検証してから集計します。

### 個別スクリプトとの比較

1. [機能対応表](suites/equivalent.json) と、測る版の公開機能を照合します。`matched` は記載した操作が共通、`partial` は一部が共通、`unmatched` は同等候補を採用できていない、`internal` は公開機能数に含まない内部設定です。同じ操作を備えていても、対象ページで操作や動作条件が再現できたかは別途確認します。
2. 比較先を変える場合は対応表をコピーして `--suite /path/to/suite.json` で指定します。個別スクリプトと `@require` のソースを確認し、変更不可の版 URL、メタデータの版、配布ファイルの SHA-256 を記録します。CP Toolkit の機能 ID の追加・削除が対応表に反映されていない場合は、ブラウザ起動前に停止します。
3. 上の短い試行で、依存と計測の成立を確認します。その後、別の ID で計測します。`equivalent-full` の既定は実ブラウザ2,400回とシム27回で、待機時間は約3時間27分、全体では約4時間半かかりました。`--before` を指定すると実ブラウザ3,200回とシム36回になり、待機時間は約4時間36分、全体では約6時間かかりました。
4. `SUMMARY.md` と `summary.json` で読み込みが確認できたスクリプト、各試行の範囲、未計測の機能を確認します。構成全体の比較には機能差も含まれます。操作を測れた機能は操作の結果も確認します。

録画では HTTPS の GET・HEAD のみを実際に取得します。認証・提出ページへの要求と WebSocket を遮断します。再生はローカルに保存した応答を使います。

### オフラインの追加試行

開催中の Clar 通信、順位表のラップ、提出一覧の絞り込み、提出詳細の平均、問題の色分け、バーチャルのタイマー、問題ページの提出フォーム、paiza の言語選択は、架空の HTML と応答を使って別に測れます。提出フォームでは、架空の Java コードを貼り付けて変換されるまでを測ります。paiza の言語は Python に設定します。ログインや提出操作は使いません。公開ページの結果と分けて記録します。

架空ページでは、対応表で `matched` か `partial` の機能が表示されたことを確かめます。個別スクリプトで確認できない試行は、すべての指標を欠測にし、`SUMMARY.md` に機能 ID と試行数を記載します。CP Toolkit で確認できない試行は無効になり、再開すると測り直します。

```bash
bash run.sh --profile equivalent --pages offline-active,offline-standings,offline-submissions,offline-detail,offline-task,offline-task-list,offline-virtual,offline-paiza --repeats 3 --id offline-check HEAD
```

公開ページの既定構成では、個別スクリプトの URL 指定に合わせ、`contests-exact`、`tasks-exact`、`tessoku-exact` をクエリ文字列なしで開きます。どの条件も同じ録画で計測します。

途中から再開する場合は、前と同じコマンドに `--resume` を足して同じ `--id` を指定します。録画、対象バンドル、依存、環境、計測条件が一致した場合に、有効な試行を再利用します。録画完了前に止まった場合は、別の ID で準備から実行します。`full` の DOM 計測が途中で止まった場合は DOM 計測だけをやり直します。同じ ID の同時実行は拒否します。強制終了で `.work/locks/<ID>.lock` が残る場合は、記録されたプロセスの終了を確認してから、そのロックファイルを取り除きます。

### GitHub Actions での比較

[cptoolkit-bench](../../../.github/workflows/cptoolkit-bench.yml) は、配布物、計測コード、関連設定の変更時に型検査と集計のテストを実行します。PR と版のブランチ以外への push ではここまでです。性能を比べるときは、同じランナーでスクリプトなし・変更前・変更後の CPU とメモリを測ります。

| 実行方法 | ページ | 各条件の回数 | 用途 |
|---|---|---:|---|
| `cp-toolkit/<版>` で対象ファイルを変更して push | top、task | 9 | 公開中の版との簡易比較 |
| 手動実行 | top、contests、task、tessoku | 20 | 変更前後の詳細比較 |

どちらも `regression` を使います。変更前後の配布物と版情報は Git から直接読みます。比較元の Bun の固定版が異なっても、配布物を再ビルドせずに比較できます。[個別スクリプトとの公開評価](../docs/development/performance.md#比較条件)は別に `equivalent-full` で実行します。

比較元の既定値は `origin/main` です。公開中の版と比べるときは、`main` を更新する前に実行します。別の版と比べるときは2行目のように `before` にコミットを指定します。

```bash
gh workflow run cptoolkit-bench.yml --ref cp-toolkit/<版>
gh workflow run cptoolkit-bench.yml --ref cp-toolkit/<版> -f before=<コミット>
```

録画が完了して `run.json` がある場合、失敗時に同じジョブで一度だけ `--resume` を試します。結果と再開の有無は Summary で確認できます。成果物には集計と計測条件だけを保存し、録画やプロファイルは残しません。割り当てられる CPU が異なるため、別の実行どうしの値は比べません。

## 版ごとの報告

版を公開するときの詳細は、`reports/<版>.md` と、集計データの `reports/<版>/` に置きます。公開する `run.json` からは、手元のパスを含む `identity.out` を除きます。報告には、次の版で録画を再生できるように、計測の ID を書きます。

前の版との比較は、次の順に作ります。

1. 前回の報告にある計測の ID を `--recording` に指定して測ります。前の録画を写してから録画するので、無い応答だけを取りに行きます。録画は `BENCH_WORK` の `results/<ID>/fixtures` に残しておきます。
2. 今回と前回の `totals.json` の `C_all − A` を並べて、版の差を書きます。中身が同じ `B_independent − A` が回ごとに動いた幅より小さい差は、版の違いと判断しません。
3. 計測のコードや実行環境を変えて前回の値と比べられないときは、`--before` に前の版のコミットを指定して同じ回で測り、`totals.json` の `C_all − C_before` から書きます。

## 指標と出力

`regression` は CPU とメモリに加え、同じ CPU 計測の記録から次の時間をミリ秒で集計します。

| 指標 | 内容 |
|---|---|
| `v8-compile` | ページ全体の V8 のコンパイル時間（`V8CompileDuration`） |
| `manager-cpu` | CPU プロファイルで Tampermonkey に割り当てた時間 |
| `toolkit-cpu` | CPU プロファイルで CP Toolkit に割り当てた時間 |
| `layout` | ページ全体の配置とスタイルの再計算に使った時間（`LayoutDuration` と `RecalcStyleDuration` の合計） |

コンパイルや配置の時間と CPU プロファイルの時間は重なるので、足し合わせません。`summary.json` にページごとの値と有効な試行数を、`totals.json` に変更後と変更前の中央値の差をページごとに合計した値と95%区間を保存します。各ページで同じ巡の条件をまとめて復元抽出します。2回以上測り、全ページと全条件で値がそろった指標だけを合計します。GitHub Actions でも両方のファイルを取得できます。

`quick`、`regression`、`equivalent`、`publication` は `SUMMARY.md` と `summary.json` を生成します。`equivalent` の表は条件名をそのまま表示し、ページが処理に使った時間、JavaScript が読み込み後も使っているメモリ、読み込み完了までの経過時間、スクリプトと Tampermonkey の処理時間、画面の配置とスタイルの計算時間を指標ごとに示します。メニューの展開、架空ページでの Java の変換、放置中のページの処理と通信も、対象の試行があれば集計します。

`full` は `report/` にソースマップで割り振った内訳も出力します。解析用ビルドは配布物から分離します。ブラウザのプロセス統計が取れず欠測になった試行と実測の0は区別します。`[19/20回]` はその指標の有効値が20試行中19回だったことを示します。

`equivalent-full` も解析用ビルドとソースマップを使い、配布物とは別の場所に保存します。`SUMMARY.md` には指標別の表、`summary.json` にはページ別の観測数と増分、`totals.json` にはページごとの中央値の差の合計を保存します。区間を求める際は、同じ巡の各条件をまとめて復元抽出します。該当ページで有効なデータが全回そろった指標を合計します。`attribution.json` には DOM 操作回数、シムで観測したエラー、機能ごとのプロファイルを保存します。シムの値は、実際の Tampermonkey のプロファイルと分けて扱います。

Tampermonkey の Debugger では使うスクリプトの読み込みを確認します。CP Toolkit については初期化のマーカーも確認します。DOM の内訳はシムで取る参考値です。録画、ブラウザ、拡張、依存や設定を変更した場合は、比較する双方を同じ環境で測ります。ログと録画は必要に応じて非公開の場所へ保管し、公開する集計は計測条件と照合します。

ブラウザを起動せずに計測計画と集計の検証をするときは `bun test harness/plan.test.ts` を実行します。計測のコードは TypeScript で、型の検査は tools のルートで `bun run typecheck:bench` を実行します。bench の依存を `bun install` で入れてから実行してください。
