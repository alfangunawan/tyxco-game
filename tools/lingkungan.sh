# Dipanggil (source) oleh skrip uji: cache dan data Godot milik uji disimpan di D:, bukan di profil Windows.
if [ -d /d/Temp ]; then
	export APPDATA="$(cygpath -w /d/Temp/godot-data)" LOCALAPPDATA="$(cygpath -w /d/Temp/godot-lokal)"
	mkdir -p /d/Temp/godot-data /d/Temp/godot-lokal
fi
