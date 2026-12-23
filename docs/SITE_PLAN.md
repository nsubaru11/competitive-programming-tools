# サイトの計画

[案内サイト](https://nsubaru11.github.io/competitive-programming-tools/)と、[同じ処理で作るほかのサイト](../site/DEVELOPMENT.md#ほかのリポジトリのサイト)の、残りの作業です。作り方と公開の手順は[サイトの開発](../site/DEVELOPMENT.md)、決めたことは [D-15](DECISIONS.md#d-15-案内サイトの作り) と [D-16](DECISIONS.md#d-16-solve-times-の作り) にあります。残りの作業が済んだら、この文書は削除します。

## 1. ほかのリポジトリのサイト

[C++ のライブラリ](https://github.com/nsubaru11/competitive-programming-cpp-library)のサイトは、解説がまだ2ファイルなので、増えてから作ります。

## 2. 確かめていないこと

- Chrome 以外のブラウザでの取得と表示
- スマートフォンの実機での表示と操作
- Dependabot による Action（`build-site`）の更新
- 年末年始などに、AWC の休みがあるか（あれば[日程](../site/apps/solve-times/DEVELOPMENT.md#awc-の日程)に足します）

## 3. 残している変更

CP Toolkit の `laps.ts` には、`shared` の `laps.ts` と同じ計算が残っています。切り替えると配布物が変わるので、CP Toolkit のバージョンを次に上げるときに `shared` の関数へ替えます。
