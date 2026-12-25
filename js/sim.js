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
  const onTerrain = (s, t) => terrainAt(s, t.i).id === CFG.BUILDINGS[t.type].terrain;
  // gedung tanpa terain khusus (Pasar, Kargo) punya batasnya sendiri
  const maxLevel = (s, t) => (!CFG.BUILDINGS[t.type].terrain ? CFG.BUILDING_MAX.depot
    : onTerrain(s, t) ? CFG.BUILDING_MAX.terrain : CFG.BUILDING_MAX.land);
  const rate = (s, t) => (onTerrain(s, t) ? CFG.TERRAIN_RATE.base + CFG.TERRAIN_RATE.perLevel * t.level : spec(t).rate);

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
        return `${def.name} hanya bisa di Tanah${def.terrain ? ' atau ' + CFG.TERRAIN[terrainIndex(def.terrain)].name : ''}`;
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
      s.towerAt.set(i, { i, type: tool, level: 1, stock: 0, store: {}, incoming: {}, routes: [newRoute()], cars: [newCar()], tree: null, key: '', owner: null, idle: null });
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

  const newRoute = () => ({ from: null, to: null, res: null });
  const newCar = () => ({ path: null, pos: 0, wait: 0, push: 0, back: false, house: null, res: null, to: null, from: null, stage: 0 });
  function release(car) {
    if (car.house) car.house.claim[car.res] = false;
    if (car.to) { // muatan kargo yang batal sampai dikembalikan ke asalnya
      car.to.incoming[car.res] = round(car.to.incoming[car.res] - car.load);
      put(car.from, car.res, car.load);
    }
    Object.assign(car, newCar());
  }

  const spec = (t) => ({
    pop: Math.ceil((CFG.COST[t.type] / CFG.POP_PER_COST) ** 2 * t.level / CFG.POP_DIVISOR),
    ...Object.fromEntries(Object.entries(CFG.BUILDINGS[t.type].base).map(([k, v]) => [k, v * t.level])),
  });
  // dua kali biaya level sebelumnya, dimulai dari harga bangun
  const upgradeCost = (t) => CFG.COST[t.type] * 2 ** t.level;
  function upgrade(s, t) {
    if (t.level >= maxLevel(s, t) || s.cash < upgradeCost(t)) return false;
    s.cash -= upgradeCost(t);
    t.level++;
    while (t.cars.length < spec(t).cars) t.cars.push(newCar());
    while (t.routes.length < t.level) t.routes.push(newRoute()); // hanya dipakai Kargo: satu rute per level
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

  const kindOf = (t) => CFG.BUILDINGS[t.type].kind || 'producer';
  const range = (t) => {
    const def = CFG.BUILDINGS[t.type];
    return def.range || (def.rangePerLevel ? def.rangePerLevel * t.level : CFG.RANGE_BASE + t.level);
  };

  // stok: gedung produksi hanya punya satu barang, pasar menyimpan semuanya
  const stockOf = (t, res) => (kindOf(t) === 'market' ? t.store[res] || 0 : CFG.BUILDINGS[t.type].res === res ? t.stock : 0);
  function put(t, res, n) {
    if (kindOf(t) === 'market') t.store[res] = round(Math.min(spec(t).cap, stockOf(t, res) + n));
    else t.stock = round(Math.min(spec(t).cap, t.stock + n));
  }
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
    const market = kindOf(t) === 'market';
    const goods = market ? Object.keys(CFG.RES) : [CFG.BUILDINGS[t.type].res];
    let best = null, res = null, low = Infinity;
    for (const g of goods) {
      if (market && stockOf(t, g) <= 0) continue;
      for (const r of t.reach) {
        const h = r.house, cap = CFG.HOUSE[h.level][g];
        if (h.gone || h.claim[g] || h[g] >= cap) continue;
        // satu barang: cadangan paling sedikit; pasar membandingkan antar barang lewat persentasenya
        const score = market ? h[g] / cap : h[g];
        if (score < low) { best = r; res = g; low = score; }
      }
    }
    if (!best) return;
    // muatan hanya sebanyak kekurangan rumah, supaya tidak ada yang terbuang
    let load = Math.min(carLoad(t), round(CFG.HOUSE[best.house.level][res] - best.house[res]));
    if (market) load = Math.min(load, t.store[res]);
    else if (t.stock < load) return;
    best.house.claim[res] = true;
    if (market) t.store[res] = round(t.store[res] - load);
    else t.stock = round(t.stock - load);
    Object.assign(car, { house: best.house, res, load, path: pathTo(t.tree, best.stop), pos: 0, wait: 0, push: 0, back: false });
  }

  /** Petak jalan di samping gedung `i` yang paling dekat dalam pohon rute, atau -1. */
  function stopAt(tree, i) {
    let stop = -1;
    for (const n of neighbors(i)) if (tree.d[n] >= 0 && (stop < 0 || tree.d[n] < tree.d[stop])) stop = n;
    return stop;
  }

  // ---- kargo: ambil di asal, kirim ke tujuan, pulang ----
  /** Pasang asal ('from') atau tujuan ('to') pada rute ke-k. Mengembalikan alasan kalau ditolak. */
  function setOrder(s, t, slot, i, k = 0) {
    const route = t.routes[k];
    const other = s.towerAt.get(i);
    if (!other || other === t) return 'Pilih gedung lain';
    const kind = kindOf(other);
    if (kind === 'cargo') return 'Pilih gedung produksi atau Pasar';
    if (i === route[slot === 'from' ? 'to' : 'from']) return 'Asal dan tujuan tidak boleh sama';
    // gedung produksi hanya menyimpan barangnya sendiri
    const res = kind === 'producer' ? CFG.BUILDINGS[other.type].res : null;
    const pair = s.towerAt.get(route[slot === 'from' ? 'to' : 'from']);
    if (res && pair && kindOf(pair) === 'producer' && CFG.BUILDINGS[pair.type].res !== res) {
      if (slot === 'to') return 'Tujuan harus menyimpan barang yang sama dengan asal';
      route.to = null; // asal diganti barang lain: tujuan lama tidak cocok lagi
    }
    route[slot] = i;
    if (res) route.res = res;
    s.changed++;
    return null;
  }

  /** Kenapa kargo belum berjalan, atau null. */
  function cargoState(s, t, k = 0) {
    refreshTower(s, t);
    const { from, to, res } = t.routes[k];
    const a = s.towerAt.get(from), b = s.towerAt.get(to);
    if (!a) return 'asal belum dipilih';
    if (!b) return 'tujuan belum dipilih';
    if (!res) return 'barang belum dipilih';
    if (kindOf(a) === 'producer' && CFG.BUILDINGS[a.type].res !== res) return 'asal tidak menghasilkan barang itu';
    if (kindOf(b) === 'producer' && CFG.BUILDINGS[b.type].res !== res) return 'tujuan tidak menyimpan barang itu';
    if (stopAt(t.tree, from) < 0) return 'asal di luar jangkauan';
    if (stopAt(t.tree, to) < 0) return 'tujuan di luar jangkauan';
    return null;
  }

  function dispatchCargo(s, t, car) {
    const k = t.cars.indexOf(car); // mobil ke-k melayani rute ke-k
    if (t.idle || cargoState(s, t, k)) return;
    const { from, to, res } = t.routes[k], a = s.towerAt.get(from), b = s.towerAt.get(to);
    const room = spec(b).cap - stockOf(b, res) - (b.incoming[res] || 0);
    const load = round(Math.min(carLoad(t), stockOf(a, res), room));
    if (load <= 0) return; // asal kosong atau tujuan penuh
    const src = stopAt(t.tree, from), across = bfs(s, [src]), dst = stopAt(across, to);
    if (dst < 0) return;
    if (kindOf(a) === 'market') a.store[res] = round(a.store[res] - load);
    else a.stock = round(a.stock - load);
    b.incoming[res] = round((b.incoming[res] || 0) + load);
    Object.assign(car, { res, load, from: a, to: b, stage: 0, pos: 0, wait: 0, push: 0, path: pathTo(t.tree, src), next: pathTo(across, dst) });
  }

  // ---- lalu lintas: mobil sejalur antre, tidak saling menumpuk ----
  /** Jarak yang sudah ditempuh mobil pada perjalanan yang sedang dijalani (pulang dihitung terbalik). */
  const progress = (car) => (car.back ? car.path.length - 1 - car.pos : car.pos);
  const tileOn = (car, k) => car.path[car.back ? car.path.length - 1 - k : k];
  /** Lajur = petak asal + arah, jadi arah berlawanan tidak saling menghalangi. */
  function laneOf(car, k) {
    const from = tileOn(car, k), d = tileOn(car, k + 1) - from;
    return from * 4 + (d === -W ? 0 : d === 1 ? 1 : d === W ? 2 : 3);
  }
  const onRoad = (car) => car.path && progress(car) > 0 && progress(car) < car.path.length - 1;

  function enter(traffic, car) {
    if (!onRoad(car)) return;
    const lane = laneOf(car, Math.floor(progress(car)));
    if (!traffic.has(lane)) traffic.set(lane, []);
    traffic.get(lane).push(car);
  }
  function leave(traffic, car) {
    if (!onRoad(car)) return;
    const list = traffic.get(laneOf(car, Math.floor(progress(car))));
    const k = list ? list.indexOf(car) : -1;
    if (k >= 0) list.splice(k, 1);
  }

  /** Majukan satu mobil sejauh yang diizinkan mobil di depannya. true kalau sudah sampai ujung. */
  function drive(traffic, car, days) {
    const end = car.path.length - 1;
    if (end <= 0) return true;
    const u = progress(car), k = Math.min(end - 1, Math.floor(u));
    let target = Math.min(end, u + CFG.CAR_SPEED * days);
    if (car.wait > CFG.JAM_LIMIT) { car.push = u + 1; car.wait = 0; }
    if (!(car.push > u)) {
      let limit = target;
      // cukup lihat ruas ini dan ruas berikutnya karena CAR_GAP < 1
      for (const ahead of [k, k + 1]) {
        if (ahead >= end) break;
        for (const other of traffic.get(laneOf(car, ahead)) || []) {
          if (other === car) continue;
          const o = progress(other), at = ahead + (o - Math.floor(o));
          if (at > u + 1e-9) limit = Math.min(limit, at - CFG.CAR_GAP);
        }
      }
      target = Math.max(u, limit);
    }
    car.wait = target - u > 1e-9 ? 0 : (car.wait || 0) + days;
    leave(traffic, car);
    car.pos = car.back ? end - target : target;
    enter(traffic, car);
    return target >= end;
  }

  function moveCargo(s, t, car, days, traffic) {
    if (!drive(traffic, car, days)) return;
    car.pos = 0; car.push = 0;
    if (car.stage === 0) { // muat di asal
      car.stage = 1; car.path = car.next;
    } else if (car.stage === 1) { // bongkar di tujuan, lalu pulang
      car.to.incoming[car.res] = round(car.to.incoming[car.res] - car.load);
      put(car.to, car.res, car.load);
      t.sent = round((t.sent || 0) + car.load);
      const end = car.path[car.path.length - 1];
      const home = bfs(s, neighbors(t.i));
      car.to = null; car.stage = 2; car.path = home.d[end] >= 0 ? pathTo(home, end).reverse() : [end];
      s.changed++;
    } else release(car);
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
    for (const t of s.towerAt.values()) refreshTower(s, t);
    const traffic = new Map();
    for (const t of s.towerAt.values()) for (const car of t.cars) enter(traffic, car);
    for (const t of s.towerAt.values()) {
      for (const car of t.cars) {
        if (kindOf(t) === 'cargo') {
          if (!car.path) dispatchCargo(s, t, car);
          else moveCargo(s, t, car, days, traffic);
          continue;
        }
        if (!car.path) { dispatch(t, car); continue; }
        if (!drive(traffic, car, days)) continue;
        if (!car.back) {
          const h = car.house;
          if (h && !h.gone) deliver(h, car.res, car.load);
          car.house = null; car.back = true; s.changed++;
        } else release(car);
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
      if (!t.idle && kindOf(t) === 'producer') put(t, CFG.BUILDINGS[t.type].res, rate(s, t));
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

  const api = { idx, xy, neighbors, rate, progress, laneOf, staff, kindOf, stockOf, setOrder, cargoState, needs, terrainAt, terrainIndex, roadCost, maxLevel, createState, build, whyNot, upgrade, upgradeCost, spec, range, carLoad, capacity, population, buildingsOf, staff, update, newDay, growHouse, ownerOf, housesOf, refreshTower };
  if (typeof module !== 'undefined') module.exports = api; else root.SIM = api;
})(this);
