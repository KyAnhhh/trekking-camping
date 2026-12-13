@echo off
setlocal

if /i "%~1"=="--ai" goto :run_ai
if /i "%~1"=="--backend" goto :run_backend
if /i "%~1"=="--frontend" goto :run_frontend
if /i "%~1"=="--postgres" goto :run_postgres_only

title Trekking and Camping - Khoi dong toan bo he thong

echo ============================================================
echo   HE THONG TREKKING AND CAMPING - KHOI DONG TOAN BO DICH VU
echo ============================================================
echo.

cd /d "%~dp0"

:: 1. Khoi dong PostgreSQL
echo [1/4] Kiem tra va khoi dong PostgreSQL Database...
call :start_postgres
if errorlevel 1 exit /b 1

:: 2. Khoi dong AI Vision Service (YOLO26) trong cua so moi
echo.
echo [2/4] Khoi dong AI Vision Service (YOLO26) tren port 8001 (cua so moi)...
start "Trekking Camping - AI Vision Service (YOLO26)" cmd /k "call "%~f0" --ai"

:: 3. Khoi dong Backend trong cua so moi
echo.
echo [3/4] Khoi dong Spring Boot Backend tren port 8080 (cua so moi)...
start "Trekking Camping - Backend" cmd /k "call "%~f0" --backend"

:: 4. Khoi dong Frontend trong cua so moi
echo.
echo [4/4] Khoi dong Vite Frontend tren port 5173 (cua so moi)...
start "Trekking Camping - Frontend" cmd /k "call "%~f0" --frontend"

echo.
echo ============================================================
echo   DA KHOI DONG TAT CA DICH VU THANH CONG!
echo.
echo   - PostgreSQL: localhost:5432 (Database: trekking_camping_db)
echo   - AI Vision:  http://127.0.0.1:8001 (Docs: http://127.0.0.1:8001/docs)
echo   - Backend:    http://localhost:8080 (Swagger: http://localhost:8080/swagger-ui.html)
echo   - Frontend:   http://localhost:5173
echo ============================================================
echo.
echo Cua so nay se tu dong dong sau 5 giay. Cac cua so AI, Backend va Frontend van tiep tuc chay.
timeout /t 5 >nul 2>&1
exit /b 0


:: ============================================================
:: MODULE 1: POSTGRESQL SERVICE
:: ============================================================
:run_postgres_only
title Trekking and Camping - PostgreSQL Service Controller
call :start_postgres
exit /b %errorlevel%

:start_postgres
set "PG_BIN=C:\Program Files\PostgreSQL\18\bin"
set "PG_DATA=C:\Program Files\PostgreSQL\18\data"

if not exist "%PG_BIN%\pg_isready.exe" (
    echo [LOI] Khong tim thay PostgreSQL tai: %PG_BIN%
    echo Vui long kiem tra lai duong dan cai dat PostgreSQL 18 tren may cua ban.
    pause
    exit /b 1
)

"%PG_BIN%\pg_isready.exe" -h localhost -p 5432 -U postgres >nul 2>&1
if not errorlevel 1 (
    echo [THANH CONG] PostgreSQL da dang chay san sang tren localhost:5432!
    exit /b 0
)

echo Dang thu khoi dong qua Windows Service 'postgresql-x64-18'...
net start postgresql-x64-18 >nul 2>&1
if not errorlevel 1 (
    echo [THANH CONG] Da khoi dong PostgreSQL Service thanh cong!
    exit /b 0
)

echo Dang khoi dong PostgreSQL Server bang pg_ctl...
"%PG_BIN%\pg_ctl.exe" start -D "%PG_DATA%" -w
if errorlevel 1 (
    echo.
    echo [LOI] Khong the khoi dong PostgreSQL bang pg_ctl!
    echo Vui long kiem tra thu muc log tai: %PG_DATA%\log
    pause
    exit /b 1
)

echo [THANH CONG] PostgreSQL da khoi dong thanh cong!
exit /b 0


:: ============================================================
:: MODULE 2: AI VISION SERVICE (YOLO26) [PORT 8001]
:: ============================================================
:run_ai
setlocal enabledelayedexpansion
title Trekking and Camping - AI Vision Service (YOLO26)
cd /d "%~dp0ai_service"

echo ============================================================
echo   TREK ^& CAMP - AI GEAR VISION SERVICE (YOLO26) [PORT 8001]
echo ============================================================
echo Thu muc lam viec: %CD%
echo.

set "PY_EXEC=python"
if exist "venv\Scripts\python.exe" set "PY_EXEC=venv\Scripts\python.exe"
if exist ".venv\Scripts\python.exe" set "PY_EXEC=.venv\Scripts\python.exe"

if "%PY_EXEC%"=="python" (
    where python >nul 2>&1
    if errorlevel 1 (
        echo [LOI] Khong tim thay Python trong PATH. Vui long cai dat Python 3.10+
        pause
        exit /b 1
    )
)

echo [1/2] Kiem tra phien ban Python (%PY_EXEC%):
"%PY_EXEC%" --version
echo.

if not exist "models\hiking_yolo26_8classes_best.pt" if not exist "models\hiking_yolov8_8classes_best.pt" (
    echo [CANH BAO] Chua tim thay models\hiking_yolo26_8classes_best.pt hoac models\hiking_yolov8_8classes_best.pt
    echo Vui long dam bao file mo hinh da duoc sao chep vao ai_service\models\
    pause
)

echo [2/2] Khoi dong FastAPI Uvicorn Server tren cong 8001...
echo Truy cap tai lieu API Swagger tai: http://127.0.0.1:8001/docs
echo.

"%PY_EXEC%" -m uvicorn app:app --host 127.0.0.1 --port 8001
if errorlevel 1 (
    echo.
    echo [LOI] AI Vision Service da dung lai hoac gap su co khoi dong [Exit code: %errorlevel%].
    pause
    exit /b %errorlevel%
)
pause
exit /b 0


:: ============================================================
:: MODULE 3: SPRING BOOT BACKEND [PORT 8080]
:: ============================================================
:run_backend
setlocal enabledelayedexpansion
title Trekking and Camping - Backend Server
cd /d "%~dp0backend"

echo ============================================================
echo   HE THONG TREKKING AND CAMPING - KHOI DONG BACKEND [PORT 8080]
echo ============================================================
echo Thu muc lam viec: %CD%
echo.

where java >nul 2>&1
if errorlevel 1 goto :err_no_java

echo [1/3] Kiem tra phien ban Java:
java -version
echo.

if not exist ".env" goto :warn_no_env
echo [2/3] Da tim thay file cau hinh: backend\.env (dang nap bien moi truong...)
for /f "usebackq tokens=1* delims==" %%a in (".env") do (
    set "KEY=%%a"
    set "VAL=%%b"
    if not "!KEY:~0,1!"=="#" (
        if not "!KEY!"=="" set "!KEY!=!VAL!"
    )
)
goto :check_maven

:warn_no_env
echo [CANH BAO] Khong tim thay file backend\.env!
echo Backend co the thieu cac bien moi truong nhu DB_URL, DB_USERNAME, DB_PASSWORD.
echo.

:check_maven
if exist "mvnw.cmd" goto :use_mvnw
where mvn >nul 2>&1
if not errorlevel 1 goto :use_mvn
goto :err_no_mvn

:use_mvnw
set "MVN_EXEC=mvnw.cmd"
echo [3/3] Su dung Maven Wrapper cuc bo: backend\mvnw.cmd
goto :start_backend

:use_mvn
set "MVN_EXEC=mvn"
echo [3/3] Su dung Apache Maven he thong: mvn
goto :start_backend

:start_backend
echo.
echo ============================================================
echo   DANG KHOI DONG SPRING BOOT BACKEND...
echo   Nhan Ctrl+C de dung may chu.
echo ============================================================
echo.

call %MVN_EXEC% spring-boot:run
if errorlevel 1 goto :err_backend_stopped
exit /b 0

:err_no_java
echo.
echo [LOI] Khong tim thay Java trong bien moi truong PATH!
echo Du an yeu cau Java 21 [JDK 21] de bien dich va chay ung dung.
pause
exit /b 1

:err_no_mvn
echo.
echo [LOI] Khong tim thay Maven Wrapper [mvnw.cmd] hoac Maven [mvn] trong PATH!
pause
exit /b 1

:err_backend_stopped
echo.
echo [LOI] Backend server da dung lai hoac gap su co khoi dong [Exit code: %errorlevel%].
pause
exit /b %errorlevel%


:: ============================================================
:: MODULE 4: VITE FRONTEND [PORT 5173]
:: ============================================================
:run_frontend
setlocal
title Trekking and Camping - Frontend Server
cd /d "%~dp0frontend"

echo ============================================================
echo   HE THONG TREKKING AND CAMPING - KHOI DONG FRONTEND [PORT 5173]
echo ============================================================
echo Thu muc lam viec: %CD%
echo.

where node >nul 2>&1
if errorlevel 1 goto :err_no_node

echo [1/4] Kiem tra phien ban Node.js:
node -v
echo.

if not exist "package.json" goto :err_no_package_json
echo [2/4] Da tim thay: frontend\package.json

if not exist "node_modules\" goto :err_no_modules
echo [3/4] Da tim thay thu muc: frontend\node_modules

if exist "node_modules\vite\bin\vite.js" (
    set "RUN_CMD=node node_modules\vite\bin\vite.js"
    echo [4/4] Khoi dong truc tiep Vite qua Node.js: node node_modules\vite\bin\vite.js
    goto :start_frontend
)

if exist "package-lock.json" goto :check_npm_lock
if exist "yarn.lock" goto :check_yarn_lock
goto :check_default_pm

:check_npm_lock
where npm >nul 2>&1
if not errorlevel 1 (
    set "RUN_CMD=npm run dev"
    echo [4/4] Phat hien package-lock.json - Su dung: npm run dev
    goto :start_frontend
)
goto :check_yarn_lock

:check_yarn_lock
where yarn >nul 2>&1
if not errorlevel 1 (
    set "RUN_CMD=yarn dev"
    echo [4/4] Phat hien yarn.lock - Su dung: yarn dev
    goto :start_frontend
)
goto :check_default_pm

:check_default_pm
where npm >nul 2>&1
if not errorlevel 1 (
    set "RUN_CMD=npm run dev"
    echo [4/4] Mac dinh su dung: npm run dev
    goto :start_frontend
)
where yarn >nul 2>&1
if not errorlevel 1 (
    set "RUN_CMD=yarn dev"
    echo [4/4] Mac dinh su dung: yarn dev
    goto :start_frontend
)
goto :err_no_pm

:start_frontend
echo.
echo ============================================================
echo   DANG KHOI CHAY VITE FRONTEND DEV SERVER...
echo   Nhan Ctrl+C de dung may chu.
echo ============================================================
echo.

call %RUN_CMD%
if errorlevel 1 goto :err_frontend_stopped
exit /b 0

:err_no_node
echo.
echo [LOI] Khong tim thay Node.js trong bien moi truong PATH!
pause
exit /b 1

:err_no_package_json
echo.
echo [LOI] Khong tim thay file package.json trong thu muc frontend!
pause
exit /b 1

:err_no_modules
echo.
echo [LOI] Thu muc node_modules chua ton tai! Vui long chay npm install tai frontend.
pause
exit /b 1

:err_no_pm
echo.
echo [LOI] Khong tim thay npm hoac yarn trong PATH!
pause
exit /b 1

:err_frontend_stopped
echo.
echo [LOI] Frontend server da dung lai hoac gap su co khoi dong [Exit code: %errorlevel%].
pause
exit /b 1
