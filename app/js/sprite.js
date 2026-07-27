// CGC.sprite — クリーチャーの手続きドット絵（形態ベースの体型＋陰影、左右対称）
// seedから決定論的に「世界に一体」を生成。形態(form)で頭/胴/脚/角/翼/ヒレ等を作り分ける。
window.CGC = window.CGC || {};
CGC.sprite = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;
  const G = 24; // 24x24 仮想グリッド

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = U.clamp(r, 0, 255); g = U.clamp(g, 0, 255); b = U.clamp(b, 0, 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const mix = (a, b, t) => {
    const na = parseInt(a.slice(1), 16), nb = parseInt(b.slice(1), 16);
    const r = Math.round((na >> 16) * (1 - t) + (nb >> 16) * t);
    const g = Math.round(((na >> 8) & 255) * (1 - t) + ((nb >> 8) & 255) * t);
    const bl = Math.round((na & 255) * (1 - t) + (nb & 255) * t);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  };

  // 形態プロファイル
  const FORM = {
    Beast: { legs: 4, ears: 1, tail: 1, headR: 5, bodyRx: 7, bodyRy: 5 },
    Avian: { legs: 2, wings: 1, beak: 1, headR: 4, bodyRx: 5, bodyRy: 6, tailfan: 1 },
    Aquatic: { legs: 0, fins: 1, tailfin: 1, headR: 4, bodyRx: 6, bodyRy: 5, teardrop: 1 },
    Insectoid: { legs: 6, antennae: 1, headR: 4, bodyRx: 5, bodyRy: 6, segment: 1 },
    Reptile: { legs: 4, tail: 1, headR: 4, bodyRx: 8, bodyRy: 4, low: 1 },
    Draconic: { legs: 4, wings: 1, horns: 1, tail: 1, headR: 5, bodyRx: 7, bodyRy: 6 },
    Humanoid: { legs: 2, arms: 1, headR: 4, bodyRx: 4, bodyRy: 7, upright: 1 },
    Machine: { legs: 2, antenna: 1, boxy: 1, headR: 4, bodyRx: 6, bodyRy: 6 },
    Plant: { legs: 0, leaves: 1, headR: 4, bodyRx: 5, bodyRy: 6, bulb: 1 },
    Amorphous: { legs: 0, blob: 1, headR: 0, bodyRx: 8, bodyRy: 7 },
    Spirit: { legs: 0, wisp: 1, headR: 5, bodyRx: 5, bodyRy: 6 },
    Crystal: { legs: 0, crystal: 1, headR: 0, bodyRx: 7, bodyRy: 8 },
  };

  // 値: 0空 1胴 2腹(明) 3翼/ヒレ(副色) 4角/牙(骨) 5脚
  function buildMask(creature) {
    const rand = U.rng(creature.spriteSeed >>> 0);
    const f = FORM[creature.form] || FORM.Beast;
    const mask = new Int8Array(G * G);
    const cx = 11.5;
    const scaleV = 0.9 + rand() * 0.25;
    const bodyRx = Math.round(f.bodyRx * scaleV);
    const bodyRy = Math.round(f.bodyRy * scaleV);
    const bodyCy = f.low ? 15 : (f.upright ? 15 : 14);
    const set = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < G && y >= 0 && y < G) mask[y * G + x] = v; };
    const setSym = (x, y, v) => { set(cx - 0.5 - x, y, v); set(cx + 0.5 + x, y, v); };
    function ellipse(ccx, ccy, rx, ry, v, only) {
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) { const gx = Math.round(ccx + x), gy = Math.round(ccy + y); if (gx >= 0 && gx < G && gy >= 0 && gy < G) { if (!only || mask[gy * G + gx] === 0) mask[gy * G + gx] = v; } }
      }
    }
    function roundRect(ccx, ccy, rx, ry, v) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { if (Math.abs(x) === rx && Math.abs(y) === ry) continue; set(ccx + x, ccy + y, v); } }

    // 胴
    if (f.boxy) roundRect(cx, bodyCy, bodyRx, bodyRy, 1);
    else if (f.crystal) diamond(bodyRx, bodyCy);
    else ellipse(cx, bodyCy - (f.teardrop ? 1 : 0), bodyRx, bodyRy, 1);
    if (f.teardrop) ellipse(cx, bodyCy - bodyRy, Math.round(bodyRx * 0.5), Math.round(bodyRy * 0.5), 1);

    function diamond(r, ccy) { for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); for (let x = -w; x <= w; x++) set(cx + x, ccy + y, 1); } }

    // 頭
    let headCy = bodyCy - bodyRy - (f.headR ? f.headR - 2 : 0);
    if (f.headR) { ellipse(cx, headCy, f.headR, f.headR, 1); }
    else { headCy = bodyCy - Math.round(bodyRy * 0.6); }

    // 脚
    if (f.legs) {
      const legY = bodyCy + bodyRy - 1;
      const spread = f.legs >= 4 ? [bodyRx - 1, 2] : [Math.round(bodyRx * 0.5)];
      const positions = f.legs >= 6 ? [bodyRx - 1, Math.round(bodyRx * 0.4), 1] : (f.legs >= 4 ? [bodyRx - 1, 2] : [Math.round(bodyRx * 0.55)]);
      positions.forEach((dx) => { for (let y = 0; y < 3; y++) { setSym(dx, legY + y, 5); } });
    }
    // 尾
    if (f.tail) { for (let i = 0; i < 5; i++) set(cx + bodyRx - 1 + i * 0.6, bodyCy + i * 0.4, 1); }
    if (f.tailfin) { for (let y = -3; y <= 3; y++) { const w = 3 - Math.abs(y); for (let x = 0; x <= w; x++) set(cx + bodyRx - 1 + x, bodyCy + y, 3); } }
    if (f.tailfan) { for (let y = 0; y < 5; y++) setSym(y * 0.7, bodyCy + bodyRy - 1 + y, 3); }

    // 翼
    if (f.wings) { for (let y = 0; y < 6; y++) { const w = 5 - Math.floor(y * 0.7); for (let x = 0; x < w; x++) setSym(bodyRx + x, headCy + 2 + y, 3); } }
    // ヒレ
    if (f.fins) { for (let y = 0; y < 4; y++) setSym(bodyRx - 1 + y * 0.5, bodyCy + y, 3); }
    // 角
    if (f.horns) { for (let y = 0; y < 4; y++) setSym(1 + y * 0.4, headCy - f.headR - y, 4); }
    // 耳
    if (f.ears) { for (let y = 0; y < 3; y++) setSym(f.headR - 1 - y * 0.3, headCy - f.headR - y, 1); }
    // 触角
    if (f.antennae) { for (let y = 0; y < 4; y++) setSym(1 + y * 0.5, headCy - f.headR - y, 4); }
    // 葉（植物）
    if (f.leaves) { for (let y = 0; y < 5; y++) setSym(y * 0.8, bodyCy - bodyRy - 1 - y, 3); }
    // 触手/裾（不定形・霊）
    if (f.wisp || f.blob) { for (let x = -bodyRx; x <= bodyRx; x++) { if ((x + 100) % 2 === 0) set(cx + x, bodyCy + bodyRy, 1); if (f.wisp && (x + 100) % 3 === 0) set(cx + x, bodyCy + bodyRy + 1, 1); } }

    // 腹（明色領域）
    if (!f.crystal && !f.boxy) ellipse(cx, bodyCy + 1, Math.max(2, bodyRx - 3), Math.max(2, bodyRy - 2), 2, true);

    return { mask, headCy, headR: f.headR || 4, bodyCy, bodyRx, f };
  }

  function render(canvas, creature, opts) {
    opts = opts || {};
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = opts.scale || Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / G));
    const ox = Math.floor((canvas.width - G * scale) / 2);
    const oy = Math.floor((canvas.height - G * scale) / 2);

    const info = buildMask(creature);
    const mask = info.mask;
    const rand = U.rng((creature.spriteSeed ^ 0x9e3779b9) >>> 0);
    const el = D.ELEMENTS[creature.element] || D.ELEMENTS.Metal;
    const base = el.color;
    const light = shade(base, 45), dark = shade(base, -50);
    const outline = mix(base, "#0a0c12", 0.72);
    const belly = mix(base, "#ffffff", 0.5);
    const sec = creature.element2 && D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : shade(base, -20);
    const bone = "#efe6cf";

    const isBorder = (x, y) => {
      if (!mask[y * G + x]) return false;
      return !mask[(y - 1) * G + x] || !mask[(y + 1) * G + x] || !mask[y * G + x - 1] || !mask[y * G + x + 1] ||
        x === 0 || y === 0 || x === G - 1 || y === G - 1;
    };
    function put(x, y, col) { ctx.fillStyle = col; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); }

    for (let y = 1; y < G - 1; y++) {
      for (let x = 1; x < G - 1; x++) {
        const v = mask[y * G + x];
        if (!v) continue;
        if (isBorder(x, y)) { put(x, y, v === 3 ? mix(sec, "#0a0c12", 0.6) : v === 4 ? "#b9ac86" : outline); continue; }
        let col;
        if (v === 5) col = dark;                       // 脚
        else if (v === 4) col = bone;                  // 角
        else if (v === 3) col = rand() < 0.5 ? sec : shade(sec, 20); // 翼/ヒレ
        else if (v === 2) col = rand() < 0.3 ? mix(belly, base, 0.3) : belly; // 腹
        else {
          const t = (y - (info.headCy - info.headR)) / (info.bodyCy + info.bodyRx); // 上明→下暗
          col = mix(light, dark, U.clamp(t, 0, 1) * 0.9);
          if (rand() < 0.10) col = shade(sec, 10);     // まだら
        }
        put(x, y, col);
      }
    }

    // 目
    const eyeY = info.headCy - 1;
    const big = creature.rarity === "Legendary" || creature.rarity === "Epic";
    const es = big ? 2 : 1;
    const eyeDx = Math.max(1, Math.round(info.headR * 0.5));
    [-1, 1].forEach((s) => {
      const ex = Math.round(11.5 + s * eyeDx - (s < 0 ? es - 1 : 0));
      if (mask[eyeY * G + ex]) {
        for (let j = 0; j < es + 1; j++) for (let i = 0; i < es; i++) put(ex + i, eyeY - 1 + j, "#f4f7ff");
        put(ex + (s < 0 ? 0 : es - 1), eyeY, creature.rarity === "Legendary" ? light : "#12131a");
      }
    });
    return canvas;
  }

  function makeCanvas(creature, size) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    c.className = "sprite-canvas";
    render(c, creature, { scale: Math.max(1, Math.floor(size / G)) });
    return c;
  }

  return { render, makeCanvas, GRID: G };
})();
