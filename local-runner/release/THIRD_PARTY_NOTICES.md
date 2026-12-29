# 同梱しているソフトウェア

`local-runner.exe` と `local-runner` には、プログラムを動かすための [Bun](https://bun.com/) などの、第三者のソフトウェアが入っています。Local Runner の自作部分は [0BSD](LICENSE) ですが、これらにはそれぞれのライセンスが適用されます。

- [licenses/COMPONENTS.md](licenses/COMPONENTS.md)：ソフトウェアの一覧、バージョン、ソースの場所
- [licenses/LICENSES.txt](licenses/LICENSES.txt)：著作権表示とライセンスの原文
- [licenses/BUILD.txt](licenses/BUILD.txt)：この配布物を作ったときの Bun、C コンパイラ、glibc のバージョン

This software is based in part on the work of the Independent JPEG Group.

## LGPL のソフトウェア

次のソフトウェアは、GNU LGPL に従って使っています。利用者が自分で使うために変更し、組み込み直せます。その変更をデバッグするためのリバースエンジニアリングも認めます。

| ソフトウェア              | 入っているファイル                                 | ソース                                                                                                         |
|---------------------------|----------------------------------------------------|----------------------------------------------------------------------------------------------------------------|
| JavaScriptCore と WebCore | `local-runner.exe`、`local-runner`                 | [oven-sh/WebKit](https://github.com/oven-sh/WebKit/tree/98ba5155977261a0fdb17431816ab17b7fff031b)              |
| TinyCC                    | `local-runner.exe`、`local-runner`                 | [oven-sh/tinycc](https://github.com/oven-sh/tinycc/tree/05f0fafaa3be31e31d7b4b5c17dc60f62c991171)              |
| glibc                     | `local-runner`（中にある、計測用の起動プログラム） | [Ubuntu 24.04 の glibc](https://launchpad.net/ubuntu/noble/+source/glibc)（バージョンは `licenses/BUILD.txt`） |

### 変更したものを組み込む手順

実行ファイルは OS ごとに作ります。`local-runner.exe` は Windows で、`local-runner` は Linux（WSL）で作業します。Bun のビルドに要るものは、[Bun の説明](https://github.com/oven-sh/bun/blob/bun-v1.5.0/CONTRIBUTING.md)にあります。Local Runner のビルドには JDK 24 以降を使い、Linux では C コンパイラも使います。

1. [Bun 1.5.0 のソース](https://github.com/oven-sh/bun/tree/bun-v1.5.0)を取得し、変更した WebKit か TinyCC を使ってビルドします。
    - WebKit：`vendor/WebKit` に `oven-sh/WebKit` を取得し、`bun sync-webkit-source` で上の表のコミットに合わせます。変更してから `bun run build:local` を実行します。
    - TinyCC：変更したソースのフォルダを、`--local-deps=tinycc=<フォルダ>` でビルドに渡します。
2. [Local Runner のソース](https://github.com/nsubaru11/competitive-programming-tools)を取得し、`local-runner-v<バージョン>` のタグに切り替えて `bun install` を実行します。
3. 作った Bun で `<作った Bun> local-runner/scripts/build-executable.ts <出力先のファイル> --embed` を実行します。実行ファイルには、このコマンドを動かした Bun が入ります。
4. できたファイルで、この配布物の `local-runner/bin` にある同じ名前のファイルを置き換えます。

glibc だけを変えるときは、`licenses/BUILD.txt` のバージョンの Bun を使って、手順2から行います。起動プログラムのソースは `local-runner/native/launcher.c` で、PATH にある `cc` でビルドします。変更した glibc を使う `cc` を PATH の先頭に置いてください。

## MPL-2.0 のソフトウェア

cssparser、selectors、dtoa-short と、[Lightning CSS](https://github.com/parcel-bundler/lightningcss) から移植された Bun の CSS の処理には、MPL-2.0 が適用されます。ソースは、それぞれ `licenses/COMPONENTS.md` のリンク先と、[Bun のソースの `src/css`](https://github.com/oven-sh/bun/tree/bun-v1.5.0/src/css) から入手できます。
