// Semua angka penyetelan ada di sini.
const CFG = {
  W: 96, H: 30,            // ukuran peta (petak)
  VIEW_W: 48,              // lebar satu layar (petak)
  STEP: 24,                // geser setengah layar
  DAY_SECONDS: 1,          // 1 hari = 1 detik pada 1×
  MONTH: 30,

  START_CASH: 5000,
  COST: { road: 10, tower: 500 },
  UPGRADE_FACTOR: 2,       // biaya naik level menara = 2 × harga menara
  UPKEEP: { road: 0.2 },   // per bulan
  TAX: [0, 2, 4],          // per rumah per bulan, menurut level rumah

  // menurut level Menara Air (indeks 0 tidak dipakai)
  TOWER: [null,
    { pop: 1, cars: 1, cap: 40, rate: 1, upkeep: 20 },
    { pop: 2, cars: 2, cap: 80, rate: 2, upkeep: 40 },
  ],
  TOWER_RANGE: 20,         // jangkauan menara, dihitung sepanjang jalan
  CAR_SPEED: 8,            // petak per hari (1 hari = 1 detik pada 1×)
  CAR_LOAD: 10,            // air per sekali antar

  // menurut level rumah
  HOUSE: [null,
    { pop: 2, water: 10 },
    { pop: 4, water: 20 }, // pangan (10) menyusul bersama sumbernya
  ],
  HOUSE_USE: 0.1,          // air terpakai per hari (1 air tiap 10 detik)
  UPGRADE_AT: 10,          // air agar rumah level 1 naik ke level 2
  LEAVE_AFTER: 60,         // hari tanpa air sebelum penghuni pergi

  GROW_EVERY: 3,           // hari antar percobaan tumbuh rumah
  GROW_FREE: 10,           // sebanyak ini rumah tetap datang walau belum ada air
  DRY_GRACE: 30,           // rumah baru dianggap "kering" setelah sekian hari tanpa air
  GROW_MAX_DRY: 0.3,       // di atas porsi rumah kering ini, pendatang berhenti
  OWNER_RADIUS: 6,         // bangunan tanpa rumah sedekat ini belum berpemilik

  // kapasitas rumah dan bangunan, serta syarat untuk naik ke level itu
  CITY_LEVELS: [
    { name: 'Desa', houses: 10, buildings: 5 },
    { name: 'Kota Kecil', houses: 20, buildings: 10, need: { houses: 10, level2: 0 } },
    { name: 'Kota', houses: 30, buildings: 15, need: { houses: 20, level2: 10 } },
  ],
  SPEEDS: [0.25, 0.5, 1, 2, 3],  // level kecepatan 1–5
};
if (typeof module !== 'undefined') module.exports = CFG; else window.CFG_REF = CFG;
