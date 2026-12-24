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
  assert.equal(t.water, 0);
});

test('menara mengisi 1 air per detik, mobil mengantar 10, rumah naik ke level 2', () => {
  const [s, t, west] = withTower();
  assert.equal(t.owner, west);
  run(s, 9);
  assert.equal(t.water, 9);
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

test('menara naik sampai level 5, biaya berlipat 2', () => {
  const [s, t] = withTower();
  s.cash = 100000;
  const paid = [];
  for (let cash = s.cash; SIM.upgradeTower(s, t); cash = s.cash) paid.push(cash - s.cash);
  assert.deepEqual(paid, [1000, 2000, 4000, 8000]);
  assert.equal(t.level, 5);
  assert.equal(t.cars.length, 5);
  assert.deepEqual(SIM.towerSpec(5), { pop: 10, cars: 5, cap: 200, rate: 5, upkeep: 100 });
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
  assert.equal([...s.houseAt.values()].filter((h) => h.claimed).length, t.cars.filter((c) => c.house).length);
});
