(() => {
  const $ = (id) => document.getElementById(id);
  let s = SIM.createState(), offset = 0, tool = 'look', speed = 1, paused = false;
  let hover = null, dragging = false, selected = null, last = performance.now();
  let frames = 0, perfAt = last;

  const setTool = (t) => {
    tool = t; selected = null;
    document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  };
  const jump = (to) => { offset = Math.max(0, Math.min(CFG.W - CFG.VIEW_W, to)); hover = null; };

  function act(i) {
    if (tool === 'look') selected = i;
    else SIM.build(s, tool, i);
  }

  RENDER.canvas.addEventListener('pointerdown', (e) => {
    const i = RENDER.tileAt(e, offset);
    if (e.button !== 0 || i === null) return;
    dragging = true; act(i);
  });
  addEventListener('pointerup', () => { dragging = false; });
  RENDER.canvas.addEventListener('pointermove', (e) => {
    const i = RENDER.tileAt(e, offset);
    if (i === hover) return;
    hover = i;
    if (dragging && i !== null && (tool === 'road' || tool === 'erase')) act(i);
  });
  RENDER.canvas.addEventListener('pointerleave', () => { hover = null; });

  document.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => setTool(b.dataset.tool); });
  $('pause').onclick = () => { paused = !paused; };
  $('speed').onclick = () => { speed = speed === 1 ? 3 : 1; };
  $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  $('left').onclick = () => jump(offset - CFG.STEP);
  $('right').onclick = () => jump(offset + CFG.STEP);
  $('mini').onclick = (e) => {
    const r = $('mini').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CFG.W;
    jump(Math.round((x - CFG.VIEW_W / 2) / CFG.STEP) * CFG.STEP);
  };
  $('buy-car').onclick = () => { const t = s.towerAt.get(selected); if (t) SIM.buyCar(s, t); };
  // fokus tombol dilepas supaya Spasi selalu berarti pause
  document.addEventListener('click', (e) => { if (e.target.tagName === 'BUTTON') e.target.blur(); });
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') jump(offset - CFG.STEP);
    else if (k === 'arrowright' || k === 'd') jump(offset + CFG.STEP);
    else if (k === ' ') { e.preventDefault(); paused = !paused; }
    else if (k === 'h') document.body.classList.toggle('nohud');
    else if ('1234'.includes(k)) setTool(['look', 'road', 'tower', 'erase'][k - 1]);
  });
  addEventListener('resize', RENDER.resize);

  function info() {
    const box = $('info');
    if (selected === null) { box.hidden = true; return; }
    const h = s.houseAt.get(selected), t = s.towerAt.get(selected);
    const c = s.cities.find((o) => o.center === selected);
    let text = '';
    if (h) text = `<b>Rumah level ${h.level}</b><br>Kota ${s.cities[h.city].name}<br>Air ${h.water.toFixed(1)} / ${CFG.HOUSE_CAP}` +
      (h.level < 3 ? `<br>Naik level pada ${CFG.LEVEL_AT[h.level + 1]}` : '');
    else if (t) {
      SIM.refreshTower(s, t);
      const owner = SIM.ownerOf(s, t.i);
      text = `<b>Menara Air</b><br>Pemilik: ${owner ? 'Kota ' + owner.name : 'belum ada'}<br>Mobil ${t.cars.length} / ${CFG.CARS_MAX}<br>Rumah terjangkau ${t.reach.length}`;
    } else if (c) text = `<b>Pusat Kota ${c.name}</b>`;
    box.hidden = !text;
    $('info-text').innerHTML = text;
    $('buy-car').hidden = !t;
    if (t) {
      $('buy-car').textContent = `+ Mobil (${CFG.COST.car})`;
      $('buy-car').disabled = t.cars.length >= CFG.CARS_MAX || s.cash < CFG.COST.car;
    }
  }

  function hud() {
    $('cash').textContent = Math.round(s.cash).toLocaleString('id-ID');
    $('date').textContent = `Bulan ${Math.floor(s.day / CFG.MONTH) + 1}, hari ${s.day % CFG.MONTH + 1}`;
    $('pause').textContent = paused ? '▶ Lanjut' : '⏸ Pause';
    $('speed').textContent = `${speed}×`;
    $('cities').innerHTML = s.cities.map((c) => {
      const mine = SIM.housesOf(s, c), next = CFG.CITY_LEVELS[c.level + 1];
      const have = next ? mine.filter((h) => h.level >= next.level).length : 0;
      return `<i style="background:${c.color}"></i><b>${c.name}</b> · ${CFG.CITY_LEVELS[c.level].name} · ${mine.length} rumah` +
        (next ? ` · menuju ${next.name}: ${have}/${next.houses} rumah level ${next.level}` : '');
    }).join('<br>');
    info();
    RENDER.drawMini(s, offset);
  }

  let hudAt = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // langkah kecil supaya mobil tidak meloncat pada 3×
    if (!paused) for (let k = 0; k < speed; k++) SIM.update(s, dt / CFG.DAY_SECONDS);
    RENDER.draw(s, offset, hover, tool);
    if (now - hudAt > 200) { hudAt = now; hud(); }
    frames++;
    if (now - perfAt >= 1000) {
      let cars = 0;
      for (const t of s.towerAt.values()) cars += t.cars.length;
      $('perf').textContent = `${Math.round(frames * 1000 / (now - perfAt))} fps · ${cars} mobil`;
      frames = 0; perfAt = now;
    }
    requestAnimationFrame(frame);
  }

  // index.html?uji : peta penuh jalan, rumah, dan sekitar 500 mobil untuk uji performa
  if (location.search.includes('uji')) {
    s.cash = 1e6;
    for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x++) if (y % 4 === 0) SIM.build(s, 'road', SIM.idx(x, y));
    for (let y = 0; y < CFG.H; y++) for (let x = 0; x < CFG.W; x += 12) SIM.build(s, 'road', SIM.idx(x, y));
    for (let y = 1; y < CFG.H; y += 4) for (let x = 2; x < CFG.W; x += 12) SIM.build(s, 'tower', SIM.idx(x, y));
    for (const t of s.towerAt.values()) while (SIM.buyCar(s, t));
    for (let k = 0; k < 500; k++) for (const c of s.cities) SIM.growHouse(s, c);
  }

  RENDER.resize();
  setTool('look');
  requestAnimationFrame(frame);
})();
