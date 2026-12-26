@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (py serve.py %*) else (python serve.py %*)
if errorlevel 9009 (echo Python is needed. Get it free from https://www.python.org/downloads/ & pause)
