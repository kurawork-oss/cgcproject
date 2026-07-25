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
  "config.js", "js/util.js", "js/data.js", "js/sprite.js", "js/creature.js",
  "js/ai/prompt.js", "js/ai/mock.js", "js/ai/gemini.js", "js/ai/index.js",
  "js/state.js", "js/battle.js", "js/explore.js", "js/tournament.js",
  "js/ui.js", "js/main.js",
];

const css = read("css/style.css");
const js = JS_FILES.map((f) => `/* ===== ${f} ===== */\n` + read(f)).join("\n\n");

const styleTag = `<style>\n${css}\n</style>`;
const scriptTag = `<script>\n${js}\n</script>`;
const appDiv = `<div id="app" class="app"></div>`;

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
