#!/usr/bin/env node
/**
 * build.js — モジュール群を1枚の自己完結HTMLにインライン化する。
 * 出力:
 *   dist/cgc.html          … 完全なスタンドアロンHTML（ダブルクリックで起動可）
 *   dist/cgc.embed.html    … <style>+#app+<script> だけの断片（外部ホスト埋め込み用）
 *
 * 使い方: node build.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

// index.html と同じ依存順
const JS_FILES = [
  "config.js", "js/util.js", "js/data.js",
  "js/pixel.js", "js/sprites.js", "js/tiles.js", "js/sprite.js", "js/creature.js",
  "js/ai/prompt.js", "js/ai/mock.js", "js/ai/gemini.js", "js/ai/index.js",
  "js/combat.js", "js/entities.js", "js/maps.js",
  "js/input.js", "js/dialogue.js", "js/menu.js",
  "js/state.js", "js/field.js", "js/dqbattle.js", "js/game.js", "js/main.js",
];

const css = read("css/style.css");
const js = JS_FILES.map((f) => `/* ===== ${f} ===== */\n` + read(f)).join("\n\n");

const styleTag = `<style>\n${css}\n</style>`;
const scriptTag = `<script>\n${js}\n</script>`;
const appDiv = `<div id="app">
  <div id="stage"><canvas id="game" width="480" height="352"></canvas><div id="ui"></div></div>
  <div id="controls">
    <div id="dpad">
      <button class="pad up" data-dir="up" aria-label="上">▲</button>
      <button class="pad left" data-dir="left" aria-label="左">◀</button>
      <button class="pad center" disabled></button>
      <button class="pad right" data-dir="right" aria-label="右">▶</button>
      <button class="pad down" data-dir="down" aria-label="下">▼</button>
    </div>
    <div id="btns">
      <button class="abtn a" data-act="confirm">はなす<br>けってい</button>
      <button class="abtn b" data-act="cancel">とじる</button>
      <button class="abtn m" data-act="menu">メニュー</button>
    </div>
  </div>
  <p class="hint-line">操作：矢印/WASD 移動、Enter・Z 決定、Esc・X メニュー。スマホは下のボタン。</p>
</div>`;

const standalone = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
<title>Creature Growth Control（CGC）— プロトタイプ</title>
<meta name="description" content="AIによって世界に一体だけのクリーチャーを誕生させるオンラインRPG（プロトタイプ）" />
${styleTag}
</head>
<body>
${appDiv}
${scriptTag}
</body>
</html>
`;

const embed = `${styleTag}\n${appDiv}\n${scriptTag}\n`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "cgc.html"), standalone);
fs.writeFileSync(path.join(OUT, "cgc.embed.html"), embed);

const kb = (s) => (Buffer.byteLength(s, "utf8") / 1024).toFixed(1) + " KB";
console.log("built dist/cgc.html       " + kb(standalone));
console.log("built dist/cgc.embed.html " + kb(embed));
