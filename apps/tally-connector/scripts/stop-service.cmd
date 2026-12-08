@echo off
setlocal
echo Stopping Centuary Tally Connector Windows Service...
set BIN_DIR=%~dp0
set WINSW_EXE=%BIN_DIR%WinSW.exe
set WINSW_XML=%BIN_DIR%CentuaryTallyConnector.xml
set NSSM_EXE=%BIN_DIR%nssm.exe
set SERVICE_NAME=CentuaryTallyConnector

if exist "%WINSW_EXE%" (
    "%WINSW_EXE%" stop "%WINSW_XML%"
    pause
    exit /b 0
)

if exist "%NSSM_EXE%" (
    "%NSSM_EXE%" stop "%SERVICE_NAME%"
    pause
    exit /b 0
)

net stop "%SERVICE_NAME%"
pause
