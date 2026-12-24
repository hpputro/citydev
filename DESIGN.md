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
- **Level kota:** Kampung → ... → Kota Kapital (8 level, hanya satu kota di puncak), ditentukan jumlah rumah pada level tertentu.
- **Tidak ada** panel peringatan.

## Aturan prototipe

**Bangunan produksi** (level 1–3 di Tanah, 1–7 di terain yang cocok): Menara Air 200 (air), Sawah 300 (pangan), Penenun 400 (sandang),
Tukang Kayu 500 (papan),
Pabrik HP 600 (komunikasi), Pabrik Mobil 700 (transportasi). Pekerja harga dasar / 100 × level, mobil = level, kapasitas 40 × level, +level per detik,
jangkauan mobil 5 + level petak jalan.
Biaya naik level dua kali biaya sebelumnya. Bangunan tanpa biaya perawatan; hanya jalan.
Kas bertambah 1 per penduduk tiap akhir bulan.

| Terain | Gedung |
|---|---|
| Perairan | Menara Air |
| Persawahan | Ladang |
| Perkebunan | Penenun |
| Hutan | Tukang Kayu |
| Pegunungan | Pabrik HP |
| Cekungan | Pabrik Mobil |

Rumah hanya tumbuh di Tanah. Jalan bisa melewati semua terain; di Perairan jadi jembatan (50).
Tiap wilayah punya keenam terain; Barat lebih luas hutannya, Timur lebih luas cekungannya.

| Rumah | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
|---|---|---|---|---|---|---|---|
| Penduduk | 2 | 4 | 6 | 8 | 10 | 12 | 14 |
| Air | 10 | 20 | 30 | 40 | 50 | 60 | 70 |
| Pangan | - | 10 | 20 | 30 | 40 | 50 | 60 |
| Sandang | - | - | 10 | 20 | 30 | 40 | 50 |
| Papan | - | - | - | 10 | 20 | 30 | 40 |
| Komunikasi | - | - | - | - | 10 | 20 | 30 |
| Transportasi | - | - | - | - | - | 10 | 20 |
| Naik level saat | air 10 | pangan 10 | sandang 10 | papan 10 | komunikasi 10 | transportasi 10 | - |

| Balai Kota | Kapasitas rumah | Kapasitas bangunan | Syarat mencapai level ini |
|---|---|---|---|
| 1 Kampung | 10 | 5 | - |
| 2 Desa | 20 | 10 | 10 rumah |
| 3 Distrik | 40 | 15 | 20 rumah, minimal 10 level 2 |
| 4 Kota Praja | 80 | 20 | 40 rumah, minimal 10 level 3 |
| 5 Kotamadya | 160 | 25 | 80 rumah, minimal 10 level 4 |
| 6 Metropolitan | 320 | 30 | 160 rumah, minimal 10 level 5 |
| 7 Megapolitan | 640 | 35 | 320 rumah, minimal 10 level 6 |
| 8 Kota Kapital (hanya satu kota) | 1280 | 40 | 640 rumah, minimal 10 level 7 |

- Level rumah dan kota tidak turun. Kapasitas mobil 5; hanya mengambil sebanyak kekurangan rumah. Jalan tidak dihitung sebagai bangunan.
- Bangunan tanpa pemilik atau kekurangan pekerja berhenti bekerja.
- Peta prototipe 96 × 30, dua wilayah, tiga posisi layar.

Konsumsi: tiap 7 hari, tiap barang di rumah berkurang (jumlah penghuni / 10).

## Menyusul

Gedung pengantaran/kargo.

Sumber daya tidak merata antarwilayah, industri, bangunan lain, peta 192 × 120, simpan/muat.
Harga barang tetap; warga belum berpindah antarkota.
