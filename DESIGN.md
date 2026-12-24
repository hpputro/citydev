# Rancangan City Dev

## Keputusan

- **Peran:** satu pemain sebagai gubernur, mengatur (micro management) semua kota. Tidak ada AI.
- **Kas:** satu kas negara untuk semua kota.
- **Waktu:** realtime, bisa pause dan dipercepat.
- **Peta penuh (target):** 192 × 120, satu layar 48 × 30, geser separuh layar, minimap, tanpa zoom.
- **Lahan:** bebas; tidak diklaim sampai perkembangan kota mencapainya.
- **Rumah:** kotak hitam, tumbuh otomatis di tepi jalan, menyebar dari pusat kota. Penghuni datang, atau pergi jika tidak puas.
- **Bangunan:** berikon, di tepi jalan. Milik kota yang rumahnya paling dekat (bukan pusat kota).
- **Distribusi:** mobil sungguhan lewat jalan darat, mendahulukan rumah dengan cadangan paling sedikit.
- **Menara Air:** melayani semua rumah dalam jangkauan, dari kota mana pun.
- **Level kota:** Desa → Kota Kecil → Kota → Metropolitan → Ibu Kota (hanya satu), ditentukan jumlah rumah pada level tertentu.
- **Tidak ada** panel peringatan.

## Aturan prototipe

| | Level 1 | Level 2 |
|---|---|---|
| Menara Air | 1 pekerja, 1 mobil, kapasitas 40, +1/detik | 2 pekerja, 2 mobil, kapasitas 80, +2/detik; naik manual, biaya 2× harga |
| Rumah | 2 penduduk, air 10; naik saat air 10 | 4 penduduk, air 20 (pangan 10 menyusul) |

| Balai Kota | Kapasitas rumah | Kapasitas bangunan | Syarat mencapai level ini |
|---|---|---|---|
| 1 Desa | 10 | 5 | - |
| 2 Kota Kecil | 20 | 10 | 10 rumah |
| 3 Kota | 30 (nilai sementara) | 15 (nilai sementara) | 20 rumah, minimal 10 level 2 |

- Rumah memakai 1 air tiap 10 detik; level rumah dan kota tidak turun.
- Satu mobil membawa 10 air. Jalan tidak dihitung sebagai bangunan.
- Menara tanpa pemilik atau kekurangan pekerja berhenti bekerja.
- Peta prototipe 96 × 30, dua wilayah, tiga posisi layar.

## Menyusul

Sumber daya tidak merata antarwilayah, industri, bangunan lain, peta 192 × 120, simpan/muat.
Harga barang tetap; warga belum berpindah antarkota.
