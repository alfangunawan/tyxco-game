@echo off
cd /d "%~dp0"
if not exist ".tools\godot\Godot_v4.8-stable_win64.exe" (
  echo Godot belum ada di .tools\godot. Lihat README.md bagian Membangun.
  pause
  exit /b 1
)
rem Simpanan dan cache game ditaruh di folder ini, supaya aman walau drive C penuh.
set "DATA=%~dp0.tools\data-main"
set "ISI=Godot\app_userdata\Titip Absen"
if not exist "%DATA%\%ISI%" mkdir "%DATA%\%ISI%"
if not exist "%DATA%\%ISI%\simpanan.cfg" if exist "%APPDATA%\%ISI%\simpanan.cfg" copy /y "%APPDATA%\%ISI%\simpanan.cfg" "%DATA%\%ISI%\" >nul
set "APPDATA=%DATA%"
set "LOCALAPPDATA=%DATA%"
start "" ".tools\godot\Godot_v4.8-stable_win64.exe" --path game
