@echo off
setlocal
cd /d "%~dp0.."

echo This deletes ALL users and sessions from messenger AND messenger_test.
set "ANSWER="
set /p "ANSWER=Type YES to continue: "
if not "%ANSWER%"=="YES" (
    echo Cancelled. Nothing was deleted.
    exit /b 0
)

docker compose up -d --wait dev_db || goto :fail

for %%D in (messenger messenger_test) do (
    echo Cleaning %%D...
    docker compose exec -T dev_db psql -U messenger -d %%D -v ON_ERROR_STOP=1 -c "TRUNCATE TABLE users CASCADE;" || goto :fail
)

echo Both databases are empty. Tables are kept.
exit /b 0

:fail
echo Failed at the step shown above.
exit /b 1