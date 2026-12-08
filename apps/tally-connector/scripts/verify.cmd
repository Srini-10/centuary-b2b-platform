@echo off
setlocal
echo ========================================================================
echo   Centuary Tally Connector - Tally Prime Pre-Flight Verification
echo ========================================================================

set BIN_DIR=%~dp0
set NODE_EXE=%BIN_DIR%node.exe
if not exist "%NODE_EXE%" set NODE_EXE=node
set SCRIPT_JS=%BIN_DIR%centuary-tally-connector.cjs
set CONFIG_JSON=%BIN_DIR%connector.json

if not exist "%CONFIG_JSON%" (
    echo [ERROR] Configuration file "%CONFIG_JSON%" not found!
    echo Please make sure connector.json exists in this folder.
    pause
    exit /b 1
)

echo Running verification against Tally Prime...
echo Parameters: %*
echo.

"%NODE_EXE%" --use-system-ca "%SCRIPT_JS%" verify-tally --config "%CONFIG_JSON%" %*
set RET=%errorLevel%

echo.
if %RET% equ 0 (
    echo [SUCCESS] Verification passed! Review verify-report.txt for details.
) else (
    echo [FAILED] Verification encountered errors. See output above or verify-report.txt.
)

pause
exit /b %RET%
