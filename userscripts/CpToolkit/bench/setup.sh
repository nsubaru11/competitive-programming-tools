#!/usr/bin/env bash
# 性能の計測の準備。最初に1回だけ実行する(手順は README.md)。
#   ./setup.sh                          準備する
#   ./setup.sh --refresh-tampermonkey   Tampermonkey を取得し直す
set -euo pipefail
cd "$(dirname "$0")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "$1 が見つかりません。$2" >&2; exit 1; }; }
need git "git が必要です。"
need bun "Bun が必要です(計測と CP Toolkit のビルドに使います)。リポジトリの docs/DEVELOPMENT.md を参照してください。"
need unzip "unzip が必要です(Tampermonkey の展開に使います)。"

echo "== Playwright と Chromium(bench/node_modules に入れる。リポジトリの依存関係には足さない)"
bun install --frozen-lockfile
# Tampermonkey を読み込むには、headless shell ではない Chromium が必要
bunx --bun playwright install chromium

echo "== 旧スクリプトと Tampermonkey"
bun harness/setup.mjs "$@"

echo
echo "準備ができました。計測は ./run.sh で始めます(README.md を参照)。"
