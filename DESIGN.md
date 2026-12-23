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

## Prototipe 1

Peta 96 × 30 dengan dua wilayah (Barat dan Timur), tiga posisi layar (kiri, tengah, kanan).
Isi: jalan, Menara Air, rumah level 1–3, mobil air, pajak dan biaya perawatan.
Angka penyetelan ada di `js/config.js` dan masih nilai awal.

## Menyusul

Sumber daya tidak merata antarwilayah, industri, bangunan lain, peta 192 × 120, simpan/muat.
Harga barang tetap; warga belum berpindah antarkota.
