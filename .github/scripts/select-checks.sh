#!/usr/bin/env bash
# PR はマージ結果とベースの差、作業ブランチは分岐後の変更全体を検査する。
# 直前の実行をキャンセルしても、その変更が検査から漏れないようにする。
set -euo pipefail

case "$GITHUB_EVENT_NAME" in
	pull_request) base="$PR_BASE" ;;
	push)
		if [[ "$GITHUB_REF" == "refs/heads/$DEFAULT_BRANCH" ]]; then
			base="$BEFORE"
		else
			base="$(git merge-base "origin/$DEFAULT_BRANCH" HEAD || true)"
		fi
		;;
	*) base="" ;;
esac

# 手動実行、既定ブランチの初回 push、履歴が取得できない場合は両方を検査する。
if [[ -z "$base" ]] || ! git cat-file -e "$base^{commit}" 2>/dev/null; then
	printf 'runner=true\nuserscripts=true\n'
	exit 0
fi

runner=false
userscripts=false
# 名前の変更は削除と追加に分け、移動元と移動先の両方を判定する。
git diff --name-only --no-renames -z "$base" HEAD -- | (
	while IFS= read -r -d '' file; do
		case "$file" in
			*.md|docs/*|local-runner/docs/*|userscripts/*/docs/*|userscripts/CpToolkit/bench/*) ;;
			userscripts/CpToolkit/data/languages.yaml|*/package.json|shared/*|.github/*|bun.lock|package.json|tsconfig.base.json|.gitattributes|.gitignore)
				runner=true
				userscripts=true
				;;
			local-runner/*) runner=true ;;
			userscripts/*|scripts/*|LICENSES/Apache-2.0.txt) userscripts=true ;;
		esac
	done
	printf 'runner=%s\nuserscripts=%s\n' "$runner" "$userscripts"
)
