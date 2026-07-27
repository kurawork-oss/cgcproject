// CGC.util — 共通ユーティリティ（乱数・DOM・保存）
window.CGC = window.CGC || {};
CGC.util = (function () {
  "use strict";

  // 決定論的な乱数（mulberry32）。同じ seed からは同じ結果 → 「世界に一体」を再現可能に。
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 文字列 → 32bit ハッシュ（seed 生成用）
  function hash(str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }
  function randint(rand, min, max) { return Math.floor(rand() * (max - min + 1)) + min; }
  function chance(rand, p) { return rand() < p; }

  function shuffle(rand, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 重み付き抽選 items:[{v, w}]
  function weighted(rand, items) {
    const total = items.reduce((s, it) => s + it.w, 0);
    let r = rand() * total;
    for (const it of items) { if ((r -= it.w) < 0) return it.v; }
    return items[items.length - 1].v;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  // --- DOM helpers ---
  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        if (k === "class") n.className = attrs[k];
        else if (k === "html") n.innerHTML = attrs[k];
        else if (k === "text") n.textContent = attrs[k];
        else if (k.startsWith("on") && typeof attrs[k] === "function") {
          n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else if (k === "dataset") {
          for (const d in attrs[k]) n.dataset[d] = attrs[k][d];
        } else if (attrs[k] != null && attrs[k] !== false) {
          n.setAttribute(k, attrs[k]);
        }
      }
    }
    if (children != null) {
      const list = Array.isArray(children) ? children : [children];
      for (const c of list) {
        if (c == null || c === false) continue;
        n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return n;
  }
  const qs = (sel, root) => (root || document).querySelector(sel);
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

  // --- 保存（localStorage / online RPG のサーバー同期は将来対応） ---
  const storage = {
    save(key, obj) {
      try { localStorage.setItem(key, JSON.stringify(obj)); return true; }
      catch (e) { console.warn("save failed", e); return false; }
    },
    load(key, def) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
      catch (e) { return def; }
    },
    del(key) { try { localStorage.removeItem(key); } catch (e) {} },
  };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  return { rng, hash, pick, randint, chance, shuffle, weighted, clamp, cap, el, qs, clear, storage, sleep };
})();
