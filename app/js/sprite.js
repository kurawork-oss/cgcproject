// CGC.sprite — seed から左右対称のドット絵クリーチャーを手続き生成
// AI画像生成は無料枠が限られるため、β版では seed 由来の procedural sprite で「見た目」を表現する。
window.CGC = window.CGC || {};
CGC.sprite = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data;

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = U.clamp(r, 0, 255); g = U.clamp(g, 0, 255); b = U.clamp(b, 0, 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // クリーチャー1体分のドット行列を生成（グリッド gx×gy、左右対称）
  function buildGrid(seed, opts) {
    opts = opts || {};
    const rand = U.rng(seed);
    const gy = 12, gxHalf = 6, gx = gxHalf * 2;
    const density = 0.42 + rand() * 0.18 + (opts.detail || 0) * 0.03;
    const grid = Array.from({ length: gy }, () => new Array(gx).fill(0));

    // 体の塊を作る：中心寄りほど埋まりやすい
    for (let y = 0; y < gy; y++) {
      for (let x = 0; x < gxHalf; x++) {
        const cy = (y + 0.5) / gy - 0.5;
        const cx = (x + 0.5) / gxHalf - 0.9;
        const dist = Math.sqrt(cx * cx + cy * cy);
        const p = density * (1.15 - dist);
        const on = rand() < p ? 1 : 0;
        grid[y][x] = on;
        grid[y][gx - 1 - x] = on; // 左右対称
      }
    }
    // 連結性を軽く補強（穴を埋める）
    for (let y = 1; y < gy - 1; y++) {
      for (let x = 1; x < gxHalf; x++) {
        if (!grid[y][x] && grid[y - 1][x] && grid[y + 1][x]) {
          grid[y][x] = 1; grid[y][gx - 1 - x] = 1;
        }
      }
    }
    return grid;
  }

  // グリッドを canvas に描画。色は属性から。目を1〜2個。進化(stage)で装飾。
  function render(canvas, creature, opts) {
    opts = opts || {};
    const scale = opts.scale || Math.floor(canvas.width / 24) || 6;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const seed = creature.spriteSeed >>> 0;
    const stage = creature.stage || 1;
    const grid = buildGrid(seed, { detail: stage - 1 });
    const gy = grid.length, gx = grid[0].length;

    const el = D.ELEMENTS[creature.element] || D.ELEMENTS.Metal;
    const base = el.color;
    const rand = U.rng(seed ^ 0x9e3779b9);
    const secondary = D.ELEMENTS[creature.element2] ? D.ELEMENTS[creature.element2].color : shade(base, -40);

    // 描画オフセット（中央寄せ）
    const w = gx * scale, h = gy * scale;
    const ox = Math.floor((canvas.width - w) / 2);
    const oy = Math.floor((canvas.height - h) / 2);

    for (let y = 0; y < gy; y++) {
      for (let x = 0; x < gx; x++) {
        if (!grid[y][x]) continue;
        // 縁は暗く、内側は明るく → 立体感
        const edge = !grid[y - 1] || !grid[y - 1][x] || !grid[y + 1] || !grid[y + 1][x] ||
          !grid[y][x - 1] || !grid[y][x + 1];
        let col = edge ? shade(base, -55) : base;
        if (rand() < 0.14) col = secondary; // まだら模様
        ctx.fillStyle = col;
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }

    // 目：上部の埋まったセルに配置
    const eyeRow = 3 + Math.floor(rand() * 2);
    const eyeCol = 2 + Math.floor(rand() * 2);
    ctx.fillStyle = "#0b0e14";
    const drawEye = (cx) => {
      const px = ox + cx * scale, py = oy + eyeRow * scale;
      ctx.fillStyle = "#f4f7ff";
      ctx.fillRect(px, py, scale, scale);
      ctx.fillStyle = creature.rarity === "Legendary" ? el.color : "#0b0e14";
      ctx.fillRect(px + Math.floor(scale * 0.25), py + Math.floor(scale * 0.25),
        Math.ceil(scale * 0.5), Math.ceil(scale * 0.5));
    };
    if (grid[eyeRow] && grid[eyeRow][eyeCol]) drawEye(eyeCol);
    if (grid[eyeRow] && grid[eyeRow][gx - 1 - eyeCol]) drawEye(gx - 1 - eyeCol);

    // 進化・レア装飾（角/棘）
    if (stage >= 2 || creature.rarity === "Epic" || creature.rarity === "Legendary") {
      ctx.fillStyle = shade(secondary, 30);
      for (let x = 0; x < gx; x++) {
        if (grid[1] && grid[1][x] && rand() < 0.4) {
          ctx.fillRect(ox + x * scale, oy, scale, scale);
        }
      }
    }
    return canvas;
  }

  // 便利: 指定サイズの canvas を作って返す
  function makeCanvas(creature, size) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    c.className = "sprite-canvas";
    render(c, creature, { scale: Math.floor(size / 24) });
    return c;
  }

  return { render, makeCanvas };
})();
