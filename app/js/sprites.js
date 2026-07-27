// CGC.sprites — キャラ/オブジェクトのドット絵（32x32仮想グリッド、rect構成、パレット差し替え）
window.CGC = window.CGC || {};
CGC.sprites = (function () {
  "use strict";
  const CELL = 32;
  function R(ctx, ox, oy, s, x, y, w, h, col) { if (!col) return; ctx.fillStyle = col; ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s); }

  const HERO = {
    helmet: "#e6bf42", helmetSh: "#a07c22", plume: "#e0483a", skin: "#f2c79a", skinSh: "#d79a6e",
    eye: "#14151d", tunic: "#2f6fd6", tunicSh: "#1c4b9c", belt: "#7a4a24", cape: "#cf3b3b", capeSh: "#a02f2f",
    pants: "#3a3f4b", boot: "#5a3a1c",
  };

  // 左向きはオフスクリーンに描いてから反転転写（背景を巻き込まない）
  let _buf, _bx;
  function flipDraw(ctx, ox, oy, s, paintFn) {
    const size = CELL * s;
    if (!_buf) { _buf = document.createElement("canvas"); _bx = _buf.getContext("2d"); }
    if (_buf.width !== size) { _buf.width = size; _buf.height = size; }
    _bx.imageSmoothingEnabled = false; _bx.clearRect(0, 0, size, size);
    paintFn(_bx, 0, 0);
    ctx.save(); ctx.translate(ox + size, oy); ctx.scale(-1, 1); ctx.drawImage(_buf, 0, 0); ctx.restore();
  }

  function drawHero(ctx, ox, oy, s, dir, frame, palOverride) {
    if (dir === "left") { flipDraw(ctx, ox, oy, s, (c, x, y) => paintHero(c, x, y, s, "right", frame, palOverride)); return; }
    paintHero(ctx, ox, oy, s, dir, frame, palOverride);
  }
  function paintHero(ctx, ox, oy, s, d, frame, palOverride) {
    const p = Object.assign({}, HERO, palOverride);
    R(ctx, ox, oy, s, 8, 30, 16, 2, "rgba(0,0,0,.18)"); // 影
    // 兜
    R(ctx, ox, oy, s, 14, 0, 4, 2, p.plume);
    R(ctx, ox, oy, s, 10, 2, 12, 2, p.helmet);
    R(ctx, ox, oy, s, 8, 4, 16, 4, p.helmet);
    R(ctx, ox, oy, s, 8, 7, 16, 2, p.helmetSh);
    // 頭
    if (d === "up") { R(ctx, ox, oy, s, 8, 9, 16, 6, p.helmet); R(ctx, ox, oy, s, 8, 13, 16, 2, p.helmetSh); }
    else {
      R(ctx, ox, oy, s, 9, 9, 14, 6, p.skin); R(ctx, ox, oy, s, 9, 14, 14, 1, p.skinSh);
      if (d === "down") { R(ctx, ox, oy, s, 12, 11, 2, 2, p.eye); R(ctx, ox, oy, s, 18, 11, 2, 2, p.eye); R(ctx, ox, oy, s, 15, 13, 2, 1, p.skinSh); }
      else { R(ctx, ox, oy, s, 18, 11, 2, 2, p.eye); }
    }
    // 胴（マント/チュニック）
    if (d === "up") { R(ctx, ox, oy, s, 7, 15, 18, 12, p.cape); R(ctx, ox, oy, s, 15, 15, 2, 12, p.capeSh); }
    else {
      if (d === "right") R(ctx, ox, oy, s, 6, 15, 3, 10, p.cape);
      R(ctx, ox, oy, s, 8, 15, 16, 10, p.tunic);
      R(ctx, ox, oy, s, 15, 15, 2, 8, p.tunicSh);
      R(ctx, ox, oy, s, 8, 22, 16, 2, p.belt);
    }
    // 腕
    if (d === "down") { R(ctx, ox, oy, s, 6, 16, 3, 7, p.skin); R(ctx, ox, oy, s, 23, 16, 3, 7, p.skin); }
    else if (d === "up") { R(ctx, ox, oy, s, 6, 16, 3, 7, p.capeSh); R(ctx, ox, oy, s, 23, 16, 3, 7, p.capeSh); }
    else { R(ctx, ox, oy, s, 21, 17, 4, 7, p.skin); }
    // 脚（歩行）
    const a = frame ? 2 : 0, b = frame ? 0 : 2;
    R(ctx, ox, oy, s, 9, 25, 5, 4 + a, p.pants);
    R(ctx, ox, oy, s, 18, 25, 5, 4 + b, p.pants);
    R(ctx, ox, oy, s, 9, 29 + a, 5, 2, p.boot);
    R(ctx, ox, oy, s, 18, 29 + b, 5, 2, p.boot);
  }

  const NPC = { robe: "#3aa657", robeSh: "#2b7d41", skin: "#f2c79a", skinSh: "#d79a6e", hair: "#5a3a1c", eye: "#14151d", hat: null };
  function drawNpc(ctx, ox, oy, s, dir, frame, palOverride) {
    if (dir === "left") { flipDraw(ctx, ox, oy, s, (c, x, y) => paintNpc(c, x, y, s, "right", frame, palOverride)); return; }
    paintNpc(ctx, ox, oy, s, dir, frame, palOverride);
  }
  function paintNpc(ctx, ox, oy, s, d, frame, palOverride) {
    const p = Object.assign({}, NPC, palOverride);
    R(ctx, ox, oy, s, 8, 30, 16, 2, "rgba(0,0,0,.18)");
    if (p.hat) { R(ctx, ox, oy, s, 9, 2, 14, 4, p.hat); R(ctx, ox, oy, s, 6, 6, 20, 2, p.hat); }
    else { R(ctx, ox, oy, s, 8, 3, 16, 4, p.hair); R(ctx, ox, oy, s, 7, 5, 18, 2, p.hair); }
    if (d === "up") { R(ctx, ox, oy, s, 8, 7, 16, 6, p.hair); }
    else {
      R(ctx, ox, oy, s, 9, 7, 14, 7, p.skin); R(ctx, ox, oy, s, 9, 13, 14, 1, p.skinSh);
      if (d === "down") { R(ctx, ox, oy, s, 12, 9, 2, 2, p.eye); R(ctx, ox, oy, s, 18, 9, 2, 2, p.eye); }
      else { R(ctx, ox, oy, s, 18, 9, 2, 2, p.eye); }
    }
    R(ctx, ox, oy, s, 7, 14, 18, 13, p.robe);
    R(ctx, ox, oy, s, 7, 14, 3, 13, p.robeSh);
    R(ctx, ox, oy, s, 7, 25, 18, 2, p.robeSh);
    const a = frame ? 1 : 0;
    R(ctx, ox, oy, s, 9, 27, 6, 3 + a, p.robe); R(ctx, ox, oy, s, 17, 27, 6, 4 - a, p.robe);
  }

  function mirrorCell(ctx, ox, oy, s) {
    const size = CELL * s;
    const img = ctx.getImageData(ox, oy, size, size);
    ctx.putImageData(flipImageData(img), ox, oy);
  }
  function flipImageData(img) {
    const { width: w, height: h, data } = img; const out = new ImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const si = (y * w + x) * 4, di = (y * w + (w - 1 - x)) * 4; out.data[di] = data[si]; out.data[di + 1] = data[si + 1]; out.data[di + 2] = data[si + 2]; out.data[di + 3] = data[si + 3]; }
    return out;
  }

  function makeCanvas(kind, dir, frame, scale, pal) {
    scale = scale || 3;
    const c = document.createElement("canvas"); c.width = CELL * scale; c.height = CELL * scale;
    const ctx = c.getContext("2d"); ctx.imageSmoothingEnabled = false;
    (kind === "npc" ? drawNpc : drawHero)(ctx, 0, 0, scale, dir || "down", frame || 0, pal);
    return c;
  }

  const PRESETS = {
    villager: { robe: "#3aa657", robeSh: "#2b7d41", hair: "#5a3a1c" },
    villager2: { robe: "#c56b3a", robeSh: "#9a4f28", hair: "#2b2b2b" },
    scientist: { robe: "#e6ebf2", robeSh: "#b9c2d0", hair: "#3a3f4b" },
    elder: { robe: "#7a4fb0", robeSh: "#5a3888", hair: "#d8d8d8" },
    guard: { robe: "#8a94a6", robeSh: "#5f6a78", hair: "#3a2a18", hat: "#8a94a6" },
    girl: { robe: "#e06aa0", robeSh: "#b04a7c", hair: "#8a5a2a" },
  };

  return { CELL, drawHero, drawNpc, makeCanvas, mirrorCell, PRESETS };
})();
