// CGC.sprites — キャラ／オブジェクトのドット絵（16x16仮想グリッドを rect で構成）
// 手続き描画にすることで文字数ずれの事故を防ぎ、パレット差し替えでNPCを量産できる。
window.CGC = window.CGC || {};
CGC.sprites = (function () {
  "use strict";
  const CELL = 16;

  function R(ctx, ox, oy, s, x, y, w, h, col) {
    if (!col) return;
    ctx.fillStyle = col;
    ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s);
  }

  const HERO = {
    helmet: "#e0b93e", helmetSh: "#9a7a24", skin: "#f2c79a", skinSh: "#d79a6e",
    eye: "#14151d", tunic: "#2f6fd6", tunicSh: "#1c4b9c", cape: "#cf3b3b",
    pants: "#3a3f4b", boot: "#6b4a24", outline: "#14151d",
  };

  // dir: 'down'|'up'|'left'|'right'  frame: 0|1
  function drawHero(ctx, ox, oy, s, dir, frame, palOverride) {
    const p = Object.assign({}, HERO, palOverride);
    const flip = dir === "left";
    const d = flip ? "right" : dir;
    // 影
    R(ctx, ox, oy, s, 4, 15, 8, 1, "rgba(0,0,0,.18)");
    // 兜
    R(ctx, ox, oy, s, 5, 1, 6, 1, p.helmet);
    R(ctx, ox, oy, s, 4, 2, 8, 2, p.helmet);
    R(ctx, ox, oy, s, 4, 4, 8, 1, p.helmetSh);
    // 頭
    if (d === "up") {
      R(ctx, ox, oy, s, 4, 5, 8, 3, p.helmet);
      R(ctx, ox, oy, s, 4, 7, 8, 1, p.helmetSh);
    } else {
      R(ctx, ox, oy, s, 5, 5, 6, 3, p.skin);
      R(ctx, ox, oy, s, 5, 7, 6, 1, p.skinSh);
      if (d === "down") {
        R(ctx, ox, oy, s, 6, 6, 1, 1, p.eye);
        R(ctx, ox, oy, s, 9, 6, 1, 1, p.eye);
      } else { // right(またはleftを反転)
        R(ctx, ox, oy, s, 9, 6, 1, 1, p.eye);
      }
    }
    // 胴
    const torso = d === "up" ? p.cape : p.tunic;
    R(ctx, ox, oy, s, 4, 8, 8, 5, torso);
    if (d === "up") { R(ctx, ox, oy, s, 7, 8, 1, 5, "#a82f2f"); }
    else { R(ctx, ox, oy, s, 7, 8, 2, 5, p.tunicSh); }
    // マント（横向き時は背中側に）
    if (d === "right") R(ctx, ox, oy, s, 3, 8, 1, 4, p.cape);
    // 腕
    if (d === "down") {
      R(ctx, ox, oy, s, 3, 9, 1, 3, p.skin);
      R(ctx, ox, oy, s, 12, 9, 1, 3, p.skin);
    } else if (d === "up") {
      R(ctx, ox, oy, s, 3, 9, 1, 3, p.cape);
      R(ctx, ox, oy, s, 12, 9, 1, 3, p.cape);
    } else {
      R(ctx, ox, oy, s, 11, 9, 2, 3, p.skin); // 前腕
    }
    // 脚（frameで歩行）
    const a = frame ? 1 : 0, b = frame ? 0 : 1;
    R(ctx, ox, oy, s, 5, 13, 2, 2 + a, p.pants);
    R(ctx, ox, oy, s, 9, 13, 2, 2 + b, p.pants);
    R(ctx, ox, oy, s, 5, 15 + a, 2, 1, p.boot);
    R(ctx, ox, oy, s, 9, 15 + b, 2, 1, p.boot);

    if (flip) mirrorCell(ctx, ox, oy, s);
  }

  // NPC（ローブ＋頭）。palで職業表現（村人/科学者/長老/衛兵など）
  const NPC = { robe: "#3aa657", robeSh: "#2b7d41", skin: "#f2c79a", skinSh: "#d79a6e",
    hair: "#5a3a1c", eye: "#14151d", hat: null };
  function drawNpc(ctx, ox, oy, s, dir, frame, palOverride) {
    const p = Object.assign({}, NPC, palOverride);
    const flip = dir === "left";
    const d = flip ? "right" : dir;
    R(ctx, ox, oy, s, 4, 15, 8, 1, "rgba(0,0,0,.18)");
    // 髪/帽子
    if (p.hat) { R(ctx, ox, oy, s, 4, 1, 8, 3, p.hat); R(ctx, ox, oy, s, 3, 4, 10, 1, p.hat); }
    else { R(ctx, ox, oy, s, 4, 2, 8, 2, p.hair); }
    // 頭
    if (d === "up") { R(ctx, ox, oy, s, 4, 4, 8, 3, p.hair); }
    else {
      R(ctx, ox, oy, s, 5, 4, 6, 4, p.skin);
      R(ctx, ox, oy, s, 5, 7, 6, 1, p.skinSh);
      if (d === "down") { R(ctx, ox, oy, s, 6, 5, 1, 1, p.eye); R(ctx, ox, oy, s, 9, 5, 1, 1, p.eye); }
      else { R(ctx, ox, oy, s, 9, 5, 1, 1, p.eye); }
    }
    // ローブ
    R(ctx, ox, oy, s, 4, 8, 8, 6, p.robe);
    R(ctx, ox, oy, s, 4, 8, 2, 6, p.robeSh);
    R(ctx, ox, oy, s, 4, 13, 8, 1, p.robeSh);
    // 裾（歩行で揺れ）
    const a = frame ? 1 : 0;
    R(ctx, ox, oy, s, 5, 14, 2, 1 + a, p.robe);
    R(ctx, ox, oy, s, 9, 14, 2, 2 - a, p.robe);
    if (flip) mirrorCell(ctx, ox, oy, s);
  }

  // 16x16セルを水平反転（left向き用）
  function mirrorCell(ctx, ox, oy, s) {
    const size = CELL * s;
    const img = ctx.getImageData(ox, oy, size, size);
    ctx.save();
    ctx.putImageData(flipImageData(img), ox, oy);
    ctx.restore();
  }
  function flipImageData(img) {
    const { width: w, height: h, data } = img;
    const out = new ImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const si = (y * w + x) * 4, di = (y * w + (w - 1 - x)) * 4;
        out.data[di] = data[si]; out.data[di + 1] = data[si + 1];
        out.data[di + 2] = data[si + 2]; out.data[di + 3] = data[si + 3];
      }
    }
    return out;
  }

  // キャラ用キャンバス生成（メニュー等）
  function makeCanvas(kind, dir, frame, scale, pal) {
    scale = scale || 3;
    const c = document.createElement("canvas");
    c.width = CELL * scale; c.height = CELL * scale;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    (kind === "npc" ? drawNpc : drawHero)(ctx, 0, 0, scale, dir || "down", frame || 0, pal);
    return c;
  }

  // NPCパレット・プリセット
  const PRESETS = {
    villager: { robe: "#3aa657", robeSh: "#2b7d41", hair: "#5a3a1c" },
    villager2: { robe: "#c56b3a", robeSh: "#9a4f28", hair: "#2b2b2b" },
    scientist: { robe: "#e6ebf2", robeSh: "#b9c2d0", hair: "#3a3f4b", hat: null },
    elder: { robe: "#7a4fb0", robeSh: "#5a3888", hair: "#d8d8d8" },
    guard: { robe: "#8a94a6", robeSh: "#5f6a78", hair: "#3a2a18", hat: "#8a94a6" },
    girl: { robe: "#e06aa0", robeSh: "#b04a7c", hair: "#8a5a2a" },
  };

  return { CELL, drawHero, drawNpc, makeCanvas, mirrorCell, PRESETS };
})();
