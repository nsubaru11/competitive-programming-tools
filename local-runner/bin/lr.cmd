@if not exist "%~dp0local-runner.exe" goto source
@"%~dp0local-runner.exe" %*
@exit /b %errorlevel%
:source
@bun "%~dp0..\src\cli\index.ts" %*
@exit /b %errorlevel%
