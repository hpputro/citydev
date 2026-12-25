const test = require('node:test');
const assert = require('node:assert');
const CFG = require('../js/config.js');
const SIM = require('../js/sim.js');

const PRODUCERS = Object.keys(CFG.BUILDINGS).filter((type) => !CFG.BUILDINGS[type].kind);
// penduduk tambahan di tepi bawah peta (tak terjangkau gedung), supaya pekerja cukup
const crowd = (s, n) => {
  s.cities[0].override = { houses: 500, buildings: 60 };
  for (let k = 0; k < n; k++) {
    const i = SIM.idx(k % 48, 29 - Math.floor(k / 48));
    s.houseAt.set(i, { i, city: 0, level: 7, water: 1e9, food: 0, cloth: 0, wood: 0, phone: 0, auto: 0, dry: 0, claim: {}, gone: false, extra: true });
  }
  s.houseVersion++;
  SIM.staff(s);
};
// peta datar tetap untuk menguji aturan: dua kota, jalan berbentuk tambah, tanpa terain
const flat = () => {
  const s = SIM.createState(1);
  s.terrain.fill(0);
  s.road.fill(0);
  s.cities.length = 2;
  [22, 73].forEach((x, id) => {
    s.cities[id].center = SIM.idx(x, 14);
    for (let k = -3; k <= 3; k++) { s.road[SIM.idx(x + k, 15)] = 1; s.road[SIM.idx(x + 1, 14 + k)] = 1; }
    s.road[SIM.idx(x, 14)] = 0;
  });
  return s;
};
const run = (s, days) => { for (let k = 0; k < days * 20; k++) SIM.update(s, 0.05); };
const SPOT = SIM.idx(19, 16);
const withTower = () => {
  const s = flat();
  run(s, 9);
  assert.ok(SIM.build(s, 'tower', SPOT));
  return [s, s.towerAt.get(SPOT), s.cities[0]];
};

test('tanpa air, desa mencapai 10 rumah lalu naik level', () => {
  const s = flat();
  run(s, 33);
  for (const c of s.cities) {
    assert.equal(c.level, 1);
    assert.ok(SIM.housesOf(s, c).every((h) => h.level === 1));
  }
});

test('rumah tidak melebihi kapasitas kota', () => {
  const s = flat();
  for (let k = 0; k < 50; k++) SIM.growHouse(s, s.cities[0]);
  assert.equal(SIM.housesOf(s, s.cities[0]).length, 10);
});

test('menara harus di tepi jalan, dan tanpa pemilik tidak bekerja', () => {
  const s = flat();
  assert.equal(SIM.build(s, 'tower', SIM.idx(0, 0)), false);
  assert.ok(SIM.build(s, 'tower', SPOT));
  run(s, 1);
  const t = s.towerAt.get(SPOT);
  assert.equal(t.idle, 'belum ada pemilik');
  assert.equal(t.stock, 0);
});

test('menara mengisi 1 air per detik, mobil mengantar 5, rumah naik ke level 2', () => {
  const [s, t, west] = withTower();
  assert.equal(t.owner, west);
  run(s, 9);
  assert.equal(t.stock, 4); // 9 diproduksi, 5 sudah dibawa mobil
  run(s, 200);
  assert.ok(SIM.housesOf(s, west).some((h) => h.level === 2));
  assert.ok(SIM.housesOf(s, s.cities[1]).every((h) => h.level === 1));
});

test('kota mencapai level 3 dengan menara yang cukup', () => {
  const [s, , west] = withTower();
  for (let x = 26; x <= 30; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  run(s, 200);
  assert.equal(west.level, 2);
});

// ubah terain petak gedung supaya bisa naik sampai level 7
const onTerrain = (s, i, type) => { s.terrain[i] = SIM.terrainIndex(CFG.BUILDINGS[type].terrain); };

test('di terain yang cocok naik sampai level 10, biaya berlipat 2', () => {
  const [s, t] = withTower();
  assert.equal(CFG.START_CASH - s.cash, 200);
  onTerrain(s, t.i, 'tower');
  s.cash = 1e6;
  const paid = [];
  for (let cash = s.cash; SIM.upgrade(s, t); cash = s.cash) paid.push(cash - s.cash);
  assert.deepEqual(paid, [400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400]);
  assert.deepEqual(SIM.spec(t), { pop: 14, cars: 10, cap: 400, rate: 10 });
  assert.equal(t.cars.length, 10);
  assert.equal(SIM.rate(s, t), 16);
});

test('di Tanah mentok level 3', () => {
  const [s, t] = withTower();
  s.cash = 100000;
  while (SIM.upgrade(s, t));
  assert.equal(t.level, 3);
});

test('gedung tidak bisa di terain lain, rumah hanya di Tanah, jembatan lebih mahal', () => {
  const s = flat();
  s.cash = 100000;
  const forest = SIM.idx(5, 3), water = SIM.idx(8, 3);
  s.terrain[forest] = SIM.terrainIndex('forest');
  s.terrain[water] = SIM.terrainIndex('water');
  assert.match(SIM.whyNot(s, 'tower', forest) || '', /tepi jalan|hanya bisa/);
  s.terrain[SPOT] = SIM.terrainIndex('forest');
  assert.match(SIM.whyNot(s, 'tower', SPOT), /hanya bisa di Tanah atau Perairan/);
  assert.equal(SIM.whyNot(s, 'carpenter', SPOT), null);
  for (const c of s.cities) { c.override = { houses: 80, buildings: 40 }; for (let k = 0; k < 80; k++) SIM.growHouse(s, c); }
  assert.ok([...s.houseAt.keys()].every((i) => s.terrain[i] === 0));
  const cash = s.cash;
  assert.ok(SIM.build(s, 'road', water));
  assert.equal(cash - s.cash, CFG.COST.bridge);
});

test('sawah mengantar pangan sehingga rumah naik ke level 3', () => {
  const [s, , west] = withTower();
  assert.ok(SIM.build(s, 'farm', SIM.idx(20, 16)));
  s.cash = 100000;
  for (const t of s.towerAt.values()) while (SIM.upgrade(s, t));
  run(s, 600);
  assert.ok(SIM.housesOf(s, west).some((h) => h.level === 3));
});

test('kas bertambah dari penduduk, hanya jalan yang berbiaya', () => {
  const [s, , west] = withTower();
  run(s, 20);
  const before = s.cash;
  const pop = SIM.population(s, west) + SIM.population(s, s.cities[1]);
  const roads = s.road.reduce((a, b) => a + b, 0);
  run(s, 1);
  assert.equal(s.day, 30);
  assert.equal(s.cash, before + s.lastMonth.tax - Math.round(roads * CFG.UPKEEP.road));
  assert.ok(Math.abs(s.lastMonth.tax - pop) <= 8);
});

test('kapasitas bangunan kota dibatasi', () => {
  const [s, , west] = withTower();
  west.override = { houses: 10, buildings: 1 };
  assert.match(SIM.whyNot(s, 'tower', SIM.idx(20, 16)), /penuh/);
});

test('membongkar jalan tidak meninggalkan rumah terkunci', () => {
  const [s, t] = withTower();
  run(s, 10.2);
  SIM.build(s, 'erase', SIM.idx(21, 15));
  SIM.update(s, 0.001);
  assert.equal([...s.houseAt.values()].filter((h) => h.claim.water).length, t.cars.filter((c) => c.house).length);
});

test('empat barang: rumah naik sampai level 5 dan kota sampai level 4', () => {
  const s = flat();
  s.cash = 100000;
  const west = s.cities[0];
  for (let x = 26; x <= 36; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  ['tower', 'farm', 'weaver', 'carpenter'].forEach((type, k) => {
    assert.ok(SIM.build(s, type, SIM.idx(19 + k, 16)));
    const t = s.towerAt.get(SIM.idx(19 + k, 16));
    while (t.level < 3) SIM.upgrade(s, t);
  });
  run(s, 1500);
  assert.ok(west.level >= 3);
  assert.ok(SIM.housesOf(s, west).some((h) => h.level === 5));
});

test('hanya satu kota yang bisa menjadi Kota Kapital', () => {
  const s = flat();
  for (const c of s.cities) {
    c.level = 6;
    c.override = { houses: 503, buildings: 40 };
    // rumah ditaruh langsung: tes ini hanya memeriksa aturan level
    for (let k = 0; k < 287; k++) {
      const i = SIM.idx((c.id ? 50 : 0) + (k % 40), Math.floor(k / 40));
      s.houseAt.set(i, { i, city: c.id, level: 7, water: 70, food: 0, cloth: 0, wood: 0, dry: 0, claim: {}, gone: false });
    }
  }
  SIM.newDay(s);
  assert.deepEqual(s.cities.map((c) => c.level).sort(), [6, 7]);
});

test('jangkauan mobil 5 + level, melebar saat naik level', () => {
  const s = flat();
  s.cash = 100000;
  for (let x = 26; x <= 40; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  SIM.build(s, 'tower', SPOT);
  const t = s.towerAt.get(SPOT);
  const farthest = () => { SIM.refreshTower(s, t); return Math.max(...t.tree.d); };
  assert.equal(farthest(), 6);
  SIM.upgrade(s, t);
  assert.equal(farthest(), 7);
});

test('enam barang: rumah naik sampai level 7', () => {
  const s = flat();
  s.cash = 1e6;
  const spots = [[19, 14], [20, 14], [21, 14], [19, 16], [20, 16], [21, 16]];
  crowd(s, 48);
  PRODUCERS.forEach((type, k) => {
    const i = SIM.idx(...spots[k]);
    onTerrain(s, i, type);
    assert.ok(SIM.build(s, type, i));
    while (SIM.upgrade(s, s.towerAt.get(i)));
  });
  run(s, 600);
  assert.ok(SIM.housesOf(s, s.cities[0]).some((h) => h.level === 7 && !h.extra));
});

test('mobil membawa 4 + level; konsumsi = kapasitas/100 tiap 7 hari', () => {
  const [s, t] = withTower();
  run(s, 10);
  assert.ok(t.cars.every((c) => !c.house || c.load <= SIM.carLoad(t)));
  assert.deepEqual([1, 3, 7].map((level) => SIM.carLoad({ level })), [5, 7, 11]);
  const h = [...s.houseAt.values()][0];
  s.towerAt.clear();
  Object.assign(h, { level: 3, water: 20, food: 10, cloth: 5 });
  run(s, 7);
  assert.deepEqual([h.water, h.food, h.cloth], [19.7, 9.8, 4.9]);
});

test('kapasitas rumah naik 1,75 kali dan pekerja mengikuti kuadrat harga', () => {
  assert.deepEqual(CFG.CITY_LEVELS.map((l) => l.houses), [10, 18, 31, 54, 94, 164, 287, 503]);
  assert.deepEqual(CFG.CITY_LEVELS.slice(1).map((l) => l.need.houses), [10, 18, 31, 54, 94, 164, 287]);
  const workers = PRODUCERS.map((type) => SIM.spec({ type, level: 2 }).pop);
  assert.deepEqual(workers, [3, 6, 11, 17, 24, 33]);
});

test('kapasitas kelipatan 10, syarat naik level kelipatan 9', () => {
  assert.deepEqual(CFG.HOUSE.slice(1).map((h) => h.water), [10, 20, 30, 40, 50, 60, 70]);
  assert.deepEqual(SIM.needs({ level: 1 }), [['water', 9]]);
  assert.deepEqual(SIM.needs({ level: 3 }), [['water', 27], ['food', 18], ['cloth', 9]]);
});

// Menara Air di kiri, lalu jalan lurus ke Kargo dan Pasar; rumah ditaruh di dekat Pasar saja
const logistics = () => {
  const s = flat();
  s.cash = 1e6;
  s.terrain.fill(0);
  for (let x = 26; x <= 44; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  const at = { tower: SIM.idx(28, 14), cargo: SIM.idx(32, 14), market: SIM.idx(36, 14) };
  for (const [type, i] of Object.entries(at)) assert.ok(SIM.build(s, type, i));
  for (let x = 37; x <= 40; x++) s.houseAt.set(SIM.idx(x, 14), { i: SIM.idx(x, 14), city: 0, level: 1, water: 0, food: 0, cloth: 0, wood: 0, phone: 0, auto: 0, dry: 0, claim: {}, gone: false });
  s.houseVersion++;
  SIM.staff(s);
  return [s, at, (k) => s.towerAt.get(at[k])];
};

test('kargo membawa air ke pasar, pasar mengantarnya ke rumah yang jauh', () => {
  const [s, at, get] = logistics();
  const cargo = get('cargo');
  assert.equal(SIM.setOrder(s, cargo, 'from', at.tower), null);
  assert.equal(SIM.setOrder(s, cargo, 'to', at.market), null);
  assert.equal(cargo.routes[0].res, 'water');
  assert.equal(SIM.cargoState(s, cargo), null);
  run(s, 90);
  assert.ok([...s.houseAt.values()].some((h) => h.level === 2 || h.water > 0));
});

test('kargo: tujuan tidak boleh kargo, dan jarak tempuhnya 5 x level', () => {
  const [s, at, get] = logistics();
  const cargo = get('cargo');
  assert.match(SIM.setOrder(s, cargo, 'to', at.cargo), /gedung lain/);
  SIM.setOrder(s, cargo, 'from', at.tower);
  SIM.setOrder(s, cargo, 'to', at.market);
  SIM.build(s, 'erase', at.market);
  assert.ok(SIM.build(s, 'market', SIM.idx(43, 14)));
  SIM.setOrder(s, cargo, 'to', SIM.idx(43, 14));
  assert.match(SIM.cargoState(s, cargo), /tujuan di luar/);
  SIM.upgrade(s, cargo); SIM.upgrade(s, cargo);
  assert.equal(SIM.range(cargo), 15);
  assert.equal(SIM.cargoState(s, cargo), null);
});

test('pasar: kapasitas 10, satu mobil, jangkauan selalu 5', () => {
  const [s, , get] = logistics();
  const market = get('market');
  assert.deepEqual([SIM.spec(market).cap, market.cars.length, SIM.range(market)], [10, 1, 5]);
  SIM.upgrade(s, market);
  assert.equal(SIM.range(market), 5);
});

test('kargo memindahkan air antar Menara Air, tidak ke gedung barang lain', () => {
  const [s, at, get] = logistics();
  const cargo = get('cargo'), other = SIM.idx(36, 16), farm = SIM.idx(32, 16);
  assert.ok(SIM.build(s, 'tower', other));
  assert.ok(SIM.build(s, 'farm', farm));
  SIM.setOrder(s, cargo, 'from', at.tower);
  assert.match(SIM.setOrder(s, cargo, 'to', farm), /barang yang sama/);
  assert.equal(SIM.setOrder(s, cargo, 'to', other), null);
  Object.assign(get('tower'), { stock: 3 });
  s.towerAt.get(other).cars.length = 0; // supaya kiriman tidak langsung dipakai menara tujuan
  SIM.update(s, 0.01);
  assert.equal(cargo.cars[0].load, 3); // tidak menunggu sampai muatan penuh
  run(s, 10);
  assert.ok(s.towerAt.get(other).stock >= 3);
});

test('tiap level Kargo menambah satu rute, masing-masing dengan mobilnya', () => {
  const [s, at, get] = logistics();
  const cargo = get('cargo'), farm = SIM.idx(32, 16);
  assert.ok(SIM.build(s, 'farm', farm));
  assert.equal(cargo.routes.length, 1);
  crowd(s, 4);
  SIM.upgrade(s, cargo);
  assert.equal(cargo.routes.length, 2);
  SIM.setOrder(s, cargo, 'from', at.tower, 0);
  SIM.setOrder(s, cargo, 'to', at.market, 0);
  SIM.setOrder(s, cargo, 'from', farm, 1);
  SIM.setOrder(s, cargo, 'to', at.market, 1);
  get('tower').stock = 20;
  s.towerAt.get(farm).stock = 20;
  s.towerAt.get(farm).cars.length = 0;
  SIM.update(s, 0.01);
  assert.deepEqual(cargo.cars.map((c) => c.res), ['water', 'food']);
});

test('kapasitas gedung kota = 5 x level + level', () => {
  assert.deepEqual(CFG.CITY_LEVELS.map((l) => l.buildings), [6, 12, 18, 24, 30, 36, 42, 48]);
});

// mobil buatan yang menempuh ruas lurus di baris 15
const lane = (xs) => xs.map((x) => SIM.idx(x, 15));
const trafficState = (cars) => {
  const s = flat();
  const home = SIM.idx(0, 0);
  const tower = { i: home, type: 'tower', level: 1, stock: 0, cars: [], routes: [], key: '', tree: null, reach: [], idle: 'uji' };
  s.towerAt.set(home, tower);
  SIM.refreshTower(s, tower); // menghitung rute menarik semua mobil, jadi mobil buatan dipasang sesudahnya
  tower.cars = cars;
  return s;
};
// pos sengaja pecahan supaya terlihat apakah mobil benar-benar bergerak
const car = (path, pos) => ({ path, pos, wait: 0, push: 0, back: false, house: null, res: 'water', load: 0 });
const drive = (s, days, speed = CFG.CAR_SPEED) => {
  const normal = CFG.CAR_SPEED;
  CFG.CAR_SPEED = speed;
  SIM.update(s, days);
  CFG.CAR_SPEED = normal;
};

test('mobil sejalur antre dan tidak saling menumpuk', () => {
  const path = lane([20, 21, 22, 23, 24, 25, 26]);
  const slow = car(path, 2), fast = car(path, 1.2);
  const s = trafficState([slow, fast]);
  // hanya mobil depan yang dibuat diam
  Object.defineProperty(slow, 'pos', { get: () => 2, set: () => {} });
  drive(s, 0.5);
  assert.equal(fast.pos, 2 - CFG.CAR_GAP);

  const front = car(path, 0), back = car(path, 0);
  const s2 = trafficState([front, back]);
  drive(s2, 0.25);
  assert.ok(front.pos > 0 && front.pos - back.pos >= CFG.CAR_GAP - 1e-9);
});

test('lajur berlawanan tidak saling menghalangi', () => {
  const path = lane([20, 21, 22, 23]);
  const going = car(path, 1), coming = { ...car(path, 2), back: true };
  drive(trafficState([going, coming]), 0.5);
  assert.equal(going.pos, 3);
});

test('mobil yang terkunci macet akhirnya lewat juga', () => {
  const path = lane([20, 21, 22, 23, 24]);
  const blocker = car(path, 2), stuck = car(path, 1.35);
  const s = trafficState([blocker, stuck]);
  Object.defineProperty(blocker, 'pos', { get: () => 2, set: () => {} });
  Object.defineProperty(blocker, 'back', { get: () => false, set: () => {} });
  for (let k = 0; k < CFG.JAM_LIMIT - 1; k++) drive(s, 1);
  assert.ok(Math.abs(stuck.pos - 1.35) < 1e-9, 'masih antre');
  for (let k = 0; k < 4; k++) drive(s, 1);
  assert.ok(stuck.pos > 2 || stuck.back || !stuck.path);
});

test('produksi di terain cocok = 1 + 1,5 x level, di Tanah = level', () => {
  const [s, t] = withTower();
  assert.equal(SIM.rate(s, t), 1);
  onTerrain(s, t.i, 'tower');
  assert.equal(SIM.rate(s, t), 2.5);
  t.cars.length = 0; // tanpa mobil, seluruh produksi tertinggal di stok
  run(s, 2);
  assert.equal(t.stock, 5);
});
