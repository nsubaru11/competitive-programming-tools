<div align="center">
<h1>AtCoder Editor Font</h1>
<p><strong>AtCoder のエディタのフォントを選べるようにする UserScript</strong></p>
<p>エディタの設定画面（カスタマイズ）に、PC にインストールされているフォントから選ぶ欄を足します。</p>
<p><a href="https://greasyfork.org/scripts/612848-atcoder-editor-font"><strong>インストール</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/AtCoderEditorFont/CHANGELOG.md">変更履歴</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">不具合と要望</a></p>
</div>

## 1. 必要なもの

[Tampermonkey](https://www.tampermonkey.net/) が必要です。Chrome などの Chromium 系のブラウザでは、Tampermonkey の拡張機能の詳細で「ユーザー スクリプトを許可する」をオンにしてください。この項目が見つからないときは、[Tampermonkey の FAQ](https://www.tampermonkey.net/faq.php?locale=ja&q=Q209) を参照してください。

## 2. 使い方

1. 問題のページか「コードテスト」で、エディタの左にある「カスタマイズ」を押します。
2. 「Font Family」の「+」を押し、フォントを選びます。
3. 「Save」を押します。押さないと、ページを開き直したときに元に戻ります。

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/AtCoderEditorFont/docs/settings.png" alt="設定画面の Font Family の欄" width="381"></p>

- 上のフォントから順に使い、そのフォントに無い文字を、次のフォントで表示します。1つ目を JetBrains Mono、2つ目を Yu Gothic にすると、英数字は JetBrains Mono、日本語は Yu Gothic になります。使えるフォントが1つも無ければ、元のフォントで表示します。
- 英数字には、等幅のフォント（Monospace）を選んでください。そのほかのフォント（Proportional）では、カーソルの位置がずれます。
- 一覧から選ぶには、Chrome や Edge のように、PC のフォントの一覧を読めるブラウザが必要です。初めて一覧を開くときに、ブラウザが、PC のフォントを使う許可を求めます。
- 許可しなかったときと、Firefox や Safari のように一覧を読めないブラウザでは、`JetBrains Mono, BIZ UDGothic` のように、フォントの名前を「,」で区切って入力します。
- リガチャ（`!=` や `->` を1つの記号にまとめる表示）は、対応するフォントでも使いません。
- 補完の候補と、提出の詳細のコードにも適用します。
- 「Reset」を押すと、フォントのほかの設定も元に戻ります。フォントだけを戻すには、フォントをすべて外すか、入力欄を空にして、「Save」を押します。

## 3. 通信と保存するデータ

このスクリプトは通信しません。フォントの名前は、AtCoder のエディタのほかの設定と一緒に、AtCoder のサイトのデータとしてブラウザに保存します。

PC のフォントの一覧は、欄を開くときに読むだけで、保存しません。フォントを使う許可は AtCoder のサイトに対するものなので、許可すると、AtCoder のページで動くほかのスクリプトも一覧を読めるようになります。許可は、ブラウザのサイトの設定で取り消せます。

## 4. ソースコードとライセンス

配布するコードは、TypeScript のソースを1ファイルにまとめたものです。難読化も最小化もしていません。ソースは [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/AtCoderEditorFont) で公開しています。

開発には Claude を使用しています。ライセンスは [0BSD](https://github.com/nsubaru11/competitive-programming-tools/blob/main/LICENSE) です。
