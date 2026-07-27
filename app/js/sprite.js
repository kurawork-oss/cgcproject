// CGC.sprite — クリーチャーの手続きドット絵 v3（高解像度40グリッド・立体陰影・結晶/毛/装甲・発光目）
// seedから決定論的に「世界に一体」を生成。形態(form)で体型、属性(element)で色と質感を作り分ける。
window.CGC = window.CGC || {};
CGC.sprite = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;
  const G = 40; // 40x40 仮想グリッド（従来24から解像度アップ）

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = U.clamp((n >> 16) + amt, 0, 255), g = U.clamp(((n >> 8) & 255) + amt, 0, 255), b = U.clamp((n & 255) + amt, 0, 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function mix(a, b, t) {
    const na = parseInt(a.slice(1), 16), nb = parseInt(b.slice(1), 16);
    const r = Math.round((na >> 16) * (1 - t) + (nb >> 16) * t);
    const g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t);
    const bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  // 形態プロファイル（40グリッド基準）
  const FORM = {
    Beast: { legs: 4, ears: 1, tail: 2, headR: 8, bodyRx: 12, bodyRy: 8, snout: 1, fur: 1 },
    Avian: { legs: 2, wings: 1, beak: 1, headR: 7, bodyRx: 8, bodyRy: 10, tailfan: 1 },
    Aquatic: { legs: 0, fins: 1, tailfin: 1, headR: 7, bodyRx: 10, bodyRy: 9, teardrop: 1 },
    Insectoid: { legs: 6, antennae: 1, headR: 6, bodyRx: 8, bodyRy: 10, segment: 1 },
    Reptile: { legs: 4, tail: 2, headR: 7, bodyRx: 13, bodyRy: 7, low: 1, snout: 1 },
    Draconic: { legs: 4, wings: 1, horns: 1, tail: 2, headR: 8, bodyRx: 12, bodyRy: 10, snout: 1 },
    Humanoid: { legs: 2, arms: 1, headR: 6, bodyRx: 7, bodyRy: 12, upright: 1 },
    Machine: { legs: 2, antenna: 1, boxy: 1, headR: 6, bodyRx: 10, bodyRy: 10, plates: 1 },
    Plant: { legs: 0, leaves: 1, headR: 6, bodyRx: 8, bodyRy: 11, bulb: 1 },
    Amorphous: { legs: 0, blob: 1, headR: 0, bodyRx: 13, bodyRy: 12 },
    Spirit: { legs: 0, wisp: 1, headR: 8, bodyRx: 8, bodyRy: 10 },
    Crystal: { legs: 0, crystal: 2, headR: 0, bodyRx: 11, bodyRy: 13 },
  };

  // 値: 0空 1胴 2腹 3翼/ヒレ/葉(accent) 4角/牙(bone) 5脚
  function buildMask(creature) {
    const rand = U.rng((creature.spriteSeed >>> 0) ^ 0x51ed);
    const f = FORM[creature.form] || FORM.Beast;
    const mask = new Int8Array(G * G);
    const cx = 19.5;
    const sv = 0.92 + rand() * 0.2;
    const bRx = Math.round(f.bodyRx * sv), bRy = Math.round(f.bodyRy * sv);
    const bodyCy = f.low ? 25 : 23;
    const set = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < G && y >= 0 && y < G) mask[y * G + x] = v; };
    const setSym = (x, y, v) => { set(cx - 0.5 - x, y, v); set(cx + 0.5 + x, y, v); };
    function ellipse(ccx, ccy, rx, ry, v, only) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) { const gx = Math.round(ccx + x), gy = Math.round(ccy + y); if (gx >= 0 && gx < G && gy >= 0 && gy < G && (!only || mask[gy * G + gx] === 0)) mask[gy * G + gx] = v; } }
    function diamond(r, ccy) { for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); for (let x = -w; x <= w; x++) set(cx + x, ccy + y, 1); } }
    function rrect(ccx, ccy, rx, ry, v) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { if (Math.abs(x) >= rx - 1 && Math.abs(y) >= ry - 1) continue; set(ccx + x, ccy + y, v); } }

    // 胴
    if (f.boxy) rrect(cx, bodyCy, bRx, bRy, 1);
    else if (f.crystal) diamond(bRx, bodyCy);
    else ellipse(cx, bodyCy - (f.teardrop ? 2 : 0), bRx, bRy, 1);
    if (f.teardrop) ellipse(cx, bodyCy - bRy, Math.round(bRx * 0.55), Math.round(bRy * 0.55), 1);

    // 頭
    let headCy = bodyCy - bRy - (f.headR ? f.headR - 3 : 0);
    let headCx = cx;
    if (f.headR) {
      if (f.snout) { headCx = cx - Math.round(bRx * 0.35); ellipse(headCx, headCy, f.headR, f.headR - 1, 1); ellipse(headCx - f.headR + 1, headCy + 1, Math.round(f.headR * 0.5), Math.round(f.headR * 0.42), 1); }
      else ellipse(headCx, headCy, f.headR, f.headR, 1);
    } else headCy = bodyCy - Math.round(bRy * 0.6);

    // 脚
    if (f.legs) {
      const legY = bodyCy + bRy - 2, legH = f.low ? 6 : 8;
      const pos = f.legs >= 6 ? [bRx - 2, Math.round(bRx * 0.45), 2] : (f.legs >= 4 ? [bRx - 2, Math.round(bRx * 0.35)] : [Math.round(bRx * 0.5)]);
      pos.forEach((dx) => { for (let y = 0; y < legH; y++) { const wob = y > legH - 3 ? 1 : 0; for (let w = 0; w <= wob; w++) setSym(dx + w, legY + y, 5); } });
    }
    // 尾
    if (f.tail) { const dir = 1; for (let i = 0; i < 10; i++) { const tw = Math.max(1, 4 - Math.floor(i / 3)); for (let w = -tw; w <= tw; w++) set(cx + (bRx - 2 + i * 0.55) * dir, bodyCy - 2 + i * 0.5 + w * 0.5, 1); } }
    if (f.tailfin) for (let y = -5; y <= 5; y++) { const w = 5 - Math.abs(y); for (let x = 0; x <= w; x++) set(cx + bRx - 2 + x, bodyCy + y, 3); }
    if (f.tailfan) for (let y = 0; y < 8; y++) setSym(y * 0.8, bodyCy + bRy - 2 + y, 3);
    // 翼
    if (f.wings) for (let y = 0; y < 11; y++) { const w = 9 - Math.floor(y * 0.7); for (let x = 0; x < w; x++) setSym(bRx - 1 + x, headCy + 3 + y, 3); }
    // ヒレ
    if (f.fins) for (let y = 0; y < 7; y++) setSym(bRx - 2 + y * 0.5, bodyCy + y - 2, 3);
    // 角
    if (f.horns) for (let y = 0; y < 8; y++) setSym(2 + y * 0.5, headCy - f.headR - y, 4);
    // 耳
    if (f.ears) for (let y = 0; y < 6; y++) setSym(f.headR - 2 - y * 0.3, headCy - f.headR + 1 - y, 1);
    // 触角
    if (f.antennae) for (let y = 0; y < 8; y++) setSym(2 + y * 0.6, headCy - f.headR - y, 4);
    // 葉
    if (f.leaves) for (let y = 0; y < 9; y++) setSym(y * 0.9, bodyCy - bRy - 1 - y, 3);
    // 触手/裾
    if (f.wisp || f.blob) for (let x = -bRx; x <= bRx; x++) { if ((x + 100) % 3 === 0) { set(cx + x, bodyCy + bRy, 1); set(cx + x, bodyCy + bRy + 1, 1); } if (f.wisp && (x + 100) % 4 === 0) set(cx + x, bodyCy + bRy + 2, 1); }

    // 腹（明色）
    if (!f.crystal && !f.boxy && !f.blob) ellipse(cx, bodyCy + 2, Math.max(3, bRx - 5), Math.max(3, bRy - 3), 2, true);

    return { mask, headCx: Math.round(headCx), headCy: Math.round(headCy), headR: f.headR || 6, bodyCy, bRx, bRy, cx, f };
  }

  function render(canvas, creature, opts) {
    opts = opts || {};
    const ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = opts.scale || Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / G));
    const ox = Math.floor((canvas.width - G * scale) / 2), oy = Math.floor((canvas.height - G * scale) / 2);
    const info = buildMask(creature), mask = info.mask;
    const rand = U.rng((creature.spriteSeed ^ 0x9e3779b9) >>> 0);

    const el = D.ELEMENTS[creature.element] || D.ELEMENTS.Metal;
    const base = el.color;
    const light = shade(base, 48), light2 = mix(shade(base, 70), "#ffffff", 0.25);
    const dark = shade(base, -48), dark2 = shade(base, -85);
    const outline = mix(base, "#04050a", 0.82);
    const belly = mix(base, "#ffffff", 0.55);
    const sec = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : shade(base, 20);
    const accent = mix(sec, "#ffffff", 0.15), accentTip = mix(accent, "#ffffff", 0.55);
    const bone = "#efe6cf";

    // 範囲
    let left = G, right = 0, top = G, bottom = 0;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (mask[y * G + x] === 1 || mask[y * G + x] === 2) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
    const put = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); };
    const at = (x, y) => (x < 0 || y < 0 || x >= G || y >= G) ? 0 : mask[y * G + x];

    // 外周アウトライン（シルエットの外側1px）
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      if (at(x, y)) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x - 1, y - 1) || at(x + 1, y - 1)) put(x, y, outline);
    }
    // 本体
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const v = mask[y * G + x]; if (!v) continue;
      const rim = (!at(x, y - 1) || !at(x - 1, y)); // 上・左の縁 → リムライト
      let col;
      if (v === 3) col = rand() < 0.5 ? accent : shade(accent, -22);
      else if (v === 4) col = bone;
      else if (v === 5) { const ty = (y - top) / (bottom - top || 1); col = mix(dark, dark2, ty * 0.6); }
      else {
        const tx = (x - left) / (right - left || 1), ty = (y - top) / (bottom - top || 1);
        let li = (1 - ty) * 0.55 + (1 - tx) * 0.45 + (rand() - 0.5) * 0.12;
        li = U.clamp(li, 0, 1);
        col = li > 0.82 ? light2 : li > 0.62 ? light : li > 0.4 ? base : li > 0.2 ? dark : dark2;
        if (v === 2) col = mix(belly, base, ty * 0.4);
        if (rand() < 0.06) col = shade(accent, 6); // まだら
      }
      if (rim && v !== 5) col = v === 3 ? accentTip : mix(col, light2, 0.5);
      put(x, y, col);
    }

    // 結晶（氷/雷/水/霊/光/鋼 or Crystal/Draconic or レジェンド）
    const crystals = ["Ice", "Thunder", "Water", "Psychic", "Light", "Metal"].includes(creature.element) || ["Crystal", "Draconic"].includes(creature.form) || creature.rarity === "Legendary" || info.f.crystal;
    if (crystals) {
      const cols = [];
      for (let x = left; x <= right; x++) { for (let y = top; y <= bottom; y++) { if (mask[y * G + x] === 1) { cols.push([x, y]); break; } } }
      const n = 4 + ((rand() * 4) | 0);
      for (let k = 0; k < n; k++) {
        const [sx, sy] = cols[(rand() * cols.length) | 0] || [Math.round(info.cx), top];
        const h = 3 + ((rand() * 5) | 0);
        for (let i = 0; i < h; i++) { const w = Math.max(0, Math.round((h - i) * 0.4)); for (let dx = -w; dx <= w; dx++) put(sx + dx, sy - 1 - i, i >= h - 1 ? accentTip : accent); put(sx, sy - 1 - i, i >= h - 2 ? accentTip : mix(accent, "#ffffff", 0.15)); }
        put(sx - 1, sy - 1, outline); put(sx + 1, sy - 1, outline);
      }
    } else if (info.f.fur) {
      // 毛のトゲトゲ（背・尾の縁）
      for (let x = left; x <= right; x += 2) { for (let y = top; y <= bottom; y++) { if (mask[y * G + x] === 1) { if (rand() < 0.6) { put(x, y - 1, rand() < 0.5 ? dark : base); if (rand() < 0.4) put(x, y - 2, dark); } break; } } }
    }
    if (info.f.plates) { // 機械のパネル線
      for (let y = top + 3; y < bottom; y += 4) for (let x = left + 1; x < right; x++) if (mask[y * G + x] === 1) put(x, y, dark2);
    }

    // 目
    const big = creature.rarity === "Legendary" ? 4 : creature.rarity === "Epic" ? 3 : 2;
    const eyeY = info.headCy - 1;
    const dxs = info.f.snout ? [info.headR - 3] : [-1, 1];
    const bases = info.f.snout ? [info.headCx] : [info.headCx];
    if (info.headR) {
      const positions = info.f.snout ? [[info.headCx + 1, eyeY]] : [[info.headCx - Math.max(2, info.headR - 3), eyeY], [info.headCx + Math.max(2, info.headR - 3), eyeY]];
      positions.forEach(([ex, ey]) => {
        for (let j = 0; j < big; j++) for (let i = 0; i < big; i++) put(ex + i - (big >> 1), ey + j - (big >> 1), "#0d0f16");
        const pupil = creature.rarity === "Legendary" ? light2 : mix(base, "#ffffff", 0.7);
        for (let j = 0; j < big - 1; j++) for (let i = 0; i < big - 1; i++) put(ex + i - (big >> 1), ey + j - (big >> 1), pupil);
        put(ex - (big >> 1), ey - (big >> 1), "#ffffff");
      });
    }
    return canvas;
  }

  function makeCanvas(creature, size) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size; c.className = "sprite-canvas";
    render(c, creature, { scale: Math.max(1, Math.floor(size / G)) });
    return c;
  }

  return { render, makeCanvas, GRID: G };
})();
