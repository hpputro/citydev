(() => {
  const $ = (id) => document.getElementById(id);
  const seed = Number(new URLSearchParams(location.search).get('seed')) || undefined;
  const view = { x: 0, y: 0 };
  let s = SIM.createState(seed), tool = 'look', speed = 2, paused = false;
  let hover = null, dragging = false, selected = null, picking = null, routeNo = 0, last = performance.now();
  let frames = 0, perfAt = last;

  const setTool = (t) => {
    tool = t; selected = null; picking = null;
    document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
    const building = Boolean(CFG.BUILDINGS[t]);
    $('build').value = building ? t : '';
    $('build').classList.toggle('active', building);
  };
  const clamp = (v, max) => Math.max(0, Math.min(max, v));
  const jump = (x, y) => { view.x = clamp(x, CFG.W - CFG.VIEW_W); view.y = clamp(y, CFG.H - CFG.VIEW_H); hover = null; };
  const pan = (dx, dy) => jump(view.x + dx * CFG.STEP_X, view.y + dy * CFG.STEP_Y);

  const nameOf = (i) => {
    const t = s.towerAt.get(i);
    if (!t) return 'belum dipilih';
    const [x, y] = SIM.xy(i);
    return `${CFG.BUILDINGS[t.type].name} (${x},${y})`;
  };
  function pick(slot) {
    picking = slot;
    toast(slot === 'from' ? 'Klik gedung asal barang (Esc batal)' : 'Klik gedung tujuan (Esc batal)');
  }

  function act(i) {
    if (picking) {
      const t = s.towerAt.get(selected);
      const no = t ? SIM.setOrder(s, t, picking, i, routeNo) : null;
      if (no) toast(no); else picking = null;
      return;
    }
    if (tool === 'look') { selected = i; routeNo = 0; }
    else if (!SIM.build(s, tool, i) && CFG.BUILDINGS[tool]) toast(SIM.whyNot(s, tool, i));
  }

  let toastTimer;
  function toast(text) {
    $('toast').textContent = text; $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2000);
  }

  const setSpeed = (v) => { speed = Math.max(0, Math.min(CFG.SPEEDS.length - 1, v)); };

  RENDER.canvas.addEventListener('pointerdown', (e) => {
    const i = RENDER.tileAt(e, view);
    if (e.button !== 0 || i === null) return;
    dragging = true; act(i);
  });
  addEventListener('pointerup', () => { dragging = false; });
  RENDER.canvas.addEventListener('pointermove', (e) => {
    const i = RENDER.tileAt(e, view);
    if (i === hover) return;
    hover = i;
    if (dragging && i !== null && (tool === 'road' || tool === 'erase')) act(i);
  });
  RENDER.canvas.addEventListener('pointerleave', () => { hover = null; });

  document.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
  $('pause').onclick = () => { paused = !paused; };
  $('slower').onclick = () => setSpeed(speed - 1);
  $('faster').onclick = () => setSpeed(speed + 1);
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  $('left').onclick = () => pan(-1, 0);
  $('right').onclick = () => pan(1, 0);
  $('up').onclick = () => pan(0, -1);
  $('down').onclick = () => pan(0, 1);
  $('mini').onclick = (e) => {
    const r = $('mini').getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * CFG.W, y = (e.clientY - r.top) / r.height * CFG.H;
    jump(Math.round((x - CFG.VIEW_W / 2) / CFG.STEP_X) * CFG.STEP_X, Math.round((y - CFG.VIEW_H / 2) / CFG.STEP_Y) * CFG.STEP_Y);
  };
  $('order-from').onclick = () => pick('from');
  $('order-to').onclick = () => pick('to');
  $('order-res').innerHTML = '<option value="" disabled>Barang…</option>' +
    Object.entries(CFG.RES).map(([k, r]) => `<option value="${k}">${r.name}</option>`).join('');
  $('order-res').onchange = () => {
    const t = s.towerAt.get(selected);
    if (t) t.routes[routeNo].res = $('order-res').value;
    $('order-res').blur();
  };
  $('order-route').onchange = () => { routeNo = Number($('order-route').value); picking = null; $('order-route').blur(); };
  $('upgrade').onclick = () => { const t = s.towerAt.get(selected); if (t) SIM.upgrade(s, t); };
  // fokus tombol dilepas supaya Spasi selalu berarti pause
  document.addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') e.target.blur(); });
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k.startsWith('arrow')) e.preventDefault();
    if (k === 'arrowleft' || k === 'a') pan(-1, 0);
    else if (k === 'arrowright' || k === 'd') pan(1, 0);
    else if (k === 'arrowup' || k === 'w') pan(0, -1);
    else if (k === 'arrowdown' || k === 's') pan(0, 1);
    else if (k === ' ') { e.preventDefault(); paused = !paused; }
    else if (k === '-') setSpeed(speed - 1);
    else if (k === '+' || k === '=') setSpeed(speed + 1);
    else if (k === 'h') document.body.classList.toggle('nohud');
    else if (k.length === 1 && k >= '1' && k <= '9') setTool(['look', 'road', ...Object.keys(CFG.BUILDINGS).slice(0, 6), 'erase'][k - 1]);
    else if (k === 'p') setTool('market');
    else if (k === 'k') setTool('cargo');
    else if (k === 'escape') picking = null;
  });
  addEventListener('resize', RENDER.resize);
  $('build').innerHTML = '<option value="" disabled>🏗️ Bangun gedung…</option>' +
    Object.entries(CFG.BUILDINGS).map(([k, b]) => `<option value="${k}">${b.icon} ${b.name} (${CFG.COST[k]})</option>`).join('');
  // fokus dilepas supaya panah dan Spasi tetap untuk peta
  $('build').onchange = () => { setTool($('build').value); $('build').blur(); };

  function info() {
    const box = $('info');
    if (selected === null) { box.hidden = true; return; }
    const h = s.houseAt.get(selected), t = s.towerAt.get(selected);
    const c = s.cities.find((o) => o.center === selected);
    let text = '';
    if (h) {
      const cfg = CFG.HOUSE[h.level];
      text = `<b>Rumah level ${h.level}</b><br>Kota ${s.cities[h.city].name}<br>Penduduk ${cfg.pop}` +
        Object.entries(CFG.RES).filter(([res]) => cfg[res]).map(([res, r]) => `<br>${r.name} ${h[res].toFixed(1)} / ${cfg[res]}`).join('') +
        (h.level < CFG.HOUSE.length - 1
          ? `<br>Naik level saat ${SIM.needs(h).map(([r, n]) => `${CFG.RES[r].name.toLowerCase()} ${n}`).join(', ')}` : '');
    }
    else if (t) {
      SIM.refreshTower(s, t);
      const spec = SIM.spec(t), def = CFG.BUILDINGS[t.type], kind = SIM.kindOf(t);
      const route = kind === 'cargo' ? t.routes[routeNo] : null;
      const stopped = t.idle || (route ? SIM.cargoState(s, t, routeNo) : null);
      let status = stopped ? '⛔ Berhenti: ' + stopped : '✅ Bekerja';
      if (route && !stopped && !t.cars[routeNo].path) {
        const empty = SIM.stockOf(s.towerAt.get(route.from), route.res) <= 0;
        status = `⏳ Menunggu: ${empty ? 'asal kosong' : 'tujuan penuh'}`;
      }
      let detail = '';
      if (kind === 'producer') detail = `${CFG.RES[def.res].name} ${Math.floor(t.stock)} / ${spec.cap} (+${SIM.rate(s, t)}/detik)<br>Rumah terjangkau ${t.reach.length}`;
      else if (kind === 'market') detail = Object.entries(CFG.RES).map(([res, r]) => `${r.name} ${Math.floor(SIM.stockOf(t, res))} / ${spec.cap}`).join('<br>') + `<br>Rumah terjangkau ${t.reach.length}`;
      else detail = `Sudah terkirim: ${t.sent || 0}`;
      text = `<b>${def.name} level ${t.level}</b><br>Pemilik: ${t.owner ? 'Kota ' + t.owner.name : 'belum ada'}<br>` +
        `${status}<br>Terain ${SIM.terrainAt(s, t.i).name} · maks. level ${SIM.maxLevel(s, t)}<br>` +
        `Pekerja ${spec.pop} · Mobil ${t.cars.length} (muatan ${SIM.carLoad(t)})<br>Jangkauan ${SIM.range(t)} petak jalan<br>${detail}`;
    } else if (c) text = `<b>Pusat Kota ${c.name}</b>`;
    else if (!s.road[selected]) text = `<b>${SIM.terrainAt(s, selected).name}</b>`;
    box.hidden = !text;
    $('info-text').innerHTML = text;
    const cargo = t && SIM.kindOf(t) === 'cargo';
    $('orders').hidden = !cargo;
    if (cargo) {
      const route = t.routes[routeNo];
      $('order-from').textContent = `📥 Ambil dari: ${nameOf(route.from)}`;
      $('order-to').textContent = `📤 Kirim ke: ${nameOf(route.to)}`;
      if (document.activeElement !== $('order-res')) $('order-res').value = route.res || '';
      if (document.activeElement !== $('order-route')) {
        $('order-route').innerHTML = t.routes.map((r, k) =>
          `<option value="${k}">Rute ${k + 1}${r.res ? ' · ' + CFG.RES[r.res].name : ' · kosong'}</option>`).join('');
        $('order-route').value = routeNo;
      }
    }
    const upgradable = t && t.level < SIM.maxLevel(s, t);
    $('upgrade').hidden = !upgradable;
    if (upgradable) {
      $('upgrade').textContent = `⬆ Naik level (${SIM.upgradeCost(t).toLocaleString('id-ID')})`;
      $('upgrade').disabled = s.cash < SIM.upgradeCost(t);
    }
  }

  function hud() {
    $('cash').textContent = Math.round(s.cash).toLocaleString('id-ID');
    $('date').textContent = `Bulan ${Math.floor(s.day / CFG.MONTH) + 1}, hari ${s.day % CFG.MONTH + 1}`;
    $('c-road').textContent = CFG.COST.road;
    $('month').textContent = s.lastMonth ? `bulan lalu +${s.lastMonth.tax} penduduk, −${s.lastMonth.roads} jalan` : '';
    $('pause').textContent = paused ? '▶ Lanjut' : '⏸ Pause';
    $('speed').textContent = `Kecepatan ${speed + 1}`;
    $('cities').innerHTML = s.cities.map((c) => {
      const mine = SIM.housesOf(s, c), cap = SIM.capacity(c), next = CFG.CITY_LEVELS[c.level + 1];
      const pop = SIM.population(s, c);
      let goal = '';
      if (next) {
        const { houses, level, count } = next.need;
        goal = ` · naik: ${Math.min(mine.length, houses)}/${houses} rumah` +
          (count ? `, ${Math.min(mine.filter((h) => h.level >= level).length, count)}/${count} level ${level}` : '');
      }
      return `<i style="background:${c.color}"></i><b>${c.name}</b> · ${CFG.CITY_LEVELS[c.level].name} (level ${c.level + 1}) · ` +
        `rumah ${mine.length}/${cap.houses} · bangunan ${SIM.buildingsOf(s, c)}/${cap.buildings} · penduduk ${pop} (pekerja ${c.working || 0})${goal}`;
    }).join('<br>');
    info();
    RENDER.drawMini(s, view);
  }

  let hudAt = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // langkah kecil supaya mobil tidak meloncat pada kecepatan tinggi
    if (!paused) {
      const mult = CFG.SPEEDS[speed], steps = Math.ceil(mult);
      for (let k = 0; k < steps; k++) SIM.update(s, dt * mult / steps / CFG.DAY_SECONDS);
    }
    const picked = s.towerAt.get(selected);
    const route = picked && SIM.kindOf(picked) === 'cargo' ? picked.routes[routeNo] : null;
    const marks = route ? [[route.from, 'A'], [route.to, 'T']].filter(([i]) => s.towerAt.has(i)) : [];
    RENDER.draw(s, view, hover, tool, marks);
    if (now - hudAt > 200) { hudAt = now; hud(); }
    frames++;
    if (now - perfAt >= 1000) {
      let cars = 0;
      for (const t of s.towerAt.values()) cars += t.cars.length;
      $('perf').textContent = `${Math.round(frames * 1000 / (now - perfAt))} fps · ${cars} mobil · peta #${s.seed}`;
      frames = 0; perfAt = now;
    }
    requestAnimationFrame(frame);
  }

  // index.html?uji : peta penuh jalan, rumah, dan sekitar 500 mobil untuk uji performa
  if (location.search.includes('uji')) {
    s.cash = 1e6;
    s.terrain.fill(0);
    for (const c of s.cities) c.override = { houses: 500, buildings: 100 };
    for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (y % 4 === 0) SIM.build(s, 'road', SIM.idx(x, y));
    for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x += 12) SIM.build(s, 'road', SIM.idx(x, y));
    for (let k = 0; k < 500; k++) for (const c of s.cities) SIM.growHouse(s, c);
    for (let y = 1; y < CFG.H; y += 4) for (let x = 2; x < CFG.W; x += 12) {
      const i = SIM.idx(x, y);
      if (s.houseAt.has(i)) SIM.build(s, 'erase', i);
      SIM.build(s, 'tower', i);
    }
    // mobil dan air tambahan hanya untuk uji beban
    for (const t of s.towerAt.values()) {
      t.stock = 1e6;
      while (t.cars.length < 8) t.cars.push({ path: null, pos: 0, back: false, house: null, res: null });
    }
  }

  // layar pertama menampilkan kota pertama
  const [hx, hy] = SIM.xy(s.cities[0].center);
  jump(Math.round((hx - CFG.VIEW_W / 2) / CFG.STEP_X) * CFG.STEP_X, Math.round((hy - CFG.VIEW_H / 2) / CFG.STEP_Y) * CFG.STEP_Y);
  RENDER.resize();
  setTool('look');
  requestAnimationFrame(frame);
})();
