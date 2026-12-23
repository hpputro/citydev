# City Dev

Game state building: Anda gubernur yang mengelola semua kota di satu negara.
Rancangan lengkap ada di [DESIGN.md](DESIGN.md).

## Menjalankan

Buka `index.html` di browser. Tidak perlu instalasi.
Tambahkan `?uji` di akhir alamat untuk uji performa (peta penuh, ratusan mobil).

## Kontrol

| Tombol | Fungsi |
|---|---|
| 1 / 2 / 3 / 4 | Lihat, Jalan, Menara Air, Bongkar |
| ← → atau A D | Geser setengah layar |
| Spasi | Pause |
| H | Sembunyikan/tampilkan panel |

## Tes

```bash
node --test tests/*.test.js
```
