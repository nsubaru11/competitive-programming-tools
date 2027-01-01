@rem The script deletes this file. (goto) ends the batch first, so that cmd does not read the file again.
@(goto) 2>nul & powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0uninstall.ps1"
