<div align="center">
<h1>AtCoder Editor Font</h1>
<p><strong>AtCoder のエディタの書体（フォント）を選べるようにする UserScript</strong></p>
<p>エディタの設定画面（カスタマイズ）に、書体の名前を入力する欄を足します。</p>
<p><a href="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js"><strong>インストール</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/AtCoderEditorFont/CHANGELOG.md">変更履歴</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">不具合と要望</a></p>
</div>

## 1. インストール

1. ブラウザに [Tampermonkey](https://www.tampermonkey.net/) を入れます。
2. Chrome などの Chromium 系のブラウザでは、Tampermonkey の拡張機能の詳細で「ユーザー スクリプトを許可する」をオンにします。
3. [スクリプトのファイル](https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/dist/AtCoderEditorFont.user.js)を開き、インストールします。

## 2. 使い方

1. 問題のページか「コードテスト」で、エディタの左にある「カスタマイズ」を押します。
2. 「Font Family」に書体の名前を入力し、Enter キーを押します。エディタの表示がすぐに変わります。
3. 「Save」を押します。押さないと、ページを開き直したときに元に戻ります。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/docs/settings.png" alt="設定画面の Font Family の欄" width="355"></p>

- 指定できるのは、使っている端末に入っている書体です。このスクリプトに、書体のファイルは入っていません。
- 「,」で区切ると、前の書体に無い文字を、次の書体で表示します。`JetBrains Mono, BIZ UDGothic` のように、英数字と日本語の書体を分けられます。
- どの書体にも無い文字は、元の書体で表示します。名前を間違えたときも、元の書体のままです。
- 合字（`!=` や `->` を1つの記号にまとめる表示）は使いません。
- 補完の候補と、提出の詳細のコードも、同じ書体になります。
- 元に戻すには、欄を空にして「Save」を押します。「Reset」を押すと、書体のほかの設定も元に戻ります。

## 3. 通信と保存するデータ

このスクリプトは通信しません。書体の名前は、AtCoder のエディタのほかの設定と一緒に、AtCoder のサイトのデータとしてブラウザに保存します。

## 4. ソースコードとライセンス

配布するコードは、TypeScript のソースを1ファイルにまとめたものです。難読化も最小化もしていません。ソースは [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderEditorFont) で公開しています。

開発には Claude を使用しています。ライセンスは [0BSD](https://github.com/nsubaru11/competitive-programming-tools/blob/main/LICENSE) です。
