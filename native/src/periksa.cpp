#include "periksa.h"
#include "orang.h"
#include <godot_cpp/classes/animation.hpp>

void bongkar(Node *n, int d) {
	String s; for (int i = 0; i < d; i++) s += "  ";
	s += n->get_name() + String(" ") + n->get_class();
	if (Node3D *a = Object::cast_to<Node3D>(n)) s += String(" ") + Variant(a->get_transform()).stringify();
	if (MeshInstance3D *m = Object::cast_to<MeshInstance3D>(n)) { s += String(" aabb ") + Variant(m->get_mesh()->get_aabb()).stringify(); for (int i = 0; i < m->get_mesh()->get_surface_count(); i++) s += " [" + m->get_mesh()->surface_get_material(i)->get_name() + "]"; }
	if (Skeleton3D *k = Object::cast_to<Skeleton3D>(n)) for (int i = 0; i < k->get_bone_count(); i++) { V3 o = k->get_bone_global_rest(i).origin; s += "\n    " + String::num_int64(i) + " " + k->get_bone_name(i) + " " + Variant(o).stringify(); }
	if (AnimationPlayer *p = Object::cast_to<AnimationPlayer>(n)) { PackedStringArray l = p->get_animation_list(); for (int i = 0; i < l.size(); i++) { Ref<Animation> a = p->get_animation(l[i]); s += "\n    anim " + l[i] + " " + String::num(a->get_length()) + " jalur " + String::num_int64(a->get_track_count()); for (int j = 0; j < std::min(a->get_track_count(), 6); j++) s += " | " + String(a->track_get_path(j)) + ":" + String::num_int64(a->track_get_type(j)); } }
	UtilityFunctions::print(s);
	for (int i = 0; i < n->get_child_count(); i++) bongkar(n->get_child(i), d + 1);
}
