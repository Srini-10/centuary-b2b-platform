@echo off
setlocal
echo ========================================================================
echo   Centuary Tally Connector - Windows Service Installer
echo   NOTE: Untested on Windows. Verify on client hardware.
echo ========================================================================

rem Check for administrative privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] This installer must be executed as Administrator!
    echo Please right-click install-service.cmd and choose "Run as administrator".
    pause
    exit /b 1
)

set BIN_DIR=%~dp0
set CONFIG_JSON=%BIN_DIR%connector.json
set WINSW_EXE=%BIN_DIR%WinSW.exe
set WINSW_XML=%BIN_DIR%CentuaryTallyConnector.xml
set NSSM_EXE=%BIN_DIR%nssm.exe
set SERVICE_NAME=CentuaryTallyConnector

if not exist "%CONFIG_JSON%" (
    echo [ERROR] Configuration file "%CONFIG_JSON%" not found!
    echo Please copy connector.sample.json to connector.json and configure your credentials.
    pause
    exit /b 1
)

if not exist "%BIN_DIR%logs" mkdir "%BIN_DIR%logs"

if exist "%WINSW_EXE%" (
    echo Found WinSW. Installing "%SERVICE_NAME%" via WinSW...
    "%WINSW_EXE%" install "%WINSW_XML%"
    if %errorLevel% equ 0 (
        echo Service installed successfully. Starting service...
        "%WINSW_EXE%" start "%WINSW_XML%"
        echo [SUCCESS] Service installed and started via WinSW.
        echo Logs are written to: %BIN_DIR%logs\
        pause
        exit /b 0
    ) else (
        echo [ERROR] WinSW installation returned error code %errorLevel%.
        pause
        exit /b %errorLevel%
    )
)

if exist "%NSSM_EXE%" (
    echo Found NSSM. Installing "%SERVICE_NAME%" via NSSM...
    "%NSSM_EXE%" install "%SERVICE_NAME%" "node.exe" "--use-system-ca ""%BIN_DIR%centuary-tally-connector.cjs"" run-v2 --config ""%CONFIG_JSON%"""
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppDirectory "%BIN_DIR%"
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppStdout "%BIN_DIR%logs\service.log"
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppStderr "%BIN_DIR%logs\service.error.log"
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppRotateFiles 1
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppRotateBytes 10485760
    "%NSSM_EXE%" set "%SERVICE_NAME%" AppRestartDelay 10000
    "%NSSM_EXE%" start "%SERVICE_NAME%"
    echo [SUCCESS] Service installed and started via NSSM.
    pause
    exit /b 0
)

echo [WARNING] Neither WinSW.exe nor nssm.exe was found in this folder.
echo Note: Windows sc.exe cannot run standard Node scripts directly (causes Error 1053).
echo Please download WinSW-x64.exe from https://github.com/winsw/winsw/releases
echo and place it in this folder renamed as WinSW.exe, then rerun install-service.cmd.
pause
exit /b 1
