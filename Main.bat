@echo off
cd /d "%~dp0"
if not exist ".tools\godot\Godot_v4.8-stable_win64.exe" (
  echo Godot belum ada di .tools\godot. Lihat README.md bagian Membangun.
  pause
  exit /b 1
)
start "" ".tools\godot\Godot_v4.8-stable_win64.exe" --path game
