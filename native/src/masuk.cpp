#include "permainan.h"
#include <gdextension_interface.h>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/godot.hpp>

static void mulai(ModuleInitializationLevel l) { if (l == MODULE_INITIALIZATION_LEVEL_SCENE) GDREGISTER_CLASS(Permainan); }
static void selesai(ModuleInitializationLevel l) { if (l == MODULE_INITIALIZATION_LEVEL_SCENE) lepas_bahan(); }

extern "C" GDExtensionBool GDE_EXPORT titip_absen_init(GDExtensionInterfaceGetProcAddress a, GDExtensionClassLibraryPtr b, GDExtensionInitialization *c) {
	GDExtensionBinding::InitObject o(a, b, c);
	o.register_initializer(mulai); o.register_terminator(selesai);
	o.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
	return o.init();
}
