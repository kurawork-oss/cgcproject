// CGC.sprites — キャラ/オブジェクトのドット絵 v2（40x40グリッド・陰影/装甲・パレット差し替え）
window.CGC = window.CGC || {};
CGC.sprites = (function () {
  "use strict";
  const CELL = 40;
  function R(ctx, ox, oy, s, x, y, w, h, col) { if (!col) return; ctx.fillStyle = col; ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s); }

  const HERO = {
    helmet: "#e6bf42", helmetLt: "#f4d968", helmetSh: "#a07c22", plume: "#e0483a",
    skin: "#f2c79a", skinSh: "#d79a6e", eye: "#14151d",
    tunic: "#2f6fd6", tunicLt: "#4a8ae6", tunicSh: "#1c4b9c", belt: "#7a4a24", buckle: "#e6bf42",
    cape: "#cf3b3b", capeSh: "#9c2c2c", pants: "#3a3f4b", boot: "#5a3a1c", outline: "#14151d",
  };

  let _buf, _bx;
  function flipDraw(ctx, ox, oy, s, paintFn) {
    const size = CELL * s;
    if (!_buf) { _buf = document.createElement("canvas"); _bx = _buf.getContext("2d"); }
    if (_buf.width !== size) { _buf.width = size; _buf.height = size; }
    _bx.imageSmoothingEnabled = false; _bx.clearRect(0, 0, size, size);
    paintFn(_bx, 0, 0);
    ctx.save(); ctx.translate(ox + size, oy); ctx.scale(-1, 1); ctx.drawImage(_buf, 0, 0); ctx.restore();
  }

  function drawHero(ctx, ox, oy, s, dir, frame, pal) {
    if (dir === "left") { flipDraw(ctx, ox, oy, s, (c, x, y) => paintHero(c, x, y, s, "right", frame, pal)); return; }
    paintHero(ctx, ox, oy, s, dir, frame, pal);
  }
  function paintHero(ctx, ox, oy, s, d, frame, palO) {
    const p = Object.assign({}, HERO, palO);
    R(ctx, ox, oy, s, 11, 37, 18, 3, "rgba(0,0,0,.2)");
    // 兜
    R(ctx, ox, oy, s, 17, 0, 5, 3, p.plume);
    R(ctx, ox, oy, s, 12, 3, 16, 3, p.helmet);
    R(ctx, ox, oy, s, 10, 6, 20, 4, p.helmet);
    R(ctx, ox, oy, s, 12, 4, 7, 2, p.helmetLt);
    R(ctx, ox, oy, s, 9, 10, 22, 2, p.helmetSh);
    // 頭
    if (d === "up") { R(ctx, ox, oy, s, 10, 10, 20, 9, p.helmet); R(ctx, ox, oy, s, 10, 17, 20, 2, p.helmetSh); }
    else {
      R(ctx, ox, oy, s, 11, 11, 18, 8, p.skin); R(ctx, ox, oy, s, 11, 18, 18, 1, p.skinSh);
      if (d === "down") { R(ctx, ox, oy, s, 14, 13, 3, 3, p.eye); R(ctx, ox, oy, s, 23, 13, 3, 3, p.eye); R(ctx, ox, oy, s, 19, 15, 2, 3, p.skinSh); R(ctx, ox, oy, s, 17, 18, 6, 1, p.skinSh); }
      else { R(ctx, ox, oy, s, 23, 13, 3, 3, p.eye); R(ctx, ox, oy, s, 27, 15, 2, 2, p.skinSh); }
    }
    R(ctx, ox, oy, s, 16, 19, 8, 2, p.skin); // 首
    // 胴
    if (d === "up") { R(ctx, ox, oy, s, 9, 20, 22, 15, p.cape); R(ctx, ox, oy, s, 19, 20, 2, 15, p.capeSh); R(ctx, ox, oy, s, 9, 20, 22, 2, p.capeSh); }
    else {
      if (d === "right") R(ctx, ox, oy, s, 7, 20, 4, 13, p.cape);
      R(ctx, ox, oy, s, 10, 20, 20, 13, p.tunic);
      R(ctx, ox, oy, s, 10, 20, 20, 2, p.tunicLt);
      R(ctx, ox, oy, s, 19, 22, 2, 9, p.tunicSh);
      R(ctx, ox, oy, s, 7, 21, 4, 5, p.tunicSh); R(ctx, ox, oy, s, 29, 21, 4, 5, p.tunicSh); // 肩当て
      R(ctx, ox, oy, s, 10, 30, 20, 3, p.belt); R(ctx, ox, oy, s, 18, 30, 4, 3, p.buckle);
    }
    // 腕
    if (d === "down") { R(ctx, ox, oy, s, 6, 22, 4, 9, p.skin); R(ctx, ox, oy, s, 30, 22, 4, 9, p.skin); R(ctx, ox, oy, s, 6, 29, 4, 2, p.skinSh); R(ctx, ox, oy, s, 30, 29, 4, 2, p.skinSh); }
    else if (d === "up") { R(ctx, ox, oy, s, 6, 22, 4, 9, p.capeSh); R(ctx, ox, oy, s, 30, 22, 4, 9, p.capeSh); }
    else { R(ctx, ox, oy, s, 28, 22, 5, 9, p.skin); R(ctx, ox, oy, s, 28, 29, 5, 2, p.skinSh); }
    // 脚（歩行）
    const a = frame ? 2 : 0, b = frame ? 0 : 2;
    R(ctx, ox, oy, s, 12, 33, 6, 4 + a, p.pants); R(ctx, ox, oy, s, 22, 33, 6, 4 + b, p.pants);
    R(ctx, ox, oy, s, 12, 37 + a, 6, 3, p.boot); R(ctx, ox, oy, s, 22, 37 + b, 6, 3, p.boot);
  }

  const NPC = { robe: "#3aa657", robeLt: "#57c274", robeSh: "#2b7d41", skin: "#f2c79a", skinSh: "#d79a6e", hair: "#5a3a1c", eye: "#14151d", hat: null };
  function drawNpc(ctx, ox, oy, s, dir, frame, pal) {
    if (dir === "left") { flipDraw(ctx, ox, oy, s, (c, x, y) => paintNpc(c, x, y, s, "right", frame, pal)); return; }
    paintNpc(ctx, ox, oy, s, dir, frame, pal);
  }
  function paintNpc(ctx, ox, oy, s, d, frame, palO) {
    const p = Object.assign({}, NPC, palO);
    R(ctx, ox, oy, s, 11, 37, 18, 3, "rgba(0,0,0,.2)");
    if (p.hat) { R(ctx, ox, oy, s, 12, 2, 16, 5, p.hat); R(ctx, ox, oy, s, 8, 7, 24, 2, p.hat); }
    else { R(ctx, ox, oy, s, 11, 3, 18, 5, p.hair); R(ctx, ox, oy, s, 9, 7, 22, 2, p.hair); }
    if (d === "up") { R(ctx, ox, oy, s, 11, 9, 18, 8, p.hair); }
    else {
      R(ctx, ox, oy, s, 11, 9, 18, 9, p.skin); R(ctx, ox, oy, s, 11, 17, 18, 1, p.skinSh);
      if (d === "down") { R(ctx, ox, oy, s, 15, 12, 3, 3, p.eye); R(ctx, ox, oy, s, 23, 12, 3, 3, p.eye); }
      else { R(ctx, ox, oy, s, 23, 12, 3, 3, p.eye); }
    }
    R(ctx, ox, oy, s, 9, 18, 22, 17, p.robe);
    R(ctx, ox, oy, s, 9, 18, 4, 17, p.robeSh);
    R(ctx, ox, oy, s, 9, 18, 22, 2, p.robeLt);
    R(ctx, ox, oy, s, 9, 33, 22, 2, p.robeSh);
    const a = frame ? 1 : 0;
    R(ctx, ox, oy, s, 11, 35, 8, 3 + a, p.robe); R(ctx, ox, oy, s, 21, 35, 8, 4 - a, p.robe);
  }

  function makeCanvas(kind, dir, frame, scale, pal) {
    scale = scale || 3;
    const c = document.createElement("canvas"); c.width = CELL * scale; c.height = CELL * scale;
    const ctx = c.getContext("2d"); ctx.imageSmoothingEnabled = false;
    (kind === "npc" ? drawNpc : drawHero)(ctx, 0, 0, scale, dir || "down", frame || 0, pal);
    return c;
  }

  const PRESETS = {
    villager: { robe: "#3aa657", robeLt: "#57c274", robeSh: "#2b7d41", hair: "#5a3a1c" },
    villager2: { robe: "#c56b3a", robeLt: "#dd8a55", robeSh: "#9a4f28", hair: "#2b2b2b" },
    scientist: { robe: "#e6ebf2", robeLt: "#ffffff", robeSh: "#b9c2d0", hair: "#3a3f4b" },
    elder: { robe: "#7a4fb0", robeLt: "#9a6fd0", robeSh: "#5a3888", hair: "#d8d8d8" },
    guard: { robe: "#8a94a6", robeLt: "#a6b0c0", robeSh: "#5f6a78", hair: "#3a2a18", hat: "#8a94a6" },
    girl: { robe: "#e06aa0", robeLt: "#f28abb", robeSh: "#b04a7c", hair: "#8a5a2a" },
  };

  return { CELL, drawHero, drawNpc, makeCanvas, PRESETS };
})();
