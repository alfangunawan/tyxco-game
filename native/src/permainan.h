#pragma once
#include "gang.h"
#include <godot_cpp/classes/input_event.hpp>

class Permainan : public Node3D {
	GDCLASS(Permainan, Node3D)
public:
	void _ready() override;
	void _exit_tree() override;
	void _process(double dt) override;
	void _physics_process(double dt) override;
	void _unhandled_input(const Ref<InputEvent> &e) override;
	Permainan();
	~Permainan();
protected:
	static void _bind_methods() {}
private:
	struct Isi; Isi *i;
	void bangun(int tahap); void layar_tunggu(); void cahaya(); void partikel(); void menu(); void intai(float dt); void pilih_menu(); void lampu(float dt); void mutu(int k); Ref<Image> gambar(); void uji_kendali(float dt); void uji_kendali2(float dt);
};
