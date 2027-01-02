$ErrorActionPreference = "Stop"

# Windows PowerShell reads this file in the ANSI code page, so keep it in ASCII.
# scripts/package.ts fails if a file in the package is missing from this list.
$packageFiles = @(
	"LICENSE"
	"README.md"
	"THIRD_PARTY_NOTICES.md"
	"licenses\BUILD.txt"
	"licenses\COMPONENTS.md"
	"licenses\LICENSES.txt"
	"local-runner\settings.schema.json"
	"local-runner\bin\install-path.cmd"
	"local-runner\bin\install-path.ps1"
	"local-runner\bin\local-runner"
	"local-runner\bin\local-runner.exe"
	"local-runner\bin\lr"
	"local-runner\bin\lr.cmd"
	"local-runner\bin\start-local-runner.sh"
)
# Deleted last, so that the uninstaller can run again if a file is in use.
$uninstallerFiles = @(
	"local-runner\bin\uninstall.cmd"
	"local-runner\bin\uninstall.ps1"
)

#region system (the tests replace this part)
# Reads and writes the raw value, so that entries such as %USERPROFILE%\bin stay as they are.
function Get-UserPath {
	$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("Environment")
	try {
		[string]$key.GetValue("Path", "", "DoNotExpandEnvironmentNames")
	} finally {
		$key.Close()
	}
}

function Set-UserPath([string]$value) {
	$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("Environment", $true)
	try {
		$key.SetValue("Path", $value,$key.GetValueKind("Path"))
	} finally {
		$key.Close()
	}
	# Deleting a variable that does not exist only notifies Windows that the environment has changed.
	[Environment]::SetEnvironmentVariable("LOCAL_RUNNER_UNINSTALL", $null, "User")
}

# The same request as lr stop. It does not need local-runner.exe, which security software may refuse to start.
function Stop-Server([int]$port) {
	try {
		Invoke-RestMethod "http://localhost:$port" -Method Post -Body '{"mode":"shutdown"}' -TimeoutSec 3 | Out-Null
	} catch {
	}
}

# Without a distribution, wsl.exe offers to install WSL.
function Test-Wsl {
	Test-Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss"
}

function Remove-WslData {
	wsl.exe -e sh -c "rm -rf ~/.cache/competitive-programming/local-runner /dev/shm/local-runner"
}
#endregion

$root = Split-Path (Split-Path $PSScriptRoot)
if (Test-Path -LiteralPath "$root\local-runner\package.json") {
	Write-Host "This is the source repository, not an installed package. Nothing was changed." -ForegroundColor Red
	exit 1
}

function Find-Files([string[]]$names) {
	$names | ForEach-Object { "$root\$_"; "$root\$_.old" } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf }
}

$settingsFile = "$root\local-runner.settings.json"
$port = 8080
try {
	$configuredPort = (Get-Content -LiteralPath $settingsFile -Raw -Encoding UTF8 | ConvertFrom-Json).server.port
	if ($configuredPort) {
		$port = $configuredPort
	}
} catch {
}

$targets = @(Find-Files $packageFiles)
$targets += @("$root\.local-runner-update", (Join-Path $env:TEMP "local-runner")) | Where-Object { Test-Path -LiteralPath $_ -PathType Container }
$uninstaller = @(Find-Files $uninstallerFiles)
$pathItems = (Get-UserPath).Split(';')
$otherPathItems = @($pathItems | Where-Object { [Environment]::ExpandEnvironmentVariables($_).Trim('"').TrimEnd('\') -ne $PSScriptRoot })
$isInPath = $otherPathItems.Count -lt $pathItems.Count
$hasWsl = Test-Wsl

Write-Host "The server will be stopped, and these will be deleted:" -ForegroundColor Cyan
Write-Host "  In ${root}:"
$uninstaller + $targets | ForEach-Object { Write-Host "  $($_.Replace("$root\", "  ") )" }
if ($hasWsl) {
	Write-Host "  In WSL: ~/.cache/competitive-programming/local-runner, /dev/shm/local-runner"
}
if ($isInPath) {
	Write-Host "  In the user PATH: $PSScriptRoot"
}
Write-Host "These will be kept:" -ForegroundColor Cyan
Write-Host "  Settings: $settingsFile"
Write-Host "  Header files and Java libraries written in the settings"
Write-Host "  AtCoder session and samples: .atcoder in the home folder (Windows and WSL)"

if ((Read-Host "Delete them? [y/N]") -notin "y", "yes") {
	Write-Host "Canceled. Nothing was changed."
	exit 1
}

Stop-Server $port
if ($isInPath) {
	Set-UserPath ($otherPathItems -join ";")
}
if ($hasWsl) {
	Remove-WslData
	if ($LASTEXITCODE -ne 0) {
		Write-Host "Could not delete the files in WSL." -ForegroundColor Yellow
	}
}

# The server takes a moment to exit after it accepts the request to stop.
$deadline = (Get-Date).AddSeconds(5)
function Remove-Target([string]$target) {
	while (Test-Path -LiteralPath $target) {
		try {
			Remove-Item -LiteralPath $target -Recurse -Force
		} catch {
			if ((Get-Date) -ge $deadline) {
				return $target
			}
			Start-Sleep -Milliseconds 200
		}
	}
}

$remaining = @($targets | ForEach-Object { Remove-Target $_ })
if ($remaining.Count -gt 0) {
	Write-Host "Could not delete these files. Close the programs that use them, and run uninstall.cmd again:" -ForegroundColor Red
	$remaining | ForEach-Object { Write-Host "  $_" }
	exit 1
}
$uninstaller | ForEach-Object { Remove-Target $_ } | ForEach-Object { Write-Host "Could not delete: $_" -ForegroundColor Yellow }

# Deletes only empty folders. A folder that is open in a terminal also stays.
foreach ($folder in "$root\licenses", $PSScriptRoot, "$root\local-runner", $root) {
	try {
		[System.IO.Directory]::Delete($folder)
	} catch {
	}
}

Write-Host "Local Runner was uninstalled." -ForegroundColor Green
if (Test-Path -LiteralPath $root) {
	Write-Host "This folder was kept because it has other files or is in use: $root"
}
Write-Host "If you added 'lr completion' to your PowerShell profile or ~/.bashrc, delete that line by hand." -ForegroundColor Magenta
