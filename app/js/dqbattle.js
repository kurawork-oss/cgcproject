// CGC.battle — ドラクエ風コマンド戦闘（DOM）。敵はクリーチャー、味方は主人公＋生成クリーチャー。
window.CGC = window.CGC || {};
CGC.battle = (function () {
  "use strict";
  const el = CGC.util.el, C = CGC.combat, CR = CGC.creature, D = CGC.data;
  let root, S;
  let party, enemies, onEnd, isBoss;
  let scene, msgEl, statusEl, enemyWrap, promptEl;
  let lineQueue = [], stepQueue = [], phase = "";
  let prompt = null; // {items,cursor,cols,onCancel,title,showSub}

  function init(uiRoot) { root = uiRoot; }

  function start(opts) {
    S = CGC.state.get();
    isBoss = !!opts.boss;
    party = [C.heroBattler(S.hero)].concat((S.party || []).map((c) => C.creatureBattler(c, "ally")));
    enemies = opts.enemies.map((c) => C.creatureBattler(c, "enemy"));
    onEnd = opts.onEnd;
    build();
    CGC.game.setBattleScene(sceneApi);
    phase = "intro";
    const names = enemies.length > 1 ? enemies[0].name + " たち" : enemies[0].name;
    queueLines([(isBoss ? "" : "野生の ") + names + " が あらわれた！"], () => startRound());
  }

  function build() {
    scene = el("div", { class: "battle-scene" });
    enemyWrap = el("div", { class: "battle-enemies" });
    enemies.forEach((e) => {
      const size = isBoss ? 200 : (enemies.length >= 3 ? 128 : 170); // 高さ基準（3:2の横長）
      const f = el("div", { class: "enemy-sprite" }); f.appendChild(CGC.sprite.makeCanvas(e.ref, size));
      const spr = el("div", { class: "enemy-unit" + (isBoss ? " boss" : "") }, [f, el("div", { class: "enemy-name" }, e.name), hpbar(e)]);
      e._node = spr;
      enemyWrap.appendChild(spr);
    });
    statusEl = el("div", { class: "battle-status" });
    party.forEach((p) => {
      const bars = [barline("HP", p, "hp", "#4bd86b")];
      if (p.kind === "hero") bars.push(barline("MP", p, "mp", "#5ad1ff"));
      p._row = el("div", { class: "pstat" }, [el("div", { class: "pstat-name" }, p.name + " Lv." + p.ref.level), el("div", { class: "pstat-bars" }, bars)]);
      statusEl.appendChild(p._row);
    });
    msgEl = el("div", { class: "dq-window battle-msg" });
    promptEl = el("div", { class: "battle-prompt" });
    scene.appendChild(enemyWrap); scene.appendChild(statusEl);
    scene.appendChild(el("div", { class: "battle-bottom" }, [msgEl, promptEl]));
    root.appendChild(scene);
    refreshBars();
  }
  function hpbar(u) {
    const i = el("i", { class: "hp-i", style: `width:${pct(u)}%` }); const t = el("span", { class: "hp-t" }, u.hp + "");
    u._ehi = i; u._eht = t;
    return el("div", { class: "ehp" }, [el("div", { class: "ehp-bar" }, i), t]);
  }
  function barline(label, u, key, color) {
    const i = el("i", { class: "bar-i", style: `width:${Math.round(u[key] / u["max" + key] * 100)}%;background:${color}` });
    const t = el("span", { class: "bar-t" }, u[key] + "/" + u["max" + key]);
    u["_" + key + "i"] = i; u["_" + key + "t"] = t;
    return el("div", { class: "pbar" }, [el("span", { class: "bl" }, label), el("div", { class: "bar" }, i), t]);
  }
  function pct(u) { return Math.max(0, Math.round(u.hp / u.maxhp * 100)); }
  function refreshBars() {
    enemies.forEach((e) => { if (e._ehi) { e._ehi.style.width = pct(e) + "%"; e._eht.textContent = Math.max(0, e.hp); } e._node.classList.toggle("dead", !e.alive); });
    party.forEach((p) => {
      if (p._hpi) { p._hpi.style.width = Math.max(0, Math.round(p.hp / p.maxhp * 100)) + "%"; p._hpt.textContent = Math.max(0, p.hp) + "/" + p.maxhp; }
      if (p._mpi) { p._mpi.style.width = Math.max(0, Math.round(p.mp / p.maxmp * 100)) + "%"; p._mpt.textContent = p.mp + "/" + p.maxmp; }
      p._row.classList.toggle("dead", !p.alive);
    });
  }

  // ---- メッセージ ----
  function queueLines(lines, done) { lineQueue = lines.slice(); lineQueue._done = done; showNextLine(); }
  function showNextLine() {
    if (!lineQueue.length) { const d = lineQueue._done; lineQueue._done = null; if (d) d(); return; }
    msgEl.textContent = lineQueue.shift();
  }

  // ---- 内部プロンプト（コマンドウィンドウ） ----
  function setPrompt(p) { prompt = Object.assign({ cursor: 0, cols: 1 }, p); renderPrompt(); }
  function clearPrompt() { prompt = null; renderPrompt(); }
  function renderPrompt() {
    CGC.util.clear(promptEl);
    if (!prompt) { promptEl.style.display = "none"; return; }
    promptEl.style.display = "";
    const win = el("div", { class: "dq-window battle-cmd" });
    if (prompt.title) win.appendChild(el("div", { class: "dq-title" }, prompt.title));
    const list = el("div", { class: "dq-list", style: `grid-template-columns:repeat(${prompt.cols},auto)` });
    prompt._nodes = prompt.items.map((it, i) => {
      const n = el("div", { class: "dq-item" + (it.disabled ? " disabled" : "") + (i === prompt.cursor ? " sel" : "") }, [
        el("span", { class: "dq-arrow" }, "▶"), el("span", { class: "dq-label" }, it.label),
        it.sub != null ? el("span", { class: "dq-item-sub" }, it.sub) : null,
      ]);
      list.appendChild(n); return n;
    });
    win.appendChild(list);
    if (prompt.showSub) { prompt._sub = el("div", { class: "dq-sub" }); win.appendChild(prompt._sub); }
    promptEl.appendChild(win);
    paintPrompt();
  }
  function paintPrompt() {
    if (!prompt || !prompt._nodes) return;
    prompt._nodes.forEach((n, i) => n.classList.toggle("sel", i === prompt.cursor));
    if (prompt._sub) prompt._sub.textContent = (prompt.items[prompt.cursor] && prompt.items[prompt.cursor].hint) || "";
  }
  function movePrompt(dx, dy) {
    const n = prompt.items.length, cols = prompt.cols, rows = Math.ceil(n / cols);
    let c = prompt.cursor % cols, r = (prompt.cursor / cols) | 0;
    if (dx) c = (c + dx + cols) % cols;
    if (dy) r = (r + dy + rows) % rows;
    let ni = r * cols + c; if (ni >= n) ni = n - 1;
    prompt.cursor = ni; paintPrompt();
  }

  // ---- ラウンド ----
  function startRound() {
    party.concat(enemies).forEach((u) => (u.defending = false));
    phase = "input";
    inputMember(0);
  }
  const aliveParty = () => party.filter((p) => p.alive);
  const aliveEnemies = () => enemies.filter((e) => e.alive);

  function inputMember(i) {
    const list = aliveParty();
    if (i >= list.length) { clearPrompt(); resolveRound(); return; }
    const m = list[i];
    const items = [];
    items.push({ label: "たたかう", onSelect: () => chooseTarget(aliveEnemies(), false, (tg) => { m._act = { type: "attack", actor: m, target: tg }; inputMember(i + 1); }, () => inputMember(i)) });
    if (m.kind === "hero" || m.skills.length) items.push({ label: m.kind === "hero" ? "じゅもん" : "とくぎ", onSelect: () => chooseSkill(m, i) });
    if (m.kind === "hero") items.push({ label: "どうぐ", onSelect: () => chooseItem(m, i) });
    items.push({ label: "ぼうぎょ", onSelect: () => { m._act = { type: "defend", actor: m }; inputMember(i + 1); } });
    items.push({ label: "にげる", onSelect: () => doFlee() });
    setPrompt({ title: m.name + " の こうどう", items, cols: 2, onCancel: i > 0 ? () => inputMember(i - 1) : null });
  }
  function chooseSkill(m, i) {
    const items = m.skills.map((s) => ({
      label: s.name, sub: m.kind === "hero" ? "MP" + s.mp : (s.kind === "buff" ? "補助" : "威" + s.power),
      hint: s.desc, disabled: m.kind === "hero" && m.mp < s.mp,
      onSelect: () => {
        if (s.kind === "heal") chooseTarget(aliveParty(), true, (tg) => set(m, i, { type: "skill", actor: m, skill: s, target: tg }), () => chooseSkill(m, i));
        else if (s.kind === "buff") set(m, i, { type: "skill", actor: m, skill: s, target: m });
        else chooseTarget(aliveEnemies(), false, (tg) => set(m, i, { type: "skill", actor: m, skill: s, target: tg }), () => chooseSkill(m, i));
      },
    }));
    setPrompt({ title: m.kind === "hero" ? "じゅもん" : "とくぎ", items, showSub: true, onCancel: () => inputMember(i) });
  }
  function chooseItem(m, i) {
    const ids = Object.keys(S.hero.items || {}).filter((k) => S.hero.items[k] > 0);
    if (!ids.length) { CGC.game.flash("どうぐを もっていない"); return; }
    const items = ids.map((id) => { const it = C.ITEMS[id]; return { label: (it ? it.name : id) + " ×" + S.hero.items[id], hint: it && it.desc,
      onSelect: () => chooseTarget(aliveParty(), true, (tg) => set(m, i, { type: "item", actor: m, item: it, target: tg }), () => chooseItem(m, i)) }; });
    setPrompt({ title: "どうぐ", items, showSub: true, onCancel: () => inputMember(i) });
  }
  function set(m, i, act) { m._act = act; inputMember(i + 1); }
  function chooseTarget(list, ally, cb, onCancel) {
    if (list.length === 1) { cb(list[0]); return; }
    const items = list.map((t) => ({ label: t.name, sub: ally ? (t.hp + "/" + t.maxhp) : "", onSelect: () => cb(t) }));
    setPrompt({ title: ally ? "だれに？" : "どの敵に？", items, onCancel });
  }

  function doFlee() {
    clearPrompt(); phase = "resolve";
    if (C.tryFlee(party, enemies)) queueLines(["みんなは にげだした！", "うまく にげきれた！"], () => finish({ win: false, fled: true }));
    else queueLines(["みんなは にげだした！", "しかし まわりこまれてしまった！"], () => runSteps(aliveEnemies().map((e) => { const a = decideEnemy(e); return () => execute(a); }), () => afterRound()));
  }

  function resolveRound() {
    phase = "resolve";
    const acts = aliveParty().map((p) => p._act).filter(Boolean);
    aliveEnemies().forEach((e) => acts.push(decideEnemy(e)));
    acts.sort((a, b) => (b.actor.agi - a.actor.agi) + (Math.random() - 0.5) * 6);
    runSteps(acts.map((a) => () => execute(a)), () => afterRound());
  }
  function afterRound() {
    party.forEach((p) => (p._act = null));
    if (!aliveEnemies().length) return victory();
    if (!party[0].alive) return defeat();
    startRound();
  }

  function runSteps(steps, after) { stepQueue = steps.slice(); stepQueue._after = after; playStep(); }
  function playStep() {
    if (!stepQueue.length) { const a = stepQueue._after; stepQueue._after = null; if (a) a(); return; }
    const fn = stepQueue.shift();
    const lines = fn() || [];
    refreshBars();
    if (!lines.length) { playStep(); return; }
    queueLines(lines, playStep);
  }

  function decideEnemy(e) {
    const targets = aliveParty();
    const target = targets[(Math.random() * targets.length) | 0];
    const atks = e.skills.filter((s) => s.kind !== "buff");
    if (atks.length && Math.random() < 0.6) {
      let best = atks[0], bs = -1;
      atks.forEach((s) => { const sc = s.power * D.effectiveness(s.element, target.element) * (0.7 + Math.random() * 0.6); if (sc > bs) { bs = sc; best = s; } });
      return { type: "skill", actor: e, skill: best, target };
    }
    return { type: "attack", actor: e, target };
  }

  function execute(act) {
    const a = act.actor;
    if (!a.alive) return [];
    if (act.target && !act.target.alive) act.target = pickAlt(act);
    if (!act.target && (act.type === "attack" || act.type === "skill")) return [];
    if (act.type === "defend") { a.defending = true; return [a.name + " は みをまもっている。"]; }
    if (act.type === "item") { CGC.entities.useItem(S.hero, act.item.id); return applyHeal(act.target, act.item, a.name + " は " + act.item.name + " をつかった！"); }
    if (act.type === "skill") {
      const s = act.skill;
      if (a.kind === "hero") a.mp = Math.max(0, a.mp - s.mp);
      if (s.kind === "heal") return [a.name + " は " + s.name + " を となえた！"].concat(applyHeal(act.target, s, null));
      if (s.kind === "buff") { if (/バリア|障壁|カモフラ|擬態/.test(s.name)) { a.defending = true; return [a.name + " は " + s.name + "！ みをかためた。"]; } a.atk = Math.round(a.atk * 1.3); return [a.name + " は " + s.name + "！ こうげきが 上がった。"]; }
      const r = C.spell(a, act.target, s); act.target.hp = Math.max(0, act.target.hp - r.dmg);
      return deathCheck(act.target, [a.name + " の " + s.name + "！", tag(act.target, r.dmg, r.eff)]);
    }
    const dmg = C.physical(a, act.target); act.target.hp = Math.max(0, act.target.hp - dmg);
    return deathCheck(act.target, [a.name + " の こうげき！ " + act.target.name + " に " + dmg + " のダメージ！"]);
  }
  function pickAlt(act) {
    const list = act.actor.kind === "enemy" ? aliveParty() : aliveEnemies();
    return list.length ? list[0] : null;
  }
  function tag(t, dmg, eff) { let s = t.name + " に " + dmg + " のダメージ！"; if (eff > 1) s += "　こうかは バツグンだ！"; else if (eff < 1) s += "　こうかは いまひとつ…"; return s; }
  function applyHeal(t, src, headline) {
    const lines = headline ? [headline] : [];
    if (src.kind === "mp") { const b = t.mp; t.mp = Math.min(t.maxmp, t.mp + src.power); lines.push(t.name + " のMPが " + (t.mp - b) + " 回復した。"); return lines; }
    const b = t.hp; t.hp = Math.min(t.maxhp, t.hp + src.power); lines.push(t.name + " のHPが " + (t.hp - b) + " 回復した！"); return lines;
  }
  function deathCheck(t, lines) { if (t.hp <= 0) { t.alive = false; lines.push(t.name + (t.kind === "enemy" ? " を たおした！" : " は たおれてしまった…")); } return lines; }

  function victory() {
    syncBack();
    let exp = 0, gold = 0;
    enemies.forEach((e) => { exp += Math.round(CR.power(e.ref) * 0.22 + e.ref.level * 5); gold += Math.round(e.ref.level * 4 + CR.power(e.ref) * 0.05); });
    S.hero.gold += gold;
    const evs = CGC.entities.gainExp(S, exp);
    const lines = ["たたかいに かった！", "けいけんち " + exp + " かくとく！ " + gold + " ゴールドを てにいれた！"];
    evs.forEach((e) => {
      if (e.type === "levelup") lines.push(S.hero.name + " は レベル " + e.level + " に あがった！");
      if (e.type === "learn") lines.push(S.hero.name + " は じゅもん『" + C.SKILLS[e.skill].name + "』を おぼえた！");
      if (e.type === "clevelup") lines.push(e.who + " は レベル " + e.level + " に あがった！");
      if (e.type === "canEvolve") lines.push(e.who + " は しんかできそうだ…（メニューで確認）");
    });
    CGC.state.save();
    queueLines(lines, () => finish({ win: true, exp, gold, boss: isBoss }));
  }
  function defeat() {
    syncBack();
    queueLines([S.hero.name + " は ちからつきた…", "…気がつくと 村のベッドにいた。"], () => {
      CGC.entities.healFull(S); S.hero.gold = Math.floor(S.hero.gold * 0.5);
      S.map = "town"; S.x = 10; S.y = 12; S.dir = "up"; CGC.state.save();
      finish({ win: false, defeated: true });
    });
  }
  function syncBack() { S.hero.hp = Math.max(0, party[0].hp); S.hero.mp = party[0].mp; for (let i = 1; i < party.length; i++) party[i].ref.hp = Math.max(0, party[i].hp); }
  function finish(result) { scene.remove(); CGC.game.endBattle(result); }

  const sceneApi = {
    _name: "battle",
    onEdge(a) {
      if (prompt) {
        if (a === "up") movePrompt(0, -1); else if (a === "down") movePrompt(0, 1);
        else if (a === "left") movePrompt(-1, 0); else if (a === "right") movePrompt(1, 0);
        else if (a === "confirm") { const it = prompt.items[prompt.cursor]; if (it && !it.disabled) it.onSelect(); }
        else if (a === "cancel" || a === "menu") { if (prompt.onCancel) prompt.onCancel(); }
        return;
      }
      if ((phase === "intro" || phase === "resolve") && (a === "confirm" || a === "cancel")) showNextLine();
    },
  };

  return { init, start };
})();
