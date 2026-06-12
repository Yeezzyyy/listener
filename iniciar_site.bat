@echo off
REM Script para inicializar o site HAWKS #9459 Listener em localhost

echo Iniciando HAWKS #9459 Listener Web Interface...
echo.

REM Obter o caminho do diretorio do script
set SCRIPT_DIR=%~dp0
set WEB_DIR=%SCRIPT_DIR%web

REM Verificar se o arquivo index.html existe
if not exist "%WEB_DIR%\index.html" (
    echo ERRO: Arquivo index.html nao encontrado em %WEB_DIR%
    echo Por favor, certifique-se de que o arquivo esta no local correto.
    pause
    exit /b 1
)

REM Verificar se Python esta instalado
python --version >nul 2>&1
if errorlevel 1 (
    python3 --version >nul 2>&1
    if errorlevel 1 (
        echo ERRO: Python nao foi encontrado.
        echo Instale o Python e execute novamente.
        pause
        exit /b 1
    ) else (
        set PY_CMD=python3
    )
) else (
    set PY_CMD=python
)

cd /d "%WEB_DIR%"

REM Iniciar servidor HTTP em background
start "HAWKS Server" cmd /k "%PY_CMD% -m http.server 8000 --bind 0.0.0.0"

timeout /t 2 >nul

echo Servidor iniciado em: http://127.0.0.1:8000/
for /f "usebackq delims=" %%A in (`powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.IPAddress -notlike '169.*' } | Select-Object -First 1 -ExpandProperty IPAddress)"`) do set LOCAL_IP=%%A
if defined LOCAL_IP (
    echo Acesse de outro dispositivo na mesma rede:
    echo http://%LOCAL_IP%:8000/
) else (
    echo Nao foi possivel detectar o IP local automaticamente.
    echo Abra de outro dispositivo usando o IP do seu PC e porta 8000.
)

echo Abrindo no navegador padrao...
start "" "http://127.0.0.1:8000/"

echo.
echo Site iniciado com sucesso!
echo Para usar a interface, certifique-se de que:
echo - O ESP32 esta programado com o codigo BLE
echo - O ESP32 esta ligado e em modo de publicidade BLE
echo - Seu navegador suporta Web Bluetooth (Chrome, Edge, etc.)
echo.
pause
