// Lapisan diam (tanah, jalan, bangunan) disimpan di kanvas terpisah dan digambar ulang hanya saat
// ada perubahan atau pindah layar. Tiap frame tinggal menempelnya lalu menggambar mobil.
const RENDER = (() => {
  const canvas = document.getElementById('map'), ctx = canvas.getContext('2d');
  const still = document.createElement('canvas'), sg = still.getContext('2d');
  const cars = Object.fromEntries(Object.keys(CFG.RES).map((k) => [k, document.createElement('canvas')]));
  const trucks = Object.fromEntries(Object.keys(CFG.RES).map((k) => [k, document.createElement('canvas')]));
  let T = 30, dpr = 1, key = '';

  function resize() {
    dpr = window.devicePixelRatio || 1;
    T = Math.min(innerWidth / CFG.VIEW_W, innerHeight / CFG.H);
    canvas.style.width = `${T * CFG.VIEW_W}px`;
    canvas.style.height = `${T * CFG.H}px`;
    canvas.width = still.width = Math.round(T * CFG.VIEW_W * dpr);
    canvas.height = still.height = Math.round(T * CFG.H * dpr);
    makeCarSprite();
    key = '';
  }

  // kotak + segitiga sebagai depan, menghadap ke kanan; warna kotak menurut barang.
  // Mobil Kargo lebih besar, berdepan oranye dan bergaris tepi hitam.
  function makeCarSprite() {
    const u = T * dpr;
    for (const [res, { color }] of Object.entries(CFG.RES)) {
      for (const [car, scale, front, edge] of [[cars[res], 1, '#fff', false], [trucks[res], 1.35, '#f97316', true]]) {
        const w = u * 0.55 * scale, h = u * 0.32 * scale;
        car.width = Math.ceil(w) + 4; car.height = Math.ceil(h) + 4;
        const g = car.getContext('2d');
        g.fillStyle = color;
        g.fillRect(2, 2, w * 0.65, h);
        g.fillStyle = front;
        g.beginPath(); g.moveTo(2 + w * 0.65, 2); g.lineTo(2 + w, 2 + h / 2); g.lineTo(2 + w * 0.65, 2 + h); g.fill();
        if (edge) { g.strokeStyle = '#000'; g.lineWidth = 1.5 * dpr; g.strokeRect(2, 2, w * 0.65, h); }
      }
    }
  }

  function drawStill(s, offset) {
    const g = sg, u = T * dpr;
    const sx = (x) => (x - offset) * u, sy = (y) => y * u;
    const icon = (ch, x, y) => {
      g.font = `${u * 0.72}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, sx(x) + u / 2, sy(y) + u * 0.54);
    };
    g.fillStyle = CFG.TERRAIN[0].color; g.fillRect(0, 0, still.width, still.height);
    for (let y = 0; y < CFG.H; y++) for (let x = offset; x < offset + CFG.VIEW_W; x++) {
      const t = s.terrain[SIM.idx(x, y)];
      if (t) { g.fillStyle = CFG.TERRAIN[t].color; g.fillRect(sx(x), sy(y), Math.ceil(u), Math.ceil(u)); }
    }
    g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= CFG.VIEW_W; x++) { g.moveTo(x * u, 0); g.lineTo(x * u, still.height); }
    for (let y = 0; y <= CFG.H; y++) { g.moveTo(0, y * u); g.lineTo(still.width, y * u); }
    g.stroke();
    // batas wilayah barat/timur
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(sx(CFG.W / 2) - dpr, 0, 2 * dpr, still.height);

    for (let y = 0; y < CFG.H; y++) for (let x = offset; x < offset + CFG.VIEW_W; x++) {
      const i = SIM.idx(x, y);
      if (!s.road[i]) continue;
      // di perairan jalan digambar sebagai jembatan, airnya masih terlihat di tepi
      const m = SIM.terrainAt(s, i).id === 'water' ? u * 0.14 : 0;
      g.fillStyle = '#4a5260';
      g.fillRect(sx(x) + m, sy(y) + m, Math.ceil(u - 2 * m), Math.ceil(u - 2 * m));
    }
    for (const h of s.houseAt.values()) {
      const [x, y] = SIM.xy(h.i), w = u * [0, 0.52, 0.66, 0.74, 0.8, 0.86, 0.92, 0.98][h.level];
      const px = sx(x) + (u - w) / 2, py = sy(y) + (u - w) / 2;
      if (x < offset || x >= offset + CFG.VIEW_W) continue;
      g.fillStyle = '#111'; g.fillRect(px, py, w, w);
      g.strokeStyle = s.cities[h.city].color; g.lineWidth = 1.5 * dpr; g.strokeRect(px, py, w, w);
      g.fillStyle = '#fff'; // angka = level rumah
      g.font = `700 ${u * 0.27}px system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'top';
      g.fillText(h.level, px + w - u * 0.05, py + u * 0.04);
      // batang cadangan, dari bawah menurut urutan CFG.RES
      Object.entries(CFG.RES).forEach(([res, { color }], k) => {
        const cap = CFG.HOUSE[h.level][res];
        if (!cap) return;
        const empty = res === 'water' && h.water <= 0;
        g.fillStyle = empty ? '#ef4444' : color;
        g.fillRect(px + u * 0.06, py + w - u * (0.11 + k * 0.1), (w - u * 0.12) * (empty ? 1 : h[res] / cap), u * 0.07);
      });
    }
    g.fillStyle = '#000';
    for (const t of s.towerAt.values()) {
      const [x, y] = SIM.xy(t.i), owner = t.owner;
      g.fillStyle = '#fff'; g.fillRect(sx(x), sy(y), u, u);
      g.strokeStyle = owner ? owner.color : '#8a94a6'; g.lineWidth = 2.5 * dpr; g.strokeRect(sx(x), sy(y), u, u);
      g.fillStyle = '#000'; icon(CFG.BUILDINGS[t.type].icon, x, y);
      if (t.level > 1) { g.fillStyle = '#1d6fd6'; g.font = `700 ${u * 0.36}px system-ui`; g.fillText(t.level, sx(x) + u * 0.82, sy(y) + u * 0.78); }
      if (t.idle) { g.fillStyle = 'rgba(70,70,70,.55)'; g.fillRect(sx(x), sy(y), u, u); }
    }
    for (const c of s.cities) {
      const [x, y] = SIM.xy(c.center);
      g.fillStyle = c.color; g.fillRect(sx(x), sy(y), u, u);
      g.fillStyle = '#000'; icon('🏛️', x, y);
    }
  }

  function drawCars(s, offset) {
    const u = T * dpr;
    for (const t of s.towerAt.values()) for (const c of t.cars) {
      if (!c.path || c.path.length === 0) continue;
      if (c.wait > 0 && SIM.progress(c) <= 0) continue; // masih di halaman gedung, menunggu jalan kosong
      const end = c.path.length - 1;
      const a = Math.min(end, Math.floor(c.pos)), b = Math.min(end, a + 1), f = c.pos - a;
      let [ax, ay] = SIM.xy(c.path[a]), [bx, by] = SIM.xy(c.path[b]);
      const x = ax + (bx - ax) * f;
      if (x < offset - 1 || x > offset + CFG.VIEW_W) continue;
      // arah hadap: di ujung rute pakai ruas sebelumnya
      let dx = bx - ax, dy = by - ay;
      if (!dx && !dy && a > 0) { const [px, py] = SIM.xy(c.path[a - 1]); dx = ax - px; dy = ay - py; }
      if (c.back) { dx = -dx; dy = -dy; }
      const ang = Math.atan2(dy, dx), lane = 0.2; // lajur kiri
      const cx = (x - offset + 0.5 + Math.sin(ang) * lane) * u;
      const cy = (ay + (by - ay) * f + 0.5 - Math.cos(ang) * lane) * u;
      ctx.setTransform(Math.cos(ang), Math.sin(ang), -Math.sin(ang), Math.cos(ang), cx, cy);
      const img = (t.type === 'cargo' ? trucks : cars)[c.res];
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function draw(s, offset, hover, tool, marks = []) {
    const k = `${s.changed}:${offset}`;
    if (k !== key) { key = k; drawStill(s, offset); }
    ctx.drawImage(still, 0, 0);
    drawCars(s, offset);
    for (const [i, label] of marks) { // asal (A) dan tujuan (T) kargo yang sedang dipilih
      const u = T * dpr, [x, y] = SIM.xy(i);
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 3 * dpr; ctx.strokeRect((x - offset) * u, y * u, u, u);
      ctx.fillStyle = '#e11d48'; ctx.fillRect((x - offset) * u, (y - 0.5) * u, u * 0.55, u * 0.5);
      ctx.fillStyle = '#fff'; ctx.font = `700 ${u * 0.4}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, (x - offset + 0.27) * u, (y - 0.25) * u);
    }
    if (hover !== null) {
      const u = T * dpr, [x, y] = SIM.xy(hover);
      ctx.strokeStyle = tool === 'erase' ? '#ef4444' : '#fff'; ctx.lineWidth = 2 * dpr;
      ctx.strokeRect((x - offset) * u, y * u, u, u);
    }
  }

  function drawMini(s, offset) {
    const mini = document.getElementById('mini'), g = mini.getContext('2d'), k = mini.width / CFG.W;
    g.fillStyle = CFG.TERRAIN[0].color; g.fillRect(0, 0, mini.width, mini.height);
    s.terrain.forEach((t, i) => { if (t) { const [x, y] = SIM.xy(i); g.fillStyle = CFG.TERRAIN[t].color; g.fillRect(x * k, y * k, k, k); } });
    const dot = (i, color) => { const [x, y] = SIM.xy(i); g.fillStyle = color; g.fillRect(x * k, y * k, k, k); };
    s.road.forEach((r, i) => r && dot(i, '#4a5260'));
    for (const h of s.houseAt.values()) dot(h.i, s.cities[h.city].color);
    for (const t of s.towerAt.values()) dot(t.i, (CFG.RES[CFG.BUILDINGS[t.type].res] || { color: '#fff' }).color);
    g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeRect(offset * k, 1, CFG.VIEW_W * k, mini.height - 2);
  }

  const tileAt = (e, offset) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / T), y = Math.floor((e.clientY - r.top) / T);
    return x >= 0 && y >= 0 && x < CFG.VIEW_W && y < CFG.H ? SIM.idx(x + offset, y) : null;
  };

  return { canvas, resize, draw, drawMini, tileAt };
})();
