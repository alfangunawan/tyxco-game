#pragma once
class Cerita;
/** Titipan di Pangkas Rambut Asgar: cermin berembun yang memantulkan satu orang lebih banyak daripada isi ruangannya. */
void cukur_susun(Cerita &c);
void cukur_maju(Cerita &c, float dt);
void cukur_ulang(Cerita &c);
/** Langsung ke bagian 1, 2, atau 3 (alat foto). */
void cukur_uji(Cerita &c, int bagian);
/** Bab 2: ikatan rambut itu putus menggantikan pemain. Benar bila ia memang menolong. */
bool ikatan_menolong(Cerita &c);
