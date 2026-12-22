# 提出用ソースの仕様

Local Runner が解答から作る提出用ソースの仕様です。手元の実行でも、同じ手順で作ったソースを使います。登録の手順は [README の「Java のライブラリを使う」](../README.md#java-のライブラリを使う)と[「提出用ヘッダー」](../README.md#提出用ヘッダー)にあります。

どのコマンドも、ライブラリの展開（変換）、ヘッダーの付与、コンパイルの順に行い、できあがったソースそのものを1回だけ実行します。`lr submit` は、サンプルを実行したソースをそのまま提出します。

## Java の解答とライブラリの書き方

- **型には通常の `import` または完全修飾名を使ってください。** `import lib.graph.*;`、`import lib.graph.Connectivity.Result;` のどちらも使えます。展開後も `var` の型は Java が推論します。
- **登録ライブラリのメンバーを取り込む `import static` はサポート対象外です。** `Connectivity.lowLink(graph)` のように型名を付けてください。解答にある JDK の `import static` は残し、展開するライブラリの分で不足するものだけを解答の import 欄に追加します。import を追加するかコメントにするときは、import 欄全体を `java`、`javax`、その他、コメントにした行、`static` の順に並べ直します。**同じ名前が衝突する場合は、`Math.max(a, b)` のように呼び、該当する static import を外してください。**
- **`Main` は提出時の起動クラス名として予約しています。** `public static void main` を宣言したトップレベルの型を使います。引数には `String[]` と `String...` が使えます。候補が複数のときは `Main` を選び、それでも決まらなければ変換を止めます。改名後の起動クラスを参照する場所では、**`Main` を `record` の要素名や列挙定数名に使わないでください。**
- **展開する型に型注釈を付ける場合は、トップレベルの型を import してください。** `pkg.Factory` を import すると、トップレベルの型は `@Mark Factory`、入れ子の型は `Factory.@Mark Inner` と書けます。
- **空白や改行などの区切り文字は、Unicode エスケープを使わずに書いてください。**

展開で型名が衝突するときは、元の参照先を保つために完全修飾名や `Main1` のような連番を使います。たとえば変数 `java` がある場所で `List.of(...)` を呼ぶ場合は、JDK の `List` を import し、登録ライブラリ側の同名型を改名します。**別々の JDK 型がどちらも同じ単純名でしか参照できない場合**は、パッケージ名を隠す変数などを改名してください。

展開順の指定は[言語設定](SETTINGS.md#languagesjava)の `libraryLast` を参照してください。

**パッケージ境界を前提にした継承はサポート対象外です。** 通常の継承は使えます。ただし、別パッケージの親子が同名のメソッドを持ち、親側がパッケージプライベートの場合、展開後は新たにオーバーライドが成立することがあります。こうした参照先やオーバーライドの変化を検出すると、変換を止めます。

**実行時に観測できる元のクラス名やパッケージ名は保証しません。** たとえば起動クラス `p.Solver` の `Solver.class.getName()` は提出時に `Main` を返します。`Class.forName("p.Solver")` のように文字列で型を指定するコードも、提出用の名前に書き換えません。元の名前が出力に必要なら、出力したい文字列を解答に明示してください。

## ヘッダーの選び方

- 設定は `local-runner.settings.json` の `headers` に保存します。サーバーの再起動はいりません。
- 相対パスは、コマンドを実行したフォルダを基準にします。保存するのは絶対パスです。
- `lr setheader` だけで一覧を表示し、`lr setheader java --clear` で解除します。
- 設定が無ければヘッダーは付けません。設定したファイルが見つからないときや、`--header=<name>` の名前に設定が無いときは、警告を出し、ヘッダーを付けずに続けます。
- 名前付きのヘッダーは `--header=<name>` や CP Toolkit の「ヘッダーの名前」で選べます。CP Toolkit では、設定が無い名前はエラーとして知らせます。
- `--no-header` で、ヘッダーを付けずに出力します。
- 変換後のソースがヘッダーの全文で始まるとき（`lr toclip` の出力をそのまま使ったときなど）は、重ねて付けません。

## 変換の結果の表示

ソースを受け取るコマンドは、変換の結果を次のように表示します。分からない項目と、変えていない項目は出しません。

```text
Transform: A -> Main, DEBUG = false (line 12), package removed
Header: java (7 lines)
Added imports: java.lang.invoke.*, java.nio.*
Bundled: lib.io.FastPrinter (lib/io/FastPrinter.java), lib.io.FastScanner (lib/io/FastScanner.java)
Source: A.java 120 lines -> 380 lines, 23.4 KiB
Line offset: header +7, imports +4.
```

- `Transform` は、元のソースから変えたこと（起動クラスの改名、DEBUG の値と行、package の削除、bundle のコマンド）です。
- `Header` は、使ったヘッダーの設定の名前と付けた行数（後ろの空行を含む）です。
- `Added imports` は、ライブラリのために足した import です。
- `Bundled` は、取り込んだライブラリの型とファイルです。
- `Source` は、元と最終のソースの行数と大きさです。AtCoder の上限（512 KiB）を超えると警告します。
- `Line offset` は、エラーの行番号が元のソースとずれる行数です。

エラーの行番号から `Line offset` の行数を引くと、元のソースの行になります。`imports` は、Java でライブラリが使う import を足した分などです。Java の変換で見つかったコンパイルエラー（名前の誤りなど）は元のソースの行のままなので、`Line offset` を表示しません。変換でずれる行数が分からないときは、Java は `imports (unknown)`、`bundle` を設定した言語は `bundle (unknown)` と表示します。
