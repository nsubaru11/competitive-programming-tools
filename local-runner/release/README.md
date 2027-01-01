# Local Runner

競技プログラミングの解答を手元で実行、判定、提出するツールです。Java の解答は、JDK があればそのまま動きます。C++、C、Python、Kotlin は、処理系を自分で入れて場所を設定すると使えます。Go、Rust、C# も定義を用意してありますが、サーバーでの動作は[未検証](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/README.md#言語)です。[CP Toolkit](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/README.md) の Easy Test+ から、問題ページの解答を手元で実行することもできます。

Windows（WSL）で動作を確認しています。

## 中身

| ファイル                                 | 内容                                                                              |
|------------------------------------------|-----------------------------------------------------------------------------------|
| `local-runner/bin/local-runner.exe`      | Windows で使う CLI                                                                |
| `local-runner/bin/local-runner`          | WSL の中で動くサーバーです。Linux では CLI としても使います。                     |
| `local-runner/bin/lr.cmd`、`lr`          | `lr` コマンドです。`lr.cmd` は Windows、`lr` は Linux、WSL、Git Bash で使います。 |
| `local-runner/bin/install-path.cmd`      | `bin` を PATH に登録するスクリプト                                                |
| `local-runner/bin/uninstall.cmd`         | Local Runner を消すスクリプト                                                     |
| `local-runner/bin/start-local-runner.sh` | サーバーを起動するスクリプトです。CLI が自動で使います。                          |
| `local-runner/settings.schema.json`      | 設定ファイルの項目の定義です。エディターが補完に使います。                        |

設定ファイル（`local-runner.settings.json`）は、初めて設定したときにこのフォルダに作られます。

<a id="必須"></a>

## 必要なもの

解答に使う言語にかかわらず、サーバーの実行には JDK 24 以降が必要です。

Windows では、既定の設定でサーバーが WSL 内で動作します。JDK は WSL 内にインストールしてください。Java の解答だけを実行する場合は、[サーバー設定の `backend`](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/docs/SETTINGS.md#server) を変更して Windows の JDK を使うこともできます。

<a id="任意"></a>

### 使う機能に応じた準備

- **Java 以外の言語**を使う場合は、その言語の[処理系](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/README.md#言語)をサーバーと同じ環境にインストールし、場所を設定に書きます。
- **自分の Java ライブラリ**を使う場合は、[ソースフォルダを登録します](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/README.md#java-のライブラリを使う)。
- **AtCoder に提出**する場合は、`lr setsession` で[ログイン情報を保存します](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/README.md#提出の準備)。

## 使い始める

1. このフォルダを好きな場所に置きます。
2. Windows では、このフォルダで `.\local-runner\bin\install-path.cmd` を実行し、`bin` を PATH に登録します。登録のあと、新しいターミナルを開きます。
3. 解答のあるフォルダで `lr test abc448_d D.java` のように実行します。サーバーは自動で起動します。

Linux でも同じ `lr` コマンドを使います。`local-runner/bin` を PATH に加えておきます。コマンドの一覧は `lr --help` で表示します。

Tab キーの補完を使うには、PowerShell のプロファイル（`$PROFILE`）に `lr completion powershell | Out-String | Invoke-Expression` を、bash の `~/.bashrc` に `source <(lr completion bash)` を足します。

## 更新

`lr update` を実行すると、最新のバージョンへ入れ替えます。設定ファイルには触れません。新しいバージョンがあるかだけを調べるには、`lr update --check` を実行します。`lr serve` で起動したときは、起動のログと `lr status` にも表示します。

手動で更新するときは、`lr stop` でサーバーを止めてから、新しいバージョンの zip を同じ場所へ上書きで展開します。設定ファイルは zip に含まれないので、そのまま残ります。

## アンインストール

Windows では、このフォルダで `.\local-runner\bin\uninstall.cmd` を実行します。消すものの一覧を確かめて `y` と答えると、サーバーを止め、配布物のファイル、ログと作業データ、PATH の登録を消します。設定ファイル、ヘッダー、ホームの `.atcoder`、自分で置いたファイルは残します。

## 詳しい使い方

- [README](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/README.md)：コマンド、言語、ライブラリ、提出用ヘッダー、CP Toolkit とのつなぎ方
- [SETTINGS.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/local-runner/docs/SETTINGS.md)：設定ファイルの項目と、パスの書き方

## ライセンス

自作部分は [0BSD](LICENSE) です。実行ファイルに入っている第三者のソフトウェアの条件は、[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) にあります。
