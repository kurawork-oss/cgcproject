// CGC.tiles — 16x16タイルのアトラスを手続き生成し、マップ描画に blit する
window.CGC = window.CGC || {};
CGC.tiles = (function () {
  "use strict";
  const T = 16;

  // タイルID
  const ID = {
    GRASS: 0, GRASS2: 1, PATH: 2, WATER: 3, TREE: 4, ROCK: 5, FLOOR: 6, WALL: 7,
    ROOF: 8, ROOF2: 9, DOOR: 10, SAND: 11, BRIDGE: 12, DFLOOR: 13, DWALL: 14,
    STAIRS: 15, SIGN: 16, CHEST: 17, CHESTO: 18, FENCE: 19, FLOWER: 20, TGRASS: 21,
    COUNTER: 22, INNBED: 23, PORTAL: 24,
  };
  const COUNT = 25;

  const PASS = {}; [0, 1, 2, 6, 10, 11, 12, 13, 15, 18, 20, 21, 24].forEach((i) => (PASS[i] = true));
  const ENC = {}; [0, 1, 11, 13, 21].forEach((i) => (ENC[i] = true)); // 高エンカウント寄りタイル

  let atlas = null;

  function px(ctx, ox, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(ox + x, y, w, h); }

  function paint(ctx, ox, id) {
    const rnd = mulberry(id * 9301 + 49297);
    switch (id) {
      case ID.GRASS:
      case ID.GRASS2: {
        px(ctx, ox, 0, 0, T, T, "#4c9a4e");
        px(ctx, ox, 0, 0, T, T, "#4c9a4e");
        for (let i = 0; i < (id === ID.GRASS2 ? 10 : 5); i++) {
          const x = (rnd() * 15) | 0, y = (rnd() * 15) | 0;
          px(ctx, ox, x, y, 1, 2, rnd() < 0.5 ? "#3f8842" : "#5aad5c");
        }
        break;
      }
      case ID.TGRASS: {
        px(ctx, ox, 0, 0, T, T, "#3f8a44");
        for (let i = 0; i < 14; i++) { const x = (rnd() * 15) | 0, y = 4 + ((rnd() * 10) | 0); px(ctx, ox, x, y, 1, 16 - y, rnd() < 0.5 ? "#357539" : "#57a85a"); }
        break;
      }
      case ID.FLOWER: {
        paint(ctx, ox, ID.GRASS);
        const cols = ["#e85d75", "#ffd23c", "#f4f7ff", "#8a5cff"];
        for (let i = 0; i < 3; i++) { const x = 2 + ((rnd() * 12) | 0), y = 2 + ((rnd() * 12) | 0); px(ctx, ox, x, y, 2, 2, cols[(rnd() * cols.length) | 0]); }
        break;
      }
      case ID.PATH: {
        px(ctx, ox, 0, 0, T, T, "#c9a86a");
        for (let i = 0; i < 8; i++) { const x = (rnd() * 15) | 0, y = (rnd() * 15) | 0; px(ctx, ox, x, y, 1, 1, rnd() < 0.5 ? "#b8965a" : "#d8bd82"); }
        break;
      }
      case ID.SAND: {
        px(ctx, ox, 0, 0, T, T, "#e0cf94");
        for (let i = 0; i < 6; i++) { const x = (rnd() * 15) | 0, y = (rnd() * 15) | 0; px(ctx, ox, x, y, 1, 1, "#cbb87a"); }
        break;
      }
      case ID.WATER: {
        px(ctx, ox, 0, 0, T, T, "#2f7fd0");
        px(ctx, ox, 0, 3, T, 2, "#3f92e0");
        px(ctx, ox, 0, 10, T, 2, "#2a72c0");
        for (let i = 0; i < 3; i++) { const y = 2 + i * 5; px(ctx, ox, 2 + ((rnd() * 6) | 0), y, 3, 1, "#8fc4f5"); px(ctx, ox, 9 + ((rnd() * 4) | 0), y + 2, 2, 1, "#8fc4f5"); }
        break;
      }
      case ID.BRIDGE: {
        px(ctx, ox, 0, 0, T, T, "#8a5a2e");
        for (let y = 0; y < 16; y += 4) px(ctx, ox, 0, y, T, 1, "#6b4420");
        px(ctx, ox, 0, 0, 1, T, "#6b4420"); px(ctx, ox, 15, 0, 1, T, "#6b4420");
        break;
      }
      case ID.TREE: {
        paint(ctx, ox, ID.GRASS);
        px(ctx, ox, 6, 9, 4, 6, "#6b4420"); // 幹
        px(ctx, ox, 2, 1, 12, 9, "#2f7a3a"); // 樹冠
        px(ctx, ox, 3, 0, 10, 3, "#3c9349");
        for (let i = 0; i < 8; i++) px(ctx, ox, 2 + ((rnd() * 11) | 0), 1 + ((rnd() * 8) | 0), 1, 1, "#256030");
        break;
      }
      case ID.ROCK: {
        paint(ctx, ox, ID.GRASS);
        px(ctx, ox, 3, 5, 10, 9, "#8a8f98");
        px(ctx, ox, 4, 3, 8, 3, "#9aa0aa");
        px(ctx, ox, 3, 12, 10, 2, "#6f747d");
        break;
      }
      case ID.FLOOR: {
        px(ctx, ox, 0, 0, T, T, "#b98a52");
        for (let y = 0; y < 16; y += 4) px(ctx, ox, 0, y, T, 1, "#9a713f");
        for (let y = 0; y < 16; y += 8) px(ctx, ox, 8, y, 1, 4, "#9a713f");
        break;
      }
      case ID.WALL: {
        px(ctx, ox, 0, 0, T, T, "#b5543f");
        for (let y = 0; y < 16; y += 4) px(ctx, ox, 0, y, T, 1, "#8f3f2f");
        for (let y = 0; y < 16; y += 8) { px(ctx, ox, 4, y, 1, 4, "#8f3f2f"); px(ctx, ox, 12, y + 4, 1, 4, "#8f3f2f"); }
        break;
      }
      case ID.ROOF: {
        px(ctx, ox, 0, 0, T, T, "#c8443f");
        for (let y = 0; y < 16; y += 4) px(ctx, ox, 0, y, T, 2, "#a83630");
        break;
      }
      case ID.ROOF2: { // 屋根の頂
        px(ctx, ox, 0, 0, T, T, "#e0e6ee");
        px(ctx, ox, 0, 6, T, 4, "#c8443f");
        px(ctx, ox, 0, 5, T, 1, "#8f3f2f");
        break;
      }
      case ID.DOOR: {
        px(ctx, ox, 0, 0, T, T, "#8f3f2f");
        px(ctx, ox, 3, 2, 10, 14, "#5a3418");
        px(ctx, ox, 4, 3, 8, 13, "#7a4a24");
        px(ctx, ox, 10, 9, 1, 2, "#e0b93e"); // ノブ
        break;
      }
      case ID.FENCE: {
        paint(ctx, ox, ID.GRASS);
        px(ctx, ox, 1, 4, 14, 2, "#8a5a2e");
        px(ctx, ox, 2, 2, 2, 12, "#7a4a24"); px(ctx, ox, 12, 2, 2, 12, "#7a4a24");
        break;
      }
      case ID.SIGN: {
        paint(ctx, ox, ID.GRASS);
        px(ctx, ox, 7, 8, 2, 7, "#6b4420");
        px(ctx, ox, 2, 2, 12, 7, "#a5733e");
        px(ctx, ox, 3, 4, 10, 1, "#5a3418"); px(ctx, ox, 3, 6, 8, 1, "#5a3418");
        break;
      }
      case ID.CHEST:
      case ID.CHESTO: {
        paint(ctx, ox, ID.FLOOR);
        px(ctx, ox, 3, 6, 10, 8, "#8a5a2e");
        px(ctx, ox, 3, 6, 10, 3, id === ID.CHESTO ? "#5a3418" : "#a5733e");
        px(ctx, ox, 2, 8, 12, 1, "#e0b93e");
        px(ctx, ox, 7, 8, 2, 3, "#e0b93e");
        if (id === ID.CHESTO) px(ctx, ox, 4, 4, 8, 3, "#20242e"); // 開いた中身の影
        break;
      }
      case ID.DFLOOR: {
        px(ctx, ox, 0, 0, T, T, "#3a3d47");
        for (let i = 0; i < 6; i++) px(ctx, ox, (rnd() * 15) | 0, (rnd() * 15) | 0, 1, 1, "#2e313a");
        px(ctx, ox, 0, 0, T, 1, "#31343d");
        break;
      }
      case ID.DWALL: {
        px(ctx, ox, 0, 0, T, T, "#565b68");
        for (let y = 0; y < 16; y += 4) px(ctx, ox, 0, y, T, 1, "#3f434e");
        for (let y = 0; y < 16; y += 8) { px(ctx, ox, 5, y, 1, 4, "#3f434e"); px(ctx, ox, 11, y + 4, 1, 4, "#3f434e"); }
        px(ctx, ox, 0, 0, T, 2, "#6a7080");
        break;
      }
      case ID.STAIRS: {
        px(ctx, ox, 0, 0, T, T, "#3a3d47");
        for (let i = 0; i < 4; i++) { px(ctx, ox, i * 2, i * 4, 16 - i * 2, 4, i % 2 ? "#6a7080" : "#565b68"); }
        break;
      }
      case ID.COUNTER: {
        px(ctx, ox, 0, 0, T, T, "#b98a52");
        px(ctx, ox, 0, 0, T, 5, "#8a5a2e");
        px(ctx, ox, 0, 5, T, 1, "#6b4420");
        break;
      }
      case ID.INNBED: {
        paint(ctx, ox, ID.FLOOR);
        px(ctx, ox, 2, 3, 12, 11, "#e0e6ee");
        px(ctx, ox, 2, 3, 12, 4, "#c8443f"); // 枕/布団
        px(ctx, ox, 2, 3, 12, 1, "#a83630");
        break;
      }
      case ID.PORTAL: {
        paint(ctx, ox, ID.DFLOOR);
        px(ctx, ox, 4, 2, 8, 12, "#7a4fb0");
        px(ctx, ox, 6, 4, 4, 8, "#c9a0ff");
        break;
      }
      default:
        px(ctx, ox, 0, 0, T, T, "#ff00ff");
    }
  }

  function mulberry(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function init() {
    if (atlas) return atlas;
    atlas = document.createElement("canvas");
    atlas.width = COUNT * T; atlas.height = T;
    const ctx = atlas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    for (let id = 0; id < COUNT; id++) paint(ctx, id * T, id);
    return atlas;
  }

  // マップ描画へタイルを転写（size = 画面上のタイルサイズpx）
  function blit(ctx, id, dx, dy, size) {
    if (!atlas) init();
    ctx.drawImage(atlas, id * T, 0, T, T, dx, dy, size, size);
  }

  return { ID, COUNT, T, PASS, ENC, init, blit,
    pass: (id) => !!PASS[id], enc: (id) => !!ENC[id] };
})();
