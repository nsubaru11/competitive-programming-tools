<div align="center">
<h1>AtCoder Editor Font</h1>
<p><strong>AtCoder のエディタの書体（フォント）を選べるようにする UserScript</strong></p>
<p>エディタの設定画面（カスタマイズ）に、端末に入っている書体から選ぶ欄を足します。</p>
<p><a href="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js"><strong>インストール</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/AtCoderEditorFont/CHANGELOG.md">変更履歴</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">不具合と要望</a></p>
</div>

## 1. インストール

1. ブラウザに [Tampermonkey](https://www.tampermonkey.net/) を入れます。
2. Chrome などの Chromium 系のブラウザでは、Tampermonkey の拡張機能の詳細で「ユーザー スクリプトを許可する」をオンにします。
3. [スクリプトのファイル](https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js)を開き、インストールします。

## 2. 使い方

1. 問題のページか「コードテスト」で、エディタの左にある「カスタマイズ」を押します。
2. 「Font Family」の「+」を押し、書体を選びます。エディタの表示がすぐに変わります。
3. 「Save」を押します。押さないと、ページを開き直したときに元に戻ります。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/docs/settings.png" alt="設定画面の Font Family の欄" width="381"></p>

- 書体は、いくつでも足せます。上の書体から順に使い、その書体に無い文字を、次の書体で表示します。1つ目を JetBrains Mono、2つ目を Yu Gothic にすると、英数字は JetBrains Mono、日本語は Yu Gothic になります。
- 「↑」と「↓」で順番を変え、「×」で外します。
- 選べるのは、使っている端末に入っている書体です。このスクリプトに、書体のファイルは入っていません。
- 一覧は、等幅の書体（Monospace）と、そのほかの書体（Proportional）に分かれています。英数字に等幅でない書体を使うと、カーソルの位置がずれます。
- 初めて一覧を開くときは、ブラウザが、端末の書体（フォント）を使う許可を求めます。読み込みに数秒かかることがあり、その間は進み具合を表示します。読み込んでも一覧が開かないときは、もう一度欄を押します。
- 許可しなかったときと、Firefox や Safari のように一覧を読めないブラウザでは、`JetBrains Mono, BIZ UDGothic` のように、書体の名前を「,」で区切って入力します。
- どの書体にも無い文字は、元の書体で表示します。名前を間違えたときも、元の書体のままです。
- 合字（`!=` や `->` を1つの記号にまとめる表示）は使いません。
- 補完の候補と、提出の詳細のコードも、同じ書体になります。
- 元に戻すには、書体をすべて外すか、入力欄を空にして、「Save」を押します。「Reset」を押すと、書体のほかの設定も元に戻ります。

## 3. 通信と保存するデータ

このスクリプトは通信しません。書体の名前は、AtCoder のエディタのほかの設定と一緒に、AtCoder のサイトのデータとしてブラウザに保存します。

端末の書体の一覧は、欄を開くときに読むだけで、保存しません。書体を使う許可は AtCoder のサイトに対するものなので、許可すると、AtCoder のページで動くほかのスクリプトも一覧を読めるようになります。許可は、ブラウザのサイトの設定で取り消せます。

## 4. ソースコードとライセンス

配布するコードは、TypeScript のソースを1ファイルにまとめたものです。難読化も最小化もしていません。ソースは [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderEditorFont) で公開しています。

開発には Claude を使用しています。ライセンスは [0BSD](https://github.com/nsubaru11/competitive-programming-tools/blob/main/LICENSE) です。
