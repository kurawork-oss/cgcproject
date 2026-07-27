// CGC.sprite — クリーチャーの手続きドット絵 v4（96x64・側面ビュー・高精細）
// 参考画像級の作り込みを目標に、形態(form)ごとの体型＋多階調シェーディング＋
// 面のある結晶／鱗／装甲パネル／毛束、発光する目までを seed から決定論生成する。
window.CGC = window.CGC || {};
CGC.sprite = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;
  const W = 96, H = 64;

  function shade(hex, a) { const n = parseInt(hex.slice(1), 16); const r = U.clamp((n >> 16) + a, 0, 255), g = U.clamp(((n >> 8) & 255) + a, 0, 255), b = U.clamp((n & 255) + a, 0, 255); return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  function mix(a, b, t) { const na = parseInt(a.slice(1), 16), nb = parseInt(b.slice(1), 16); const r = Math.round((na >> 16) * (1 - t) + (nb >> 16) * t), g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t), bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t); return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }

  // 形態 → アーキタイプ
  const ARCH = { Beast: "quad", Reptile: "quad", Draconic: "quad", Machine: "quad", Humanoid: "biped",
    Avian: "avian", Aquatic: "aqua", Insectoid: "bug", Plant: "plant", Amorphous: "blob", Spirit: "spirit", Crystal: "crystalform" };

  function palette(creature) {
    const el = D.ELEMENTS[creature.element] || D.ELEMENTS.Metal;
    const base = el.color;
    const p = {
      fur0: mix(base, "#05060a", 0.55), fur1: shade(base, -42), fur2: base, fur3: shade(base, 42), fur4: shade(base, 80),
      rim: mix(shade(base, 80), "#ffffff", 0.45), outline: mix(base, "#05060a", 0.82),
      belly: mix(base, "#ffffff", 0.55), bellySh: mix(base, "#ffffff", 0.28),
    };
    // 翼/ヒレ/葉 は element2 か明るい同系。結晶はコントラストの出る氷ブルー既定。
    p.acc = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : shade(base, 50);
    const cool = ["Ice", "Water", "Psychic", "Light", "Thunder"].includes(creature.element);
    const cb = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : (cool ? "#9fe0ff" : "#6fc6ff");
    p.crys0 = shade(cb, -50); p.crys1 = cb; p.crys2 = mix(cb, "#ffffff", 0.5); p.crys3 = mix(cb, "#ffffff", 0.85);
    p.bone = "#efe6cf";
    p.gold0 = "#8f6a1c"; p.gold1 = "#d6a636"; p.gold2 = "#f6de84"; p.rivet = "#5c4410";
    p.eyeW = "#f6f9ff"; p.pupil = creature.rarity === "Legendary" ? mix(cb, "#ffffff", 0.4) : "#12131a"; p.eyeGlow = mix(cb, "#ffffff", 0.3);
    return p;
  }

  // 素材フラグ
  function materials(creature) {
    const e = creature.element, f = creature.form, r = creature.rarity;
    return {
      crystal: ["Ice", "Water", "Psychic", "Light", "Thunder"].includes(e) || ["Crystal", "Draconic"].includes(f) || r === "Legendary",
      metal: e === "Metal" || f === "Machine",
      fur: f === "Beast",
      scale: f === "Reptile" || f === "Draconic",
      plant: f === "Plant" || e === "Nature",
      gold: r === "Epic" || r === "Legendary",
    };
  }

  function render(canvas, creature, opts) {
    opts = opts || {};
    const ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = opts.scale || Math.max(1, Math.floor(Math.min(canvas.width / W, canvas.height / H)));
    const ox = Math.floor((canvas.width - W * scale) / 2), oy = Math.floor((canvas.height - H * scale) / 2);

    const p = palette(creature), mat = materials(creature);
    const rand = U.rng((creature.spriteSeed >>> 0) ^ 0x51ed);
    const g = new Array(W * H).fill(null);   // 色
    const tag = new Uint8Array(W * H);        // 1=body 2=belly
    const acc = new Uint8Array(W * H);        // 装飾（シェーディング対象外）
    const I = (x, y) => y * W + x;
    const setB = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) { tag[I(x, y)] = v; g[I(x, y)] = p.fur2; } };
    const setA = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) { g[I(x, y)] = c; acc[I(x, y)] = 1; } };
    const getG = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : g[I(x, y)];
    function ell(cx, cy, rx, ry, v) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) setB(cx + x, cy + y, v); }
    function box(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setB(x + i, y + j, v); }
    function triB(ax, ay, bx, by, cx, cy, v) { itri(ax, ay, bx, by, cx, cy, (x, y) => setB(x, y, v)); }
    function triA(ax, ay, bx, by, cx, cy, c) { itri(ax, ay, bx, by, cx, cy, (x, y) => setA(x, y, c)); }
    function itri(ax, ay, bx, by, cx, cy, fn) { const mnx = Math.floor(Math.min(ax, bx, cx)), mxx = Math.ceil(Math.max(ax, bx, cx)), mny = Math.floor(Math.min(ay, by, cy)), mxy = Math.ceil(Math.max(ay, by, cy)); const s = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2); for (let y = mny; y <= mxy; y++) for (let x = mnx; x <= mxx; x++) { const d1 = s(x, y, ax, ay, bx, by), d2 = s(x, y, bx, by, cx, cy), d3 = s(x, y, cx, cy, ax, ay); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) fn(x, y); } }

    // 面のある結晶スパイク
    function crystal(x, base, h, w) {
      for (let i = 0; i < h; i++) { const ww = Math.max(0, Math.round(w * (1 - i / h))), yy = base - i; for (let dx = -ww; dx <= ww; dx++) { let c = dx < 0 ? p.crys1 : p.crys0; if (dx === -ww) c = p.crys2; if (dx === 0) c = i > h * 0.5 ? p.crys2 : p.crys1; setA(x + dx, yy, c); } if (i >= h - 2) for (let dx = -ww; dx <= ww; dx++) setA(x + dx, yy, p.crys3); }
      setA(x, base - h, p.crys3); setA(x - 1, base - h + 1, p.crys2);
    }

    const meta = buildArch(ARCH[creature.form] || "quad");
    function buildArch(kind) {
      const eyes = []; let m = { eyes };
      const gy = 58; // 地面
      if (kind === "quad") {
        const long = creature.form === "Reptile", drag = creature.form === "Draconic";
        // 奥脚
        box(30, 42, 7, 15, 3); box(66, 44, 7, 13, 3);
        // 胴
        ell(52, 36, 26, 15); ell(66, 38, 15, 13); ell(36, 35, 14, 12);
        ell(28, 28, 9, 9);                 // 首
        ell(19, 24, 12, 10);               // 頭
        // マズル
        triB(2, 30, 20, 20, 20, 32, 1); triB(5, 38, 20, 32, 20, 40, 1); box(2, 30, 8, 6, 1);
        // 耳（獣/竜）
        if (!long) { triB(11, 15, 15, 1, 22, 17, 1); triB(22, 13, 27, 2, 32, 18, 1); }
        // 近脚＋爪
        box(34, 42, 8, 16, 1); box(64, 44, 8, 14, 1);
        for (const lx of [34, 64]) { setA(lx + 1, gy, p.bone); setA(lx + 4, gy, p.bone); setA(lx + 7, gy, p.bone); }
        // 尾
        const tp = [[80, 34, 7], [84, 29, 6], [87, 23, 5], [89, 17, 4], [90, 12, 3]];
        tp.forEach(([tx, ty, r]) => ell(tx, ty, r, r - 1));
        // 腹
        ell(50, 44, 16, 4, 2); triB(24, 30, 34, 28, 30, 48, 2);
        m.head = [19, 24]; eyes.push([12, 22]);
        m.hornsAt = drag ? [[16, 14], [26, 12]] : null;
        m.spineFrom = 30; m.spineTo = 78;
      } else if (kind === "avian") {
        box(44, 46, 6, 12, 3);
        ell(50, 34, 16, 18);               // 丸い体
        ell(46, 16, 11, 10);               // 頭
        triA(30, 18, 44, 15, 44, 22, p.gold1); // くちばし
        box(44, 46, 7, 12, 1); box(56, 47, 7, 11, 1);
        for (const lx of [44, 56]) { setA(lx + 1, gy, p.gold1); setA(lx + 4, gy, p.gold1); }
        // 翼
        for (let i = 0; i < 16; i++) { const wl = 14 - Math.floor(i * 0.7); triA(60, 24 + i, 60 + wl, 22 + i, 60, 26 + i, i % 2 ? p.crys1 : p.acc); }
        // 尾羽
        for (let i = 0; i < 8; i++) triA(66, 40 + i, 84, 34 + i, 66, 46 + i, i % 2 ? p.crys0 : p.crys1);
        ell(50, 40, 9, 8, 2);
        m.head = [46, 16]; eyes.push([40, 15]);
        m.spineFrom = 40; m.spineTo = 60;
      } else if (kind === "aqua") {
        ell(46, 34, 22, 16);               // ティア体
        triA(66, 34, 92, 20, 92, 48, p.crys1); triA(70, 34, 90, 26, 90, 42, p.crys2); // 尾ヒレ
        for (let i = 0; i < 10; i++) triA(44, 24 - i * 0.2, 44 + i, 14, 52, 24, i % 2 ? p.crys1 : p.crys2); // 背ビレ
        triA(40, 44, 30, 54, 52, 48, p.crys1); // 腹ビレ
        ell(44, 40, 12, 5, 2);
        m.head = [30, 30]; eyes.push([26, 30]); m.bigEye = true;
        m.spineFrom = 34; m.spineTo = 60; m.noLegs = true;
      } else if (kind === "bug") {
        // 体節
        ell(30, 34, 11, 11); ell(50, 36, 13, 12); ell(70, 34, 12, 12);
        // 脚6
        for (const lx of [26, 40, 62]) { triA(lx, 44, lx - 6, 58, lx - 2, 58, p.fur1); triA(lx + 6, 44, lx + 12, 58, lx + 8, 58, p.fur1); }
        // 触角
        triA(20, 26, 10, 10, 13, 12, p.fur1); triA(24, 24, 18, 8, 21, 12, p.fur1);
        ell(20, 30, 9, 9);                 // 頭
        m.head = [20, 30]; eyes.push([14, 28], [22, 26]); m.bigEye = true;
        m.spineFrom = 30; m.spineTo = 70;
      } else if (kind === "biped") {
        box(38, 44, 8, 14, 1); box(52, 44, 8, 14, 1);        // 脚
        ell(49, 30, 13, 16);                                  // 胴
        box(30, 26, 8, 16, 1); box(60, 26, 8, 16, 1);         // 腕
        ell(49, 12, 11, 11);                                  // 頭
        ell(49, 38, 9, 6, 2);
        m.head = [49, 12]; eyes.push([44, 11], [54, 11]);
        m.spineFrom = 40; m.spineTo = 58;
      } else if (kind === "plant") {
        box(40, 40, 6, 18, 1); box(52, 40, 6, 18, 1);         // 根/脚
        ell(48, 40, 18, 16);                                  // 球根体
        // 葉
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) triA(48 + s * (10 + i * 3), 24 - i * 3, 48 + s * (22 + i * 4), 14 - i * 4, 48 + s * 8, 26, i % 2 ? p.crys1 : p.acc);
        triA(40, 20, 48, 4, 56, 20, p.crys2);                 // 頂芽
        ell(48, 44, 12, 6, 2);
        m.head = [48, 38]; eyes.push([42, 38], [54, 38]);
        m.spineFrom = 40; m.spineTo = 56;
      } else if (kind === "blob") {
        ell(48, 40, 24, 18);
        for (let x = 24; x <= 72; x++) { if ((x + 100) % 4 < 2) { setB(x, 58, 1); setB(x, 59, 1); } }
        ell(48, 46, 16, 8, 2);
        m.head = [48, 34]; eyes.push([40, 32], [56, 32]); m.bigEye = true;
        m.spineFrom = 30; m.spineTo = 66;
      } else if (kind === "spirit") {
        ell(48, 28, 15, 16);
        for (let i = 0; i < 20; i++) { const y = 42 + i; const wob = Math.round(Math.sin(i * 0.6) * 6); for (let dx = -8 + Math.abs(wob) / 2; dx <= 8 - Math.abs(wob) / 2; dx++) setB(48 + dx + wob, y, 1); }
        m.head = [48, 24]; eyes.push([42, 22], [54, 22]); m.bigEye = true;
        m.spineFrom = 36; m.spineTo = 60; m.wisp = true;
      } else { // crystalform
        function dia(cx, cy, r) { for (let y = -r; y <= r; y++) { const ww = r - Math.abs(y); for (let x = -ww; x <= ww; x++) setB(cx + x, cy + y, 1); } }
        dia(48, 38, 20); dia(34, 30, 9); dia(64, 32, 10);
        m.head = [48, 34]; eyes.push([44, 34], [54, 34]);
        m.spineFrom = 34; m.spineTo = 64; m.crystalBody = true;
      }
      return m;
    }

    // 範囲
    let left = W, right = 0, top = H, bottom = 0;
    for (let i = 0; i < g.length; i++) if (tag[i]) { const x = i % W, y = (i / W) | 0; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }

    // === シェーディング（上左光＋リムライト） ===
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = tag[I(x, y)]; if (!t || acc[I(x, y)]) continue;
      const ny = (y - top) / (bottom - top || 1), nx = (x - left) / (right - left || 1);
      const edgeTop = !getG(x, y - 1), edgeBot = !getG(x, y + 1);
      let li = 0.5 + (0.5 - ny) * 0.72 + (0.5 - nx) * 0.28; if (edgeTop) li += 0.34;
      if (t === 2) { g[I(x, y)] = edgeBot ? p.bellySh : mix(p.belly, p.bellySh, ny * 0.5); continue; }
      g[I(x, y)] = edgeTop ? p.rim : li > 0.86 ? p.fur4 : li > 0.64 ? p.fur3 : li > 0.42 ? p.fur2 : li > 0.22 ? p.fur1 : p.fur0;
      if (edgeBot && g[I(x, y)] !== p.fur0) g[I(x, y)] = p.fur1;
    }

    // === 素材テクスチャ ===
    if (mat.scale) for (let y = top + 3; y < bottom - 1; y += 3) for (let x = left + 2; x < right; x += 4) { const xx = x + ((y / 3 | 0) % 2 ? 2 : 0); if (tag[I(xx, y)] === 1 && !acc[I(xx, y)]) { setPix(xx, y, shade(g[I(xx, y)], -22)); setPix(xx + 1, y, shade(g[I(xx, y)], -22)); } }
    if (mat.fur) for (let x = left; x <= right; x += 2) { for (let y = top; y <= bottom; y++) { if (tag[I(x, y)]) { if (rand() < 0.5) { setPix(x, y - 1, rand() < 0.5 ? p.fur1 : p.fur0); } break; } } }
    if (mat.metal) { for (let y = top + 4; y < bottom; y += 5) for (let x = left + 1; x < right; x++) if (tag[I(x, y)] === 1 && !acc[I(x, y)]) setPix(x, y, p.fur0); for (const [rx, ry] of [[left + 6, top + 6], [right - 8, top + 8], [((left + right) / 2) | 0, bottom - 8]]) { setA(rx, ry, p.gold1); setA(rx, ry - 1, p.gold2); } }
    if (mat.plant) for (let i = 0; i < 14; i++) { const x = left + ((rand() * (right - left)) | 0), y = top + ((rand() * (bottom - top)) | 0); if (tag[I(x, y)] === 1) setPix(x, y, shade(g[I(x, y)], 25)); }
    function setPix(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H && g[I(x, y)] && !acc[I(x, y)]) g[I(x, y)] = c; }

    // === 結晶（背に沿って） ===
    if (mat.crystal && meta.spineFrom != null) {
      const from = meta.spineFrom, to = meta.spineTo, n = 4 + ((rand() * 4) | 0);
      for (let k = 0; k < n; k++) {
        const bx = from + Math.round((to - from) * (k / (n - 1 || 1)));
        let by = H; for (let y = top - 2; y <= bottom; y++) if (tag[I(bx, y)]) { by = y + 1; break; }
        if (by > bottom) continue;
        const mid = 1 - Math.abs(k / (n - 1 || 1) - 0.5) * 2; // 中央ほど高い
        const h = 8 + Math.round(mid * 7) + ((rand() * 5) | 0), w = 2 + ((rand() * 2) | 0);
        crystal(bx, by, h, w);
      }
    }
    // 竜の角
    if (meta.hornsAt) meta.hornsAt.forEach(([hx, hy]) => { for (let i = 0; i < 8; i++) setA(hx + i * 0.3, hy - i, p.bone); for (let i = 0; i < 6; i++) setA(hx + 4 + i * 0.3, hy + 1 - i, p.bone); });
    // 金の環（Epic/Legendary）
    if (mat.gold && meta.head) { const [hx, hy] = meta.head; for (let x = -6; x <= 6; x++) if (getG(hx + x, hy + 8)) { setA(hx + x, hy + 8, p.gold1); setA(hx + x, hy + 7, p.gold2); } }

    // === 目 ===
    const big = creature.rarity === "Legendary" ? 6 : creature.rarity === "Epic" ? 5 : 4;
    const es = meta.bigEye ? big + 1 : big;
    meta.eyes.forEach(([ex, ey]) => {
      for (let j = 0; j < es; j++) for (let i = 0; i < es; i++) { const d = (i - es / 2) ** 2 + (j - es / 2) ** 2; if (d <= (es / 2) ** 2) setA(ex + i - (es >> 1), ey + j - (es >> 1), p.eyeW); }
      for (let j = 0; j < es - 2; j++) for (let i = 0; i < es - 2; i++) setA(ex + i - (es >> 1) + 1, ey + j - (es >> 1) + 1, p.pupil);
      setA(ex - (es >> 1) + 1, ey - (es >> 1) + 1, "#ffffff");
      if (creature.rarity === "Legendary") setA(ex + 1, ey, p.eyeGlow);
    });

    // === アウトライン ===
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (g[I(x, y)]) continue; if (getG(x - 1, y) || getG(x + 1, y) || getG(x, y - 1) || getG(x, y + 1)) g[I(x, y)] = p.outline; }

    // 描画
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g[I(x, y)]; if (!c) continue; ctx.fillStyle = c; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); }
    return canvas;
  }

  // size = 目標の高さ(px)。3:2 の横長キャンバスを返す。
  function makeCanvas(creature, size) {
    const scale = Math.max(1, Math.floor(size / H));
    const c = document.createElement("canvas");
    c.width = W * scale; c.height = H * scale; c.className = "sprite-canvas";
    render(c, creature, { scale });
    return c;
  }

  return { render, makeCanvas, GRID: H, W: W, H: H };
})();
