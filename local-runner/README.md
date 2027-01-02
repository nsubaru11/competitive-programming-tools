# Local Runner

競技プログラミングの解答を手元で実行、判定、提出するためのツールです。Java の解答は、JDK があればそのまま動きます。C++、C、Python、Kotlin は、処理系を自分で入れて場所を設定すると使えます。Go、Rust、C# も定義を用意してありますが、サーバーでの動作は[未検証](#言語)です。設定を足せば、ほかの言語も動かせます。次の2つからなります。

- **CLI**：AtCoder のサンプルでのテスト、提出、提出用コードの作成を行います。
- **サーバー**：解答をコンパイルして実行します。Java を速く動かすために常駐します。[CP Toolkit](../userscripts/CpToolkit/README.md) からも接続できます。

[CP Toolkit](../userscripts/CpToolkit/README.md) の提出補助でライブラリを展開するには、Local Runner と[ライブラリの設定](#java-のライブラリを使う)が必要です。

Windows（WSL）で動作を確認しています。

<a id="必須"></a>

## 必要なもの

解答に使う言語にかかわらず、サーバーの実行には JDK 24 以降が必要です。

Windows では、既定の設定でサーバーが WSL 内で動作します。JDK は WSL 内にインストールしてください。Java の解答だけを実行する場合は、[サーバー設定の `backend`](./docs/SETTINGS.md#server) を変更して Windows の JDK を使うこともできます。

<a id="任意"></a>

### 使う機能に応じた準備

- **Java 以外の言語**を使う場合は、その言語の[処理系](#言語)をサーバーと同じ環境にインストールし、場所を設定に書きます。
- **自分の Java ライブラリ**を使う場合は、[ソースフォルダを登録します](#java-のライブラリを使う)。
- **AtCoder に提出**する場合は、`lr setsession` で[ログイン情報を保存します](#提出の準備)。

## 導入

[Release](https://github.com/nsubaru11/competitive-programming-tools/releases) から `local-runner-<バージョン>.zip` を入手し、好きな場所に展開します。展開してできる `competitive-programming-tools` フォルダに、すべてが入っています。中身は、フォルダの中の `README.md` にあります。

コマンドで最新のバージョンを入手するなら、次のようにします。

Windows(PowerShell)

```powershell
$url = (Invoke-RestMethod https://api.github.com/repos/nsubaru11/competitive-programming-tools/releases).assets | Where-Object name -like 'local-runner-*.zip' | Select-Object -First 1 -ExpandProperty browser_download_url
curl.exe -LO $url
Expand-Archive .\local-runner-*.zip .
```

Linux、WSL

```bash
curl -s https://api.github.com/repos/nsubaru11/competitive-programming-tools/releases | grep -o 'https://[^"]*/local-runner-[0-9.]*\.zip' | head -1 | xargs curl -LO
unzip local-runner-*.zip
```

JDK があれば、Java の解答の実行、判定、提出用コードの作成ができます。提出には[ログイン情報の保存](#提出の準備)が要ります。Java のライブラリを使うときは、[Java のライブラリを使う](#java-のライブラリを使う)を参照してください。ほかの言語は、処理系の導入と[場所の設定](#言語)が要ります。

Windows では、次のコマンドで `bin` を PATH に登録すると、どのフォルダからでも `lr test` や `lr submit` を実行できます。`lr` がほかのコマンドと重なる環境では、同じ内容の `local-runner` を使ってください。

```powershell
.\local-runner\bin\install-path.cmd
```

`competitive-programming-tools` フォルダで実行します。登録のあと、新しいターミナルを開くと使えます。

Linux と WSL でも `lr <コマンド>` を実行します。`bin` を PATH に加えると、解答のあるフォルダから実行できます。

```bash
export PATH="$PATH:/path/to/competitive-programming-tools/local-runner/bin"
lr test abc448_d D.java
```

### タブ補完

PowerShell と bash で、コマンド名、オプション、`--lang` の言語名、`--header` のヘッダー名、`lr cacheclear --task` の問題名を Tab キーで補完できます。

PowerShell では、プロファイル（`notepad $PROFILE` で開きます）に次の行を足して、ターミナルを開き直します。

```powershell
lr completion powershell | Out-String | Invoke-Expression
```

bash では、`~/.bashrc` に次の行を足します。

```bash
source <(lr completion bash)
```

コマンドプロンプトには対応していません。

### 更新

次のコマンドで、最新のバージョンへ入れ替えます。

```bash
lr update
```

- [Release](https://github.com/nsubaru11/competitive-programming-tools/releases) から配布物をダウンロードし、配布元が示す SHA-256 と照合してから入れ替えます。合わなければ、何も変えずに止まります。
- 配布物に設定ファイルは含めません。設定ファイルの形式が変わったときは、新しいバージョンの初回起動時に書き換えます。
- サーバーが動いていれば止めます。次のコマンドで、新しいバージョンのサーバーが起動します。
- **同じ導入先の更新は一度に1つだけ実行してください。**
- `lr update --check` は、新しいバージョンがあるかだけを表示します。

`lr serve` か起動スクリプトでサーバーを起動すると、新しいバージョンがあるかを GitHub へ1回だけ問い合わせます。あれば、起動のログと `lr status` に表示します。`lr test` などのコマンドが自動で起動したときは、問い合わせません。送るのは問い合わせだけで、コードや設定は送りません。設定の `update.check` を `false` にすると、問い合わせません。

1.x の設定を移行すると、ライブラリとヘッダーの設定を引き継ぎ、元の設定ファイルを `.bak` として残します。言語ごとに `debugRewrite: true` を指定していた場合は、`debugFlag` が未設定なら `"DEBUG"` を引き継ぎます。デバッグ用変数の書き換えを新たに有効にするには、言語ごとに `debugFlag` を指定してください（[設定の移行](docs/SETTINGS.md#設定の移行)）。

手動で更新するときは、`lr stop` でサーバーを止めてから、新しいバージョンの zip を同じ場所へ上書きで展開します。

2.x まであった `test` や `serve` などの単独のコマンドは、3.0.0 で `lr test`、`lr serve` の形にまとめました。更新のあと、`lr status` などのコマンドを実行すると、古い起動スクリプトを削除します。更新の直後に古い `test` などを実行した場合は、一度だけ「バッチ ファイルが見つかりません」と表示されることがあります。

### アンインストール

Windows では、`competitive-programming-tools` フォルダで次のコマンドを実行します。消すものの一覧を確かめて `y` と答えると、サーバーを止め、配布物のファイル、ログと作業データ（WSL の中も含む）、PATH の登録を消します。

```powershell
.\local-runner\bin\uninstall.cmd
```

設定ファイル、ヘッダー、AtCoder のログイン情報とサンプル（ホームの `.atcoder`）、自分で置いたファイルは残します。タブ補完の行は、手で消してください。

## CP Toolkit とつなぐ

1. `lr serve` でサーバーを起動します。`lr test` などのコマンドを実行すると自動でも起動します。
2. CP Toolkit の設定で「[連携サーバー](../userscripts/CpToolkit/docs/local-runner/README.md)」が有効で、接続先の URL が `http://localhost:8080` であることを確かめます。
3. 問題ページからも実行するなら、「Easy Test+」を有効にします。

手元だけで実行するなら、問題ページの[実行環境](../userscripts/CpToolkit/docs/easy-test/README.md#実行環境)の欄で、サイトと言語ごとに連携サーバーを選んでください。「自動」では、コードと入力を外部のサービスへ送ることがあります。

## 安全のために

サーバーは受け取ったコードを実行するので、次の点に注意してください。

- サーバーは `127.0.0.1` にだけ接続を許します。同じネットワークのほかの端末からは接続できません。
- ブラウザからのリクエストは、対応するジャッジサイトからのものだけを受け付けます。設定の `server.extraOrigins` に書いたオリジンは、追加で受け付けます。
- 同じ PC で動くプログラムからのリクエストは拒否できません。
- Local Runner 自身が外部と通信するのは、AtCoder（`lr test`、`lr submit`）、`lr gen` で指定した問題のサイト（AtCoder、yukicoder、Codeforces、AOJ、Library Checker の問題を置く GitHub）、更新の確認とダウンロードのための GitHub だけです。[オフラインの設定](#オフラインで使う)で止められます。実行する解答が行う通信は制限しません。
- 実行するコードはサンドボックスに入らず、起動したユーザーの権限で動きます。内容を確認していないコードは実行しないでください。
- `REVEL_SESSION` は AtCoder のログイン情報です。他人に渡さないでください。

## オフラインで使う

外部との通信が禁じられた競技などでは、Local Runner 自身の通信を止められます。

1. `local-runner.settings.json` に `"offline": true` を書きます。
2. `lr stop` のあと `lr serve` を実行し、`lr status` の `offline` が `true` であることを確かめます。
3. 終わったら `"offline"` を `false` に戻し、もう一度 `lr stop` と `lr serve` を実行します。

| コマンド                           | オフラインでの動作                                                                        |
|------------------------------------|-------------------------------------------------------------------------------------------|
| `lr localtest`、`lr run` など      | 手元のファイルだけを使うので、そのまま動きます。                                          |
| `lr test`                          | サンプルが保存済みの問題だけを実行します。無ければ、取得せずにエラーで終わります。        |
| `lr submit`、`lr gen`、`lr update` | 通信の前にエラーで終わります。`lr gen` は、作成済みの `gen.json` の確認だけなら動きます。 |

- 設定に書かず、`lr test --offline D.java` のように1回だけ指定することもできます。効くのは、そのコマンドと、そのコマンドが起動したサーバーだけです。続けて使うときは、設定に書いてください。
- 設定と、動いているサーバーの状態のどちらかがオフラインなら、通信しません。オフラインで起動したサーバーは、`lr stop` で止めるまでオフラインのままです。
- 止めるのは Local Runner 自身の通信だけです。実行するプログラム、`dotnet` などの処理系、ブラウザ、ほかのアプリの通信は止めません。

## コマンド

コマンドは `lr <コマンド>` の形で実行します。`lr --help` で一覧を、`lr <コマンド> --help` でそのコマンドのオプションを表示します。`lr --version`（`-v`）はバージョンを表示し、`--no-color` は色を付けずに出力します。`--verbose` は、エラーの詳しい内容など、原因を調べるための情報を標準エラー出力に加えます。`--offline` は、Local Runner 自身の外部との通信を止めます（[オフラインで使う](#オフラインで使う)）。値を取るオプションは、`--lang=pypy` と `--lang pypy` のどちらでも指定できます。

| コマンド                                                          | 説明                                                                                                                                   |
|-------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------|
| `lr test <taskScreenName> <sourceFile>`                           | AtCoder のサンプルで実行し、AC か WA かを判定します。                                                                                  |
| `lr test <sourceFile>`                                            | フォルダとファイル名から問題を推定します（例：`lr test C_deque.java`）。                                                               |
| `lr submit [-f] <taskScreenName> <sourceFile>`                    | サンプルがすべて AC なら提出します。`-f` で強制的に提出します。                                                                        |
| `lr submit [-f] <sourceFile>`                                     | フォルダとファイル名から問題を推定します（例：`lr submit A_2.java`）。                                                                 |
| `lr localtest <sourceFile> [testDir]`                             | `.in` と `.out` を自動で探し、オフラインで実行して判定します。                                                                         |
| `lr run <sourceFile> [inputFile]`                                 | 1回だけ実行して出力を表示します。`inputFile` を省くと標準入力は空になります。                                                          |
| `lr crosscheck <actualSourceFile> <expectedSourceFile> [testDir]` | `.in` を入力に2つのコードを実行し、標準出力を比べます。`.out` は不要です。                                                             |
| `lr crosscheck --random <actualSourceFile> <expectedSourceFile>`  | [ランダムテスト](#ランダムテスト)で、出力が食い違うか、解答の実行に失敗する入力を探します。                                            |
| `lr gen [<url\|taskScreenName>] <sourceFile>`                     | 問題の制約を読み取り、ランダムテスト用の入力の作り方を `gen.json` に書きます。                                                         |
| `lr tomain <sourceFile> [outFile]`                                | 提出用のソースを書き出します。`outFile` を省くと、解答と同じフォルダの `Main.java` など、言語ごとの名前にします。`-f` で上書きします。 |
| `lr toclip <sourceFile>`                                          | 提出用のソースをクリップボードへコピーします。拡張子は省略できます。                                                                   |
| `lr serve`                                                        | サーバーを起動し、準備が終わるまで待ちます。                                                                                           |
| `lr stop`                                                         | サーバーを停止します。                                                                                                                 |
| `lr status`                                                       | サーバーの状態を表示します。起動中・稼働中は終了コード 0、停止中は 1 を返します。                                                      |
| `lr setlib <path>`                                                | Java のライブラリのフォルダを設定します。引数なしで現在の設定を表示し、`--clear` で解除します。                                        |
| `lr setheader <language\|name> <file>`                            | 言語の既定のヘッダーか、名前付きのヘッダーを設定します。引数なしで一覧を表示し、`--clear` で解除します。                               |
| `lr setsession`                                                   | `lr submit` に使う AtCoder のログイン情報を保存します。                                                                                |
| `lr settings`                                                     | すべての設定項目と現在値を表示します。既定値と違う項目には `*` が付きます。                                                            |
| `lr update`、`lr update --check`                                  | 最新のバージョンへ更新します。`--check` は、新しいバージョンがあるかだけを表示します。                                                 |
| `lr cacheclear --all`、`lr cacheclear --task <taskScreenName>`    | サンプルのキャッシュをすべて、または指定した問題の分だけ削除します。                                                                   |
| `lr completion <powershell\|bash>`                                | [タブ補完](#タブ補完)のスクリプトを出力します。                                                                                        |

**同じ実行環境では1台のサーバーを共用してください。** 実行・変換コマンドと `lr serve` は、同じポートで起動中のサーバーの準備完了を待ちます。

`taskScreenName` は URL の `/tasks/` より後ろの部分です（例：`abc448_d`）。`sourceFile` の拡張子は省けます（`D` で `D.java` や `D.cpp` を探す）。

完全指定では正式な `taskScreenName` とソースファイル名を渡します。たとえば典型90問の 001 は `lr test typical90_a Q001.java`、鉄則本の A01 は `lr test tessoku_book_a A01.java` です。コンテスト名とタスク ID が異なる場合は [JSON の対応表](./data/atcoder-task-exceptions.json)から URL を復元します。照合範囲と更新方法は [AtCoder の URL 復元](./docs/ATCODER_TASK_URLS.md)を参照してください。

### ファイル名からの問題推定

`lr test`・`lr submit` にソースファイルを1つ渡すと、フォルダからコンテスト、ファイル名から問題を推定します。`abc351/src/java` で `lr test C_deque.java` を実行すると、C 問題のサンプルで `C_deque.java` を実行します。

- `src` の親のフォルダ名をコンテスト名として使います。別のフォルダのファイルを渡すと（例：`lr test ../../../abc350/src/java/C.java`）、そのファイルがあるフォルダのコンテストになります。
- ファイル名から拡張子と最後の `_` 以降を取り除き、小文字にしたものを問題記号とします。たとえば `C_deque.java` は `c`、`A_2.java` は `a`、`A15_1.java` は `a15` になります。
- 旧コンテスト・ABC/ARC 同時開催回では、画面に表示される問題記号から実際のタスク ID を復元します。ABC001 の `lr test a` は `abc001_1`、ABC042 と ARC058 の `lr test c` はどちらも `arc058_a` に対応します。
- ARC058〜103 の完全指定は正式なタスク ID として扱います。たとえば `lr test arc058_c E.java` は E 問題、ARC058 のフォルダで `lr test c` は C 問題を指します。
- 別実装は `D_1.java` のように `_` で区切ります。`D1.java`・`d1` の問題記号は `d1` になります。
- 拡張子は省略できます。`lr test c_deque` では、現在のフォルダから大小を区別せずに `C_deque.java`・`C_deque.cpp` などを探します。候補が複数あれば拡張子か `--lang` で選びます。
- `lr toclip` も同じソース選択を使います。問題の推定は行わず、どのフォルダでも `lr toclip C_deque.java`・`lr toclip c_deque` の形で使えます。

### 出力の判定

`lr test`、`lr submit`、`lr localtest`、`lr crosscheck` は、期待する出力と実際の出力を行ごとに比べます。行末の空白と末尾の空行の違いは無視します。

小数は、絶対誤差か相対誤差が次の範囲なら一致とみなします。`1e-5` のような指数表記は、文字列として比べます。

- `lr test`・`lr submit`：問題文が認める誤差まで認めます。値を読み取れなければ `1e-6` とします。誤差について書かれていなければ、桁数の違いも WA にします。
- `lr localtest`・`lr crosscheck`：`1e-6` まで認めます。

### オプション

オプションは引数の前後どちらに置いても構いません。

| オプション                    | 対象                                                    | 説明                                                                                                              |
|-------------------------------|---------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|
| `-f`, `--force`               | `lr submit`、`lr tomain`、`lr gen`                      | `lr submit`：サンプルが AC でなくても提出します。`lr tomain`：上書きします。`lr gen`：`gen.json` を作り直します。 |
| `-d`, `--debug[=true\|false]` | `lr test`、`lr localtest`、`lr run`                     | デバッグの有効と無効を切り替えます（既定は有効）。                                                                |
| `--lang=<name>`               | [ソースを受け取るコマンド](#提出用ヘッダー)             | 言語を設定での名前で選びます（既定は拡張子から）。`lr crosscheck` の比較相手は `--expected-lang`                  |
| `--no-header`                 | [ソースを受け取るコマンド](#提出用ヘッダー)             | 先頭にヘッダーを付けません。                                                                                      |
| `--header=<name>`             | [ソースを受け取るコマンド](#提出用ヘッダー)             | `lr setheader` で `<name>` に設定したファイルをヘッダーに使います（既定は言語のヘッダー）。                       |
| `--full`                      | `lr test`、`lr localtest`、`lr submit`、`lr crosscheck` | WA の差分を折りたたまず、全行を表示します（`--max-lines` より優先）。                                             |
| `--wa-only`                   | `lr test`、`lr localtest`、`lr submit`、`lr crosscheck` | WA の差分のうち、一致しない行だけを表示します。                                                                   |
| `--max-lines=N`               | `lr test`、`lr localtest`、`lr submit`、`lr crosscheck` | WA の差分を折りたたむ行数を変えます（既定は 20）。                                                                |
| `--time-limit=N`              | `lr localtest`、`lr run`、`lr crosscheck`               | 実行時間の警告に使う制限（ms）です。既定は 2000 です。表示だけで、実行は打ち切りません。                          |

### 終了コード

| コード | 意味                                                                                                                                                      |
|--------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|
| 0      | 成功しました。`lr submit` では、提出の結果が AC でした。                                                                                                  |
| 1      | 失敗したか、コマンドの使い方が違います。`lr run` では解答の実行の失敗、`lr status` ではサーバーの停止中も表します。                                       |
| 5      | AC でないケースがありました。`lr crosscheck` では、出力の食い違いか、どちらかの解答の実行の失敗を表します。`lr submit` は提出していません。               |
| 8      | 提出の結果が AC ではないか、`atcoder.resultWaitMs` の間に判定が終わりませんでした。                                                                       |
| 9      | コードを送りましたが（送信中に通信が切れた場合も含みます）、提出か結果を確かめられませんでした。二重に提出しないよう、表示された URL で確かめてください。 |

### 実行例

```powershell
# AtCoder のサンプルでテストする
lr test abc448_d D.java

# 提出と同じ条件（DEBUG を無効）でテストする
lr test --debug=false abc448_d D.java

# 手元の .in と .out でテストする
lr localtest D.java

# 1回だけ実行する
lr run D.java sample-1.in

# WA の差分を全行表示する
lr localtest --full D.java

# 提出する
lr submit abc448_d D.java

# C++ の解答をテストする（GCC の導入と場所の設定が要る）
lr test abc448_d D.cpp

# Python の解答を PyPy でテストする（PyPy の導入と場所の設定が要る）
lr test --lang=pypy abc448_d D.py
```

`lr test`、`lr localtest`、`lr submit` のサンプル判定と `lr crosscheck` は、C++ や Python などのケースを並列に実行します。同時に実行するのは、既定では利用可能な論理 CPU 数と8の小さい方までで、[実行設定](docs/SETTINGS.md#run) で変更できます。Java は1件ずつ実行します。`Summary` の `total` は表示したケースの実行時間の合計、`wall` は準備が終わってから全ケースの判定・表示を終えるまでの実時間です。

## ランダムテスト

愚直解と出力を比べて、解答が間違える入力を探します。使う順番は次のとおりです。

1. `lr gen <sourceFile>` で、問題の入力形式と制約を読み取り、`gen.json` を作ります。`gen.json` と同じフォルダに入出力のファイル（`.in`、`.txt`、`.input`、`.out`、`.output`、`.ans`、`.expected`）が1つも無ければ、入出力例も保存します。AtCoder はフォルダとファイル名から問題を推定し、ほかのサイトは `lr gen <url> <sourceFile>` のように問題の URL を渡します。
2. 問題のフォルダにできる `gen.json` を確認します。問題のフォルダは、解答が `ABC321/src/java/A_2.java` なら `ABC321/A_2`、`ABC321/A.java` なら `ABC321` の隣の `A` です。`Ready` と表示されたら、問題文の制約と照らし合わせてから使います。
3. `lr crosscheck --random <actualSourceFile> <expectedSourceFile>` で、作った入力を順に比べます。

新しく読み取ったときの `Ready` は、取得した入力例がすべて `gen.json` に合い、シード 1 から 20 までの入力を作れたことを示します。問題文にしか書かれていない条件などを見落とすことがあります。

出力が食い違うか、解答の実行に失敗すると、まず問題のフォルダに、入力を `fail.in`、愚直解の出力を `fail.out` として保存します。次に、同じ判定になる範囲で入力を小さくし、縮小できたら保存した組を置き換えます。`lr localtest` はこの組もテストします。愚直解の実行に失敗した場合は `fail.in` だけを残し、前の `fail.out` は削除します。

対応するサイトは AtCoder、yukicoder、AOJ、Library Checker です。Codeforces は自動の取得を断るため、今は問題文を読み取れません。

### 読み取れなかった条件

読み取りは決まった書き方との照合で行い、生成 AI は使いません。読めない条件があると `gen.json` の `unreflected` に残り、その状態では入力を作りません。「答えが存在する」のような保証や、「0 0 が現れるまで繰り返す」のような形式は読み取れないことがあります。古い AOJ の問題は、多くがこれに当たります。

`gen.json` を直して条件を反映したら、`unreflected` を `[]` にして `lr gen <sourceFile>` を実行します。既存のファイルを使うときは、フォルダの入力例（`.in`、`.txt`、`.input`）が直した内容に合うかを確かめ、シード 1 の入力を作ります。書き方と扱える整数の範囲は [gen.json の形式](docs/GEN_JSON.md)を参照してください。

入力を作るプログラムを自分で書くこともできます。標準入力でシードを受け取り、入力を出力するソースファイルを `--gen=<file>` で指定します。この場合、食い違う入力は小さくしません。

| オプション     | 説明                                                                                                                  |
|----------------|-----------------------------------------------------------------------------------------------------------------------|
| `--gen=<file>` | 使う `gen.json` か、入力を作るプログラムを指定します。                                                                |
| `--count=N`    | 試す入力の数です。既定は 100 です。                                                                                   |
| `--seed=N`     | 最初のシードです。既定は 1 です。同じバージョンの Local Runner では、同じシードと `gen.json` から同じ入力ができます。 |
| `--no-shrink`  | 食い違う入力を小さくしません。                                                                                        |

## 言語

ソースの拡張子から言語を選びます。`--lang=<名前>` を付けると、その言語で実行します。

| 拡張子  | 名前      | 言語                                                                | 必要な処理系                | 動作の確認 |
|---------|-----------|---------------------------------------------------------------------|-----------------------------|------------|
| `.java` | `java`    | Java                                                                | JDK 24 以降                 | 済み       |
| `.cpp`  | `cpp`     | C++23（GCC。既定は `-Og`）                                          | GCC 15（`g++`）             | 済み       |
| `.c`    | `c`       | C23                                                                 | GCC 15（`gcc`）             | 済み       |
| `.py`   | `cpython` | Python（CPython）です。`--lang=pypy`、`--lang=codon` でも動きます。 | `python3`、`pypy3`、`codon` | 済み       |
| `.go`   | `go`      | Go                                                                  | `go`                        | 未検証     |
| `.rs`   | `rust`    | Rust です。外部のクレートは使えません。                             | `rustc`                     | 未検証     |
| `.kt`   | `kotlin`  | Kotlin(Kotlin/JVM)                                                  | `kotlinc` と `java`         | 済み       |
| `.cs`   | `csharp`  | C#                                                                  | .NET 9 SDK とランタイム     | 未検証     |

Java 以外の処理系は、サーバーと同じ環境（Windows の既定は WSL）にインストールしてください。入れた処理系の場所を、[設定](./docs/SETTINGS.md#languages)の `languages.<名前>.command` に書きます（例：`"/usr/bin/g++"`）。WSL では `which g++` で場所を調べられます。`lr stop`、`lr serve` の順に実行して再起動すると、`lr status` で使用可能な言語と、使えない言語とその理由を確認できます。

「未検証」は Linux/WSL のサーバーでの実行が未確認であることを示します。計測環境と結果は[サーバーの処理と実測](docs/SERVER_ARCHITECTURE.html)にあります。実行できない場合は `compile` と `run` を環境に合わせてください。ほかの言語も、コンパイルと実行のコマンドを定義すれば追加できます。

`.py` の既定の実行環境を PyPy にするなど、拡張子と言語の対応は `extensions` で変更できます。言語の追加や切り替えの書き方は[設定リファレンス](./docs/SETTINGS.md)を参照してください。

サンプルの結果には、実行時間とメモリを表示します。Java 以外は `mem=`（プロセスが使ったメモリの最大値）、Java は `alloc=`（実行中に確保したメモリの合計）で、意味が違います。

`lr submit` は、言語に合わせて AtCoder の提出先の言語を選びます。設定の `submit` に合う言語がフォームに無いときは、近い言語で代用せずに、候補を表示して止まります。

提出のあとは、その問題の自分の提出のうち、提出前より新しいものを結果として表示します。提出が受け付けられたか確かめられないときは、送り直さずに提出一覧の URL を表示して終わります。一覧で結果を確かめてください。

<a id="ライブラリを使う"></a>

## Java のライブラリを使う

実行や提出の際に、解答が使う登録済みの型とその依存先を `Main.java` にまとめます。**対象は解答1ファイルと、`lr setlib` で登録した Java ライブラリです。** 解答と同じフォルダにある別のソースは自動で取り込みません。

```bash
lr setlib "C:/path/to/library/src"
```

**登録先には、まとめてコンパイルできるソースを置いてください。** サブフォルダの `.java` も読みます。名前が `.` で始まるフォルダは除外します。たとえば [競技プログラミング用 Java ライブラリ](https://github.com/nsubaru11/competitive-programming-java-library) の `lib` だけを使う場合は、`src/lib` を登録します。

`lr setlib` で現在の登録先を確認し、`lr setlib --clear` で解除できます。登録先やライブラリのソースを変更したら、`lr stop`、`lr serve` の順に実行して読み込み直してください。ソースにコンパイルエラーがあると、起動時に場所を表示します。直すまでは、ライブラリを使う解答だけがコンパイルエラーになります。ライブラリを使わない解答は登録不要です。

### 解答とライブラリの書き方

- 型には通常の `import` または完全修飾名を使ってください。
- **登録ライブラリのメンバーを取り込む `import static` はサポート対象外です。** `Connectivity.lowLink(graph)` のように型名を付けてください。
- `Main` は提出時の起動クラス名として予約しています。

ほかの制約（名前の衝突、継承、クラス名の取得など）は、[提出用ソースの仕様](docs/SUBMISSION_SOURCE.md#java-の解答とライブラリの書き方)にまとめています。取り込んだファイルは、コマンドの `Bundled` の行で確認できます。

## DEBUG の扱い

手元の実行（`lr test`、`lr localtest`、`lr run`）では既定でデバッグを有効にし、`--debug=false` で無効にできます。提出物（`lr submit`、`lr tomain`、`lr toclip`）と `lr crosscheck` で比較する両方の解答では、常に無効にします。

C・C++ の既定設定では、デバッグ時に `-DLOCAL` を付けてコンパイルします。ソース内のデバッグ用変数は既定では書き換えません。切り替えるには、言語に応じて `debugFlag`（例：`"DEBUG"`）またはコンパイル引数 `debugArgs` を設定します。対応する宣言や指定例は、設定リファレンスの [Java](docs/SETTINGS.md#languagesjava) と [Java 以外の言語](docs/SETTINGS.md#java-以外の言語)を参照してください。

デバッグ出力を標準エラー出力に出しておけば、判定に影響しません。

## 提出用ヘッダー

提出物の先頭に付けるコメントなどのファイルを、`lr setheader` で設定できます。言語の既定のヘッダーと、名前付きのヘッダーの2通りがあります。ソースを受け取るコマンド（`lr run`、`lr test`、`lr localtest`、`lr crosscheck`、`lr submit`、`lr tomain`、`lr toclip`）と CP Toolkit の「テンプレートとヘッダー・フッター」が使います。言語の名前には、設定での名前（`java`、`cpp`、`pypy` など）か、言語の種類（`python3` など）を書きます。

```bash
# java の既定のヘッダー。--header を付けなければこれを使う
lr setheader java "C:/path/to/header.txt"

# 名前付きのヘッダー。lr submit --header=short のように選ぶ
lr setheader short "C:/path/to/short.txt"
```

`lr setheader` だけで一覧を表示し、`lr setheader java --clear` で解除します。`--no-header` を付けると、ヘッダーを付けずに出力します。設定は `local-runner.settings.json` の `headers` に保存し、サーバーの再起動はいりません。

設定が見つからないときの動き、変換の結果の表示、エラーの行番号の読み方は、[提出用ソースの仕様](docs/SUBMISSION_SOURCE.md#ヘッダーの選び方)にまとめています。

## 実行時間の警告

実行時間は、制限の 80% を超えると黄色、制限以上で赤で表示します。

- `lr test`、`lr submit`：問題ページの実行時間制限を使います。
- `lr localtest`、`lr run`、`lr crosscheck`：制限が分からないので 2000ms を使います。`--time-limit=3000` のように指定できます。

どちらも表示だけで、実行は設定の `run.timeoutMs`（既定は10秒）まで続きます。手元の実行は本番より速く出やすいので、目安として見てください。

## 提出の準備

`lr submit` には AtCoder のログイン情報が必要です。ブラウザで AtCoder にログインし、Cookie の `REVEL_SESSION` の値をコピーします。次のコマンドを実行し、値を貼り付けて Enter を押します。

```bash
lr setsession
```

入力した値は画面に表示されません。保存先は設定項目 `atcoder.sessionFile` で指定できます。既定の保存先はホームディレクトリの `.atcoder/session.txt` です。ログインの有効期限が切れたら、もう一度 `lr setsession` で保存してください。

## 設定

ポート、タイムアウト、JDK の場所などは、`competitive-programming-tools` フォルダの `local-runner.settings.json` に書きます。変えたい項目だけを書けばよく、ファイルが無ければすべて既定値で動きます。Windows の CLI と WSL のサーバーが同じファイルを読みます。

項目の一覧とパスの書き方は [docs/SETTINGS.md](./docs/SETTINGS.md) を参照してください。今の値は `lr settings` で確かめられます。

環境変数 `NO_COLOR` を `1` にすると、色付きの表示を止めます。

## 注意

- **答えを比べないケース**：`lr localtest` は、期待する出力（`.out` など）が無いケースを、解答が正常に終了しただけで成功とします。
- **入力になるファイル**：`lr localtest` と `lr crosscheck` は、テスト用のフォルダにある `.txt` と `.input` も、解答への入力として使います。

## 開発

開発には Claude を使用しています。設計と仕様は自分で決めています。

内部の仕様と開発の手順は [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) にまとめています。
