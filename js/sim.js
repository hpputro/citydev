// Simulasi murni (tanpa DOM), supaya bisa diuji dengan Node.
(function (root) {
  const CFG = typeof module !== 'undefined' ? require('./config.js') : root.CFG_REF;
  const { W, H } = CFG;
  const N = W * H;
  const idx = (x, y) => y * W + x;
  const xy = (i) => [i % W, (i / W) | 0];

  function neighbors(i) {
    const [x, y] = xy(i), out = [];
    if (y > 0) out.push(i - W);
    if (x < W - 1) out.push(i + 1);
    if (y < H - 1) out.push(i + W);
    if (x > 0) out.push(i - 1);
    return out;
  }
  const dist = (a, b) => Math.hypot(a % W - b % W, ((a / W) | 0) - ((b / W) | 0));

  /** Jarak jalan dari beberapa petak awal ke seluruh petak jalan. */
  function bfs(s, starts, max = Infinity) {
    const d = new Int32Array(N).fill(-1), parent = new Int32Array(N).fill(-1), order = [];
    for (const i of starts) if (s.road[i] && d[i] < 0) { d[i] = 0; order.push(i); }
    for (let h = 0; h < order.length; h++) {
      const i = order[h];
      if (d[i] >= max) continue;
      for (const n of neighbors(i)) if (s.road[n] && d[n] < 0) { d[n] = d[i] + 1; parent[n] = i; order.push(n); }
    }
    return { d, parent, order };
  }

  const isFree = (s, i) => !s.road[i] && !s.towerAt.has(i) && !s.houseAt.has(i) && !s.cities.some((c) => c.center === i);
  const nextToRoad = (s, i) => neighbors(i).some((n) => s.road[n]);

  function createState() {
    const s = {
      road: new Uint8Array(N), houseAt: new Map(), towerAt: new Map(), cities: [],
      cash: CFG.START_CASH, day: 0, dirtyStaff: false, clock: 0, roadVersion: 1, houseVersion: 1, changed: 1,
    };
    [['Barat', '#f97316', 22], ['Timur', '#a855f7', 73]].forEach(([name, color, x], id) => {
      const y = 14, center = idx(x, y);
      s.cities.push({ id, name, color, center, level: 0 });
      for (let k = -3; k <= 3; k++) { s.road[idx(x + k, y + 1)] = 1; s.road[idx(x + 1, y + k)] = 1; }
      s.road[center] = 0;
    });
    return s;
  }

  /** Alasan sebuah petak tidak bisa dibangun, atau null kalau bisa. */
  function whyNot(s, tool, i) {
    if (tool === 'erase') return s.road[i] || s.towerAt.has(i) || s.houseAt.has(i) ? null : 'Tidak ada yang bisa dibongkar';
    if (!isFree(s, i)) return 'Petak sudah terisi';
    if (s.cash < CFG.COST[tool]) return 'Kas tidak cukup';
    if (tool === 'tower') {
      if (!nextToRoad(s, i)) return 'Menara Air harus di tepi jalan';
      const c = ownerOf(s, i);
      if (c && buildingsOf(s, c) >= capacity(c).buildings) return `Kapasitas bangunan Kota ${c.name} penuh`;
    }
    return null;
  }

  function build(s, tool, i) {
    if (whyNot(s, tool, i)) return false;
    if (tool === 'road') {
      s.road[i] = 1; s.cash -= CFG.COST.road; s.roadVersion++;
    } else if (tool === 'tower') {
      s.towerAt.set(i, { i, level: 1, water: 0, cars: [newCar()], tree: null, key: '', owner: null, idle: null });
      s.cash -= CFG.COST.tower;
    } else if (tool === 'erase') {
      if (s.road[i]) { s.road[i] = 0; s.roadVersion++; }
      else if (s.towerAt.has(i)) { for (const c of s.towerAt.get(i).cars) release(c); s.towerAt.delete(i); }
      else removeHouse(s, i);
    }
    staff(s);
    s.changed++;
    return true;
  }

  const newCar = () => ({ path: null, pos: 0, back: false, house: null });
  function release(car) {
    if (car.house) car.house.claimed = false;
    Object.assign(car, newCar());
  }

  const towerSpec = (level) => Object.fromEntries(Object.entries(CFG.TOWER).map(([k, v]) => [k, v * level]));
  // 500 (bangun), lalu 1.000, 2.000, 4.000, 8.000
  const upgradeCost = (t) => CFG.COST.tower * CFG.UPGRADE_FACTOR ** t.level;
  function upgradeTower(s, t) {
    if (t.level >= CFG.TOWER_MAX || s.cash < upgradeCost(t)) return false;
    s.cash -= upgradeCost(t);
    t.level++;
    while (t.cars.length < towerSpec(t.level).cars) t.cars.push(newCar());
    staff(s);
    s.changed++;
    return true;
  }

  function removeHouse(s, i) {
    s.houseAt.get(i).gone = true;
    s.houseAt.delete(i);
    s.houseVersion++;
  }

  const capacity = (c) => c.override || CFG.CITY_LEVELS[c.level];
  const population = (s, c) => housesOf(s, c).reduce((a, h) => a + CFG.HOUSE[h.level].pop, 0);
  const buildingsOf = (s, c) => [...s.towerAt.values()].filter((t) => t.owner === c).length;

  /** Tentukan pemilik tiap menara, lalu bagikan tenaga kerja menurut urutan dibangun. */
  function staff(s) {
    const used = s.cities.map(() => ({ pop: 0, n: 0 }));
    const pops = s.cities.map((c) => population(s, c));
    for (const t of s.towerAt.values()) {
      const c = ownerOf(s, t.i), need = towerSpec(t.level).pop;
      t.owner = c;
      if (!c) t.idle = 'belum ada pemilik';
      else if (++used[c.id].n > capacity(c).buildings) t.idle = 'kapasitas bangunan kota penuh';
      else if (used[c.id].pop + need > pops[c.id]) t.idle = 'kekurangan penduduk';
      else { t.idle = null; used[c.id].pop += need; }
    }
    s.cities.forEach((c) => { c.working = used[c.id].pop; });
  }

  /** Rute dan daftar rumah dalam jangkauan; dihitung ulang hanya saat jalan atau rumah berubah. */
  function refreshTower(s, t) {
    const key = `${s.roadVersion}:${s.houseVersion}`;
    if (t.key === key) return;
    const roadChanged = !t.key.startsWith(`${s.roadVersion}:`);
    t.key = key;
    if (roadChanged) {
      t.tree = bfs(s, neighbors(t.i), CFG.TOWER_RANGE);
      for (const car of t.cars) release(car);
    }
    t.reach = [];
    for (const h of s.houseAt.values()) {
      let stop = -1;
      for (const n of neighbors(h.i)) if (t.tree.d[n] >= 0 && (stop < 0 || t.tree.d[n] < t.tree.d[stop])) stop = n;
      if (stop >= 0) t.reach.push({ house: h, stop });
    }
  }

  function pathTo(tree, stop) {
    const p = [];
    for (let i = stop; i >= 0; i = tree.parent[i]) p.push(i);
    return p.reverse();
  }

  function dispatch(t, car) {
    if (t.idle || t.water < CFG.CAR_LOAD) return;
    let best = null;
    for (const r of t.reach) {
      const h = r.house;
      if (h.gone || h.claimed || h.water > CFG.HOUSE[h.level].water - CFG.CAR_LOAD) continue;
      if (!best || h.water < best.house.water) best = r;
    }
    if (!best) return;
    best.house.claimed = true;
    t.water -= CFG.CAR_LOAD;
    car.house = best.house; car.path = pathTo(t.tree, best.stop); car.pos = 0; car.back = false;
  }

  // naik level diperiksa saat air tiba, sebelum sempat terpakai lagi
  function deliver(h) {
    h.water = Math.min(CFG.HOUSE[h.level].water, h.water + CFG.CAR_LOAD);
    h.dry = 0; h.claimed = false;
    if (h.level === 1 && h.water >= CFG.UPGRADE_AT) h.level = 2;
  }

  function moveCars(s, days) {
    for (const t of s.towerAt.values()) {
      refreshTower(s, t);
      for (const car of t.cars) {
        if (!car.path) { dispatch(t, car); continue; }
        const end = car.path.length - 1;
        if (!car.back) {
          car.pos += CFG.CAR_SPEED * days;
          if (car.pos >= end) {
            const h = car.house;
            if (h && !h.gone) { deliver(h); }
            car.house = null; car.pos = end; car.back = true; s.changed++;
          }
        } else {
          car.pos -= CFG.CAR_SPEED * days;
          if (car.pos <= 0) release(car);
        }
      }
    }
  }

  const housesOf = (s, c) => [...s.houseAt.values()].filter((h) => h.city === c.id);

  /** Rumah baru: tepi jalan yang tersambung ke pusat kota, sedekat mungkin (menyebar radial). */
  function growHouse(s, c) {
    const mine = housesOf(s, c);
    if (mine.length >= capacity(c).houses) return false;
    const dry = mine.filter((h) => h.dry > CFG.DRY_GRACE).length;
    if (mine.length >= CFG.GROW_FREE && dry > mine.length * CFG.GROW_MAX_DRY) return false;
    const tree = bfs(s, neighbors(c.center));
    let best = -1, bestScore = Infinity;
    for (const r of tree.order) for (const n of neighbors(r)) {
      if (!isFree(s, n)) continue;
      const score = dist(n, c.center) + tree.d[r] * 0.1;
      if (score < bestScore) { best = n; bestScore = score; }
    }
    if (best < 0) return false;
    s.houseAt.set(best, { i: best, city: c.id, level: 1, water: 0, dry: 0, claimed: false, gone: false });
    s.houseVersion++;
    return true;
  }

  /** Bangunan ikut kota dengan rumah terdekat (bukan pusat kota). */
  function ownerOf(s, i) {
    let best = null, bd = CFG.OWNER_RADIUS;
    for (const h of s.houseAt.values()) { const d = dist(i, h.i); if (d <= bd) { bd = d; best = h; } }
    return best ? s.cities[best.city] : null;
  }

  function updateCityLevel(s, c) {
    const mine = housesOf(s, c), level2 = mine.filter((h) => h.level >= 2).length;
    while (c.level < CFG.CITY_LEVELS.length - 1) {
      const { need } = CFG.CITY_LEVELS[c.level + 1];
      if (mine.length < need.houses || level2 < need.level2) break;
      c.level++;
    }
  }

  function monthly(s) {
    let tax = 0, towers = 0;
    for (const h of s.houseAt.values()) tax += CFG.TAX[h.level];
    for (const t of s.towerAt.values()) towers += towerSpec(t.level).upkeep;
    const roads = s.road.reduce((a, b) => a + b, 0);
    s.cash += Math.round(tax - roads * CFG.UPKEEP.road - towers);
  }

  function newDay(s) {
    s.day++;
    for (const h of [...s.houseAt.values()]) {
      h.water = Math.max(0, h.water - CFG.HOUSE_USE);
      if (h.water < 1e-9) h.water = 0;
      h.dry = h.water > 0 ? 0 : h.dry + 1;
      if (h.dry >= CFG.LEAVE_AFTER) removeHouse(s, h.i);
    }
    if (s.day % CFG.GROW_EVERY === 0) for (const c of s.cities) growHouse(s, c);
    for (const c of s.cities) updateCityLevel(s, c);
    staff(s);
    for (const t of s.towerAt.values()) {
      const spec = towerSpec(t.level);
      if (!t.idle) t.water = Math.min(spec.cap, t.water + spec.rate);
    }
    if (s.day % CFG.MONTH === 0) monthly(s);
    s.changed++;
  }

  /** Majukan simulasi sebanyak `days` hari (boleh pecahan). */
  function update(s, days) {
    moveCars(s, days);
    s.clock += days;
    while (s.clock >= 1) { s.clock -= 1; newDay(s); }
  }

  const api = { idx, xy, neighbors, createState, build, whyNot, upgradeTower, upgradeCost, towerSpec, capacity, population, buildingsOf, staff, update, newDay, growHouse, ownerOf, housesOf, refreshTower };
  if (typeof module !== 'undefined') module.exports = api; else root.SIM = api;
})(this);
