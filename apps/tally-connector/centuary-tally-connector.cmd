@echo off
rem Runs the connector on the Node.js runtime shipped beside it, trusting the Windows certificate store.
"%~dp0node.exe" --use-system-ca --max-old-space-size=4096 "%~dp0centuary-tally-connector.cjs" %*
rem Opened by double-click, the window stays until its result has been read.
if "%~1"=="" pause
