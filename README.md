# City Dev

Game state building: Anda gubernur yang mengelola semua kota di satu negara.
Rancangan lengkap ada di [DESIGN.md](DESIGN.md).

## Menjalankan

Buka `index.html` di browser. Tidak perlu instalasi.
Peta dibuat acak setiap kali dimuat. Nomor petanya tampil di kanan bawah; `?seed=123` memuat peta tertentu.
Tambahkan `?uji` di akhir alamat untuk uji performa (peta penuh, ratusan mobil).

## Kontrol

| Tombol | Fungsi |
|---|---|
| 1–9 | Lihat, Jalan, Menara Air, Sawah, Penenun, Tukang Kayu, Pabrik HP, Pabrik Mobil, Bongkar (gedung juga lewat dropdown) |
| P / K | Pasar, Kargo |
| Panah atau W A S D | Geser setengah layar |
| Spasi | Pause |
| − / + | Kecepatan 1–5 (0,25×, 0,5×, 1×, 2×, 3×) |
| H | Sembunyikan/tampilkan panel |

## Tes

```bash
node --test tests/*.test.js
```
