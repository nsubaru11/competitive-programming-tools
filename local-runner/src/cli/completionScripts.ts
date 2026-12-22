import type {SHELLS} from "./completion";

/** シェルに読み込ませるスクリプト。候補は CLI に問い合わせるので、更新でコマンドが増えても書き換えは要らない。 */
export const COMPLETION_SCRIPTS: Record<(typeof SHELLS)[number], string> = {
	powershell: /* language=PowerShell format=false */ `Register-ArgumentCompleter -Native -CommandName lr, lr.cmd, local-runner, local-runner.exe -ScriptBlock {
	param($wordToComplete, $commandAst, $cursorPosition)
	$words = @($commandAst.CommandElements | Select-Object -Skip 1 |
		Where-Object { $_.Extent.EndOffset -lt $cursorPosition } | ForEach-Object { $_.Extent.Text })
	$name = $commandAst.CommandElements[0].Extent.Text
	& $name __complete "--current=$wordToComplete" @words 2>$null | ForEach-Object {
		$value, $description = $_.Split([char]9, 2)
		$tooltip = if ($description) { $description } else { $value }
		[System.Management.Automation.CompletionResult]::new($value, $value, 'ParameterValue', $tooltip)
	}
}
`,
	bash: /* language="Shell Script" format=false */ `_lr_completion() {
	local current="\${COMP_WORDS[COMP_CWORD]}" line
	COMPREPLY=()
	while IFS= read -r line; do
		COMPREPLY+=("\${line%%$'\\t'*}")
	done < <("$1" __complete "--current=$current" "\${COMP_WORDS[@]:1:COMP_CWORD-1}" 2>/dev/null)
}
complete -o default -F _lr_completion lr local-runner
`,
};
