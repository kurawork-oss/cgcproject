// CGC.input — キーボード＋タッチ入力。方向は「押しっぱなし(held)」、決定等は「エッジ」。
window.CGC = window.CGC || {};
CGC.input = (function () {
  "use strict";
  const DIRK = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const dirStack = [];
  let onEdge = null;

  function emit(a) { if (onEdge) onEdge(a); }
  function addDir(d) { if (!dirStack.includes(d)) { dirStack.push(d); emit(d); } }
  function removeDir(d) { const i = dirStack.indexOf(d); if (i >= 0) dirStack.splice(i, 1); }

  function init(edgeHandler) {
    onEdge = edgeHandler;
    window.addEventListener("keydown", (e) => {
      const d = DIRK[e.code];
      if (d) { e.preventDefault(); if (!e.repeat) addDir(d); return; }
      if (e.code === "Enter" || e.code === "Space" || e.code === "KeyZ") { e.preventDefault(); if (!e.repeat) emit("confirm"); return; }
      if (e.code === "Escape" || e.code === "KeyX") { e.preventDefault(); if (!e.repeat) emit("cancel"); return; }
      if (e.code === "KeyM") { e.preventDefault(); if (!e.repeat) emit("menu"); return; }
    });
    window.addEventListener("keyup", (e) => { const d = DIRK[e.code]; if (d) removeDir(d); });
    window.addEventListener("blur", () => { dirStack.length = 0; });
  }

  // タッチ/ボタン用
  function setDir(d, on) { if (on) addDir(d); else removeDir(d); }
  function action(name) { emit(name); }
  function heldDir() { return dirStack.length ? dirStack[dirStack.length - 1] : null; }
  function clear() { dirStack.length = 0; }

  return { init, setDir, action, heldDir, clear };
})();
