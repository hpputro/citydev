const test = require('node:test');
const assert = require('node:assert');
const CFG = require('../js/config.js');
const SIM = require('../js/sim.js');

const run = (s, days) => { for (let k = 0; k < days * 20; k++) SIM.update(s, 0.05); };
const SPOT = SIM.idx(19, 16);
const withTower = () => {
  const s = SIM.createState();
  run(s, 9);
  assert.ok(SIM.build(s, 'tower', SPOT));
  return [s, s.towerAt.get(SPOT), s.cities[0]];
};

test('tanpa air, desa mencapai 10 rumah lalu naik level', () => {
  const s = SIM.createState();
  run(s, 33);
  for (const c of s.cities) {
    assert.equal(c.level, 1);
    assert.ok(SIM.housesOf(s, c).every((h) => h.level === 1));
  }
});

test('rumah tidak melebihi kapasitas kota', () => {
  const s = SIM.createState();
  for (let k = 0; k < 50; k++) SIM.growHouse(s, s.cities[0]);
  assert.equal(SIM.housesOf(s, s.cities[0]).length, 10);
});

test('menara harus di tepi jalan, dan tanpa pemilik tidak bekerja', () => {
  const s = SIM.createState();
  assert.equal(SIM.build(s, 'tower', SIM.idx(0, 0)), false);
  assert.ok(SIM.build(s, 'tower', SPOT));
  run(s, 1);
  const t = s.towerAt.get(SPOT);
  assert.equal(t.idle, 'belum ada pemilik');
  assert.equal(t.stock, 0);
});

test('menara mengisi 1 air per detik, mobil mengantar 10, rumah naik ke level 2', () => {
  const [s, t, west] = withTower();
  assert.equal(t.owner, west);
  run(s, 9);
  assert.equal(t.stock, 9);
  run(s, 40);
  assert.ok(SIM.housesOf(s, west).some((h) => h.level === 2));
  assert.ok(SIM.housesOf(s, s.cities[1]).every((h) => h.level === 1));
});

test('kota mencapai level 3 dengan menara yang cukup', () => {
  const [s, , west] = withTower();
  for (let x = 26; x <= 30; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  run(s, 200);
  assert.equal(west.level, 2);
});

test('harga 200/300, naik level berlipat 2 sampai level 5', () => {
  const [s, t] = withTower();
  assert.equal(CFG.START_CASH - s.cash, 200);
  s.cash = 100000;
  const paid = [];
  for (let cash = s.cash; SIM.upgrade(s, t); cash = s.cash) paid.push(cash - s.cash);
  assert.deepEqual(paid, [400, 800, 1600, 3200]);
  assert.deepEqual(SIM.spec(t), { pop: 10, cars: 5, cap: 200, rate: 5 });
  assert.equal(t.cars.length, 5);
});

test('sawah mengantar pangan sehingga rumah naik ke level 3', () => {
  const [s, , west] = withTower();
  assert.ok(SIM.build(s, 'farm', SIM.idx(20, 16)));
  run(s, 140);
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
  const s = SIM.createState();
  s.cash = 100000;
  const west = s.cities[0];
  for (let x = 26; x <= 36; x++) SIM.build(s, 'road', SIM.idx(x, 15));
  ['tower', 'farm', 'weaver', 'carpenter'].forEach((type, k) => {
    assert.ok(SIM.build(s, type, SIM.idx(19 + k, 16)));
    const t = s.towerAt.get(SIM.idx(19 + k, 16));
    while (t.level < 3) SIM.upgrade(s, t);
  });
  run(s, 700);
  assert.ok(west.level >= 3);
  assert.ok(SIM.housesOf(s, west).some((h) => h.level === 5));
});

test('hanya satu kota yang bisa menjadi Kota Kapital', () => {
  const s = SIM.createState();
  for (const c of s.cities) {
    c.level = 6;
    c.override = { houses: 80, buildings: 40 };
    // rumah ditaruh langsung: tes ini hanya memeriksa aturan level
    for (let k = 0; k < 70; k++) {
      const i = SIM.idx((c.id ? 50 : 0) + (k % 40), Math.floor(k / 40));
      s.houseAt.set(i, { i, city: c.id, level: 7, water: 70, food: 0, cloth: 0, wood: 0, dry: 0, claim: {}, gone: false });
    }
  }
  SIM.newDay(s);
  assert.deepEqual(s.cities.map((c) => c.level).sort(), [6, 7]);
});

test('jangkauan mobil 5 + level, melebar saat naik level', () => {
  const s = SIM.createState();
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
  const s = SIM.createState();
  s.cash = 1e6;
  const spots = [[19, 14], [20, 14], [21, 14], [19, 16], [20, 16], [21, 16]];
  Object.keys(CFG.BUILDINGS).forEach((type, k) => {
    const i = SIM.idx(...spots[k]);
    assert.ok(SIM.build(s, type, i));
    while (SIM.upgrade(s, s.towerAt.get(i)));
  });
  run(s, 600);
  assert.ok(SIM.housesOf(s, s.cities[0]).some((h) => h.level === 7));
});
