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

**Menara Air (200) dan Sawah (300)**, level 1–5: pekerja 2 × level, mobil = level, kapasitas 40 × level,
+level per detik. Biaya naik level dua kali biaya sebelumnya. Bangunan tanpa biaya perawatan; hanya jalan.
Kas bertambah 1 per penduduk tiap akhir bulan. Aturan Sawah meniru Menara Air (sementara).

| Rumah | Level 1 | Level 2 | Level 3 (sementara) |
|---|---|---|---|
| Penduduk | 2 | 4 | 6 |
| Air | 10 | 20 | 30 |
| Pangan | - | 10 | 20 |
| Naik level saat | air 10 | pangan 10 | - |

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
