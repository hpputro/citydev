const test = require('node:test');
const assert = require('node:assert');
const CFG = require('../js/config.js');
const SIM = require('../js/sim.js');

const run = (s, days) => { for (let k = 0; k < days * 20; k++) SIM.update(s, 0.05); };

test('rumah tumbuh di tepi jalan untuk kedua kota', () => {
  const s = SIM.createState();
  run(s, 30);
  for (const c of s.cities) assert.ok(SIM.housesOf(s, c).length >= 5);
  for (const h of s.houseAt.values()) assert.ok(SIM.neighbors(h.i).some((n) => s.road[n]));
});

test('menara harus di tepi jalan', () => {
  const s = SIM.createState();
  assert.equal(SIM.build(s, 'tower', SIM.idx(0, 0)), false);
  assert.equal(SIM.build(s, 'tower', SIM.idx(19, 16)), true);
});

test('mobil mengantar air sehingga rumah naik level', () => {
  const s = SIM.createState();
  SIM.build(s, 'tower', SIM.idx(19, 16));
  run(s, 60);
  const west = SIM.housesOf(s, s.cities[0]);
  assert.ok(west.some((h) => h.level >= 2));
  assert.ok(SIM.housesOf(s, s.cities[1]).every((h) => h.level === 1), 'kota tanpa menara tidak naik');
  assert.equal(SIM.ownerOf(s, SIM.idx(19, 16)).name, 'Barat');
});

test('tanpa air, pendatang berhenti dan penghuni pergi', () => {
  const s = SIM.createState();
  run(s, 200);
  for (const c of s.cities) assert.ok(SIM.housesOf(s, c).length <= CFG.GROW_FREE * 2);
});

test('mobil pertama menuju rumah dengan cadangan paling sedikit', () => {
  const s = SIM.createState();
  run(s, 30);
  SIM.build(s, 'tower', SIM.idx(19, 16));
  const t = s.towerAt.get(SIM.idx(19, 16));
  SIM.refreshTower(s, t);
  const lowest = Math.min(...t.reach.map((r) => r.house.water));
  SIM.update(s, 0.001);
  assert.equal(t.cars[0].house.water, lowest);
});

test('membongkar jalan tidak meninggalkan rumah terkunci', () => {
  const s = SIM.createState();
  run(s, 30);
  SIM.build(s, 'tower', SIM.idx(19, 16));
  run(s, 0.2);
  SIM.build(s, 'erase', SIM.idx(21, 15));
  SIM.update(s, 0.001);
  const busy = s.towerAt.get(SIM.idx(19, 16)).cars.filter((c) => c.house).length;
  assert.equal([...s.houseAt.values()].filter((h) => h.claimed).length, busy);
});
