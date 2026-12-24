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

  const round = (v) => Math.round(v * 10) / 10; // cegah 9,999999
  const isFree = (s, i) => !s.road[i] && !s.towerAt.has(i) && !s.houseAt.has(i) && !s.cities.some((c) => c.center === i);
  const nextToRoad = (s, i) => neighbors(i).some((n) => s.road[n]);

  const terrainIndex = (id) => CFG.TERRAIN.findIndex((t) => t.id === id);
  function paint(s, kind, cx, cy, rx, ry) {
    for (let y = Math.max(0, cy - ry); y <= Math.min(H - 1, cy + ry); y++)
      for (let x = Math.max(0, cx - rx); x <= Math.min(W - 1, cx + rx); x++)
        if (((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1) s.terrain[idx(x, y)] = terrainIndex(kind);
  }
  const terrainAt = (s, i) => CFG.TERRAIN[s.terrain[i]];
  const roadCost = (s, i) => (terrainAt(s, i).id === 'water' ? CFG.COST.bridge : CFG.COST.road);
  const maxLevel = (s, t) => (terrainAt(s, t.i).id === CFG.BUILDINGS[t.type].terrain ? CFG.BUILDING_MAX.terrain : CFG.BUILDING_MAX.land);

  function createState() {
    const s = {
      road: new Uint8Array(N), terrain: new Uint8Array(N), houseAt: new Map(), towerAt: new Map(), cities: [],
      cash: CFG.START_CASH, day: 0, dirtyStaff: false, clock: 0, roadVersion: 1, houseVersion: 1, changed: 1,
    };
    [['Barat', '#f97316', 22], ['Timur', '#a855f7', 73]].forEach(([name, color, x], id) => {
      const y = 14, center = idx(x, y);
      s.cities.push({ id, name, color, center, level: 0 });
      const out = id === 0 ? 1 : -1; // Timur adalah cermin Barat
      for (const [kind, dx, dy, rx, ry] of [...CFG.PATCHES, ...CFG.CITY_PATCHES[id]]) paint(s, kind, x + out * dx, y + dy, rx, ry);
      for (let k = -3; k <= 3; k++) { s.road[idx(x + k, y + 1)] = 1; s.road[idx(x + 1, y + k)] = 1; }
      s.road[center] = 0;
    });
    return s;
  }

  /** Alasan sebuah petak tidak bisa dibangun, atau null kalau bisa. */
  function whyNot(s, tool, i) {
    if (tool === 'erase') return s.road[i] || s.towerAt.has(i) || s.houseAt.has(i) ? null : 'Tidak ada yang bisa dibongkar';
    if (!isFree(s, i)) return 'Petak sudah terisi';
    if (s.cash < (tool === 'road' ? roadCost(s, i) : CFG.COST[tool])) return 'Kas tidak cukup';
    const def = CFG.BUILDINGS[tool];
    if (def) {
      const terrain = terrainAt(s, i);
      if (terrain.id !== 'land' && terrain.id !== def.terrain)
        return `${def.name} hanya bisa di Tanah atau ${CFG.TERRAIN[terrainIndex(def.terrain)].name}`;
      if (!nextToRoad(s, i)) return `${def.name} harus di tepi jalan`;
      const c = ownerOf(s, i);
      if (c && buildingsOf(s, c) >= capacity(c).buildings) return `Kapasitas bangunan Kota ${c.name} penuh`;
    }
    return null;
  }

  function build(s, tool, i) {
    if (whyNot(s, tool, i)) return false;
    if (tool === 'road') {
      s.road[i] = 1; s.cash -= roadCost(s, i); s.roadVersion++;
    } else if (CFG.BUILDINGS[tool]) {
      s.towerAt.set(i, { i, type: tool, level: 1, stock: 0, cars: [newCar()], tree: null, key: '', owner: null, idle: null });
      s.cash -= CFG.COST[tool];
    } else if (tool === 'erase') {
      if (s.road[i]) { s.road[i] = 0; s.roadVersion++; }
      else if (s.towerAt.has(i)) { for (const c of s.towerAt.get(i).cars) release(c); s.towerAt.delete(i); }
      else removeHouse(s, i);
    }
    staff(s);
    s.changed++;
    return true;
  }

  const newCar = () => ({ path: null, pos: 0, back: false, house: null, res: null });
  function release(car) {
    if (car.house) car.house.claim[car.res] = false;
    Object.assign(car, newCar());
  }

  const spec = (t) => ({
    pop: (CFG.COST[t.type] / CFG.POP_PER_COST) * t.level,
    ...Object.fromEntries(Object.entries(CFG.BUILDINGS[t.type].base).map(([k, v]) => [k, v * t.level])),
  });
  // dua kali biaya level sebelumnya, dimulai dari harga bangun
  const upgradeCost = (t) => CFG.COST[t.type] * 2 ** t.level;
  function upgrade(s, t) {
    if (t.level >= maxLevel(s, t) || s.cash < upgradeCost(t)) return false;
    s.cash -= upgradeCost(t);
    t.level++;
    while (t.cars.length < spec(t).cars) t.cars.push(newCar());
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
      const c = ownerOf(s, t.i), need = spec(t).pop;
      t.owner = c;
      if (!c) t.idle = 'belum ada pemilik';
      else if (++used[c.id].n > capacity(c).buildings) t.idle = 'kapasitas bangunan kota penuh';
      else if (used[c.id].pop + need > pops[c.id]) t.idle = 'kekurangan penduduk';
      else { t.idle = null; used[c.id].pop += need; }
    }
    s.cities.forEach((c) => { c.working = used[c.id].pop; });
  }

  const range = (t) => CFG.RANGE_BASE + t.level;
  const carLoad = (t) => CFG.CAR_LOAD_BASE + t.level;

  /** Rute dan daftar rumah dalam jangkauan; dihitung ulang hanya saat jalan atau rumah berubah. */
  function refreshTower(s, t) {
    const key = `${s.roadVersion}:${t.level}:${s.houseVersion}`;
    if (t.key === key) return;
    const [road, level] = t.key.split(':').map(Number);
    t.key = key;
    if (road !== s.roadVersion || level !== t.level) t.tree = bfs(s, neighbors(t.i), range(t));
    // mobil hanya ditarik kalau jalannya berubah; naik level tidak membatalkan antaran
    if (road !== s.roadVersion) for (const car of t.cars) release(car);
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
    if (t.idle) return;
    const res = CFG.BUILDINGS[t.type].res;
    let best = null;
    for (const r of t.reach) {
      const h = r.house;
      if (h.gone || h.claim[res] || h[res] >= CFG.HOUSE[h.level][res]) continue;
      if (!best || h[res] < best.house[res]) best = r;
    }
    if (!best) return;
    // muatan hanya sebanyak kekurangan rumah, supaya tidak ada yang terbuang
    const load = Math.min(carLoad(t), round(CFG.HOUSE[best.house.level][res] - best.house[res]));
    if (t.stock < load) return;
    best.house.claim[res] = true;
    t.stock = round(t.stock - load);
    Object.assign(car, { house: best.house, res, load, path: pathTo(t.tree, best.stop), pos: 0, back: false });
  }

  /** Barang dan jumlah yang harus dimiliki rumah untuk naik level. */
  const needs = (h) => Object.keys(CFG.RES).filter((r) => CFG.HOUSE[h.level][r])
    .map((r) => [r, round(CFG.HOUSE[h.level][r] * CFG.UPGRADE_RATIO)]);

  // naik level diperiksa saat barang tiba, sebelum sempat terpakai lagi
  function deliver(h, res, load) {
    h[res] = Math.min(CFG.HOUSE[h.level][res], round(h[res] + load));
    if (res === 'water') h.dry = 0;
    h.claim[res] = false;
    if (h.level < CFG.HOUSE.length - 1 && needs(h).every(([r, amount]) => h[r] >= amount)) h.level++;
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
            if (h && !h.gone) deliver(h, car.res, car.load);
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
      if (!isFree(s, n) || s.terrain[n] !== 0) continue; // rumah hanya di Tanah
      const score = dist(n, c.center) + tree.d[r] * 0.1;
      if (score < bestScore) { best = n; bestScore = score; }
    }
    if (best < 0) return false;
    s.houseAt.set(best, { i: best, city: c.id, level: 1, water: 0, food: 0, cloth: 0, wood: 0, phone: 0, auto: 0, dry: 0, claim: {}, gone: false });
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
    const mine = housesOf(s, c);
    while (c.level < CFG.CITY_LEVELS.length - 1) {
      const capital = CFG.CITY_LEVELS.length - 1;
      if (c.level + 1 === capital && s.cities.some((o) => o.level === capital)) break;
      const { need } = CFG.CITY_LEVELS[c.level + 1];
      if (mine.length < need.houses || mine.filter((h) => h.level >= need.level).length < need.count) break;
      c.level++;
    }
  }

  function monthly(s) {
    let pop = 0;
    for (const h of s.houseAt.values()) pop += CFG.HOUSE[h.level].pop;
    const roads = s.road.reduce((a, b) => a + b, 0);
    s.lastMonth = { tax: pop * CFG.TAX_PER_POP, roads: Math.round(roads * CFG.UPKEEP.road) };
    s.cash += s.lastMonth.tax - s.lastMonth.roads;
  }

  function newDay(s) {
    s.day++;
    for (const h of [...s.houseAt.values()]) {
      if (s.day % CFG.USE_EVERY === 0) {
        for (const res in CFG.RES) h[res] = Math.max(0, round(h[res] - CFG.HOUSE[h.level][res] / CFG.USE_DIVISOR));
      }
      h.dry = h.water > 0 ? 0 : h.dry + 1;
      if (h.dry >= CFG.LEAVE_AFTER) removeHouse(s, h.i);
    }
    if (s.day % CFG.GROW_EVERY === 0) for (const c of s.cities) growHouse(s, c);
    for (const c of s.cities) updateCityLevel(s, c);
    staff(s);
    for (const t of s.towerAt.values()) {
      const { cap, rate } = spec(t);
      if (!t.idle) t.stock = Math.min(cap, t.stock + rate);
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

  const api = { idx, xy, neighbors, needs, terrainAt, terrainIndex, roadCost, maxLevel, createState, build, whyNot, upgrade, upgradeCost, spec, range, carLoad, capacity, population, buildingsOf, staff, update, newDay, growHouse, ownerOf, housesOf, refreshTower };
  if (typeof module !== 'undefined') module.exports = api; else root.SIM = api;
})(this);
