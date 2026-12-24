<div align="center">
<h1>AtCoder Rival AC Notifier</h1>
<p><strong>お気に入りの人が問題を AC すると通知する UserScript</strong></p>
<p>AtCoder のコンテスト中とバーチャル参加中に、誰がどの問題を解いたかを知らせます。自分とレートの近い人のうち、何人が解いたかも分かります。</p>
<p><a href="https://greasyfork.org/scripts/612352-atcoder-rival-ac-notifier"><strong>インストール</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/AtCoderRivalACNotifier/CHANGELOG.md">変更履歴</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">不具合と要望</a></p>
</div>

## 1. インストール

1. ブラウザに [Tampermonkey](https://www.tampermonkey.net/) を入れます。
2. Chrome などの Chromium 系のブラウザでは、Tampermonkey の拡張機能の詳細で「ユーザー スクリプトを許可する」をオンにします。
3. [Greasy Fork のページ](https://greasyfork.org/scripts/612352-atcoder-rival-ac-notifier)からインストールします。

## 2. 使い方

AtCoder にログインし、参加中のコンテストのページを開いておきます。問題、提出、順位表など、そのコンテストのどのページでも構いません。

通知する相手は、AtCoder の[お気に入り](https://atcoder.jp/settings/fav)に登録した人です。登録済みなのに相手が設定画面に表示されないときは、お気に入り管理のページを一度開いてください。

### 2.1 コンテスト中

新しい AC を知らせます。AC から通知までに100秒ほどかかることがあります。コンテストの途中でページを開いたときは、それまでの AC もまとめて知らせます。

### 2.2 バーチャル参加中

自分の開始からの経過時間が、相手が AC した時間に達したときに知らせます。相手がコンテストに参加していれば本番の結果を、参加していなければバーチャル参加の結果を使います。

参加のページで登録のボタンを押すと、自動で始まります。インストールする前に登録していた場合は、参加のページを一度開いてください。

同じ時間帯にバーチャル参加をしている人の AC も知らせます。ただし、自分より後に始めた人の AC は、通知できないことがあります。

### 2.3 レートの近い人

自分とレートの近い参加者の AC を、まとめて1人の相手のように扱います。自分のレートは自動で調べるので、設定は要りません。

- **通知**は、対象の人の 1/4、半数、3/4 が AC した時刻に「レート1200±100の半数がAC」のように出ます。どの段階を知らせるかは設定で選べます。1/4 に満たない問題では出ません。
- **メーター**は、問題のページの問題名の上に出ます。対象の人のうち AC した人数を示し、3本の線が、通知を出す段階です。色は、1/4 から緑、半数から橙、3/4 から赤に変わります。
    - コンテスト中は、順位表を読むたびに増えます。
    - バーチャル参加中は、参加の開始で0に戻り、自分の経過時間に合わせて増えます。
    - 終わったコンテストでは、最終の人数を表示します。参加していないコンテストでも表示します。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/docs/meter.png" alt="問題名の上のメーター" width="520"><br><sub>レートが 1200±200 の908人のうち、479人が AC したときのメーター。半数を超えたので橙になっています。</sub></p>

最初は、自分のレートの ±100 の人が対象です。自分のレートが 1200 なら、コンテスト前のレートが 1100〜1300 の人を数えます。お気に入りに登録しているかどうかは関係しません。

- 別のレートの人を対象にするときは、設定の「レート」に入力します。対象の幅は「±」で変えられます。
- 自分のレートが変わると、次の参加から新しいレートに合わせます。
- まだ自分のレートが無いときは、「レート」に入力すると使えます。
- 対象の人が10人に満たないと、相手を作れません。画面の右上でお知らせするので、「±」を広げてみてください。
- レートの付かないコンテストでは、バーチャル参加中と終了後に、相手を作れません。
- コンテスト中は、バーチャル参加中より通知が遅めになり、メーターも伸びにくくなります。登録だけして参加しない人も、対象に含まれるためです。終了後に開いたページでは、1回も提出しなかった人を除いて数え直します。

## 3. 通知

- **画面内の通知**は右上に出ます。問題の記号、名前、開始からの時間を並べ、ペナルティは順位表と同じ `(1)` の形で赤く表示します。レートの近い人の通知には、メーターが付きます。記号を押すと問題を開き、それ以外を押すと閉じます。何もしなければ10秒で消えます。
- **問題の記号の色**は、おおよその難しさを表します。ABC と AWC は A から順に、黒、灰、茶、緑、水、青、黄、橙、赤、銅、銀、金です。ARC は F が赤、AGC は F が金になるように、同じ順でずらします。ほかのコンテストは青の濃淡で、後ろの問題ほど濃くなります。
- **デスクトップ通知**は、コンテストのページを操作していないときに出ます。押すと問題を開きます。複数の AC をまとめた通知では、問題の一覧を開きます。
- **4件以上の AC** が重なったときは、画面内の通知を1つにまとめ、問題ごとに全員を並べます。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/docs/notifications.png" alt="画面内の通知" width="380"><br><sub>上から順に、お気に入りの人の AC、レートの近い人の 1/4、半数、3/4 の AC、4件以上をまとめた通知。名前と時間は見本です。</sub></p>

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/docs/colors.png" alt="コンテストごとの、問題の記号の色" width="520"><br><sub>問題の記号の色。</sub></p>

複数のタブを開いていても、同じ AC の通知は1回だけです。操作中のタブと、画面に出ているタブを優先します。

順位表を続けて読めないときは、「順位表を読めません」というお知らせに、ログアウト、通信の切断、AtCoder の混雑や障害などの原因を表示します。読めるようになると、通知を再開します。

## 4. 設定

コンテストのページを開き、Tampermonkey のメニューの「設定を開く」から変更します。変更はすぐに保存します。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderRivalACNotifier/docs/settings.png" alt="設定画面" width="500"><br><sub>設定画面。名前は見本です。</sub></p>

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>設定&emsp;</th>
<th>内容&emsp;</th>
<th>既定</th>
</tr>
</thead>
<tbody><tr>
<td>お気に入りの人の「コンテスト中」「バーチャル参加中」&emsp;</td>
<td>お気に入りの人の AC の通知を、場面ごとに切り替えます。&emsp;</td>
<td>ON</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>お気に入りの人の名前&emsp;</td>
<td>人ごとに切り替えます。お気に入りに追加した人は ON で始まります。&emsp;</td>
<td>全員 ON</td>
</tr>
<tr>
<td>レートの近い人の「コンテスト中」「バーチャル参加中」&emsp;</td>
<td>レートの近い人の AC の通知とメーターを、場面ごとに切り替えます。終わったコンテストのメーターは、どちらかが ON なら表示します。&emsp;</td>
<td>ON</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>レート&emsp;</td>
<td>対象にする人のレートです。1〜4000 の整数を入力します。空欄なら、自分の今のレートを使います。&emsp;</td>
<td>空欄</td>
</tr>
<tr>
<td>±&emsp;</td>
<td>対象にする参加者の、レートの差の上限です。1〜4000 の整数を入力します。&emsp;</td>
<td>100</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>「1/4」「半数」「3/4」&emsp;</td>
<td>レートの近い人の AC の通知を、段階ごとに切り替えます。メーターの表示は変わりません。&emsp;</td>
<td>ON</td>
</tr>
<tr>
<td>デスクトップ通知&emsp;</td>
<td>コンテストのページを操作していないときの通知を切り替えます。&emsp;</td>
<td>ON</td>
</tr>
</tbody></table>

## 5. 対象外のコンテスト

- ヒューリスティックのコンテスト（AHC など）
- チーム戦
- 開催期間が24時間を超えるコンテスト

## 6. 通信と保存するデータ

このスクリプトは、AtCoder 以外とは通信しません。作者のサーバーへ情報を送ることもありません。

設定は Tampermonkey に保存します。自分のレート、バーチャル参加の開始時刻、相手の結果、通知済みの AC は、AtCoder のサイトのデータとしてブラウザに保存します。

<details>
<summary><b>AtCoder への通信の頻度</b></summary>
<ul>
<li><strong>コンテスト中</strong>：開始の直後と約1分後に順位表を取得し、その後は、サイトの順位表の自動更新と同じ80〜100秒ごとに取得します。</li>
<li><strong>バーチャル参加中</strong>：本番とバーチャルの順位表を、必要なものだけ1回ずつ取得します。お気に入りの人がバーチャル参加をしている間は、バーチャルの順位表だけを80〜100秒ごとに取得します。</li>
<li><strong>終わったコンテストの問題のページ</strong>：レートの近い人を数えるために、本番の順位表をコンテストごとに1回取得します。自分のレートか設定が変わると、取得し直します。レートの確定の前に取得したときは、10分以上たってからページを開くと取得し直します。</li>
<li><strong>自分のレート</strong>：設定の「レート」が空欄なら、自分の成績の履歴を6時間に1回まで取得します。設定を開いたときも同じです。</li>
<li><strong>バーチャル参加の登録の後</strong>：開始時刻を調べるために、参加のページを1回取得します。</li>
</ul>
<p>複数のタブを開いていても、順位表を取得するのは1つのタブだけです。取得に失敗すると、間隔を最長10分まで延ばします。</p>
</details>

## 7. ソースコードとライセンス

配布するコードは、TypeScript のソースを1ファイルにまとめたものです。難読化も最小化もしていません。ソースは [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderRivalACNotifier) で公開しています。

開発には Claude を使用しています。設計と仕様は作者が決めています。

ライセンスは [0BSD](https://github.com/nsubaru11/competitive-programming-tools/blob/main/LICENSE) です。次のスクリプトの動作と実装を参考にしました。コードは含んでいません。

- [AtCoder Standings Watcher](https://greasyfork.org/scripts/428862)（magurofly、MIT）：順位表を定期的に読み、お気に入りの人の AC を通知する動作
- [ac-predictor](https://greasyfork.org/scripts/369954)（keymoon、MIT）：コンテスト中の順位表から、参加者のレートを読む方法

開発の情報は [DEVELOPMENT.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/AtCoderRivalACNotifier/DEVELOPMENT.md) にまとめています。

## 8. 不具合と要望

[GitHub の Issue](https://github.com/nsubaru11/competitive-programming-tools/issues) へお寄せください。
