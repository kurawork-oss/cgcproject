// CGC.sprite — クリーチャーの手続きドット絵 v5（96x64・識別しやすいシルエット重視）
// 形態(form)ごとに「何の生き物か」が伝わる象徴的な造形＋多階調シェーディング＋結晶/鱗/装甲/毛。
window.CGC = window.CGC || {};
CGC.sprite = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;
  const W = 96, H = 64;

  function shade(hex, a) { const n = parseInt(hex.slice(1), 16); const r = U.clamp((n >> 16) + a, 0, 255), g = U.clamp(((n >> 8) & 255) + a, 0, 255), b = U.clamp((n & 255) + a, 0, 255); return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  function mix(a, b, t) { const na = parseInt(a.slice(1), 16), nb = parseInt(b.slice(1), 16); const r = Math.round((na >> 16) * (1 - t) + (nb >> 16) * t), g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t), bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t); return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1); }

  const ARCH = { Beast: "beast", Reptile: "reptile", Draconic: "dragon", Machine: "mech", Humanoid: "biped",
    Avian: "avian", Aquatic: "aqua", Insectoid: "bug", Plant: "plant", Amorphous: "slime", Spirit: "ghost", Crystal: "crystalform" };

  function palette(creature) {
    const el = D.ELEMENTS[creature.element] || D.ELEMENTS.Metal;
    const base = el.color;
    const p = { fur0: mix(base, "#05060a", 0.55), fur1: shade(base, -42), fur2: base, fur3: shade(base, 42), fur4: shade(base, 82),
      rim: mix(shade(base, 82), "#ffffff", 0.5), outline: mix(base, "#04050a", 0.85),
      belly: mix(base, "#fff", 0.58), bellySh: mix(base, "#fff", 0.28) };
    p.acc = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : shade(base, 55);
    const cool = ["Ice", "Water", "Psychic", "Light", "Thunder"].includes(creature.element);
    const cb = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : (cool ? "#9fe0ff" : "#6fc6ff");
    p.crys0 = shade(cb, -50); p.crys1 = cb; p.crys2 = mix(cb, "#fff", 0.5); p.crys3 = mix(cb, "#fff", 0.85);
    p.bone = "#efe6cf"; p.gold1 = "#d6a636"; p.gold2 = "#f6de84"; p.beak = "#e0a63a";
    p.eyeW = "#f8fbff"; p.pupil = creature.rarity === "Legendary" ? mix(cb, "#fff", 0.35) : "#141626"; p.glow = mix(cb, "#fff", 0.3);
    return p;
  }
  function materials(creature) {
    const e = creature.element, f = creature.form, r = creature.rarity;
    return { crystal: ["Ice", "Water", "Psychic", "Light", "Thunder"].includes(e) || ["Crystal", "Draconic"].includes(f) || r === "Legendary",
      metal: e === "Metal" || f === "Machine", fur: f === "Beast", scale: f === "Reptile" || f === "Draconic",
      plant: f === "Plant", gold: r === "Epic" || r === "Legendary" };
  }

  function render(canvas, creature, opts) {
    opts = opts || {};
    const ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = opts.scale || Math.max(1, Math.floor(Math.min(canvas.width / W, canvas.height / H)));
    const ox = Math.floor((canvas.width - W * scale) / 2), oy = Math.floor((canvas.height - H * scale) / 2);
    const p = palette(creature), mat = materials(creature);
    const rand = U.rng((creature.spriteSeed >>> 0) ^ 0x51ed);
    const g = new Array(W * H).fill(null), tag = new Uint8Array(W * H), acc = new Uint8Array(W * H);
    const I = (x, y) => y * W + x;
    const setB = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) { tag[I(x, y)] = v; g[I(x, y)] = p.fur2; } };
    const setA = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) { g[I(x, y)] = c; acc[I(x, y)] = 1; tag[I(x, y)] = 0; } };
    const getG = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : g[I(x, y)];
    function ell(cx, cy, rx, ry, v) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) setB(cx + x, cy + y, v || 1); }
    function box(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setB(x + i, y + j, v || 1); }
    function itri(ax, ay, bx, by, cx, cy, fn) { const mnx = Math.floor(Math.min(ax, bx, cx)), mxx = Math.ceil(Math.max(ax, bx, cx)), mny = Math.floor(Math.min(ay, by, cy)), mxy = Math.ceil(Math.max(ay, by, cy)); const s = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2); for (let y = mny; y <= mxy; y++) for (let x = mnx; x <= mxx; x++) { const d1 = s(x, y, ax, ay, bx, by), d2 = s(x, y, bx, by, cx, cy), d3 = s(x, y, cx, cy, ax, ay); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) fn(x, y); } }
    const triB = (ax, ay, bx, by, cx, cy, v) => itri(ax, ay, bx, by, cx, cy, (x, y) => setB(x, y, v || 1));
    const triA = (ax, ay, bx, by, cx, cy, c) => itri(ax, ay, bx, by, cx, cy, (x, y) => setA(x, y, c));
    function leg(x, top, w, h, back) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setB(x + i, top + j, back ? 3 : 1); for (let i = 0; i < w; i++) setA(x + i, top + h - 1, back ? shade(p.fur0, -10) : p.bone); }
    function crystal(x, base, h, w) { for (let i = 0; i < h; i++) { const ww = Math.max(0, Math.round(w * (1 - i / h))), yy = base - i; for (let dx = -ww; dx <= ww; dx++) { let c = dx < 0 ? p.crys1 : p.crys0; if (dx === -ww) c = p.crys2; if (dx === 0) c = i > h * 0.5 ? p.crys2 : p.crys1; setA(x + dx, yy, c); } if (i >= h - 2) for (let dx = -ww; dx <= ww; dx++) setA(x + dx, yy, p.crys3); } setA(x, base - h, p.crys3); }

    const GND = 60;
    const eyes = [], meta = { eyes };
    const kind = ARCH[creature.form] || "beast";

    if (kind === "beast") {
      leg(26, 44, 5, 15, true); leg(70, 45, 5, 14, true);      // 奥脚
      ell(50, 34, 22, 11); ell(66, 35, 11, 10); ell(34, 33, 11, 10); // 胴・尻・胸
      // 首・頭
      triB(24, 22, 34, 30, 32, 34); ell(19, 21, 10, 9);
      triB(2, 26, 18, 16, 18, 28); box(2, 24, 7, 6);            // マズル
      triB(9, 14, 12, 0, 18, 16); triB(19, 13, 23, 1, 28, 16);  // 耳
      leg(32, 44, 6, 16); leg(62, 44, 6, 16);                   // 近脚（間に隙間）
      const tp = [[76, 30, 6], [81, 24, 5], [85, 18, 4], [87, 12, 3]]; tp.forEach(([x, y, r]) => ell(x, y, r, r - 1)); // 房尾
      ell(48, 42, 15, 4, 2);                                    // 腹
      meta.head = [19, 21]; eyes.push([13, 20]); meta.spineFrom = 30; meta.spineTo = 72;
      if (mat.fur) for (let x = 24; x <= 74; x += 2) for (let y = 20; y < 46; y++) if (tag[I(x, y)]) { setB(x, y - 1, 1); break; }
    } else if (kind === "reptile") {
      leg(24, 48, 5, 10, true); leg(60, 49, 5, 9, true);
      ell(46, 40, 24, 8); ell(30, 39, 10, 8);                   // 低く長い胴
      // 長い尾
      for (let i = 0; i < 22; i++) { const r = Math.max(1, 6 - (i / 4 | 0)); ell(68 + i * 1.1, 40 - i * 0.3, r, r); }
      ell(18, 38, 9, 6); triB(2, 40, 16, 34, 16, 43);           // ワニ口
      leg(28, 46, 5, 12); leg(56, 46, 5, 12);
      // 背ビレ（三角の連なり）
      for (let x = 26; x <= 64; x += 6) triA(x, 33, x + 3, 26, x + 6, 33, p.crys1);
      ell(44, 45, 14, 3, 2);
      meta.head = [16, 38]; eyes.push([12, 36]); meta.spineFrom = 0; meta.spineTo = 0;
    } else if (kind === "dragon") {
      leg(30, 46, 6, 13, true); leg(66, 47, 6, 12, true);
      // 大きな翼（膜＋骨）
      triA(56, 30, 92, 6, 70, 30, p.acc); triA(58, 30, 90, 14, 78, 34, mix(p.acc, "#fff", 0.2));
      for (const [wx, wy] of [[92, 6], [86, 12], [80, 18]]) itri(58, 30, wx, wy, 58, 30, () => {}); // (struts drawn below)
      setA(58, 30, p.outline);
      ell(52, 36, 20, 11); ell(66, 37, 11, 10); ell(36, 33, 11, 10);
      triB(22, 24, 34, 30, 32, 36); ell(18, 22, 10, 9);         // 長い首＋頭
      triB(2, 28, 18, 18, 18, 30); box(2, 26, 7, 6);            // 有角の顔
      // 角
      for (let i = 0; i < 9; i++) setA(12 + i * 0.3, 14 - i, p.bone);
      for (let i = 0; i < 7; i++) setA(20 + i * 0.3, 15 - i, p.bone);
      leg(34, 45, 6, 15); leg(62, 45, 6, 15);
      for (let i = 0; i < 18; i++) { const r = Math.max(1, 5 - (i / 5 | 0)); ell(72 + i * 1.0, 34 + i * 0.3, r, r); } // 尾
      triA(84, 44, 96, 40, 92, 52, p.acc);                      // 尾の先の膜
      ell(50, 42, 14, 4, 2);
      meta.head = [18, 22]; eyes.push([12, 21]); meta.spineFrom = 34; meta.spineTo = 66;
    } else if (kind === "avian") {
      leg(44, 50, 3, 9); leg(54, 50, 3, 9);                     // 細い脚
      for (const lx of [44, 54]) { setA(lx - 1, GND, p.beak); setA(lx + 2, GND, p.beak); setA(lx + 4, GND, p.beak); }
      ell(50, 36, 16, 17);                                       // まるい体
      ell(44, 16, 11, 10);                                       // 頭
      triA(28, 16, 42, 13, 42, 21, p.beak);                     // くちばし
      // 折りたたんだ翼
      for (let i = 0; i < 10; i++) triA(52, 28 + i, 66 - i, 26 + i, 52, 32 + i, i % 2 ? p.acc : shade(p.acc, -25));
      for (let i = 0; i < 6; i++) triA(60, 46 + i, 78, 40 + i, 60, 50 + i, i % 2 ? p.crys0 : p.crys1); // 尾羽
      ell(50, 42, 8, 7, 2);
      meta.head = [44, 16]; eyes.push([39, 15]); meta.spineFrom = 40; meta.spineTo = 58;
    } else if (kind === "aqua") {
      ell(44, 34, 20, 14);                                       // 魚体
      triA(62, 34, 92, 18, 88, 34, p.crys1); triA(62, 34, 88, 50, 92, 34, p.crys1); // 三日月尾ビレ
      triA(66, 34, 84, 26, 84, 42, mix(p.crys1, "#fff", 0.25));
      for (let i = 0; i < 12; i++) triA(40 - i * 0.3, 22, 40 + i, 12, 50, 22, i % 2 ? p.crys1 : p.crys2); // 背ビレ
      triA(38, 44, 28, 54, 50, 48, p.crys1);                     // 胸ビレ
      ell(42, 40, 10, 4, 2);
      meta.head = [30, 32]; eyes.push([26, 31]); meta.bigEye = true;
      setA(20, 36, p.outline); setA(21, 36, p.outline);          // 口
      meta.spineFrom = 34; meta.spineTo = 58;
    } else if (kind === "bug") {
      for (const lx of [24, 40, 60]) { triA(lx, 42, lx - 8, 60, lx - 4, 60, p.fur1); triA(lx + 6, 42, lx + 14, 60, lx + 10, 60, p.fur1); } // 6脚
      ell(66, 34, 13, 11); ell(48, 35, 12, 11); ell(28, 33, 10, 10); // 3体節
      triA(16, 26, 6, 8, 10, 12, p.fur1); triA(22, 24, 16, 6, 20, 11, p.fur1); // 触角
      triA(14, 34, 6, 30, 8, 38, p.fur0);                        // 大顎
      meta.head = [26, 32]; eyes.push([18, 30], [24, 28]); meta.bigEye = true; meta.spineFrom = 40; meta.spineTo = 72;
    } else if (kind === "biped") {
      leg(38, 46, 8, 13); leg(52, 46, 8, 13);
      for (const lx of [38, 52]) setA(lx, GND, p.bone);
      ell(48, 32, 13, 14);                                       // 胴
      box(28, 26, 8, 17); box(60, 26, 8, 17);                    // 腕
      for (const ax of [28, 60]) ell(ax + 4, 43, 4, 3);          // 手
      ell(48, 13, 11, 11);                                       // 頭
      ell(48, 38, 8, 6, 2);
      meta.head = [48, 13]; eyes.push([43, 12], [53, 12]); meta.spineFrom = 40; meta.spineTo = 56;
    } else if (kind === "plant") {
      box(42, 42, 5, 17); box(50, 42, 5, 17);                   // 根
      ell(48, 42, 16, 15);                                       // 球根の体
      box(46, 20, 5, 16);                                        // 茎
      // 花びら
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; triA(48 + Math.cos(a) * 6, 14 + Math.sin(a) * 6, 48 + Math.cos(a) * 15, 14 + Math.sin(a) * 15, 48 + Math.cos(a + 0.5) * 8, 14 + Math.sin(a + 0.5) * 8, k % 2 ? p.acc : p.crys1); }
      ell(48, 14, 4, 4); setA(48, 14, p.gold2);                 // 花芯
      for (const s of [-1, 1]) triA(48 + s * 12, 40, 48 + s * 26, 32, 48 + s * 14, 46, p.crys1); // 葉
      ell(48, 46, 11, 5, 2);
      meta.head = [48, 42]; eyes.push([42, 42], [54, 42]); meta.spineFrom = 0; meta.spineTo = 0;
    } else if (kind === "slime") {
      // スライム：底が広いドーム
      for (let y = 0; y <= 26; y++) { const w = Math.round(Math.sqrt(1 - (y / 30) ** 2) * 26) + Math.round(y / 26 * 4); for (let x = -w; x <= w; x++) setB(48 + x, 56 - y, 1); }
      box(20, 55, 56, 3, 1);
      ell(40, 30, 6, 5, 2); setA(38, 28, p.rim);                // 光沢
      meta.head = [48, 42]; eyes.push([40, 40], [56, 40]); meta.bigEye = true;
      setA(44, 48, p.outline); setA(45, 49, p.outline); setA(46, 49, p.outline); setA(47, 48, p.outline); // 口
      meta.spineFrom = 0; meta.spineTo = 0;
    } else if (kind === "ghost") {
      ell(48, 28, 16, 16);                                       // 丸い上半身
      box(32, 28, 32, 18, 1);
      for (let x = -16; x <= 16; x++) { const wob = 6 - Math.abs((x % 10) - 5); setB(48 + x, 46 + wob * 0.6, 1); for (let y = 30; y < 46 + wob * 0.6; y++) setB(48 + x, y, 1); } // 裾ギザギザ
      for (const s of [-1, 1]) ell(48 + s * 16, 34, 4, 6);      // 腕
      meta.head = [48, 26]; eyes.push([41, 26], [55, 26]); meta.bigEye = true; meta.ghost = true;
      meta.spineFrom = 0; meta.spineTo = 0;
    } else if (kind === "mech") {
      leg(36, 46, 7, 13); leg(53, 46, 7, 13);                   // 脚
      for (const lx of [36, 53]) box(lx - 1, GND - 1, 9, 2, 1);
      box(30, 24, 36, 22, 1);                                    // 箱型ボディ
      box(38, 8, 20, 14, 1);                                     // 頭
      setA(58, 4, p.crys2); box(57, 2, 2, 6, 1);                // アンテナ
      // レンズ目（発光）
      for (let x = 41; x <= 55; x++) for (let y = 12; y <= 18; y++) setA(x, y, mix(p.crys1, "#000", 0.15));
      for (let x = 43; x <= 53; x++) for (let y = 13; y <= 17; y++) setA(x, y, p.crys2);
      setA(46, 14, "#ffffff");
      box(26, 30, 6, 10, 1); box(64, 30, 6, 10, 1);             // 腕
      meta.head = [48, 15]; meta.customEye = true; meta.spineFrom = 34; meta.spineTo = 62; meta.mech = 1;
    } else { // crystalform
      function dia(cx, cy, r, v) { for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); for (let x = -w; x <= w; x++) setB(cx + x, cy + y, v || 1); } }
      dia(48, 38, 18); dia(32, 30, 10); dia(64, 30, 11); dia(48, 16, 9);
      meta.head = [48, 40]; eyes.push([43, 40], [54, 40]); meta.spineFrom = 30; meta.spineTo = 66; meta.crystalBody = 1;
    }

    // 範囲
    let left = W, right = 0, top = H, bottom = 0;
    for (let i = 0; i < g.length; i++) if (tag[i]) { const x = i % W, y = (i / W) | 0; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }

    // シェーディング
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = tag[I(x, y)]; if (!t || acc[I(x, y)]) continue;
      const ny = (y - top) / (bottom - top || 1), nx = (x - left) / (right - left || 1);
      const edgeTop = !getG(x, y - 1), edgeBot = !getG(x, y + 1);
      let li = 0.5 + (0.5 - ny) * 0.7 + (0.5 - nx) * 0.28; if (edgeTop) li += 0.34;
      if (t === 2) { g[I(x, y)] = edgeBot ? p.bellySh : mix(p.belly, p.bellySh, ny * 0.5); continue; }
      if (t === 3) { g[I(x, y)] = mix(p.fur0, p.fur1, 0.4); continue; }   // 奥脚
      g[I(x, y)] = edgeTop ? p.rim : li > 0.86 ? p.fur4 : li > 0.64 ? p.fur3 : li > 0.42 ? p.fur2 : li > 0.22 ? p.fur1 : p.fur0;
      if (edgeBot && g[I(x, y)] !== p.fur0) g[I(x, y)] = p.fur1;
    }
    if (meta.ghost) for (let i = 0; i < g.length; i++) if (tag[i] === 1) g[i] = mix(g[i], "#ffffff", 0.18);

    // テクスチャ
    function setPix(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H && g[I(x, y)] && !acc[I(x, y)] && tag[I(x, y)] === 1) g[I(x, y)] = c; }
    if (mat.scale) for (let y = top + 3; y < bottom - 1; y += 3) for (let x = left + 2; x < right; x += 4) { const xx = x + ((y / 3 | 0) % 2 ? 2 : 0); setPix(xx, y, shade(g[I(xx, y)] || p.fur2, -24)); }
    if (mat.metal) for (let y = top + 5; y < bottom; y += 6) for (let x = left + 1; x < right; x++) setPix(x, y, p.fur0);

    // 結晶（背）
    if (mat.crystal && meta.spineTo > meta.spineFrom) {
      const from = meta.spineFrom, to = meta.spineTo, n = 4 + ((rand() * 4) | 0);
      for (let k = 0; k < n; k++) { const bx = from + Math.round((to - from) * (k / (n - 1 || 1))); let by = H; for (let y = top - 2; y <= bottom; y++) if (tag[I(bx, y)] === 1) { by = y + 1; break; } if (by > bottom) continue; const mid = 1 - Math.abs(k / (n - 1 || 1) - 0.5) * 2; crystal(bx, by, 8 + Math.round(mid * 7) + ((rand() * 4) | 0), 2 + ((rand() * 2) | 0)); }
    }
    if (mat.gold && meta.head && !meta.mech) { const [hx, hy] = meta.head; for (let x = -6; x <= 6; x++) if (getG(hx + x, hy + 8)) { setA(hx + x, hy + 8, p.gold1); setA(hx + x, hy + 7, p.gold2); } }

    // 目
    if (!meta.customEye) {
      const big = creature.rarity === "Legendary" ? 6 : creature.rarity === "Epic" ? 5 : 4;
      const es = meta.bigEye ? big + 1 : big;
      meta.eyes.forEach(([ex, ey]) => {
        for (let j = 0; j < es; j++) for (let i = 0; i < es; i++) { if ((i - es / 2) ** 2 + (j - es / 2) ** 2 <= (es / 2) ** 2) setA(ex + i - (es >> 1), ey + j - (es >> 1), meta.ghost ? "#20243a" : p.eyeW); }
        for (let j = 0; j < es - 2; j++) for (let i = 0; i < es - 2; i++) setA(ex + i - (es >> 1) + 1, ey + j - (es >> 1) + 1, p.pupil);
        setA(ex - (es >> 1) + 1, ey - (es >> 1) + 1, "#ffffff");
      });
    }

    // アウトライン
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (g[I(x, y)]) continue; if (getG(x - 1, y) || getG(x + 1, y) || getG(x, y - 1) || getG(x, y + 1)) g[I(x, y)] = p.outline; }

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g[I(x, y)]; if (!c) continue; ctx.fillStyle = c; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); }
    return canvas;
  }

  function makeCanvas(creature, size) {
    const scale = Math.max(1, Math.floor(size / H));
    const c = document.createElement("canvas");
    c.width = W * scale; c.height = H * scale; c.className = "sprite-canvas";
    render(c, creature, { scale });
    return c;
  }
  return { render, makeCanvas, GRID: H, W: W, H: H };
})();
