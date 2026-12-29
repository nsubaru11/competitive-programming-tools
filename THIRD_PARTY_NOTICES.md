# Third Party Notices

次の UserScript は第三者のスクリプトを改変したものです（[最終版](https://github.com/nsubaru11/competitive-programming-tools/releases/tag/legacy-userscripts-final)）。本リポジトリの 0BSD ではなく、元のライセンスに従います。

| UserScript                        | 元のスクリプト                                                                                                 | 作者      | ライセンス |
|-----------------------------------|----------------------------------------------------------------------------------------------------------------|-----------|------------|
| `AtCoderCustomDefaultSubmissions` | [AtCoder Custom Default Submissions](https://greasyfork.org/scripts/393705-atcoder-custom-default-submissions) | ktnyori   | MIT        |
| `AtCoderEasyTestForJava`          | [AtCoder Easy Test v2](https://greasyfork.org/scripts/433152-atcoder-easy-test-v2)                             | magurofly | MIT        |
| `AtCoderPerformanceOverlay`       | [AtCoder Perf Graph](https://greasyfork.org/scripts/476103-atcoder-perf-graph)                                 | nzm_ort   | MIT        |
| `AtCoderListingTasks`             | [AtCoder Listing Tasks](https://github.com/luuguas/AtCoderListingTasks)                                        | luuguas   | Apache-2.0 |

いずれも nsubaru が改変しています。

`CpToolkit` は上の4本から派生したコードと、次のライブラリを含みます。配布物のライセンスは `MIT AND Apache-2.0 AND 0BSD` です。

| ライブラリ                                                               | 作者         | ライセンス |
|--------------------------------------------------------------------------|--------------|------------|
| [turndown](https://github.com/mixmark-io/turndown)                       | Dom Christie | MIT        |
| [turndown-plugin-gfm](https://github.com/mixmark-io/turndown-plugin-gfm) | Dom Christie | MIT        |

案内サイトと、`build-site` で作るほかのリポジトリのサイトは、次のフォントを含みます。

| フォント                                                     | 作者                               | ライセンス |
|--------------------------------------------------------------|------------------------------------|------------|
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | The JetBrains Mono Project Authors | OFL-1.1    |

ファイルは `site/generator/jetbrains-mono-latin-400-normal.woff2` で、[@fontsource/jetbrains-mono](https://www.npmjs.com/package/@fontsource/jetbrains-mono) 5.3.1 から取得しました。

Local Runner の配布物の実行ファイルは、[Bun](https://bun.com/) などの第三者のソフトウェアを含みます。一覧、ライセンスの原文、LGPL の部品を差し替える手順は [local-runner/release/THIRD_PARTY_NOTICES.md](./local-runner/release/THIRD_PARTY_NOTICES.md) にあり、配布物にも同じものを入れています。

## 0BSD の対象外のデータ

次のデータは自作ではないため、0BSD では許諾しません。

| データ                                     | 使っている場所                                                                            | 出所                                                                                                    |
|--------------------------------------------|-------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------|
| AtCoder の問題の題名と推定難易度           | Problem Atlas（`site/apps/problem-atlas/data/problems.jsonl`）                            | [AtCoder](https://atcoder.jp/)（題名）、[AtCoder Problems](https://kenkoooo.com/atcoder/)（推定難易度） |
| ICPC 国内予選の問題の題名                  | 同上                                                                                      | [ICPC 日本](https://icpc.jp/)、[Aizu Online Judge](https://onlinejudge.u-aizu.ac.jp/)                   |
| 『競技プログラミングの鉄則』の問題の難易度 | CP Toolkit の「鉄則本の難易度表示」（`userscripts/CpToolkit/data/tessoku.yaml` と配布物） | [書籍](https://book.mynavi.jp/product_detail/id%3D131288)（米田優峻 著、マイナビ出版）                  |

## Apache License 2.0

`AtCoderListingTasks` と、`CpToolkit` のうちそこから派生した部分に適用されます。全文は [LICENSES/Apache-2.0.txt](./LICENSES/Apache-2.0.txt) を参照してください。

## SIL Open Font License 1.1

JetBrains Mono に適用されます。全文は [LICENSES/OFL-1.1.txt](./LICENSES/OFL-1.1.txt) を参照してください。

## MIT License

`AtCoderCustomDefaultSubmissions`、`AtCoderEasyTestForJava`、`AtCoderPerformanceOverlay` と、`CpToolkit` のうちそれらから派生した部分および turndown に適用されます。

Copyright (c) ktnyori
Copyright (c) magurofly
Copyright (c) nzm_ort
Copyright (c) 2017 Dom Christie

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
