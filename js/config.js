// Semua angka penyetelan ada di sini.
const CFG = {
  W: 96, H: 30,            // ukuran peta (petak)
  VIEW_W: 48,              // lebar satu layar (petak)
  STEP: 24,                // geser setengah layar
  DAY_SECONDS: 1,          // 1 hari = 1 detik pada 1×
  MONTH: 30,

  START_CASH: 5000,
  COST: { road: 10, tower: 200, farm: 300, weaver: 400, carpenter: 500, phone: 600, auto: 700 },
  UPGRADE_FACTOR: 2,       // biaya naik level = 2 × harga level sebelumnya
  UPKEEP: { road: 0.2 },   // per bulan; bangunan tanpa biaya perawatan
  TAX_PER_POP: 1,          // kas masuk per penduduk tiap akhir bulan

  // Bangunan produksi: semua angka di `base` dikalikan level
  BUILDING_MAX: 5,
  BUILDINGS: {
    tower: { name: 'Menara Air', icon: '💧', res: 'water', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    farm: { name: 'Sawah', icon: '🌾', res: 'food', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    weaver: { name: 'Penenun', icon: '🧵', res: 'cloth', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    carpenter: { name: 'Tukang Kayu', icon: '🪵', res: 'wood', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    phone: { name: 'Pabrik HP', icon: '📱', res: 'phone', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
    auto: { name: 'Pabrik Mobil', icon: '🚗', res: 'auto', base: { pop: 2, cars: 1, cap: 40, rate: 1 } },
  },
  // barang kebutuhan rumah; warna dipakai untuk mobil dan batang cadangan
  RES: {
    water: { name: 'Air', color: '#22c3ee' },
    food: { name: 'Pangan', color: '#facc15' },
    cloth: { name: 'Sandang', color: '#f472b6' },
    wood: { name: 'Papan', color: '#c2813a' },
    phone: { name: 'Komunikasi', color: '#4ade80' },
    auto: { name: 'Transportasi', color: '#ef4444' },
  },
  RANGE_BASE: 5,           // jangkauan mobil = 5 + level bangunan, dihitung sepanjang jalan
  CAR_SPEED: 8,            // petak per hari (1 hari = 1 detik pada 1×)
  CAR_LOAD: 10,            // muatan sekali antar

  // menurut level rumah
  HOUSE: [null,
    { pop: 2, water: 10, food: 0, cloth: 0, wood: 0, phone: 0, auto: 0 },
    { pop: 4, water: 20, food: 10, cloth: 0, wood: 0, phone: 0, auto: 0 },
    { pop: 6, water: 30, food: 20, cloth: 10, wood: 0, phone: 0, auto: 0 },
    { pop: 8, water: 40, food: 30, cloth: 20, wood: 10, phone: 0, auto: 0 },
    { pop: 10, water: 50, food: 40, cloth: 30, wood: 20, phone: 10, auto: 0 },
    { pop: 12, water: 60, food: 50, cloth: 40, wood: 30, phone: 20, auto: 10 },
    { pop: 14, water: 70, food: 60, cloth: 50, wood: 40, phone: 30, auto: 20 },
  ],
  USE: 0.1,                // tiap barang terpakai per hari (1 tiap 10 detik)
  // level rumah: barang dan jumlah untuk naik ke level berikutnya
  UPGRADE_AT: { 1: ['water', 10], 2: ['food', 10], 3: ['cloth', 10], 4: ['wood', 10], 5: ['phone', 10], 6: ['auto', 10] },
  LEAVE_AFTER: 60,         // hari tanpa air sebelum penghuni pergi

  GROW_EVERY: 3,           // hari antar percobaan tumbuh rumah
  GROW_FREE: 10,           // sebanyak ini rumah tetap datang walau belum ada air
  DRY_GRACE: 30,           // rumah baru dianggap "kering" setelah sekian hari tanpa air
  GROW_MAX_DRY: 0.3,       // di atas porsi rumah kering ini, pendatang berhenti
  OWNER_RADIUS: 6,         // bangunan tanpa rumah sedekat ini belum berpemilik

  // kapasitas rumah dan bangunan, serta syarat untuk naik ke level itu
  CITY_LEVELS: [
    { name: 'Kampung', houses: 10, buildings: 5 },
    { name: 'Desa', houses: 20, buildings: 10, need: { houses: 10, level: 1, count: 0 } },
    { name: 'Distrik', houses: 30, buildings: 15, need: { houses: 20, level: 2, count: 10 } },
    { name: 'Kota Praja', houses: 40, buildings: 20, need: { houses: 30, level: 3, count: 10 } },
    { name: 'Kotamadya', houses: 50, buildings: 25, need: { houses: 40, level: 4, count: 10 } },
    { name: 'Metropolitan', houses: 60, buildings: 30, need: { houses: 50, level: 5, count: 10 } },
    { name: 'Megapolitan', houses: 70, buildings: 35, need: { houses: 60, level: 6, count: 10 } },
    { name: 'Kota Kapital', houses: 80, buildings: 40, need: { houses: 70, level: 7, count: 10 } }, // hanya satu kota
  ],
  SPEEDS: [0.25, 0.5, 1, 2, 3],  // level kecepatan 1–5
};
if (typeof module !== 'undefined') module.exports = CFG; else window.CFG_REF = CFG;
