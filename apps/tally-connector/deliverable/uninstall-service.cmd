@echo off
setlocal
echo Uninstalling Centuary Tally Connector Windows Service...
set BIN_DIR=%~dp0
set WINSW_EXE=%BIN_DIR%WinSW.exe
set WINSW_XML=%BIN_DIR%CentuaryTallyConnector.xml
set NSSM_EXE=%BIN_DIR%nssm.exe
set SERVICE_NAME=CentuaryTallyConnector

if exist "%WINSW_EXE%" (
    "%WINSW_EXE%" stop "%WINSW_XML%"
    "%WINSW_EXE%" uninstall "%WINSW_XML%"
    echo [SUCCESS] Service uninstalled via WinSW.
    pause
    exit /b 0
)

if exist "%NSSM_EXE%" (
    "%NSSM_EXE%" stop "%SERVICE_NAME%"
    "%NSSM_EXE%" remove "%SERVICE_NAME%" confirm
    echo [SUCCESS] Service uninstalled via NSSM.
    pause
    exit /b 0
)

sc.exe delete "%SERVICE_NAME%"
pause
