// Semua angka penyetelan ada di sini.
const CFG = {
  W: 96, H: 30,            // ukuran peta (petak)
  VIEW_W: 48,              // lebar satu layar (petak)
  STEP: 24,                // geser setengah layar
  DAY_SECONDS: 1,          // 1 hari = 1 detik pada 1×
  MONTH: 30,

  START_CASH: 5000,
  COST: { road: 10, tower: 200, farm: 300 },
  UPGRADE_FACTOR: 2,       // biaya naik level = 2 × harga level sebelumnya
  UPKEEP: { road: 0.2 },   // per bulan; bangunan tanpa biaya perawatan
  TAX_PER_POP: 1,          // kas masuk per penduduk tiap akhir bulan

  // Bangunan produksi: semua angka di `base` dikalikan level
  BUILDING_MAX: 5,
  BUILDINGS: {
    tower: { name: 'Menara Air', icon: '💧', res: 'water', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    farm: { name: 'Sawah', icon: '🌾', res: 'food', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
  },
  TOWER_RANGE: 20,         // jangkauan menara, dihitung sepanjang jalan
  CAR_SPEED: 8,            // petak per hari (1 hari = 1 detik pada 1×)
  CAR_LOAD: 10,            // muatan sekali antar

  // menurut level rumah
  HOUSE: [null,
    { pop: 2, water: 10, food: 0 },
    { pop: 4, water: 20, food: 10 },
    { pop: 6, water: 30, food: 20 }, // nilai sementara
  ],
  USE: 0.1,                // air dan pangan terpakai per hari (1 tiap 10 detik)
  UPGRADE_AT: { 1: ['water', 10], 2: ['food', 10] }, // level rumah: syarat naik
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
