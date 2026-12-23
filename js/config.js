// Semua angka penyetelan ada di sini.
const CFG = {
  W: 96, H: 30,            // ukuran peta (petak)
  VIEW_W: 48,              // lebar satu layar (petak)
  STEP: 24,                // geser setengah layar
  DAY_SECONDS: 1,          // 1 hari = 1 detik pada 1×
  MONTH: 30,

  START_CASH: 5000,
  COST: { road: 10, tower: 500, car: 150 },
  UPKEEP: { road: 0.2, tower: 20, car: 5 },  // per bulan
  TAX: [0, 2, 4, 7],                          // per rumah per bulan, menurut level rumah

  TOWER_RANGE: 20,         // jangkauan menara, dihitung sepanjang jalan
  CARS_START: 3,
  CARS_MAX: 8,
  CAR_SPEED: 8,            // petak per hari
  CAR_LOAD: 10,            // air per sekali antar

  HOUSE_CAP: 40,
  HOUSE_USE: [0, 0.2, 0.3, 0.4],   // air terpakai per hari, menurut level
  LEVEL_AT: [0, 0, 15, 30],        // cadangan untuk naik ke level 2 dan 3
  LEAVE_AFTER: 60,                 // hari tanpa air sebelum penghuni pergi

  GROW_EVERY: 3,           // hari antar percobaan tumbuh rumah
  GROW_FREE: 8,            // sebanyak ini rumah tetap datang walau belum ada air
  GROW_MAX_DRY: 0.3,       // di atas porsi rumah kering ini, pendatang berhenti
  OWNER_RADIUS: 6,         // bangunan tanpa rumah sedekat ini belum berpemilik

  // nama, jumlah rumah yang dibutuhkan, minimal level rumahnya
  CITY_LEVELS: [
    { name: 'Desa', houses: 0, level: 1 },
    { name: 'Kota Kecil', houses: 30, level: 2 },
    { name: 'Kota', houses: 40, level: 3 },
    { name: 'Metropolitan', houses: 90, level: 3 },
    { name: 'Ibu Kota', houses: 160, level: 3 },   // hanya boleh satu
  ],
};
if (typeof module !== 'undefined') module.exports = CFG; else window.CFG_REF = CFG;
