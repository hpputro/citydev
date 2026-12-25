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

**Bangunan produksi** (level 1–3 di Tanah, 1–10 di terain yang cocok;
Pasar dan Kargo sampai 7): Menara Air 200 (air), Sawah 300 (pangan), Penenun 400 (sandang),
Tukang Kayu 500 (papan),
Pabrik HP 600 (komunikasi), Pabrik Mobil 700 (transportasi). Pekerja (harga/100)² × level / 3 (dibulatkan ke atas), mobil = level, kapasitas 40 × level, produksi +level per detik di Tanah dan 1 + 1,5 × level di terain yang cocok,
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

**Pasar (300):** menyimpan semua barang (kapasitas 10 × level per jenis), mengantar ke rumah; mobil = level,
jangkauan selalu 5. **Kargo (400):** satu rute per level (mobil = level), muatan 4 + level; asal dan
tujuan (gedung produksi atau Pasar; gedung produksi hanya menerima barang yang dihasilkannya) harus dalam 5 × level petak jalan dari Kargo. Keduanya hanya di Tanah, sampai level 7.

| Rumah | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
|---|---|---|---|---|---|---|---|
| Penduduk | 2 | 4 | 6 | 8 | 10 | 12 | 14 |
| Air | 10 | 20 | 30 | 40 | 50 | 60 | 70 |
| Pangan | - | 10 | 20 | 30 | 40 | 50 | 60 |
| Sandang | - | - | 10 | 20 | 30 | 40 | 50 |
| Papan | - | - | - | 10 | 20 | 30 | 40 |
| Komunikasi | - | - | - | - | 10 | 20 | 30 |
| Transportasi | - | - | - | - | - | 10 | 20 |
| Naik level saat | semua barang 90% | 90% | 90% | 90% | 90% | 90% | - |

| Balai Kota | Kapasitas rumah | Kapasitas bangunan | Syarat mencapai level ini |
|---|---|---|---|
| 1 Kampung | 10 | 6 | - |
| 2 Desa | 18 | 12 | 10 rumah |
| 3 Distrik | 31 | 18 | 18 rumah, minimal 10 level 2 |
| 4 Kota Praja | 54 | 24 | 31 rumah, minimal 10 level 3 |
| 5 Kotamadya | 94 | 30 | 54 rumah, minimal 10 level 4 |
| 6 Metropolitan | 164 | 36 | 94 rumah, minimal 10 level 5 |
| 7 Megapolitan | 287 | 42 | 164 rumah, minimal 10 level 6 |
| 8 Kota Kapital (hanya satu kota) | 503 | 48 | 287 rumah, minimal 10 level 7 |

- Level rumah dan kota tidak turun. Kapasitas mobil 4 + level bangunan; hanya mengambil sebanyak kekurangan rumah. Jalan tidak dihitung sebagai bangunan.
- Bangunan tanpa pemilik atau kekurangan pekerja berhenti bekerja.
- Peta prototipe 96 × 60, empat wilayah, 3 × 3 posisi layar.

**Peta acak:** posisi pusat kota dan jalan awal acak; sungai berkelok (pendek sampai panjang) dari tiap pojok ke arah tengah, kadang dengan
laut di pojok. Perairan dan Persawahan ada di semua wilayah (kecil sampai besar); tiap wilayah hanya mendapat
dua dari Perkebunan, Hutan, Pegunungan, Cekungan, digilir sehingga masing-masing ada di dua wilayah.

Konsumsi: tiap 7 hari, tiap barang di rumah berkurang sebanyak kapasitasnya / 100.

Mobil sejalur antre (tidak menumpuk); yang macet lebih dari 6 hari memaksa lewat.

## Menyusul


Sumber daya tidak merata antarwilayah, industri, bangunan lain, peta 192 × 120, simpan/muat.
Harga barang tetap; warga belum berpindah antarkota.
