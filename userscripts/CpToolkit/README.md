<div align="center">
<h1>CP Toolkit</h1>
<p><strong>34の機能を1本にまとめた競技プログラミング用 UserScript</strong></p>
<p>AtCoder の入出力例を横に並べる、提出結果を通知する、「問題」タブから各問題へ移動するなど、使いたい機能だけを有効にできます。</p>
<p><a href="https://greasyfork.org/scripts/603262-cp-toolkit"><img src="https://img.shields.io/greasyfork/v/603262?label=Greasy%20Fork&color=670000" alt="Greasy Fork のバージョン"></a>
<a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/THIRD_PARTY_NOTICES.md"><img src="https://img.shields.io/greasyfork/l/603262" alt="ライセンス"></a></p>
<p><a href="https://greasyfork.org/scripts/603262-cp-toolkit"><strong>インストール</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/CHANGELOG.md">変更履歴</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/COMPATIBILITY.md">他のスクリプトとの併用</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">不具合と要望</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/README.en.md">English</a></p>
</div>

**性能計測（3.6.0）**

公開スクリプト26本を入れた場合と、公開機能を有効にした CP Toolkit を、AtCoder の公開ページ9つで各20回測って中央値を比べました。使える機能の範囲は、両者で一部異なります。

- **ブラウザ全体の専有メモリ**は9ページすべてで少なく、ページごとの差は約32〜83 MiBでした。
- **起動時に Tampermonkey とスクリプトが処理に使った時間**は、9ページの合計で約180 ms短くなりました。
- 起動時にページ全体が処理に使った時間の合計は、約200 ms長くなりました。

[比較条件とページごとの結果](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/bench/reports/3.6.0.md)

## 1. インストール

1. ブラウザに [Tampermonkey](https://www.tampermonkey.net/) を入れます。
2. Chrome などの Chromium 系のブラウザでは、Tampermonkey の拡張機能の詳細で「ユーザー スクリプトを許可する」をオンにします。
3. [Greasy Fork のページ](https://greasyfork.org/scripts/603262-cp-toolkit)からインストールします。

## 2. 使い方

### 2.1 設定画面

Tampermonkey の「設定を開く」か、AtCoder のヘッダーの「CP Toolkit」から開きます。上部のタブでサイトを選び、各機能のスイッチや「詳細設定」を変更します。連携サーバーの URL など、一部の設定は全サイトで共通です。画面は日本語と英語に対応しています。

現在のサイトのタブでは、スイッチの横に機能の状態が表示されます。「このページは対象外」は別のページで使える機能、「待機中」はページの読み込み待ち、「起動に失敗」は機能を開始できなかったことを示します。「再読み込みで反映」と表示されたら、下部の「ページを再読み込み」を押してください。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/docs/settings-panel/settings.png" alt="CP Toolkit の設定画面" width="640"><br><sub>AtCoder の問題ページで開いた設定画面。</sub></p>

### 2.2 通知

設定画面下部の「通知」で、サイトごとに画面内の通知の位置とサイズを選べます。サイズの既定値は「標準」です。表示秒数は1〜60秒の整数で指定でき、既定は5秒です。変換エラー、更新のお知らせ、Clar などは設定の2倍の長さで表示します。コピーなどの短い通知は設定にかかわらず2秒です。

機能ごとの位置は、その機能の「詳細設定」で変えられます。通知はクリックまたは中クリックで閉じます。非表示にすると、実行や提出が始まらなかった理由を知らせるエラー通知も表示されません。

画面内の成功通知とエラー通知には、別々に音を付けられます。既定ではどちらもオフです。ブラウザの自動再生設定によっては、ページを操作した後に音が鳴るようになります。

### 2.3 バックアップと更新

- 「設定をファイルにバックアップ」で、機能の ON/OFF と詳細設定を保存します。「ファイルから設定を復元」で読み込めます。
- 「初期設定に戻す」は、確認の後、全サイトの設定を初期化します。
- 設定画面下部の「変更履歴を開く」で、使用中のバージョンの変更点を確かめられます。
- 「更新を確認」は、結果をボタンの上に表示します。新しいバージョンがある場合は、「更新する」から Tampermonkey の更新画面を開けます。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/docs/settings-panel/settings-backup.png" alt="通知とバックアップの設定" width="640"><br><sub>通知の位置・サイズ・表示秒数・音と、設定のバックアップ。</sub></p>

## 3. 対象サイト

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>サイト&emsp;</th>
<th>使える機能</th>
</tr>
</thead>
<tbody><tr>
<td>AtCoder&emsp;</td>
<td>paiza の言語選択、提出結果の通知デザイン、入出力例のコピーを除く31機能</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>yukicoder&emsp;</td>
<td>言語の切り替えボタン、入出力例のコピー、Easy Test+、提出結果の通知デザイン、ショートカットキー、提出補助、テンプレートとヘッダー・フッター</td>
</tr>
<tr>
<td>Codeforces&emsp;</td>
<td>言語の切り替えボタン、入出力例のコピー、Easy Test+、提出結果の通知デザイン、ショートカットキー、提出補助、テンプレートとヘッダー・フッター</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>AOJ、Library Checker&emsp;</td>
<td>言語の切り替えボタン、入出力例のコピー、Easy Test+、提出結果の通知、ショートカットキー、提出補助、テンプレートとヘッダー・フッター</td>
</tr>
<tr>
<td>paiza&emsp;</td>
<td>ショートカットキー、提出補助、paiza の言語選択</td>
</tr>
</tbody></table>

## 4. 機能一覧

機能名の横に <sub>既定で OFF</sub> とあるもの以外は、最初から有効です。機能名を押すと、詳しい説明のページを開きます。

### 4.1 表示

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/wide-layout/README.md"><strong>ページ幅の拡張</strong></a>&emsp;</td>
<td>ページ本文の表示幅を指定できます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/hover-menu/README.md"><strong>ドロップダウンをホバーで開く</strong></a>&emsp;</td>
<td>ユーザー名や表示言語、「提出結果」にマウスカーソルを重ねると、選択肢が開きます。</td>
</tr>
</tbody></table>

### 4.2 問題文

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/efficient-layout/README.md"><strong>サンプルの横並び</strong></a>&emsp;</td>
<td>入出力例を横に並べ、幅は内容に合わせて自動で決めます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/statement-highlight/README.md"><strong>問題文の強調表示</strong></a>&emsp;</td>
<td>問題文の数値や変数、実行時間制限とメモリ制限を強調します。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/variable-hover/README.md"><strong>ホバーした変数と数値の強調</strong></a>&emsp;</td>
<td>数式の変数や数値にマウスカーソルを重ねると、同じ問題内の同じ変数・数値を強調します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/statement-copy/README.md"><strong>問題文のコピー</strong></a>&emsp;</td>
<td>問題文や制約などを項目ごとに、またはまとめてコピーできます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/string-copy/README.md"><strong>文字列・数値・変数のコピー</strong></a>&emsp;</td>
<td>問題文のインラインコードを囲んで表示し、コードや数式の数値・変数をクリックでコピーできます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/sample-copy/README.md"><strong>入出力例のコピー</strong></a>&emsp;</td>
<td>AOJ、Library Checker、Codeforces の入出力例と、yukicoder の入力例に、コピーのボタンを置きます。</td>
</tr>
</tbody></table>

### 4.3 提出

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/result-notifier/README.md"><strong>提出結果の通知</strong></a>&emsp;</td>
<td>判定が終わると、提出結果を通知します。AtCoder 以外では既定で OFF です。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/notification-design/README.md"><strong>提出結果の通知デザイン</strong></a> <sub>既定で OFF</sub>&emsp;</td>
<td>Codeforces と yukicoder がもともと出す判定の通知を、CP Toolkit のデザインに置き換えます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/language-buttons/README.md"><strong>言語の切り替えボタン</strong></a>&emsp;</td>
<td>よく使う提出言語を登録し、ボタンひとつで切り替えられます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/source-comments/README.md"><strong>テンプレートとヘッダー・フッター</strong></a>&emsp;</td>
<td>登録したテンプレートを挿入し、貼り付けたコードの先頭と末尾に登録した文を追加します。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-shortcuts/README.md"><strong>AC 提出へのボタン</strong></a>&emsp;</td>
<td>問題ページから、実行時間順やコード長順などで AC 提出の一覧を開けます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-query/README.md"><strong>提出一覧の検索条件の保持</strong></a>&emsp;</td>
<td>「すべての提出」と「自分の提出」を切り替えても、検索条件を引き継ぎます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/average-result/README.md"><strong>テストケースの平均</strong></a>&emsp;</td>
<td>提出の詳細に、テストケースの平均実行時間と平均メモリ使用量を表示します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-timer/README.md"><strong>提出の予約</strong></a> <sub>既定で OFF</sub>&emsp;</td>
<td>指定した時間後に、エディタにあるコードを提出します。</td>
</tr>
</tbody></table>

### 4.4 コンテスト

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-dropdown/README.md"><strong>問題のドロップダウン</strong></a>&emsp;</td>
<td>「問題」タブから各問題へ移動したり、複数の問題をまとめて開いたりできます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-status/README.md"><strong>提出結果による問題の色分け</strong></a>&emsp;</td>
<td>自分の提出結果に応じて、問題一覧と「問題」タブのドロップダウンを色分けします。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/editorial-list/README.md"><strong>解説の一覧表示</strong></a>&emsp;</td>
<td>解説一覧で、各解説の本文をリンクの下に展開します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/editorial-dropdown/README.md"><strong>解説のドロップダウン</strong></a>&emsp;</td>
<td>「解説」タブから、解説のある問題の解説ページへ移動できます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/tessoku-difficulty/README.md"><strong>鉄則本の難易度表示</strong></a>&emsp;</td>
<td>『競技プログラミングの鉄則』の問題一覧に、書籍の難易度を表示します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/virtual-timer/README.md"><strong>バーチャル参加のタイマー</strong></a>&emsp;</td>
<td>バーチャル参加の開始までの時間と、競技中の残り時間を表示します。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/first-task-button/README.md"><strong>最初の問題へのボタン</strong></a>&emsp;</td>
<td>コンテスト開始時のポップアップから、最初の問題を開けます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-title/README.md"><strong>タブのタイトルにコンテスト名</strong></a>&emsp;</td>
<td>問題ページのタイトルの先頭に、コンテスト名を追加します。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/standings-lap/README.md"><strong>順位表のラップタイム</strong></a>&emsp;</td>
<td>順位表の解いた時刻の横または下に、直前の AC からの時間を表示します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/clar-notifier/README.md"><strong>Clar の通知</strong></a>&emsp;</td>
<td>コンテスト中に運営からの回答や訂正が届くと通知します。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/contest-calendar/README.md"><strong>カレンダーへの登録</strong></a>&emsp;</td>
<td>コンテスト名と開催日時を入力した Google カレンダーの予定作成画面を開けます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/top-links/README.md"><strong>トップページのコンテスト一覧</strong></a>&emsp;</td>
<td>トップページから、ABC・ARC・AGC・AHC の過去のコンテスト一覧を開けます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/latest-contests/README.md"><strong>次のコンテスト</strong></a>&emsp;</td>
<td>ヘッダーから今後のコンテストを確認できます。</td>
</tr>
</tbody></table>

### 4.5 成績

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/rating-graph/README.md"><strong>レーティンググラフにパフォーマンスを表示</strong></a>&emsp;</td>
<td>ユーザーページのレーティンググラフに、Rated 参加時のパフォーマンスを重ねて表示します。</td>
</tr>
</tbody></table>

### 4.6 実行・提出の補助

> **⚠️ 重要：Easy Test+ を有効にすると、実行先の設定を変えなくても、コードと入力を外部のサービスへ送ります。**
> 自動選択の既定の優先順には、[Compiler Explorer](https://godbolt.org/)、[Judge0](https://ce.judge0.com/)、[PaizaIO](https://paiza.io/)、[Wandbox](https://wandbox.org/) が含まれます。「Easy Test+ の設定」で「公開サービスと追加 URL へのコード送信を許可する」をオフにすると、そのサイトの全言語でこれらの送信先を使いません。連携サーバーと AtCoder のコードテストは対象外です。

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>機能&emsp;</th>
<th>できること</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/easy-test/README.md"><strong>Easy Test+</strong></a> <sub>既定で OFF</sub>&emsp;</td>
<td>言語ごとに自動選択する実行環境と優先順を設定できます。問題ページでサンプルや自分の入力を実行し、サンプルがすべて通ったらそのまま提出できます。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/keyboard-shortcuts/README.md"><strong>ショートカットキー</strong></a>&emsp;</td>
<td>提出、入出力例のコピー、問題の切り替え、ページを開く操作などを、好きなキーで行えます。</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-helper/README.md"><strong>提出補助</strong></a> <sub>既定で OFF</sub>&emsp;</td>
<td>貼り付けたコードを提出用に変換します。</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/paiza-language/README.md"><strong>paiza の言語選択</strong></a>&emsp;</td>
<td>paiza の提出ページで、あらかじめ指定した言語を自動選択します。</td>
</tr>
</tbody></table>

## 5. 他のスクリプトとの併用

同じ機能を持つスクリプトを使う場合は、重なる機能だけ片方を OFF にしてください。両方を有効にすると、ボタンや通知が重複することがあります。

[ac-predictor](https://greasyfork.org/scripts/369954)、[AtCoderStandingsAnalysis](https://greasyfork.org/scripts/398439)、[atcoder-difficulty-display](https://greasyfork.org/scripts/397185) はそのまま併用できます。

一覧は [他のスクリプトとの併用](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/COMPATIBILITY.md) を参照してください。

## 6. 外部との通信

> **⚠️ 重要：Easy Test+ を有効にすると、実行先の設定を変えなくても、コードと入力を外部のサービスへ送ります。**
> 自動選択の既定の優先順には、[Compiler Explorer](https://godbolt.org/)、[Judge0](https://ce.judge0.com/)、[PaizaIO](https://paiza.io/)、[Wandbox](https://wandbox.org/) が含まれます。「Easy Test+ の設定」で「公開サービスと追加 URL へのコード送信を許可する」をオフにすると、そのサイトの全言語でこれらの送信先を使いません。連携サーバーと AtCoder のコードテストは対象外です。

このスクリプトは、作者のサーバーへ情報を送りません。AtCoder などの表示中のサイトのほかに、次の場合だけ外部と通信します。

- **連携サーバー**（[Local Runner](../../local-runner/README.md) など、設定した URL のサーバー）は、コードの変換・実行に使います。Easy Test+ で事前コンパイルが有効で、連携サーバーが実行先に選ばれている場合は、編集中のコードも送ります。
- **Compiler Explorer・Judge0・PaizaIO・Wandbox** には、Easy Test+ で実行先に選ばれたときにコードと入力を送ります。4つとも既定の優先順に含まれ、内部エラー後の再試行で送ることもあります。「外す」で自動の送信先から除けます。外した実行先も、手動で指定した場合は送ります。Wandbox のコンパイラ一覧は、手動で読み込むとき、自動選択や再試行で必要になったとき、前回の指定を復元するときに取得し、24時間保存します。
- **自分で追加したサーバー** には、その言語の実行先に選ばれたときにコードと入力を送ります。
- **jsDelivr** から、解説の数式とコードの表示に使う KaTeX と Prettify、ブラウザでの実行に使う Pyodide、TypeScript、ruby.wasm、Compiler Explorer と Wandbox の C++ で使う AtCoder Library を、必要なときだけ取得します。
- **Easy Test+** は、AOJ では入出力例を取得するために、問題の番号をサンプルの API（judgedat.u-aizu.ac.jp）へ送ります。
- **提出結果の通知**は、Library Checker では判定の API（v3.api.judge.yosupo.jp）へ提出番号を送って結果を読みます。解答コードや Cookie は送りません。
- **更新確認**では、導入元の GitHub または Greasy Fork からバージョン情報を取得します。自動確認は1日1回です。解答コードや設定は送信しません。

KaTeX、Prettify、Pyodide、TypeScript、ruby.wasm、AtCoder Library は、バージョンを固定して読み込みます。「カレンダーへの登録」はリンクを置くだけで、開いたときにコンテストの情報が Google へ渡ります。

<details>
<summary><b>AtCoder への通信の頻度</b></summary>
<ul>
<li><strong>提出結果の通知</strong>：判定中の提出があるときだけ確認します。AtCoder ではサイトの指定に従った間隔（下限は1秒）で確認し、最長30分で打ち切ります。通信に失敗すると確認間隔を延ばします。</li>
<li><strong>Clar の通知</strong>：コンテスト中に1分に1回確認します。開始から5分は確認しません。</li>
<li><strong>提出結果による問題の色分け</strong>：問題一覧を開いたときと、ドロップダウンを初めて開いたときに、自分の提出一覧を全ページ順に取得します。開始から5分は取得しません。</li>
<li><strong>問題のドロップダウン</strong>：コンテストごとに1回取得し、10日間記憶します。</li>
<li><strong>解説の一覧表示</strong>：画面に表示された解説だけを、0.5秒間隔で取得します。</li>
<li><strong>解説のドロップダウン</strong>：メニューを初めて開いたときに、解説一覧を1回取得します。</li>
<li><strong>最初の問題へのボタン</strong>：ボタンを押したときに問題一覧を取得します。記憶した一覧があれば取得しません。</li>
<li><strong>次のコンテスト</strong>：「次のコンテスト」を開いたときだけ取得し、1時間記憶します。</li>
<li><strong>レーティンググラフにパフォーマンスを表示</strong>：ユーザーのページを開いたときに1回取得します。</li>
<li><strong>Easy Test+</strong> は、提出ページで入出力例を取得します。AtCoder のコードテストで実行するときはコードと入力を送ります。</li>
</ul>
</details>

## 7. 旧スクリプトからの移行

次のスクリプトは CP Toolkit へ統合しました。最終版は [Release](https://github.com/nsubaru11/competitive-programming-tools/releases/tag/legacy-userscripts-final) から入手できます。

AtCoder Custom Default Submissions、AtCoder Easy Test for Java、AtCoder Highlighter、AtCoder Listing Tasks、AtCoder Markdown Copier、AtCoder Performance Overlay、AtCoder Widen Container、Java Code Submitter、Paiza Language Selector

<details>
<summary><b>移行の手順</b></summary>
<ol>
<li>旧スクリプトを最終版へ更新し、CP Toolkit も入れる</li>
<li>移行する旧スクリプトが動作するサイトを開き、ページを再読み込みする。paiza の設定を引き継ぐ場合は、paiza でも行う</li>
<li>設定の反映を確認したら、旧スクリプトを削除する</li>
</ol>
<p>移行後は設定をサイト間で共有します。CP Toolkit で設定済みの項目は引き継ぎ時に上書きしません。</p>
<p>引き継ぐ設定は次のとおりです。</p>
<ul>
<li><strong>AtCoder Easy Test for Java</strong>：編集中のコードの事前コンパイルなどの設定、Local Runner（連携サーバー）の URL</li>
<li><strong>AtCoder Highlighter</strong>：強調の色</li>
<li><strong>AtCoder Widen Container</strong>：ページ幅</li>
<li><strong>Paiza Language Selector</strong>：自動で選ぶ言語</li>
</ul>
</details>

<details>
<summary><b>旧スクリプトとの違い</b></summary>
<ul>
<li>提出タブの既定の絞り込みは廃止しました。AC 提出は問題ページの「AC 提出」のボタンから開きます。</li>
<li>Easy Test+ は既定で OFF です。AtCoder Easy Test for Java から移行すると ON になります。</li>
<li>デスクトップ通知は、別のタブを見ているときだけでなく、ブラウザから離れているときにも出します。</li>
<li>Java Code Submitter の設定と、旧スクリプトで保存したコードは引き継ぎません。</li>
<li>色の設定は <code>#rrggbb</code> の形式だけを受け付けます。</li>
<li>レーティンググラフの recent は、指定した範囲を表示します。既定は直近20回です。</li>
<li>ショートカットは、修飾キーまで完全に一致したときだけ動きます。</li>
<li>Easy Test+ の下部パネルと、CP Toolkit の「詳細設定」から「Easy Test+ の設定」を開けます。</li>
</ul>
</details>

## 8. ソースコードとライセンス

配布するコードは、TypeScript のソースを1ファイルにまとめたものです。難読化も最小化もしていません。ソースは [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/CpToolkit) で公開しています。

開発には Claude を使用しています。設計と仕様は作者が決めています。

配布物には第三者のコードと turndown を含むので、ライセンスは `MIT AND Apache-2.0 AND 0BSD` です。各機能の出典は [SOURCES.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/SOURCES.md)、第三者のコードのライセンスは [THIRD_PARTY_NOTICES.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/THIRD_PARTY_NOTICES.md) にあります。

開発の情報は [DEVELOPMENT.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/DEVELOPMENT.md)、個別の UserScript と比べた性能の計測結果は [PERFORMANCE.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/PERFORMANCE.md) にまとめています。

## 9. 不具合と要望

[GitHub の Issue](https://github.com/nsubaru11/competitive-programming-tools/issues) か、Greasy Fork のフィードバックへお寄せください。
