// CGC.menu — DQ風のカーソル選択メニュー（DOM）と各種ビュー
window.CGC = window.CGC || {};
CGC.menu = (function () {
  "use strict";
  const el = CGC.util.el, D = CGC.data, CR = CGC.creature;
  let root;
  function init(uiRoot) { root = uiRoot; }

  // 汎用メニュー。opts:{title, items:[{label,sub,onSelect,disabled}], onCancel, cols, className}
  function open(opts) {
    const cols = opts.cols || 1;
    let cur = 0;
    const items = opts.items;
    const listEl = el("div", { class: "dq-list", style: `grid-template-columns:repeat(${cols},auto)` });
    const subEl = opts.showSub ? el("div", { class: "dq-sub" }) : null;
    const win = el("div", { class: "dq-window dq-menu " + (opts.className || "") }, [
      opts.title ? el("div", { class: "dq-title" }, opts.title) : null, listEl, subEl,
    ]);
    root.appendChild(win);

    const nodes = items.map((it, i) => {
      const n = el("div", { class: "dq-item" + (it.disabled ? " disabled" : "") }, [
        el("span", { class: "dq-arrow" }, "▶"),
        el("span", { class: "dq-label" }, it.label),
        it.sub != null ? el("span", { class: "dq-item-sub" }, it.sub) : null,
      ]);
      listEl.appendChild(n); return n;
    });
    function paint() {
      nodes.forEach((n, i) => n.classList.toggle("sel", i === cur));
      if (subEl) subEl.textContent = items[cur] && items[cur].hint ? items[cur].hint : "";
    }
    function move(dx, dy) {
      const rows = Math.ceil(items.length / cols);
      let c = cur % cols, r = (cur / cols) | 0;
      if (dx) c = (c + dx + cols) % cols;
      if (dy) r = (r + dy + rows) % rows;
      let ni = r * cols + c;
      if (ni >= items.length) ni = items.length - 1;
      cur = ni; paint();
    }
    const self = {
      _name: "menu",
      onEdge(a) {
        if (a === "up") move(0, -1);
        else if (a === "down") move(0, 1);
        else if (a === "left") move(-1, 0);
        else if (a === "right") move(1, 0);
        else if (a === "confirm") { const it = items[cur]; if (it && !it.disabled && it.onSelect) it.onSelect(cur, close); }
        else if (a === "cancel" || a === "menu") { close(); if (opts.onCancel) opts.onCancel(); }
      },
      close, setCursor(i) { cur = i; paint(); },
    };
    function close() { win.remove(); CGC.game.popOverlay(self); }
    CGC.game.pushOverlay(self);
    paint();
    return self;
  }

  // 情報ウィンドウ（決定/キャンセルで閉じる）
  function info(node, onClose, cls) {
    const win = el("div", { class: "dq-window dq-info " + (cls || "") }, node);
    root.appendChild(win);
    const self = { _name: "info", onEdge(a) { if (a === "confirm" || a === "cancel" || a === "menu") { win.remove(); CGC.game.popOverlay(self); if (onClose) onClose(); } }, close() { win.remove(); CGC.game.popOverlay(self); } };
    CGC.game.pushOverlay(self);
    return self;
  }

  function heroStatsNode(state) {
    const h = state.hero;
    const line = (k, v) => el("div", { class: "stat-line" }, [el("span", {}, k), el("b", {}, String(v))]);
    return el("div", { class: "status-view" }, [
      el("div", { class: "dq-title" }, h.name + "　Lv." + h.level),
      el("div", { class: "stat-grid" }, [
        line("HP", h.hp + "/" + h.maxhp), line("MP", h.mp + "/" + h.maxmp),
        line("こうげき", h.atk), line("しゅび", h.def),
        line("すばやさ", h.agi), line("ゴールド", h.gold),
        line("EXP", h.exp), line("つぎのLvまで", Math.max(0, CGC.entities.expToNext(h.level) - h.exp)),
      ]),
      el("div", { class: "dq-title" }, "じゅもん"),
      el("div", { class: "spell-line" }, (h.skills || []).map((id) => CGC.combat.SKILLS[id]).filter(Boolean).map((s) => el("span", { class: "spell-chip" }, s.name + "(" + s.mp + ")")) ),
    ]);
  }

  function creatureNode(c) {
    const badge = (e) => el("span", { class: "elem-badge", style: `--c:${(D.ELEMENTS[e] || {}).color || "#888"}` }, (D.ELEMENTS[e] || {}).jp || e);
    const frame = el("div", { class: "party-sprite" });
    frame.appendChild(CGC.sprite.makeCanvas(c, 120));
    return el("div", { class: "party-card" }, [
      frame,
      el("div", {}, [
        el("div", { class: "party-name" }, [c.name, " ", el("small", {}, "Lv." + c.level)]),
        el("div", { class: "party-type" }, [badge(c.element), c.element2 ? badge(c.element2) : null, el("small", {}, c.type)]),
        el("div", { class: "party-stats" }, `HP ${CR.maxHp(c)} / ATK ${CR.stat(c, "atk")} / DEF ${CR.stat(c, "def")} / SPD ${CR.stat(c, "spd")}`),
        el("div", { class: "party-skills" }, (c.skills || []).map((s) => el("span", { class: "skill-chip" }, s.name))),
        el("div", { class: "party-dex" }, c.dexText || c.description),
      ]),
    ]);
  }

  return { init, open, info, heroStatsNode, creatureNode };
})();
