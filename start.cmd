@echo off
rem Opens the portfolio on this computer. Close this window to stop it.
cd /d "%~dp0"
start "" http://127.0.0.1:8081/
python serve.py 8081
