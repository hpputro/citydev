// Semua angka penyetelan ada di sini.
const CFG = {
  W: 96, H: 30,            // ukuran peta (petak)
  VIEW_W: 48,              // lebar satu layar (petak)
  STEP: 24,                // geser setengah layar
  DAY_SECONDS: 1,          // 1 hari = 1 detik pada 1×
  MONTH: 30,

  START_CASH: 5000,
  COST: { road: 10, bridge: 50, tower: 200, farm: 300, weaver: 400, carpenter: 500, phone: 600, auto: 700, market: 300, cargo: 400 },
  UPGRADE_FACTOR: 2,       // biaya naik level = 2 × harga level sebelumnya
  UPKEEP: { road: 0.2 },   // per bulan; bangunan tanpa biaya perawatan
  TAX_PER_POP: 1,          // kas masuk per penduduk tiap akhir bulan

  // Bangunan produksi: semua angka di `base` dikalikan level;
  // jumlah pekerja = (harga / 100) × (harga / 100) × level / 3, dibulatkan ke atas
  POP_PER_COST: 100,
  POP_DIVISOR: 3,
  BUILDING_MAX: { land: 3, terrain: 10, depot: 7 }, // di Tanah, di terain yang cocok, dan Pasar/Kargo
  // produksi per hari di terain yang cocok = base + level × perLevel; di Tanah = level
  TERRAIN_RATE: { base: 1, perLevel: 1.5 },
  BUILDINGS: {
    tower: { terrain: 'water', name: 'Menara Air', icon: '💧', res: 'water', base: { cars: 1, cap: 40, rate: 1 } },
    farm: { terrain: 'paddy', name: 'Ladang', icon: '🌾', res: 'food', base: { cars: 1, cap: 40, rate: 1 } },
    weaver: { terrain: 'plantation', name: 'Penenun', icon: '🧵', res: 'cloth', base: { cars: 1, cap: 40, rate: 1 } },
    carpenter: { terrain: 'forest', name: 'Tukang Kayu', icon: '🪵', res: 'wood', base: { cars: 1, cap: 40, rate: 1 } },
    phone: { terrain: 'mountain', name: 'Pabrik HP', icon: '📱', res: 'phone', base: { cars: 1, cap: 40, rate: 1 } },
    auto: { terrain: 'basin', name: 'Pabrik Mobil', icon: '🚗', res: 'auto', base: { cars: 1, cap: 40, rate: 1 } },
    // tidak memproduksi; kapasitas pasar berlaku per jenis barang, jangkauannya tetap
    market: { kind: 'market', name: 'Pasar', icon: '🏪', range: 5, base: { cars: 1, cap: 10 } },
    cargo: { kind: 'cargo', name: 'Kargo', icon: '🚛', rangePerLevel: 5, base: { cars: 1 } },
  },
  // terain; indeks 0 = Tanah
  TERRAIN: [
    { id: 'land', name: 'Tanah', color: '#b9d39a' },
    { id: 'water', name: 'Perairan', color: '#74b9e3' },
    { id: 'paddy', name: 'Persawahan', color: '#dde27a' },
    { id: 'plantation', name: 'Perkebunan', color: '#e6c9d6' },
    { id: 'forest', name: 'Hutan', color: '#5f9660' },
    { id: 'mountain', name: 'Pegunungan', color: '#aaa49b' },
    { id: 'basin', name: 'Cekungan', color: '#9a8069' },
  ],
  // petak terain di sekitar tiap kota: [id, dx, dy, rx, ry]; dx negatif = menjauhi tengah peta
  PATCHES: [
    ['water', -10, 0, 3, 5], ['paddy', 0, 10, 6, 3], ['plantation', 0, -9, 6, 3],
    ['mountain', -12, -9, 4, 3],
  ],
  // ketimpangan antarwilayah: Barat kaya hutan, Timur kaya cekungan minyak
  CITY_PATCHES: [
    [['forest', 10, -6, 5, 4], ['basin', 10, 8, 3, 2]],
    [['forest', 10, -6, 3, 2], ['basin', 10, 8, 5, 4]],
  ],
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
  CAR_SPEED: 4,            // petak per hari; 1 petak/detik pada kecepatan 1 (0,25×)
  CAR_GAP: 0.65,           // jarak minimal antar mobil sejalur (petak); lebih kecil dari 1
  JAM_LIMIT: 6,            // setelah macet sekian hari, mobil memaksa lewat supaya tidak terkunci selamanya
  CAR_LOAD_BASE: 4,        // kapasitas mobil = 4 + level bangunannya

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
  // tiap USE_EVERY hari, tiap barang berkurang sebanyak kapasitasnya / USE_DIVISOR
  USE_EVERY: 7,
  USE_DIVISOR: 100,
  // rumah naik level saat SEMUA barangnya mencapai porsi ini dari kapasitas (9, 18, 27, ...)
  UPGRADE_RATIO: 0.9,
  LEAVE_AFTER: 60,         // hari tanpa air sebelum penghuni pergi

  GROW_EVERY: 3,           // hari antar percobaan tumbuh rumah
  GROW_FREE: 10,           // sebanyak ini rumah tetap datang walau belum ada air
  DRY_GRACE: 30,           // rumah baru dianggap "kering" setelah sekian hari tanpa air
  GROW_MAX_DRY: 0.3,       // di atas porsi rumah kering ini, pendatang berhenti
  OWNER_RADIUS: 6,         // bangunan tanpa rumah sedekat ini belum berpemilik

  // kapasitas rumah dan bangunan, serta syarat untuk naik ke level itu
  CITY_LEVELS: [
    { name: 'Kampung', houses: 10, buildings: 6 },
    { name: 'Desa', houses: 18, buildings: 12, need: { houses: 10, level: 1, count: 0 } },
    { name: 'Distrik', houses: 31, buildings: 18, need: { houses: 18, level: 2, count: 10 } },
    { name: 'Kota Praja', houses: 54, buildings: 24, need: { houses: 31, level: 3, count: 10 } },
    { name: 'Kotamadya', houses: 94, buildings: 30, need: { houses: 54, level: 4, count: 10 } },
    { name: 'Metropolitan', houses: 164, buildings: 36, need: { houses: 94, level: 5, count: 10 } },
    { name: 'Megapolitan', houses: 287, buildings: 42, need: { houses: 164, level: 6, count: 10 } },
    { name: 'Kota Kapital', houses: 503, buildings: 48, need: { houses: 287, level: 7, count: 10 } }, // hanya satu kota
  ],
  SPEEDS: [0.25, 0.5, 1, 2, 3],  // level kecepatan 1–5
};
if (typeof module !== 'undefined') module.exports = CFG; else window.CFG_REF = CFG;
