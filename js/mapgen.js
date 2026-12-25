// Peta acak. Angka `seed` yang sama selalu menghasilkan peta yang sama.
(function (root) {
  const CFG = typeof module !== 'undefined' ? require('./config.js') : root.CFG_REF;
  const { W, H } = CFG;
  const RW = W / 2, RH = H / 2; // ukuran satu wilayah
  const CLEAR = 6;              // radius Tanah kosong di sekitar pusat kota

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generate(seed) {
    const rnd = random(seed);
    const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
    const terrain = new Uint8Array(W * H), road = new Uint8Array(W * H), centers = [];
    const kindIndex = (id) => CFG.TERRAIN.findIndex((t) => t.id === id);

    // tiap wilayah dihitung seolah pojok luarnya di (0, 0), lalu dicerminkan
    const regions = [0, 1, 2, 3].map((r) => {
      const mx = r % 2 === 1, my = r >= 2;
      const at = (lx, ly) => (my ? H - 1 - ly : ly) * W + (mx ? W - 1 - lx : lx);
      const above = rnd() < 0.5; // pusat kota di atas atau di bawah diagonal
      const cx = above ? int(26, 34) : int(14, 22), cy = above ? int(7, 11) : int(19, 22);
      centers.push(at(cx, cy));
      return { at, cx, cy, above };
    });
    const nearCity = (g, x, y) => Math.hypot(x - g.cx, y - g.cy) <= CLEAR;
    const inside = (x, y) => x >= 0 && y >= 0 && x < RW && y < RH;

    // sungai berkelok dari pojok ke arah tengah peta, kadang dengan laut di pojoknya
    const water = kindIndex('water');
    for (const g of regions) {
      const paint = (x, y, r) => {
        for (let py = Math.floor(y - r); py <= Math.ceil(y + r); py++)
          for (let px = Math.floor(x - r); px <= Math.ceil(x + r); px++)
            if (inside(px, py) && Math.hypot(px - x, py - y) <= r && !nearCity(g, px, py)) terrain[g.at(px, py)] = water;
      };
      // titik tarik kurva ada di sisi yang berseberangan dengan kota
      const bx = g.above ? int(8, 18) : int(30, 40), by = g.above ? int(22, 28) : int(1, 7);
      const amp = 1 + rnd() * 2, freq = 1.5 + rnd() * 2, phase = rnd() * 6.3, end = 0.2 + rnd() * 0.8; // dari sungai pendek sampai ke tengah peta
      const radius = 0.7 + rnd() * 0.8;
      for (let t = 0; t <= end; t += 0.008) {
        const x = 2 * (1 - t) * t * bx + t * t * (RW - 1), y = 2 * (1 - t) * t * by + t * t * (RH - 1);
        const wave = Math.sin(t * freq * 6.3 + phase) * amp;
        paint(x + wave * 0.5, y - wave * 0.8, radius);
      }
      if (rnd() < 0.7) { // laut
        const rx = int(3, 10), ry = int(3, 7);
        for (let y = 0; y <= ry + 2; y++) for (let x = 0; x <= rx + 2; x++)
          if (inside(x, y) && (x / rx) ** 2 + (y / ry) ** 2 <= 0.8 + rnd() * 0.4 && !nearCity(g, x, y)) terrain[g.at(x, y)] = water;
      }
    }

    /** Gumpalan berbentuk acak seluas kira-kira `size` petak, di luar area pusat kota. */
    function blob(g, kind, size) {
      const free = (x, y) => inside(x, y) && !nearCity(g, x, y) && !terrain[g.at(x, y)];
      let best = [];
      for (let attempt = 0; attempt < 300 && best.length < size; attempt++) {
        const x = int(0, RW - 1), y = int(0, RH - 1), d = Math.hypot(x - g.cx, y - g.cy);
        // makin lama gagal, makin jauh boleh dicari
        if (!free(x, y) || d < 8 || d > 16 + attempt / 20) continue;
        const cells = new Map([[y * RW + x, [x, y]]]), edge = [];
        const spread = ([px, py]) => {
          for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]])
            if (free(nx, ny) && !cells.has(ny * RW + nx)) edge.push([nx, ny]);
        };
        const touching = ([px, py]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => cells.has((py + dy) * RW + px + dx)).length;
        spread([x, y]);
        while (cells.size < size && edge.length) {
          // dari dua calon acak, ambil yang lebih menempel: bentuknya acak tapi tidak bercabang-cabang
          const a = int(0, edge.length - 1), b = int(0, edge.length - 1);
          const [next] = edge.splice(touching(edge[a]) >= touching(edge[b]) ? a : b, 1);
          if (cells.has(next[1] * RW + next[0])) continue;
          cells.set(next[1] * RW + next[0], next);
          spread(next);
        }
        if (cells.size > best.length) best = [...cells.values()];
      }
      for (const [x, y] of best) terrain[g.at(x, y)] = kindIndex(kind);
    }

    // persawahan ada di semua wilayah; dua dari empat terain lain digilir
    const others = ['plantation', 'forest', 'mountain', 'basin'];
    for (let k = others.length - 1; k > 0; k--) {
      const j = int(0, k);
      [others[k], others[j]] = [others[j], others[k]];
    }
    regions.forEach((g, r) => {
      blob(g, others[r], int(18, 40));
      blob(g, others[(r + 1) % 4], int(18, 40));
      blob(g, 'paddy', int(10, 50));
    });

    // jalan awal: perempatan dengan panjang lengan acak, ditambah satu cabang
    for (const center of centers) {
      const x = center % W, y = (center / W) | 0;
      const sx = rnd() < 0.5 ? -1 : 1, sy = rnd() < 0.5 ? -1 : 1;
      const put = (px, py) => { if (px >= 0 && py >= 0 && px < W && py < H && py * W + px !== center) road[py * W + px] = 1; };
      const [left, right, up, down] = [int(2, 6), int(2, 6), int(2, 6), int(2, 6)];
      for (let k = -left; k <= right; k++) put(x + sx + k, y + sy);
      for (let k = -up; k <= down; k++) put(x + sx, y + sy + k);
      const length = int(2, 4), dir = rnd() < 0.5 ? -1 : 1;
      if (rnd() < 0.5) for (let k = 1; k <= length; k++) put(x + sx + right, y + sy + dir * k);
      else for (let k = 1; k <= length; k++) put(x + sx + dir * k, y + sy + down);
    }

    return { terrain, road, centers };
  }

  if (typeof module !== 'undefined') module.exports = generate; else root.MAPGEN = generate;
})(this);
