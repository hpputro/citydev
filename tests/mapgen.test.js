const test = require('node:test');
const assert = require('node:assert');
const CFG = require('../js/config.js');
const SIM = require('../js/sim.js');

const SEEDS = Array.from({ length: 300 }, (_, k) => k + 1);
const region = (i) => (i % CFG.W < CFG.W / 2 ? 0 : 1) + (i / CFG.W < CFG.H / 2 ? 0 : 2);
const names = (s, r) => [...new Set([...s.terrain].filter((t, i) => t && region(i) === r))].map((t) => CFG.TERRAIN[t].id);

test('tiap wilayah: air, sawah, dan dua terain lain; tiap terain lain ada di dua wilayah', () => {
  for (const seed of SEEDS) {
    const s = SIM.createState(seed), count = {};
    for (let r = 0; r < 4; r++) {
      const found = names(s, r);
      assert.equal(found.length, 4, `peta ${seed} wilayah ${r}: ${found}`);
      assert.ok(found.includes('water') && found.includes('paddy'), `peta ${seed}`);
      for (const id of found) count[id] = (count[id] || 0) + 1;
    }
    for (const id of ['plantation', 'forest', 'mountain', 'basin']) assert.equal(count[id], 2, `peta ${seed} ${id}`);
  }
});

test('pusat kota di Tanah, punya jalan di dekatnya, dan bisa tumbuh', () => {
  for (const seed of SEEDS) {
    const s = SIM.createState(seed);
    s.cities.forEach((c, id) => {
      assert.equal(region(c.center), id);
      assert.equal(s.terrain[c.center], 0);
      assert.equal(s.road[c.center], 0);
      for (let k = 0; k < 10; k++) assert.ok(SIM.growHouse(s, c), `peta ${seed} kota ${id} rumah ${k}`);
    });
  }
});

test('nomor yang sama menghasilkan peta yang sama', () => {
  const [a, b, c] = [SIM.createState(7), SIM.createState(7), SIM.createState(8)];
  assert.deepEqual(a.terrain, b.terrain);
  assert.deepEqual(a.road, b.road);
  assert.notDeepEqual(a.terrain, c.terrain);
});
