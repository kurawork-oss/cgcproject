// CGC.field — 見下ろしフィールド（マップ描画・グリッド移動・会話・エンカウント・ワープ）
window.CGC = window.CGC || {};
CGC.field = (function () {
  "use strict";
  const Tiles = CGC.tiles, Maps = CGC.maps, Spr = CGC.sprites;
  const TS = 32, SCALE = 1, MOVE_MS = 150;
  const CHAR_OX = (TS - 40) / 2, CHAR_OY = TS - 40; // 40pxキャラを足元合わせ（-4,-8）
  const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  let canvas, ctx, VIEW_W, VIEW_H;
  let map, npcById, blocking, safe = 0, time = 0;
  const player = { x: 0, y: 0, px: 0, py: 0, dir: "down", moving: false, t: 0, from: null, to: null, step: 0 };
  let S; // state

  function init(cv) {
    canvas = cv; ctx = canvas.getContext("2d"); ctx.imageSmoothingEnabled = false;
    VIEW_W = Math.ceil(canvas.width / TS); VIEW_H = Math.ceil(canvas.height / TS);
    Tiles.init();
  }

  function enter(params) {
    S = CGC.state.get();
    if (params) { if (params.map) S.map = params.map; if (params.x != null) S.x = params.x; if (params.y != null) S.y = params.y; if (params.dir) S.dir = params.dir; }
    map = Maps.get(S.map);
    applyMapFlags();
    player.x = S.x; player.y = S.y; player.dir = S.dir || "down";
    player.px = player.x * TS; player.py = player.y * TS;
    player.moving = false; player.step = 0; safe = 3;
    CGC.input.clear();
  }

  function applyMapFlags() {
    // 宝箱の開封状態を反映
    (map.chests || []).forEach((c) => { if (S.flags.chests && S.flags.chests[c.id]) Maps.get(map.id).tiles[c.y * map.w + c.x] = Tiles.ID.CHESTO; });
    // NPCの表示制御（ボス撃破後は消す）
    npcById = {}; blocking = {};
    (map.npcs || []).forEach((n) => {
      if (n.boss && S.flags.bossDefeated) return;
      npcById[n.id] = n; blocking[n.x + "," + n.y] = n;
    });
  }

  function passable(x, y) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
    if (!Tiles.pass(map.tiles[y * map.w + x])) return false;
    if (blocking[x + "," + y]) return false;
    return true;
  }

  function update(dt) {
    time += dt;
    if (player.moving) {
      player.t += dt;
      const f = Math.min(1, player.t / MOVE_MS);
      player.px = player.from.px + (player.to.px - player.from.px) * f;
      player.py = player.from.py + (player.to.py - player.from.py) * f;
      if (f >= 1) { player.moving = false; player.x = player.to.tx; player.y = player.to.ty; player.px = player.x * TS; player.py = player.y * TS; S.x = player.x; S.y = player.y; onArrive(); }
      return;
    }
    const d = CGC.input.heldDir();
    if (!d) { player.step = 0; return; }
    player.dir = d; S.dir = d;
    const [dx, dy] = DELTA[d];
    const tx = player.x + dx, ty = player.y + dy;
    if (passable(tx, ty)) {
      player.moving = true; player.t = 0; player.step = (player.step + 1) % 4;
      player.from = { px: player.px, py: player.py };
      player.to = { px: tx * TS, py: ty * TS, tx, ty };
    }
  }

  function onArrive() {
    const id = map.tiles[player.y * map.w + player.x];
    // ワープ
    const warp = (map.warps || []).find((w) => w.x === player.x && w.y === player.y);
    if (warp) { CGC.game.warp(warp); return; }
    // エンカウント
    if (map.encRate > 0) {
      if (safe > 0) { safe--; return; }
      let rate = map.encRate;
      if (Tiles.enc(id)) rate *= 1.5;
      if (Math.random() < rate) CGC.game.startEncounter(map);
    }
  }

  function frontTile() { const [dx, dy] = DELTA[player.dir]; return { x: player.x + dx, y: player.y + dy }; }

  function onEdge(a) {
    if (player.moving) return;
    if (a === "confirm") interact();
    else if (a === "menu" || a === "cancel") CGC.game.openFieldMenu();
  }

  function interact() {
    const f = frontTile();
    const n = blocking[f.x + "," + f.y];
    if (n) { faceEachOther(n); CGC.game.talkNpc(n); return; }
    // 宝箱
    const t = (f.x >= 0 && f.y >= 0 && f.x < map.w && f.y < map.h) ? map.tiles[f.y * map.w + f.x] : -1;
    if (t === Tiles.ID.CHEST) {
      const chest = (map.chests || []).find((c) => c.x === f.x && c.y === f.y && !(S.flags.chests && S.flags.chests[c.id]));
      if (chest) { CGC.game.openChest(chest, map); }
    }
  }
  function faceEachOther(n) {
    const opp = { up: "down", down: "up", left: "right", right: "left" };
    if (n && !n.readonly && !n.boss) n.dir = opp[player.dir] || n.dir;
  }

  function render() {
    if (!map) return;
    const W = canvas.width, H = canvas.height;
    let camX = player.px + TS / 2 - W / 2;
    let camY = player.py + TS / 2 - H / 2;
    camX = clamp(camX, 0, Math.max(0, map.w * TS - W));
    camY = clamp(camY, 0, Math.max(0, map.h * TS - H));
    if (map.w * TS < W) camX = (map.w * TS - W) / 2;
    if (map.h * TS < H) camY = (map.h * TS - H) / 2;

    ctx.fillStyle = map.type === "dungeon" ? "#0a0b10" : "#20321f";
    ctx.fillRect(0, 0, W, H);

    const sx0 = Math.floor(camX / TS), sy0 = Math.floor(camY / TS);
    for (let ry = -1; ry <= VIEW_H; ry++) {
      for (let rx = -1; rx <= VIEW_W; rx++) {
        const wx = sx0 + rx, wy = sy0 + ry;
        if (wx < 0 || wy < 0 || wx >= map.w || wy >= map.h) continue;
        Tiles.blit(ctx, map.tiles[wy * map.w + wx], Math.round(wx * TS - camX), Math.round(wy * TS - camY), TS);
      }
    }
    // NPC
    const nf = (Math.floor(time / 420) % 2);
    for (const id in npcById) {
      const n = npcById[id]; if (!n.preset) continue;
      const dsx = Math.round(n.x * TS - camX), dsy = Math.round(n.y * TS - camY);
      if (dsx < -TS || dsy < -TS || dsx > W || dsy > H) continue;
      Spr.drawNpc(ctx, dsx + CHAR_OX, dsy + CHAR_OY, SCALE, n.dir || "down", nf, Spr.PRESETS[n.preset] || {});
    }
    // Player
    const pf = player.moving ? (player.step % 2) : 0;
    Spr.drawHero(ctx, Math.round(player.px - camX) + CHAR_OX, Math.round(player.py - camY) + CHAR_OY, SCALE, player.dir, pf);

    if (map.type === "dungeon") vignette(W, H);
  }
  function vignette(W, H) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  return { init, enter, update, render, onEdge, curMap: () => map };
})();
