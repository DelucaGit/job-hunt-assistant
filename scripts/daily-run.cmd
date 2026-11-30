@echo off
cd /d "%~dp0.."
if not exist logs mkdir logs
echo [%date% %time%] Scheduled Daily Run starting >> "logs\daily-run.log"
call npm run daily-run >> "logs\daily-run.log" 2>&1
