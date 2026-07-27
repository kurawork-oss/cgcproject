// CGC.pixel — 手描きドット絵（文字列パターン）のデコード＆描画
// 各スプライトは "行文字列の配列"。1文字=1ピクセル。'.' は透明。色は palette で解決。
window.CGC = window.CGC || {};
CGC.pixel = (function () {
  "use strict";

  // 共通パレット（スプライト用）
  const PAL = {
    ".": null,
    o: "#12131a", // 輪郭/黒
    S: "#f2c79a", // 肌
    s: "#d79a६e", // 肌影（誤字回避のため下で上書き）
    h: "#d8b23e", // 兜(金)
    H: "#8f6f22", // 兜影
    t: "#2f6fd6", // 服(青)
    T: "#1c4b9c", // 服影
    p: "#3a3f4b", // ズボン
    b: "#6b4a24", // ブーツ
    c: "#cf3b3b", // マント赤
    w: "#f4f7ff", // 白
    g: "#3aa657", // 緑(NPC等)
    y: "#e8c84a", // 黄
    r: "#c0483a", // 赤茶(屋根等)
    m: "#7a4fb0", // 紫(魔導士)
    k: "#20242e", // 暗灰
    W: "#c9d2e0", // 銀/灰
  };
  PAL.s = "#d79a6e"; // 肌影を正しく設定

  function draw(ctx, rows, x, y, scale, opts) {
    opts = opts || {};
    const pal = opts.palette ? Object.assign({}, PAL, opts.palette) : PAL;
    const flip = !!opts.flipX;
    scale = scale || 1;
    const h = rows.length;
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    for (let ry = 0; ry < h; ry++) {
      const row = rows[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        const col = pal[ch];
        if (!col) continue;
        const dx = flip ? (w - 1 - rx) : rx;
        ctx.fillStyle = col;
        ctx.fillRect(x + dx * scale, y + ry * scale, scale, scale);
      }
    }
    return { w, h };
  }

  function makeCanvas(rows, scale, opts) {
    scale = scale || 3;
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    const c = document.createElement("canvas");
    c.width = w * scale; c.height = rows.length * scale;
    c.className = "px-canvas";
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    draw(ctx, rows, 0, 0, scale, opts);
    return c;
  }

  // 行長の簡易バリデーション（テスト用）
  function validate(rows, width) {
    const bad = [];
    rows.forEach((r, i) => { if (r.length !== width) bad.push({ i, len: r.length }); });
    return bad;
  }

  return { PAL, draw, makeCanvas, validate };
})();
