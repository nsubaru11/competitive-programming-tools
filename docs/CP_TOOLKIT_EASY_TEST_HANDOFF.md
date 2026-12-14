# Easy Test+ 3.6.0 の開発引き継ぎ

2026年12月14日時点。対象は CP Toolkit 3.6.0 の Easy Test+ です。版は 3.6.0 のまま公開を保留しています。

着手前に [AGENTS.md](../AGENTS.md)、[開発手順](DEVELOPMENT.md)、[CP Toolkit の開発文書](../userscripts/CpToolkit/DEVELOPMENT.md)、[判断記録の D-09・D-10](DECISIONS.md#d-09-tampermonkey-の通信は直列になる) を確認してください。画面の操作手順は [Easy Test+](../userscripts/CpToolkit/docs/features/easy-test.md) にあります。

## 目的と維持する仕様

- 利用者がローカル環境を用意しなくても、主要言語でサンプル実行の待ち時間を短くします。
- サンプル番号の出力や入力の一括処理を解答に埋め込みません。編集欄、提出用コード、エラーの行番号を保ちます。Wandbox の Java には後述の互換処理があります。
- サイトと言語ごとに優先順を設定します。全言語共通の順序はありません。Python3 の CPython・PyPy・Codon など、同じ言語の処理系は優先順を共有します。
- 実ページで使うのは「Run」「Test All Samples」だけです。「提出」「Test & Submit」は押しません。提出抑止の検証は模擬環境で行います。

## 現在の実装

1. 設定していない言語の優先順は、[設定表](../userscripts/CpToolkit/data/runners.yaml) の `defaults` と `siteDefaults` です。提出先のサイトと版が近い実行先を先にします。外部サービスを含みます。
2. 「外す」で除いた実行先には、手動で指定しない限り送りません。自分で追加した URL は、優先順にある言語だけで使います。
3. 手動の指定は、サイトと言語の組で保存します。サイトを分ける前の指定は、`local:`・`atcoder:`・`browser:` で始まるものだけを引き継ぎます。
4. 優先順と連携サーバーの URL の変更は、次の実行の前に反映します。`liveOptions` に入れた項目は、「再読み込みで反映」を出しません。
5. 手動指定は、結果にかかわらず、その実行先だけで実行します。「自動」で内部エラーになったら、別の実行先を1回ずつ、動くまで試します。実行先が1つしかなければ（手動指定を含む）、同じ先で `maxRetry` 回まで試します。失敗は [記録](../userscripts/CpToolkit/src/application/execution/runner-failures.ts) して10分の間は後回しにし、「実行環境を再取得」で記録を消します。
6. 「自動」では、使っているライブラリが無い実行先を、[CodeRunner の supports](../userscripts/CpToolkit/src/application/execution/runner-catalog.ts) で飛ばします。ブラウザ内の Python は [別スレッド](../userscripts/CpToolkit/src/adapters/runners/pyodide-worker.ts) で動かします。
7. 事前コンパイルは、連携サーバーが実行先に選ばれているときだけ送ります。
8. 追加した URL は、通常は [Local Runner 互換の通信方式](../userscripts/CpToolkit/docs/features/local-runner.md) の `list` で処理系を選び、`run` で実行します。自前の Judge0 と Compiler Explorer は、処理系を含む専用の URL も受け付けます。

### 変更時に見落としやすい点

- Wandbox は Java を `prog.java` として保存します。送信用のコピーで最上位の型からだけ `public` を外します。入れ子の型は保持します。[1.1.4](../userscripts/CpToolkit/CHANGELOG.md#114)、`51a8097`、`a43b18d`、[変換処理](../userscripts/CpToolkit/src/domain/source/java-public.ts) と [テスト](../userscripts/CpToolkit/tests/domain/source.test.ts) を参照してください。
- AtCoder は [タブ間のキュー](../userscripts/CpToolkit/src/adapters/runners/serial-queue.ts) でコードテストを直列化します。D-09 のとおり、通信も直列になります。
- Wandbox は上位候補がある間は一覧を取得せず、手動読み込み、指定の復元、自動選択、再試行で必要なときに取得します。
- 公開サービスと追加 URL の一括停止は手動にも適用します。連携サーバーと AtCoder のコードテストは対象外です。全サンプルの中止では、送信済みの処理が残ることがあります。
- Chrome の AtCoder ABC488 A で C++ の選択欄と候補8行の列位置を照合しました。開発版（2026-12-14 18:43:46 JST）で Pyodide の準備後に `print(1)` を4サンプルで実行すると、226、402、493 ms で完了しました。固定出力のため4件とも WA です。中止時は4件とも CANCEL でした。提出していません。
- 同じブラウザ内の処理系は実行を直列化します。無限ループを含む先行グループに実行を重ねた場合、後続の完了まで最大33,253 ms かかりました。中止すると実行中のスレッドを終了し、次回は処理系を再読み込みします。通常実行の計測にはこの待ち時間を含めていません。

## 3.6.0 公開前の追加レビュー

2026年12月14日に Bun で通信先を模擬し、次の4件を再現しました。実サービスには送信していません。以下は未修正です。

| 優先度 | 再現条件と結果 | 修正案と確認条件 |
|---|---|---|
| 高 | [PaizaIO](../userscripts/CpToolkit/src/adapters/runners/simple-runners.ts) の詳細応答を `result: "unknown"`、終了コード1、出力と期待値をともに `1` にすると AC になります。未知の結果を OK として扱うためです。 | 成功と明示された正常な応答だけを出力比較に進めます。未知の応答や終了コードとの矛盾は IE とし、模擬テストで自動提出されないことを確認します。 |
| 高 | [自動選択](../userscripts/CpToolkit/src/application/execution/runner-selection.ts) で C++ の優先順を PaizaIO だけにすると、`#include <atcoder/all>` で対応判定が偽でも PaizaIO を選びます。対応候補が0件のとき全候補に戻るためです。 | 自動選択では理由を表示して送信を止めます。手動指定の動作は維持します。 |
| 中 | [全サンプル実行](../userscripts/CpToolkit/src/application/execution/sample-batch.ts) で単一の実行先が常に HTTP 429 を返すと、4サンプルで4件の呼び出しがありました。 | 利用制限を同じ実行先の待機中のサンプルに共有します。通常の一時エラーの再試行は維持します。 |
| 中 | [実行単位の管理](../userscripts/CpToolkit/src/application/execution/test-session.ts) で同じ外部実行先に4サンプルずつ2組を同時に開始すると、模擬実行の最大同時数は4でした。上限2は各組にしか効きません。 | 同一ページで実行先ごとに枠を共有し、片方を中止しても他方が進むことを確認します。実際の HTTP 通信の並列数とは区別します。 |

追加の改善候補として、[実行環境の操作](../userscripts/CpToolkit/src/features/easy-test/index.ts) で「Wandbox の候補を読み込む」を選んだときも、全実行先の失敗記録が消えます。記録を消すのは「実行環境を再取得」のときだけにすると、他の実行先を10分間後回しにする動作を保てます。

最終確認では UserScript の808件と通常の型検査3種が通りました。`bun run quality --check` では配布物が669,900バイト（変更前645,081、登録基準520,304）、Local Runner の `exactOptionalPropertyTypes` が18件（登録基準12件）で基準を超えました。基準値は変更していません。

## 未確認と残作業

| 対象           | 内容                                                                                                                                              |
|----------------|---------------------------------------------------------------------------------------------------------------------------------------------------|
| 実ページ       | AtCoder で、Ruby は Compiler Explorer、Go は PaizaIO（版を優先する順に変える前）が自動で選ばれて実行できることを確認しました。Judge0、追加した URL への通信、外した実行先の扱いは確かめていません。 |
| サイトと環境   | AtCoder 以外のサイト、複数タブ、狭い画面、英語表示、外部サービスの障害時、接続の許可を拒んだとき、配布用スクリプトでの移行は未確認です。          |
| 版の古い実行先 | 後ろに置いた Judge0 と PaizaIO まで切り替わると、新しい構文を使うコードはコンパイルエラーになります。コンパイルエラーは再試行しません。 |
| Wandbox の C++ | GCC、Clang の種類とメジャー版を優先します。実サービスでの全候補の確認は未実施です。                                                                          |
| 登録画面       | 一時無効化と再利用に対応しました。接続確認は連携サーバー互換の URL のみです。                                                                                                 |

## ブラウザ内実行の調査

2026-12-14 に調べた結果です。JavaScript、TypeScript、Ruby は同じ日に追加しました。共通の仕組みは [worker-runner.ts](../userscripts/CpToolkit/src/adapters/runners/worker-runner.ts) にあります。AtCoder の実ページで、入力の読み方と打ち切りを確認しました。AtCoder 以外のサイトは、ページの制限で別スレッドのコードが動くかを確かめていません。Lua、PHP などは調べていません。時間は Chrome で Web Worker を使って測りました。

| 言語                   | 手段                               | 結果                                                                                                                   | 見立て                 |
|------------------------|------------------------------------|------------------------------------------------------------------------------------------------------------------------|------------------------|
| JavaScript             | ブラウザ自身（Worker）             | 起動を含めて約0.02秒、1億回のループは約1秒。`require("fs")` は代わりの関数を用意して動作                               | 追加済み（自動は最後）   |
| TypeScript             | TypeScript 5.9.3 で変換して実行    | 初回は読み込み約0.5秒と変換約0.1秒、2回目は合計約0.1秒。本体は 9.1MB（圧縮で 1.6MB）                                  | 追加済み（自動は最後）   |
| Ruby                   | ruby.wasm（Ruby 3.4）              | 初回は VM の起動が約2.5秒、2回目は約0.5秒。1000万回のループは約4.4秒                                                   | 追加済み（自動は最後）   |
| C、C++                 | YoWASP Clang                       | 未実測（Chrome で動かす操作が権限の確認で拒否された）。公開の記事では圧縮で約25MB、C++ のコンパイルは数秒、例外は使えない | 保留                   |
| Java                   | CheerpJ 5.0、teavm-javac           | 未実測。CheerpJ は Java 8、11、17、21（25 はプレビュー）で、24 はない。非商用の OSS は、配布元の CDN からの読み込みと表記が条件 | 要追加調査             |
| Go、C#、Kotlin、Rust   | 個別の試み（Go、C# の公開デモなど） | 再利用できる配布物と条件を確認できない                                                                                 | 見送り                 |

出典は [ruby.wasm](https://github.com/ruby/ruby.wasm)、[CheerpJ の利用条件](https://cheerpj.com/docs/licensing)、[teavm-javac](https://github.com/konsoletyper/teavm-javac)、[YoWASP Clang を使う記事](https://dev.to/avinashkori/how-i-run-clang-and-the-real-go-compiler-entirely-in-the-browser-1akb) です。

## 検証の手順

1. TypeScript を変更したら、tools のルートで `bun run typecheck:userscripts`、`bun run typecheck:runner`、`bun run typecheck:shared` を実行します。UserScript は `bun run build:userscripts` の後に `bun run test:userscripts` を実行します。文書は `bun run check:docs` で確認します。配布物は直接編集しません。
2. 最後の実装変更後に `bun run --cwd userscripts build:dev` を実行します。`@connect` に `ce.judge0.com` と `godbolt.org` を追加したので、古い開発用ローダーを使っている場合は `dist-dev/CpToolkit.dev.user.js` のヘッダーも更新します。[ブラウザでの確認](../userscripts/README.md#ブラウザでの確認) に従います。
3. 外部との通信には専用の確認用コードだけを使います。終了後は一時設定、手動指定、編集欄、開いたタブを元に戻します。
