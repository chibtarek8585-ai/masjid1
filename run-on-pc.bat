@echo off
rem Runs the public app on this PC at http://localhost:8080 (installable). Close this window to stop.
cd /d "%~dp0"
where python >nul 2>nul || (echo Python is not installed. Install it from python.org & pause & exit /b)
start "" http://localhost:8080/
python -m http.server 8080
