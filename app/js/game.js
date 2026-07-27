// CGC.game — 全体制御（シーン管理・入力振り分け・ワープ・戦闘・会話・サービス・生成）
window.CGC = window.CGC || {};
CGC.game = (function () {
  "use strict";
  const el = CGC.util.el, S0 = CGC.state, CR = CGC.creature;
  let canvas, ui, S;
  let scene = "title", battleTarget = null, last = 0;
  const overlays = [];
  let fadeEl, titleEl;

  function init(cv, uiRoot) {
    canvas = cv; ui = uiRoot;
    CGC.field.init(canvas);
    CGC.dialogue.init(ui); CGC.menu.init(ui); CGC.battle.init(ui);
    CGC.input.init(dispatchEdge);
    fadeEl = el("div", { class: "fade" }); ui.appendChild(fadeEl);
  }
  function boot() { S = S0.get(); showTitle(); requestAnimationFrame(frame); }

  function frame(ts) {
    const dt = Math.min(50, ts - (last || ts)); last = ts;
    if (scene === "field") { if (!overlays.length) CGC.field.update(dt); CGC.field.render(); }
    requestAnimationFrame(frame);
  }

  // ---- 入力振り分け ----
  function currentTarget() {
    if (overlays.length) return overlays[overlays.length - 1];
    if (scene === "field") return CGC.field;
    if (scene === "battle") return battleTarget;
    return null;
  }
  function dispatchEdge(a) { const t = currentTarget(); if (t && t.onEdge) t.onEdge(a); }
  function pushOverlay(o) { overlays.push(o); }
  function popOverlay(o) { const i = overlays.lastIndexOf(o); if (i >= 0) overlays.splice(i, 1); else overlays.pop(); }

  // ---- 遷移 ----
  function fade(mid) {
    fadeEl.classList.add("show");
    setTimeout(() => { if (mid) mid(); setTimeout(() => fadeEl.classList.remove("show"), 40); }, 240);
  }
  function enterField(params) { scene = "field"; CGC.field.enter(params); if (params && params.name !== false) flashMap(); }
  function flashMap() { const m = CGC.field.curMap(); if (m) flash(m.name); }

  function warp(w) { fade(() => { CGC.field.enter({ map: w.to, x: w.tx, y: w.ty }); flashMap(); }); }

  // ---- 戦闘 ----
  function setBattleScene(api) { battleTarget = api; scene = "battle"; }
  function startEncounter(map) {
    const enc = map.encounter; if (!enc) return;
    let n = 1; if (Math.random() < 0.35) n++; if (map.type === "dungeon" && Math.random() < 0.25) n++;
    n = Math.min(3, n);
    const enemies = [];
    for (let i = 0; i < n; i++) {
      const lv = CGC.util.randint(Math.random, enc.level[0], enc.level[1]);
      const w = CGC.ai.mock.generateWild({ tier: enc.tier, level: lv, elements: enc.elements });
      enemies.push(CR.create(Object.assign({ level: lv }, w.data)));
    }
    S.stats.battles++;
    CGC.battle.start({ enemies, onEnd: endBattle });
  }
  function startBoss() {
    S.stats.battles++;
    CGC.battle.start({ enemies: [CGC.maps.makeBoss()], boss: true, onEnd: endBattle });
  }
  function endBattle(result) {
    battleTarget = null; scene = "field"; CGC.input.clear();
    if (result.win && result.boss) { S.flags.bossDefeated = true; S0.save(); CGC.field.enter(); ending(); return; }
    CGC.field.enter();
  }
  function ending() {
    CGC.dialogue.open([
      "暴走個体は 制御を取り戻し、静かに沈黙した——。",
      "廃研究所の奥で、あなたは 組織のものらしき 古い端末を見つけた。",
      "『CGC計画は 失敗ではない。次の段階へ』——データは そこで途切れている。",
      "ひとつの謎が解け、また新たな謎が生まれた。あなたの冒険は まだ 始まったばかりだ。",
      "【体験版クリア！ 遊んでくれて ありがとう】",
    ], { name: "", onDone: () => { flash("体験版クリア！"); } });
  }

  // ---- 宝箱 ----
  function openChest(chest, map) {
    if (chest.gold) S.hero.gold += chest.gold;
    if (chest.item) CGC.entities.addItem(S.hero, chest.item, chest.n || 1);
    S.flags.chests[chest.id] = true;
    map.tiles[chest.y * map.w + chest.x] = CGC.tiles.ID.CHESTO;
    S0.save();
    const it = CGC.combat.ITEMS[chest.item];
    const parts = [];
    if (chest.gold) parts.push(chest.gold + " ゴールド");
    if (it) parts.push(it.name + "×" + (chest.n || 1));
    CGC.dialogue.open(["たからばこを あけた！", parts.join(" と ") + " を てにいれた！"]);
  }

  // ---- 会話・サービス ----
  function talkNpc(n) {
    const pages = n.pages || ["…"];
    if (n.boss && !S.flags.bossDefeated) { CGC.dialogue.open(pages, { name: n.name, onDone: () => confirmBoss() }); return; }
    if (n.service === "elder") { S.flags.quest = true; S0.save(); CGC.dialogue.open(pages, { name: n.name }); return; }
    if (n.service === "inn") { CGC.dialogue.open(pages, { name: n.name, onDone: () => innMenu(n.cost || 10) }); return; }
    if (n.service === "shop") { CGC.dialogue.open(pages, { name: n.name, onDone: shopMenu }); return; }
    if (n.service === "lab") { CGC.dialogue.open(pages, { name: n.name, onDone: labMenu }); return; }
    CGC.dialogue.open(pages, { name: n.readonly ? null : n.name });
  }
  function confirmBoss() {
    CGC.menu.open({ title: "暴走個体に いどむ？", items: [
      { label: "たたかう", onSelect: (i, close) => { close(); startBoss(); } },
      { label: "やめておく", onSelect: (i, close) => close() },
    ], onCancel: null });
  }
  function innMenu(cost) {
    CGC.menu.open({ title: cost + "ゴールドで 休む？", items: [
      { label: "はい", onSelect: (i, close) => {
        close();
        if (S.hero.gold >= cost) { S.hero.gold -= cost; CGC.entities.healFull(S); S0.save(); fade(() => {}); CGC.dialogue.open(["…すやすや…", "HPとMPが 全回復した！"]); }
        else CGC.dialogue.open(["おや、お金が たりないようだ。"]);
      } },
      { label: "いいえ", onSelect: (i, close) => close() },
    ], onCancel: null });
  }
  function shopMenu() {
    const stock = ["herb", "potion", "ether"];
    const price = { herb: 8, potion: 30, ether: 18 };
    const items = stock.map((id) => { const it = CGC.combat.ITEMS[id]; return {
      label: it.name, sub: price[id] + "G", hint: it.desc,
      onSelect: () => { if (S.hero.gold >= price[id]) { S.hero.gold -= price[id]; CGC.entities.addItem(S.hero, id, 1); S0.save(); flash(it.name + "を かった！ (残り" + S.hero.gold + "G)"); } else flash("お金が たりない"); },
    }; });
    items.push({ label: "やめる", onSelect: (i, close) => close() });
    CGC.menu.open({ title: "どうぐ屋　所持 " + S.hero.gold + "G", items, showSub: true, onCancel: null });
  }
  function labMenu() {
    const has = S.party.length > 0;
    CGC.menu.open({ title: has ? "相棒を 作り直す？" : "相棒を 生成する？", items: [
      { label: has ? "生成しなおす" : "生成する", onSelect: (i, close) => { close(); doGenerate(); } },
      { label: "やめる", onSelect: (i, close) => close() },
    ], onCancel: null });
  }
  function doGenerate() {
    const keys = CGC.state.listKeys().map((k) => ({ category: k.category, id: k.id, rarity: k.rarity }));
    CGC.dialogue.open(["Info Keyを 解析中…", "AIが 設計図を 描いています…", "DNAを 編集し——生命を 起動！"], { name: "研究員ミナ", onDone: async () => {
      let res;
      try { res = await CGC.ai.generateCreature(keys, "", S.settings); }
      catch (e) { res = { data: CGC.ai.mock.generate(CGC.ai.prompt.buildSpec(keys, ""), ""), source: "MOCK", fellBack: true }; }
      const c = CR.create(res.data); c.hp = CR.maxHp(c);
      S.party = [c]; S.flags.companion = true; S.stats.generated++; S0.save();
      revealCompanion(c, res);
    } });
  }
  function revealCompanion(c, res) {
    const node = el("div", { class: "reveal-box" }, [
      el("div", { class: "reveal-head" }, "◆ 新しい命が 誕生した！ ◆"),
      CGC.menu.creatureNode(c),
      el("div", { class: "reveal-foot" }, "「" + c.name + "」が 仲間に なった！" + (res && res.fellBack ? "（オフライン生成）" : "")),
    ]);
    CGC.menu.info(node, () => { flash(c.name + " が仲間になった！"); }, "reveal-info");
  }

  // ---- フィールドメニュー ----
  function openFieldMenu() {
    CGC.menu.open({ title: "メニュー", items: [
      { label: "つよさ", onSelect: () => CGC.menu.info(CGC.menu.heroStatsNode(S), null, "status-info") },
      { label: "なかま", onSelect: () => { if (S.party.length) CGC.menu.info(CGC.menu.creatureNode(S.party[0]), null, "reveal-info"); else flash("仲間がいない（ラボで生成しよう）"); } },
      { label: "どうぐ", onSelect: () => itemsMenu() },
      { label: "セーブ", onSelect: (i, close) => { S0.save(); flash("セーブしました"); } },
      { label: "とじる", onSelect: (i, close) => close() },
    ], cols: 2, onCancel: null });
  }
  function itemsMenu() {
    const ids = Object.keys(S.hero.items || {}).filter((k) => S.hero.items[k] > 0);
    if (!ids.length) { flash("どうぐを もっていない"); return; }
    const items = ids.map((id) => { const it = CGC.combat.ITEMS[id]; return {
      label: (it ? it.name : id) + " ×" + S.hero.items[id], hint: it && it.desc,
      onSelect: () => {
        if (it && it.kind === "heal") { const b = S.hero.hp; S.hero.hp = Math.min(S.hero.maxhp, S.hero.hp + it.power); CGC.entities.useItem(S.hero, id); S0.save(); flash(S.hero.name + "のHPが " + (S.hero.hp - b) + " 回復"); }
        else if (it && it.kind === "mp") { const b = S.hero.mp; S.hero.mp = Math.min(S.hero.maxmp, S.hero.mp + it.power); CGC.entities.useItem(S.hero, id); S0.save(); flash("MPが " + (S.hero.mp - b) + " 回復"); }
        else flash("いま つかえない");
      },
    }; });
    items.push({ label: "とじる", onSelect: (i, close) => close() });
    CGC.menu.open({ title: "どうぐ", items, showSub: true, onCancel: null });
  }

  // ---- タイトル / 新規 / 続き ----
  function showTitle() {
    scene = "title";
    titleEl = el("div", { class: "title-screen" }, [
      el("div", { class: "title-logo" }, [
        el("h1", {}, "CREATURE GROWTH CONTROL"),
        el("p", { class: "title-sub" }, "崩壊した世界と、AIが生む相棒の物語"),
      ]),
      el("div", { class: "title-hero" }),
    ]);
    ui.appendChild(titleEl);
    const canCont = S0.hasSave() && S.hero;
    const items = [{ label: "▶ はじめから", onSelect: (i, close) => { close(); startNew(); } }];
    if (canCont) items.unshift({ label: "▶ つづきから", onSelect: (i, close) => { close(); continueGame(); } });
    CGC.menu.open({ title: "", items, className: "title-menu", onCancel: null });
  }
  function clearTitle() { if (titleEl) { titleEl.remove(); titleEl = null; } }

  function newProject(name) {
    CGC.maps.reset();
    const s = S0.reset(); S = s;
    s.hero = CGC.entities.createHero(name || "レン");
    [["element", "Fire", "Common"], ["element", "Nature", "Common"], ["form", "Beast", "Common"], ["temper", "Brave", "Common"], ["ability", "Regenerate", "Rare"]]
      .forEach(([category, id, rarity]) => CGC.state.addKey({ category, id, rarity }, 1));
    s.settings.provider = (CGC.config && CGC.config.defaultProvider) || "mock";
    s.settings.model = (CGC.config && CGC.config.defaultModel) || s.settings.model;
    S0.save();
    return s;
  }
  function startNew() {
    clearTitle();
    newProject();
    CGC.dialogue.open([
      "20XX年。人類はAIで人工生命体『クリーチャー』を生み出した。",
      "だが ある日 世界中のクリーチャーが暴走し、文明は崩壊した。",
      "数年後、制御技術 Creature Growth Control（CGC）が確立される。",
      "あなたは CGCの若き研究員。相棒を生み、崩壊した世界を調べる旅に出る——。",
      "＜そうさ＞ 矢印/WASD:移動　Enter/Z:はなす・けってい　Esc/X:メニュー",
    ], { name: "", onDone: () => { enterField({ map: S.map, x: S.x, y: S.y, dir: S.dir }); } });
  }
  function continueGame() { clearTitle(); S = S0.get(); enterField({ map: S.map, x: S.x, y: S.y, dir: S.dir }); }

  // ---- 汎用トースト ----
  let toastEl;
  function flash(msg) {
    if (toastEl) toastEl.remove();
    toastEl = el("div", { class: "toast" }, msg);
    ui.appendChild(toastEl);
    requestAnimationFrame(() => toastEl.classList.add("show"));
    setTimeout(() => { if (toastEl) { toastEl.classList.remove("show"); const t = toastEl; setTimeout(() => t.remove(), 300); } }, 1800);
  }

  return {
    init, boot, pushOverlay, popOverlay,
    warp, startEncounter, startBoss, setBattleScene, endBattle,
    openChest, talkNpc, openFieldMenu, flash,
    newProject, _state: () => S,
  };
})();
