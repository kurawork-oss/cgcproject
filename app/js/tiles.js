// CGC.tiles — 32x32タイルのアトラスを手続き生成し、マップ描画に blit する（高解像度）
window.CGC = window.CGC || {};
CGC.tiles = (function () {
  "use strict";
  const T = 32;

  const ID = {
    GRASS: 0, GRASS2: 1, PATH: 2, WATER: 3, TREE: 4, ROCK: 5, FLOOR: 6, WALL: 7,
    ROOF: 8, ROOF2: 9, DOOR: 10, SAND: 11, BRIDGE: 12, DFLOOR: 13, DWALL: 14,
    STAIRS: 15, SIGN: 16, CHEST: 17, CHESTO: 18, FENCE: 19, FLOWER: 20, TGRASS: 21,
    COUNTER: 22, INNBED: 23, PORTAL: 24,
  };
  const COUNT = 25;
  const PASS = {}; [0, 1, 2, 6, 10, 11, 12, 13, 15, 18, 20, 21, 24].forEach((i) => (PASS[i] = true));
  const ENC = {}; [0, 1, 11, 13, 21].forEach((i) => (ENC[i] = true));

  let atlas = null;
  function p(ctx, ox, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(ox + x, y, w, h); }

  function grassBase(ctx, ox, rnd, tufts) {
    p(ctx, ox, 0, 0, T, T, "#4fa052");
    p(ctx, ox, 0, 0, T, T, "#4fa052");
    for (let i = 0; i < 26; i++) { const x = (rnd() * 31) | 0, y = (rnd() * 31) | 0; p(ctx, ox, x, y, 1, 1, rnd() < 0.5 ? "#458d47" : "#5cb35f"); }
    for (let i = 0; i < (tufts || 6); i++) { const x = 2 + ((rnd() * 27) | 0), y = 4 + ((rnd() * 24) | 0); p(ctx, ox, x, y, 1, 3, "#3f8442"); p(ctx, ox, x - 1, y + 1, 1, 2, "#3f8442"); p(ctx, ox, x + 1, y + 1, 1, 2, "#3f8442"); }
  }

  function paint(ctx, ox, id) {
    const rnd = mulberry(id * 9301 + 49297);
    switch (id) {
      case ID.GRASS: grassBase(ctx, ox, rnd, 5); break;
      case ID.GRASS2: grassBase(ctx, ox, rnd, 12); break;
      case ID.TGRASS: {
        p(ctx, ox, 0, 0, T, T, "#3f8a44");
        for (let i = 0; i < 26; i++) { const x = (rnd() * 30) | 0, h = 8 + ((rnd() * 14) | 0); const c = rnd() < 0.5 ? "#357539" : "#5aad5c"; p(ctx, ox, x, T - h, 1, h, c); p(ctx, ox, x + 1, T - h + 2, 1, h - 2, c); }
        break;
      }
      case ID.FLOWER: {
        grassBase(ctx, ox, rnd, 4);
        const cols = ["#e85d75", "#ffd23c", "#f4f7ff", "#8a5cff"];
        for (let i = 0; i < 4; i++) { const x = 4 + ((rnd() * 24) | 0), y = 5 + ((rnd() * 20) | 0), c = cols[(rnd() * cols.length) | 0]; p(ctx, ox, x, y + 2, 1, 3, "#2f7a3a"); p(ctx, ox, x - 1, y, 3, 3, c); p(ctx, ox, x, y - 1, 1, 5, c); p(ctx, ox, x, y + 1, 1, 1, "#fff6c0"); }
        break;
      }
      case ID.PATH: {
        p(ctx, ox, 0, 0, T, T, "#cdac6e");
        for (let i = 0; i < 40; i++) { const x = (rnd() * 31) | 0, y = (rnd() * 31) | 0; p(ctx, ox, x, y, 1, 1, rnd() < 0.5 ? "#bd9b5e" : "#dcc186"); }
        for (let i = 0; i < 5; i++) { const x = 3 + ((rnd() * 24) | 0), y = 3 + ((rnd() * 24) | 0); p(ctx, ox, x, y, 3, 2, "#b8965a"); }
        break;
      }
      case ID.SAND: {
        p(ctx, ox, 0, 0, T, T, "#e3d296");
        for (let i = 0; i < 22; i++) p(ctx, ox, (rnd() * 31) | 0, (rnd() * 31) | 0, 1, 1, "#cdbb7c");
        break;
      }
      case ID.WATER: {
        p(ctx, ox, 0, 0, T, T, "#2f7fd0");
        p(ctx, ox, 0, 6, T, 4, "#3f92e0"); p(ctx, ox, 0, 20, T, 4, "#2a72c0");
        for (let i = 0; i < 6; i++) { const y = 3 + i * 5; p(ctx, ox, 3 + ((rnd() * 12) | 0), y, 6, 1, "#8fc4f5"); p(ctx, ox, 18 + ((rnd() * 8) | 0), y + 2, 4, 1, "#8fc4f5"); }
        break;
      }
      case ID.BRIDGE: {
        p(ctx, ox, 0, 0, T, T, "#9a6634");
        for (let y = 0; y < T; y += 8) { p(ctx, ox, 0, y, T, 1, "#6b4420"); p(ctx, ox, 0, y + 7, T, 1, "#7a4f26"); }
        p(ctx, ox, 0, 0, 2, T, "#5a3418"); p(ctx, ox, 30, 0, 2, T, "#5a3418");
        for (let y = 3; y < T; y += 8) { p(ctx, ox, 3, y, 2, 2, "#3a2410"); p(ctx, ox, 27, y, 2, 2, "#3a2410"); }
        break;
      }
      case ID.TREE: {
        grassBase(ctx, ox, rnd, 3);
        p(ctx, ox, 13, 20, 6, 11, "#6b4420"); p(ctx, ox, 13, 20, 2, 11, "#5a3418");
        p(ctx, ox, 4, 3, 24, 20, "#2f7a3a");
        p(ctx, ox, 6, 1, 20, 6, "#3c9349");
        p(ctx, ox, 3, 10, 26, 8, "#2f7a3a");
        for (let i = 0; i < 20; i++) p(ctx, ox, 4 + ((rnd() * 23) | 0), 2 + ((rnd() * 18) | 0), 2, 2, rnd() < 0.5 ? "#256030" : "#43a151");
        p(ctx, ox, 4, 18, 24, 3, "#245c2e");
        break;
      }
      case ID.ROCK: {
        grassBase(ctx, ox, rnd, 3);
        p(ctx, ox, 5, 10, 22, 18, "#8a8f98");
        p(ctx, ox, 7, 6, 16, 6, "#9aa0aa");
        p(ctx, ox, 5, 24, 22, 4, "#6f747d");
        p(ctx, ox, 10, 12, 5, 3, "#a9afb9"); p(ctx, ox, 17, 16, 6, 4, "#7b8089");
        break;
      }
      case ID.FLOOR: {
        p(ctx, ox, 0, 0, T, T, "#c0925a");
        for (let y = 0; y < T; y += 8) { p(ctx, ox, 0, y, T, 1, "#9a713f"); p(ctx, ox, 0, y + 1, T, 1, "#cf9f66"); }
        for (let y = 0; y < T; y += 16) { p(ctx, ox, 10, y, 1, 8, "#9a713f"); p(ctx, ox, 22, y + 8, 1, 8, "#9a713f"); }
        break;
      }
      case ID.WALL: {
        p(ctx, ox, 0, 0, T, T, "#b5543f");
        for (let y = 0; y < T; y += 8) p(ctx, ox, 0, y, T, 2, "#8f3f2f");
        for (let y = 0; y < T; y += 16) { p(ctx, ox, 8, y, 2, 8, "#8f3f2f"); p(ctx, ox, 24, y + 8, 2, 8, "#8f3f2f"); }
        // 窓
        p(ctx, ox, 11, 9, 10, 10, "#3a2f2a"); p(ctx, ox, 12, 10, 8, 8, "#7fd0ff"); p(ctx, ox, 12, 10, 4, 8, "#a6e2ff"); p(ctx, ox, 15, 10, 1, 8, "#3a2f2a"); p(ctx, ox, 12, 13, 8, 1, "#3a2f2a");
        break;
      }
      case ID.ROOF: {
        p(ctx, ox, 0, 0, T, T, "#c8443f");
        for (let y = 2; y < T; y += 8) { for (let x = ((y / 8) % 2 ? 4 : 0); x < T; x += 8) { p(ctx, ox, x, y, 7, 6, "#d6564f"); p(ctx, ox, x, y + 5, 7, 1, "#a83630"); } }
        break;
      }
      case ID.ROOF2: {
        p(ctx, ox, 0, 0, T, T, "#c8443f");
        p(ctx, ox, 0, 0, T, 6, "#e0e6ee"); p(ctx, ox, 0, 5, T, 2, "#b8bfca");
        for (let x = 0; x < T; x += 8) { p(ctx, ox, x, 8, 7, 6, "#d6564f"); p(ctx, ox, x, 13, 7, 1, "#a83630"); }
        break;
      }
      case ID.DOOR: {
        p(ctx, ox, 0, 0, T, T, "#8f3f2f");
        p(ctx, ox, 5, 3, 22, 29, "#4a2c14");
        p(ctx, ox, 7, 5, 18, 27, "#7a4a24");
        p(ctx, ox, 9, 8, 6, 9, "#5a3418"); p(ctx, ox, 17, 8, 6, 9, "#5a3418");
        p(ctx, ox, 9, 20, 6, 9, "#5a3418"); p(ctx, ox, 17, 20, 6, 9, "#5a3418");
        p(ctx, ox, 20, 17, 3, 3, "#e0b93e");
        break;
      }
      case ID.FENCE: {
        grassBase(ctx, ox, rnd, 3);
        p(ctx, ox, 2, 9, 28, 3, "#9a6634"); p(ctx, ox, 2, 20, 28, 3, "#9a6634");
        p(ctx, ox, 4, 5, 4, 24, "#7a4f26"); p(ctx, ox, 24, 5, 4, 24, "#7a4f26");
        p(ctx, ox, 4, 5, 4, 1, "#5a3418"); p(ctx, ox, 24, 5, 4, 1, "#5a3418");
        break;
      }
      case ID.SIGN: {
        grassBase(ctx, ox, rnd, 3);
        p(ctx, ox, 14, 16, 4, 14, "#6b4420");
        p(ctx, ox, 4, 4, 24, 14, "#a5733e"); p(ctx, ox, 4, 4, 24, 2, "#c08d4e"); p(ctx, ox, 4, 16, 24, 2, "#7a4f26");
        p(ctx, ox, 7, 8, 18, 1, "#5a3418"); p(ctx, ox, 7, 11, 14, 1, "#5a3418"); p(ctx, ox, 7, 14, 16, 1, "#5a3418");
        break;
      }
      case ID.CHEST:
      case ID.CHESTO: {
        paint(ctx, ox, ID.FLOOR);
        p(ctx, ox, 6, 12, 20, 16, "#9a6634");
        p(ctx, ox, 6, 12, 20, 7, id === ID.CHESTO ? "#3a2410" : "#b07a42");
        if (id === ID.CHESTO) p(ctx, ox, 8, 8, 16, 6, "#1a1208");
        p(ctx, ox, 6, 18, 20, 2, "#e0b93e"); p(ctx, ox, 6, 12, 2, 16, "#c99a2e"); p(ctx, ox, 24, 12, 2, 16, "#c99a2e");
        p(ctx, ox, 14, 17, 4, 5, "#e0b93e"); p(ctx, ox, 15, 19, 2, 2, "#7a5a10");
        break;
      }
      case ID.DFLOOR: {
        p(ctx, ox, 0, 0, T, T, "#3a3d47");
        for (let i = 0; i < 12; i++) p(ctx, ox, (rnd() * 31) | 0, (rnd() * 31) | 0, 1, 1, "#2e313a");
        p(ctx, ox, 0, 0, T, 1, "#31343d"); p(ctx, ox, 16, 4, 1, 10, "#31343d"); p(ctx, ox, 8, 20, 8, 1, "#31343d");
        break;
      }
      case ID.DWALL: {
        p(ctx, ox, 0, 0, T, T, "#565b68");
        for (let y = 0; y < T; y += 8) p(ctx, ox, 0, y, T, 2, "#3f434e");
        for (let y = 0; y < T; y += 16) { p(ctx, ox, 10, y, 2, 8, "#3f434e"); p(ctx, ox, 22, y + 8, 2, 8, "#3f434e"); }
        p(ctx, ox, 0, 0, T, 3, "#6a7080");
        break;
      }
      case ID.STAIRS: {
        p(ctx, ox, 0, 0, T, T, "#3a3d47");
        for (let i = 0; i < 5; i++) { p(ctx, ox, i * 3, i * 6, T - i * 3, 6, i % 2 ? "#6a7080" : "#565b68"); p(ctx, ox, i * 3, i * 6, T - i * 3, 1, "#7c8394"); }
        break;
      }
      case ID.COUNTER: {
        p(ctx, ox, 0, 0, T, T, "#c0925a");
        p(ctx, ox, 0, 0, T, 11, "#9a6634"); p(ctx, ox, 0, 10, T, 2, "#6b4420"); p(ctx, ox, 0, 0, T, 2, "#b07a42");
        break;
      }
      case ID.INNBED: {
        paint(ctx, ox, ID.FLOOR);
        p(ctx, ox, 4, 6, 24, 22, "#e0e6ee");
        p(ctx, ox, 4, 6, 24, 8, "#c8443f"); p(ctx, ox, 4, 6, 24, 2, "#a83630");
        p(ctx, ox, 4, 6, 4, 22, "#c3cad6"); p(ctx, ox, 6, 9, 8, 4, "#f4f7ff");
        break;
      }
      case ID.PORTAL: {
        paint(ctx, ox, ID.DFLOOR);
        p(ctx, ox, 8, 3, 16, 26, "#7a4fb0"); p(ctx, ox, 11, 6, 10, 20, "#a978e6"); p(ctx, ox, 13, 9, 6, 14, "#d8b8ff");
        for (let i = 0; i < 8; i++) p(ctx, ox, 10 + ((rnd() * 12) | 0), 5 + ((rnd() * 22) | 0), 1, 1, "#f0e0ff");
        break;
      }
      default: p(ctx, ox, 0, 0, T, T, "#ff00ff");
    }
  }

  function mulberry(a) {
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function init() {
    if (atlas) return atlas;
    atlas = document.createElement("canvas");
    atlas.width = COUNT * T; atlas.height = T;
    const ctx = atlas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    for (let id = 0; id < COUNT; id++) paint(ctx, id * T, id);
    return atlas;
  }
  function blit(ctx, id, dx, dy, size) { if (!atlas) init(); ctx.drawImage(atlas, id * T, 0, T, T, dx, dy, size, size); }

  return { ID, COUNT, T, PASS, ENC, init, blit, pass: (id) => !!PASS[id], enc: (id) => !!ENC[id] };
})();
