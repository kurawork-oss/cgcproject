// CGC.ui — 画面描画とルーティング
window.CGC = window.CGC || {};
CGC.ui = (function () {
  "use strict";
  const U = CGC.util, D = CGC.data, S = CGC.state, CR = CGC.creature;
  const el = U.el;
  const GEN_COST_DATA = 30;
  const TRAIN_ENERGY = 3, FEED_DATA = 15;

  let root, labSelection = [];

  function init(node) { root = node; }

  // ============ 共通パーツ ============
  function badge(element, text) {
    const e = D.ELEMENTS[element];
    return el("span", { class: "elem-badge", style: `--c:${e ? e.color : "#888"}` }, text || (e ? e.jp : element));
  }
  function rarityTag(rarity) {
    const r = D.RARITY[rarity] || D.RARITY.Common;
    return el("span", { class: "rarity rarity-" + rarity, style: `--rc:${r.color}` }, r.jp);
  }
  function spriteFrame(creature, size, cls) {
    const frame = el("div", { class: "sprite-frame " + (cls || ""), style: `--gc:${(D.ELEMENTS[creature.element] || {}).color || "#888"}` });
    frame.appendChild(CGC.sprite.makeCanvas(creature, size || 96));
    return frame;
  }
  function statRow(label, val, max, color) {
    const pct = Math.round(U.clamp(val / (max || 130), 0, 1) * 100);
    return el("div", { class: "stat-row" }, [
      el("span", { class: "stat-label" }, label),
      el("div", { class: "stat-bar" }, el("i", { style: `width:${pct}%;background:${color || "#5ad1ff"}` })),
      el("span", { class: "stat-val" }, String(val)),
    ]);
  }
  function creatureStats(c) {
    return el("div", { class: "stats" }, [
      statRow("HP", CR.maxHp(c), 140, "#5ad86b"),
      statRow("ATK", CR.stat(c, "atk"), 110, "#ff7a5c"),
      statRow("DEF", CR.stat(c, "def"), 110, "#5ad1ff"),
      statRow("SPD", CR.stat(c, "spd"), 110, "#ffd23c"),
    ]);
  }
  function toast(msg, kind) {
    const t = el("div", { class: "toast " + (kind || "") }, msg);
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 2200);
  }
  function btn(label, onClick, cls) {
    return el("button", { class: "btn " + (cls || ""), onClick }, label);
  }

  function topbar() {
    const s = S.get();
    const bar = el("div", { class: "topbar" }, [
      el("div", { class: "brand", onClick: () => go("hub") }, [el("span", { class: "logo" }, "CGC"), el("span", { class: "brand-sub" }, "Creature Growth Control")]),
      el("div", { class: "res" }, [
        el("div", { class: "res-item", title: "ランク" }, [el("b", {}, S.rankTitle(s.player.rankPoints)), el("small", {}, "★" + s.player.rankPoints)]),
        el("div", { class: "res-item", title: "エネルギー" }, [el("b", {}, "⚡ " + s.resources.energy), el("small", {}, "/" + s.resources.energyMax)]),
        el("div", { class: "res-item", title: "データ" }, [el("b", {}, "◈ " + s.resources.data)]),
        el("div", { class: "res-item", title: "Info Key" }, [el("b", {}, "🔑 " + S.keyCount())]),
      ]),
    ]);
    return bar;
  }

  function screen(title, children, opts) {
    opts = opts || {};
    const head = el("div", { class: "screen-head" }, [
      opts.back !== false ? btn("← 戻る", () => go(opts.back || "hub"), "ghost") : null,
      el("h1", {}, title),
    ]);
    return el("div", { class: "screen " + (opts.cls || "") }, [head, children]);
  }

  function render(node) {
    U.clear(root);
    root.appendChild(topbar());
    root.appendChild(node);
  }

  // ============ ルーター ============
  const screens = {};
  let current = "title";
  function go(name, params) {
    current = name;
    S.save();
    (screens[name] || screens.hub)(params || {});
    window.scrollTo(0, 0);
  }

  // ============ タイトル ============
  screens.title = function () {
    const has = S.get().creatures.length > 0;
    const view = el("div", { class: "title-screen" }, [
      el("div", { class: "title-logo" }, [
        el("h1", {}, "CREATURE GROWTH CONTROL"),
        el("p", { class: "tagline" }, "Create Your Only One Creature"),
        el("p", { class: "title-desc" }, "AIによって世界に一体だけのクリーチャーを誕生させるオンラインRPG（プロトタイプ）"),
      ]),
      el("div", { class: "title-actions" }, [
        has ? btn("▶ つづきから", () => go("hub"), "primary big") : null,
        btn(has ? "＋ 新規プロジェクト（初期化）" : "▶ はじめる", () => {
          if (has && !confirm("既存のデータを消して最初から始めますか？")) return;
          CGC.game.newProject();
          go("intro");
        }, has ? "big" : "primary big"),
        btn("⚙ 設定", () => go("settings"), "ghost big"),
      ]),
      el("p", { class: "title-foot" }, "β版 / AI生成はデフォルトでオフライン動作。設定でGemini APIキーを入れると本番AI生成に切替。"),
    ]);
    U.clear(root); root.appendChild(view);
  };

  // ============ イントロ（世界観） ============
  screens.intro = function () {
    const view = screen("Prologue — 20XX年", el("div", { class: "intro" }, [
      el("p", {}, "AI・遺伝子工学・量子計算が飛躍し、人類は人工生命体『クリーチャー』の開発に成功した。"),
      el("p", {}, "しかしある日、世界中のクリーチャーが突然暴走。文明は崩壊した。"),
      el("p", {}, "数年後、科学者たちは制御技術 —— Creature Growth Control（CGC）を確立する。"),
      el("p", { class: "intro-strong" }, "あなたはCGC機関の研究員兼戦闘員。世界を調査し、データを集め、"),
      el("p", { class: "intro-strong" }, "世界に一体だけの、あなただけのクリーチャーを生み出す。"),
      el("div", { class: "mission" }, [
        el("h3", {}, "任務"),
        el("ul", {}, [
          el("li", {}, "① 世界を救う"), el("li", {}, "② 暴走事件の真相を解明する"),
          el("li", {}, "③ 暴走を引き起こした組織を壊滅させる"), el("li", {}, "④ 世界最高のCGCトレーナーになる"),
        ]),
      ]),
      btn("研究所へ向かう →", () => go("lab", { first: true }), "primary big"),
    ]), { back: false });
    render(view);
  };

  // ============ ハブ（拠点） ============
  screens.hub = function () {
    const s = S.get();
    const active = S.active();
    let hero;
    if (active) {
      hero = el("div", { class: "hub-hero" }, [
        spriteFrame(active, 168, "big"),
        el("div", { class: "hero-info" }, [
          el("div", { class: "hero-name" }, [el("h2", {}, active.name), rarityTag(active.rarity)]),
          el("div", { class: "hero-type" }, [badge(active.element), active.element2 ? badge(active.element2) : null, el("span", { class: "type-txt" }, active.type)]),
          el("p", { class: "hero-lv" }, `Lv.${active.level}　${active.personality}　${active.stage > 1 ? "／進化stage" + active.stage : ""}`),
          el("p", { class: "hero-dex" }, active.dexText || active.description),
          creatureStats(active),
        ]),
      ]);
    } else {
      hero = el("div", { class: "hub-hero empty" }, [
        el("p", {}, "まだ相棒がいません。研究所でクリーチャーを設計しましょう。"),
        btn("研究所で生成する →", () => go("lab"), "primary"),
      ]);
    }

    const nav = el("div", { class: "hub-nav" }, [
      navCard("🧭", "探索", "世界を調べ、Info Keyとデータを集める", () => go("explore")),
      navCard("🧬", "研究所", "AIで世界に一体のクリーチャーを生成", () => go("lab"), "accent"),
      navCard("💪", "育成", "訓練・給餌・進化で相棒を強くする", () => go("raise")),
      navCard("📗", "図鑑", "生み出したクリーチャーの記録", () => go("dex")),
      navCard("🏆", "大会", "ランキングを駆け上がれ", () => go("tournament")),
      navCard("⚙", "設定", "AI設定・プレイヤー名・データ", () => go("settings")),
    ]);

    render(el("div", { class: "screen hub" }, [
      el("div", { class: "screen-head" }, [el("h1", {}, "CGC ラボ拠点")]),
      hero, nav,
      s.resources.energy < CGC.explore.ENERGY_COST ? el("div", { class: "hint" }, ["エネルギー切れ。", btn("休息する", () => { S.restEnergy(); S.save(); go("hub"); }, "small")]) : null,
    ]));
  };
  function navCard(icon, title, desc, onClick, cls) {
    return el("div", { class: "nav-card " + (cls || ""), onClick }, [
      el("div", { class: "nav-icon" }, icon),
      el("div", {}, [el("h3", {}, title), el("p", {}, desc)]),
    ]);
  }

  // ============ 探索 ============
  screens.explore = function (params) {
    const resultBox = el("div", { class: "explore-result" }, params && params.result ? renderExploreResult(params.result) : el("p", { class: "muted" }, "調査する地域を選べ。1回の調査でエネルギーを消費する。"));
    const regions = el("div", { class: "region-list" }, D.REGIONS.map((r) =>
      el("div", { class: "region-card tier-" + r.tier, onClick: () => doExplore(r) }, [
        el("div", { class: "region-top" }, [el("h3", {}, r.name), el("span", { class: "tier" }, "危険度 " + r.tier)]),
        el("p", {}, r.desc),
        el("div", { class: "region-elems" }, r.elements.map((e) => badge(e))),
      ])
    ));
    render(screen("探索", el("div", {}, [resultBox, regions])));
  };
  function doExplore(region) {
    const s = S.get();
    if (s.resources.energy < CGC.explore.ENERGY_COST) { toast("エネルギーが足りない。休息しよう。", "warn"); return; }
    const result = CGC.explore.run(region);
    if (result.type === "encounter") { go("battle", { enemy: result.enemy, region, returnTo: "explore" }); return; }
    go("explore", { result });
  }
  function renderExploreResult(result) {
    if (result.type === "keys") {
      return el("div", { class: "result-card good" }, [
        el("h3", {}, "🔑 " + result.msg),
        el("div", { class: "key-drops" }, result.drops.map(keychip)),
      ]);
    }
    if (result.type === "resource") return el("div", { class: "result-card good" }, el("h3", {}, "📦 " + result.msg));
    if (result.type === "lore") return el("div", { class: "result-card lore" }, [el("h3", {}, "📖 記録発見"), el("p", {}, result.msg), el("small", {}, "データ +" + result.data)]);
    if (result.type === "tired") return el("div", { class: "result-card warn" }, el("h3", {}, result.msg));
    return el("div", { class: "result-card" }, el("h3", {}, result.msg));
  }
  function keychip(k) {
    const r = D.RARITY[k.rarity] || D.RARITY.Common;
    return el("span", { class: "keychip rarity-" + k.rarity, style: `--rc:${r.color}`, title: D.CATEGORIES[k.category].jp + "／" + r.jp }, [
      el("small", {}, D.CATEGORIES[k.category].jp), " " + D.labelOf(k.category, k.id),
    ]);
  }

  // ============ バトル ============
  screens.battle = function (params) {
    const active = S.active();
    if (!active) { toast("先にクリーチャーを生成しよう", "warn"); go("lab"); return; }
    const enemy = params.enemy;
    const bt = CGC.battle.create(active, enemy);
    const returnTo = params.returnTo || "hub";
    const region = params.region;

    const pHp = hpBlock(bt.player, "player");
    const eHp = hpBlock(bt.enemy, "enemy");
    const log = el("div", { class: "battle-log" });
    const actions = el("div", { class: "battle-actions" });

    function refreshHp() {
      pHp.bar.style.width = pct(bt.player) + "%"; pHp.txt.textContent = `${bt.player.hp}/${bt.player.maxHp}`;
      eHp.bar.style.width = pct(bt.enemy) + "%"; eHp.txt.textContent = `${bt.enemy.hp}/${bt.enemy.maxHp}`;
      pHp.bar.className = "hp-fill " + hpClass(bt.player);
      eHp.bar.className = "hp-fill " + hpClass(bt.enemy);
    }
    function logLine(msg, cls) { const l = el("div", { class: "log-line " + (cls || "") }, msg); log.appendChild(l); log.scrollTop = log.scrollHeight; }

    function buildActions() {
      U.clear(actions);
      active.skills.forEach((sk, i) => {
        actions.appendChild(el("button", { class: "skill-btn", onClick: () => useSkill(i) }, [
          el("b", {}, sk.name),
          el("span", { class: "skill-meta" }, [badge(sk.element), sk.kind === "buff" ? el("i", {}, "補助") : el("i", {}, "威力" + sk.power)]),
        ]));
      });
    }
    async function useSkill(i) {
      U.clear(actions); actions.appendChild(el("p", { class: "muted" }, "…"));
      const events = CGC.battle.playerTurn(bt, i);
      for (const ev of events) {
        await U.sleep(420);
        if (ev.side) { flash(ev.side === bt.player ? pHp.frame : eHp.frame, ev.fx); }
        refreshHp();
        logLine(ev.msg, ev.end ? "end" : "");
      }
      if (bt.over) return finish();
      buildActions();
    }
    function finish() {
      U.clear(actions);
      if (bt.winner === "player") {
        S.get().stats.battlesWon += 1;
        const power = CR.power(enemy);
        const data = Math.round(power * 0.14 + enemy.level * 3);
        const xp = Math.round(power * 0.3 + enemy.level * 5);
        S.addData(data);
        const evs = CR.addXp(active, xp);
        const drops = region ? CGC.explore.dropKeys(region, U.randint(U.rng(Date.now() | 0), 1, 2)) : [];
        S.addRankPoints(6); S.save();
        const lvUp = evs.filter((e) => e.type === "levelup").length;
        const panel = el("div", { class: "result-card good battle-end" }, [
          el("h2", {}, "🎉 勝利！"),
          el("p", {}, `データ +${data}　EXP +${xp}` + (lvUp ? `　Lv+${lvUp}！` : "")),
          drops.length ? el("div", {}, [el("small", {}, "Info Key入手："), el("div", { class: "key-drops" }, drops.map(keychip))]) : null,
          evs.some((e) => e.type === "canEvolve") ? el("p", { class: "evolve-note" }, "！ 進化可能になった（育成へ）") : null,
          el("div", { class: "row" }, [btn("もう一度探索", () => go(returnTo), "primary"), btn("拠点へ", () => go("hub"), "ghost")]),
        ]);
        actions.appendChild(panel);
      } else {
        active.hp = CR.maxHp(active);
        actions.appendChild(el("div", { class: "result-card warn battle-end" }, [
          el("h2", {}, "敗北…"),
          el("p", {}, "相棒を回収し撤退した。（プロトタイプではロストしません）"),
          el("div", { class: "row" }, [btn("拠点へ戻る", () => go("hub"), "primary"), btn("再挑戦", () => go(returnTo), "ghost")]),
        ]));
      }
      S.save();
    }

    buildActions();
    render(screen("バトル — " + (region ? region.name : "遭遇"), el("div", { class: "battle" }, [
      el("div", { class: "battlefield" }, [
        el("div", { class: "combatant enemy" }, [eHp.frameWrap, spriteFrame(enemy, 128, "enemy"), el("div", { class: "cb-name" }, [enemy.name + " Lv." + enemy.level, rarityTag(enemy.rarity)])]),
        el("div", { class: "vs" }, "VS"),
        el("div", { class: "combatant player" }, [spriteFrame(active, 128, "player"), pHp.frameWrap, el("div", { class: "cb-name" }, active.name + " Lv." + active.level)]),
      ]),
      log, actions,
    ]), { back: returnTo }));
    refreshHp();
    logLine(`野生の ${enemy.name} が現れた！`);
  };
  // battle helpers
  function pct(u) { return Math.max(0, Math.round((u.hp / u.maxHp) * 100)); }
  function hpClass(u) { const p = u.hp / u.maxHp; return p > 0.5 ? "" : p > 0.2 ? "warn" : "crit"; }
  function hpBlock(unit, who) {
    const bar = el("i", { class: "hp-fill" });
    const txt = el("span", { class: "hp-txt" }, `${unit.hp}/${unit.maxHp}`);
    const frame = el("div", { class: "hp-frame " + who });
    const frameWrap = el("div", { class: "hp-wrap" }, [el("div", { class: "hp-bar" }, bar), txt]);
    return { bar, txt, frame, frameWrap };
  }
  function flash(node, fx) {
    if (!node) return;
    const cls = fx === "heal" ? "fx-heal" : fx === "hit" ? "fx-hit" : "fx-buff";
    node.classList.add(cls);
    setTimeout(() => node.classList.remove(cls), 380);
  }

  // ============ 研究所（AI生成） ============
  screens.lab = function (params) {
    const s = S.get();
    labSelection = [];
    const keys = S.listKeys();

    const selBox = el("div", { class: "sel-slots" });
    const specBox = el("div", { class: "spec-preview" });
    const hintInput = el("input", { class: "hint-input", type: "text", maxlength: 40, placeholder: "設計の要望（例：炎をまとう孤高の竜）任意" });
    const genBtn = btn("🧬 生成する", doGenerate, "primary big gen-btn");

    function refreshSel() {
      U.clear(selBox);
      if (!labSelection.length) selBox.appendChild(el("p", { class: "muted" }, "下のInfo Keyを選んで設計材料にする（0個でもランダム生成可）"));
      labSelection.forEach((k, idx) => {
        const chip = keychip(k); chip.classList.add("removable");
        chip.addEventListener("click", () => { labSelection.splice(idx, 1); refreshSel(); refreshSpec(); refreshInv(); });
        selBox.appendChild(chip);
      });
      const cost = GEN_COST_DATA;
      genBtn.disabled = s.resources.data < cost;
      genBtn.textContent = `🧬 生成する（データ ${cost}）`;
    }
    function refreshSpec() {
      const spec = CGC.ai.prompt.buildSpec(labSelection, hintInput.value);
      U.clear(specBox);
      const line = (label, arr, cat) => arr.length ? el("div", { class: "spec-line" }, [el("b", {}, label + "："), ...arr.map((id) => el("span", { class: "spec-tag" }, D.labelOf(cat, id)))]) : null;
      specBox.appendChild(el("div", { class: "spec-title" }, ["設計プレビュー ", rarityTag(spec.rarity)]));
      const lines = [
        line("属性", spec.elements, "element"), line("形態", spec.forms, "form"),
        line("気質", spec.tempers, "temper"), line("能力", spec.abilities, "ability"),
        line("起源", spec.origins, "origin"),
      ].filter(Boolean);
      if (!lines.length) specBox.appendChild(el("p", { class: "muted" }, "材料なし → AIが自由に設計します"));
      lines.forEach((l) => specBox.appendChild(l));
    }
    const invBox = el("div", { class: "key-inventory" });
    function refreshInv() {
      U.clear(invBox);
      const list = S.listKeys();
      if (!list.length) { invBox.appendChild(el("p", { class: "muted" }, "Info Keyがありません。まず探索で集めましょう。")); return; }
      const byCat = {};
      list.forEach((k) => { (byCat[k.category] = byCat[k.category] || []).push(k); });
      D.CATEGORY_IDS.forEach((cat) => {
        if (!byCat[cat]) return;
        invBox.appendChild(el("div", { class: "inv-cat" }, [
          el("h4", {}, D.CATEGORIES[cat].jp),
          el("div", { class: "inv-keys" }, byCat[cat].map((k) => {
            const used = labSelection.filter((x) => S.keyId(x) === k.key).length;
            const avail = k.count - used;
            const c = keychip(k);
            c.appendChild(el("small", { class: "kc-count" }, "×" + avail));
            if (avail <= 0) c.classList.add("disabled");
            else c.addEventListener("click", () => { labSelection.push({ category: k.category, id: k.id, rarity: k.rarity }); refreshSel(); refreshSpec(); refreshInv(); });
            return c;
          })),
        ]));
      });
    }

    async function doGenerate() {
      const cost = GEN_COST_DATA;
      if (s.resources.data < cost) { toast("データが足りない（探索で集めよう）", "warn"); return; }
      const selected = labSelection.slice();
      genBtn.disabled = true;
      await runReveal(selected, hintInput.value, cost);
    }

    hintInput.addEventListener("input", refreshSpec);
    const view = screen("研究所 — Creature Lab", el("div", { class: "lab" }, [
      params && params.first ? el("div", { class: "lab-first" }, "▶ 最初のクリーチャーを設計せよ。Info Keyと要望を組み合わせ、AIに命を宿らせる。") : null,
      el("div", { class: "lab-cols" }, [
        el("div", { class: "lab-left" }, [
          el("h3", {}, "① 設計材料（選択中）"),
          selBox, specBox,
          el("h3", {}, "② 要望（任意）"), hintInput,
          el("div", { class: "gen-row" }, [genBtn, el("small", { class: "muted" }, "生成で材料キーとデータを消費します")]),
          el("p", { class: "src-note" }, "AIエンジン：" + (s.settings.provider === "gemini" && s.settings.apiKey ? "Gemini API" : "オフライン生成(Mock)")),
        ]),
        el("div", { class: "lab-right" }, [el("h3", {}, "Info Key インベントリ"), invBox]),
      ]),
    ]), { back: current === "intro" ? "hub" : "hub" });
    render(view);
    refreshSel(); refreshSpec(); refreshInv();
  };

  // 生成 → 演出 → お披露目（本ゲーム最大の演出）
  async function runReveal(selectedKeys, hint, cost) {
    const s = S.get();
    // 演出画面
    const canvas = el("canvas", { width: 200, height: 200, class: "reveal-canvas hidden" });
    const nameEl = el("h1", { class: "reveal-name" }, "");
    const bodyEl = el("div", { class: "reveal-body hidden" });
    const statusEl = el("p", { class: "reveal-status" }, "遺伝子配列を編集中…");
    const stage = el("div", { class: "reveal-stage" }, [
      el("div", { class: "reveal-fx" }),
      canvas, statusEl, nameEl, bodyEl,
    ]);
    render(el("div", { class: "screen reveal" }, [el("div", { class: "reveal-wrap" }, stage)]));

    const steps = ["Info Keyを解析中…", "AIが設計図を描いています…", "DNAを編集中…", "生命を起動中…"];
    let si = 0; const iv = setInterval(() => { statusEl.textContent = steps[si % steps.length]; si++; }, 700);

    const t0 = Date.now();
    let result;
    try {
      result = await CGC.ai.generateCreature(selectedKeys, hint, s.settings);
    } catch (e) {
      result = { data: CGC.ai.mock.generate(CGC.ai.prompt.buildSpec(selectedKeys, hint), hint), source: "MOCK", fellBack: true };
    }
    const elapsed = Date.now() - t0;
    if (elapsed < 1600) await U.sleep(1600 - elapsed); // ドラマのための最低演出時間
    clearInterval(iv);

    // 消費を確定
    S.addData(-cost);
    S.spendKeys(selectedKeys);
    s.stats.generated += 1; s.flags.firstGen = true;

    const creature = CR.create(result.data);
    S.addCreature(creature);
    S.save();

    // お披露目
    statusEl.textContent = "";
    stage.classList.add("born");
    canvas.classList.remove("hidden");
    CGC.sprite.render(canvas, creature, { scale: 8 });
    toast("世界に一体だけのクリーチャーが誕生した！", "born");

    // 名前をタイプ演出
    await typeText(nameEl, creature.name, 55);
    bodyEl.classList.remove("hidden");
    U.clear(bodyEl);
    bodyEl.appendChild(el("div", { class: "reveal-tags" }, [badge(creature.element), creature.element2 ? badge(creature.element2) : null, rarityTag(creature.rarity), el("span", { class: "type-txt" }, creature.type)]));
    bodyEl.appendChild(el("p", { class: "reveal-cry" }, "「" + creature.cry + "」"));
    bodyEl.appendChild(el("p", { class: "reveal-desc" }, creature.description));
    bodyEl.appendChild(el("p", { class: "reveal-dex" }, "図鑑：" + creature.dexText));
    bodyEl.appendChild(creatureStats(creature));
    bodyEl.appendChild(el("div", { class: "reveal-skills" }, creature.skills.map((sk) => el("span", { class: "skill-pill" }, [badge(sk.element), sk.name]))));
    if (result.fellBack) bodyEl.appendChild(el("p", { class: "muted small" }, "※ Gemini生成に失敗したためオフライン生成にフォールバックしました：" + (result.error || "")));
    bodyEl.appendChild(el("p", { class: "muted small" }, "生成エンジン：" + result.source));
    bodyEl.appendChild(el("div", { class: "row center" }, [
      btn("相棒にする", () => { S.setActive(creature.id); S.save(); toast(creature.name + " を相棒にした！"); go("hub"); }, "primary big"),
      btn("図鑑を見る", () => go("dex"), "ghost big"),
      btn("もう一体生成", () => go("lab"), "ghost"),
    ]));
  }
  function typeText(node, text, speed) {
    return new Promise((res) => {
      node.textContent = ""; let i = 0;
      const iv = setInterval(() => { node.textContent += text[i++]; if (i >= text.length) { clearInterval(iv); res(); } }, speed);
    });
  }

  // ============ 育成 ============
  screens.raise = function () {
    const c = S.active();
    if (!c) { toast("クリーチャーがいません", "warn"); go("lab"); return; }
    const s = S.get();
    const xpNext = CR.xpToNext(c.level);
    const xpPct = Math.round((c.xp / xpNext) * 100);

    function rebuild() { go("raise"); }
    function train() {
      if (s.resources.energy < TRAIN_ENERGY) { toast("エネルギー不足。休息を。", "warn"); return; }
      S.addEnergy(-TRAIN_ENERGY);
      const gain = 10 + c.level * 2 + Math.floor(Math.random() * 6);
      const evs = CR.addXp(c, gain); S.save();
      toast("訓練！ EXP +" + gain, "good");
      handleLevelEvents(evs); rebuild();
    }
    function feed() {
      if (s.resources.data < FEED_DATA) { toast("データ不足", "warn"); return; }
      S.addData(-FEED_DATA);
      const gain = 22 + c.level; const evs = CR.addXp(c, gain); S.save();
      toast("バイオデータ供給！ EXP +" + gain, "good");
      handleLevelEvents(evs); rebuild();
    }
    function doEvolve() {
      const before = c.name;
      const r = CR.evolve(c);
      if (!r) { toast("進化条件を満たしていない", "warn"); return; }
      S.save();
      evolveAnimation(before, c);
    }

    render(screen("育成 — " + c.name, el("div", { class: "raise" }, [
      el("div", { class: "raise-main" }, [
        spriteFrame(c, 160, "big"),
        el("div", { class: "raise-info" }, [
          el("div", { class: "hero-name" }, [el("h2", {}, c.name), rarityTag(c.rarity)]),
          el("div", { class: "hero-type" }, [badge(c.element), c.element2 ? badge(c.element2) : null, el("span", { class: "type-txt" }, c.type + "／stage" + c.stage)]),
          el("p", {}, `Lv.${c.level}　${c.personality}`),
          el("div", { class: "xp-bar" }, [el("i", { style: `width:${xpPct}%` }), el("span", {}, `EXP ${c.xp}/${xpNext}`)]),
          creatureStats(c),
        ]),
      ]),
      el("div", { class: "raise-actions" }, [
        actionTile("🏋️ 訓練", `エネルギー ${TRAIN_ENERGY}`, train, s.resources.energy >= TRAIN_ENERGY),
        actionTile("🧪 データ供給", `データ ${FEED_DATA}`, feed, s.resources.data >= FEED_DATA),
        actionTile("✨ 進化", CR.canEvolve(c) ? "条件達成！" : `Lv.${c.evolveLevel}で可能`, doEvolve, CR.canEvolve(c), "evolve"),
        actionTile("💤 休息", "エネルギー全回復", () => { S.restEnergy(); S.save(); go("raise"); }, true),
      ]),
      el("p", { class: "muted" }, "進化条件：" + c.evolveNote),
    ])));
  };
  function actionTile(title, sub, onClick, enabled, cls) {
    return el("button", { class: "action-tile " + (cls || "") + (enabled ? "" : " disabled"), onClick: enabled ? onClick : () => {} }, [
      el("b", {}, title), el("small", {}, sub),
    ]);
  }
  function handleLevelEvents(evs) {
    evs.forEach((e) => { if (e.type === "levelup") toast("レベルアップ！ Lv." + e.level, "good"); if (e.type === "canEvolve") toast("進化可能になった！", "born"); });
  }
  async function evolveAnimation(beforeName, c) {
    const canvas = el("canvas", { width: 200, height: 200, class: "reveal-canvas" });
    const nameEl = el("h1", { class: "reveal-name" }, beforeName);
    const stage = el("div", { class: "reveal-stage born" }, [el("div", { class: "reveal-fx evolve" }), canvas, el("p", { class: "reveal-status" }, "覚醒進化…！"), nameEl]);
    render(el("div", { class: "screen reveal" }, [el("div", { class: "reveal-wrap" }, stage)]));
    CGC.sprite.render(canvas, c, { scale: 8 });
    await U.sleep(1400);
    await typeText(nameEl, c.name, 60);
    toast(c.name + " へ進化した！", "born");
    stage.appendChild(el("div", { class: "row center" }, [btn("育成に戻る", () => go("raise"), "primary big"), btn("拠点へ", () => go("hub"), "ghost")]));
  }

  // ============ 図鑑 ============
  screens.dex = function () {
    const s = S.get();
    const list = s.creatures;
    const grid = el("div", { class: "dex-grid" }, list.length ? list.map((c) =>
      el("div", { class: "dex-card " + (c.id === s.activeId ? "active" : ""), onClick: () => go("creature", { id: c.id }) }, [
        spriteFrame(c, 84),
        el("div", { class: "dex-meta" }, [
          el("b", {}, c.name), el("div", { class: "hero-type small" }, [badge(c.element), rarityTag(c.rarity)]),
          el("small", {}, "Lv." + c.level + "　" + c.type),
        ]),
        c.id === s.activeId ? el("span", { class: "active-flag" }, "相棒") : null,
      ])
    ) : el("p", { class: "muted" }, "まだ1体も生み出していません。研究所へ！"));

    render(screen("図鑑 — My Creatures", el("div", { class: "dex" }, [
      el("p", { class: "dex-tag" }, "図鑑を“埋める”のではなく、“作る”。あなたが生み出した " + list.length + " 体の記録。"),
      grid,
      el("div", { class: "row" }, [btn("＋ 新しく生成する", () => go("lab"), "primary")]),
    ])));
  };

  screens.creature = function (params) {
    const c = S.getCreature(params.id);
    if (!c) { go("dex"); return; }
    const s = S.get();
    render(screen(c.name, el("div", { class: "creature-detail" }, [
      el("div", { class: "cd-main" }, [
        spriteFrame(c, 176, "big"),
        el("div", { class: "cd-info" }, [
          el("div", { class: "hero-name" }, [el("h2", {}, c.name), rarityTag(c.rarity)]),
          el("div", { class: "hero-type" }, [badge(c.element), c.element2 ? badge(c.element2) : null, el("span", { class: "type-txt" }, c.type)]),
          el("p", {}, `Lv.${c.level}　${c.personality}　stage${c.stage}`),
          creatureStats(c),
        ]),
      ]),
      el("p", { class: "cd-desc" }, c.description),
      el("blockquote", { class: "cd-dex" }, "「" + c.dexText + "」　鳴き声：" + c.cry),
      el("h3", {}, "スキル"),
      el("div", { class: "reveal-skills" }, c.skills.map((sk) => el("span", { class: "skill-pill" }, [badge(sk.element), sk.name, sk.kind === "buff" ? el("i", {}, "補助") : el("i", {}, "威力" + sk.power)]))),
      el("p", { class: "muted small" }, "起源：" + c.origin + "　誕生：" + new Date(c.bornAt).toLocaleString()),
      el("div", { class: "row" }, [
        c.id === s.activeId ? el("span", { class: "muted" }, "現在の相棒") : btn("相棒にする", () => { S.setActive(c.id); S.save(); toast(c.name + " を相棒にした"); go("dex"); }, "primary"),
        btn("育成へ", () => { S.setActive(c.id); S.save(); go("raise"); }, "ghost"),
      ]),
    ]), { back: "dex" }));
  };

  // ============ 大会 ============
  screens.tournament = function (params) {
    const active = S.active();
    if (!active) { toast("クリーチャーがいません", "warn"); go("lab"); return; }
    const opps = (params && params.opps) || CGC.tournament.opponents();
    const board = CGC.tournament.board();

    const resultBox = el("div", {}, params && params.fightResult ? renderFightResult(params.fightResult) : null);
    const oppList = el("div", { class: "opp-list" }, opps.map((o) =>
      el("div", { class: "opp-card" }, [
        spriteFrame(o.creature, 80),
        el("div", {}, [el("b", {}, o.creature.name + " Lv." + o.creature.level), el("div", { class: "hero-type small" }, [badge(o.creature.element), rarityTag(o.creature.rarity)]), el("small", {}, "トレーナー：" + o.trainer + "　報酬★" + o.reward)]),
        btn("挑戦", () => { const r = CGC.tournament.fight(o); go("tournament", { fightResult: Object.assign(r, { opp: o }), opps }); }, "primary"),
      ])
    ));
    const rank = el("ol", { class: "leaderboard" }, board.slice(0, 8).map((e) =>
      el("li", { class: e.isPlayer ? "me" : "" }, [el("span", {}, e.name), el("b", {}, "★" + e.points)])
    ));

    render(screen("大会 — ランキング", el("div", { class: "tournament" }, [
      resultBox,
      el("div", { class: "tour-cols" }, [
        el("div", {}, [el("h3", {}, "挑戦者（あなたのLv帯）"), oppList, btn("相手を入れ替える", () => go("tournament"), "ghost small")]),
        el("div", {}, [el("h3", {}, "世界ランキング"), rank]),
      ]),
    ])));
  };
  function renderFightResult(r) {
    if (r.error) return el("div", { class: "result-card warn" }, "先にクリーチャーが必要です");
    return el("div", { class: "result-card " + (r.win ? "good" : "warn") }, [
      el("h3", {}, r.win ? "🏆 " + r.opp.trainer + " に勝利！" : "敗北… " + r.opp.trainer + " に及ばず"),
      el("p", {}, `ランクポイント +${r.points}` + (r.win ? `　EXP +${r.xp}　データ +${r.data}` : "") + (r.levelups ? `　Lv+${r.levelups}` : "")),
      r.canEvolve ? el("p", { class: "evolve-note" }, "！ 進化可能になった（育成へ）") : null,
    ]);
  }

  // ============ 設定 ============
  screens.settings = function () {
    const s = S.get();
    const nameI = el("input", { class: "hint-input", type: "text", value: s.player.name, maxlength: 16 });
    const provSel = el("select", { class: "sel" }, [
      el("option", { value: "mock" }, "オフライン生成（Mock・無料・キー不要）"),
      el("option", { value: "gemini" }, "Gemini API（無料枠・要APIキー）"),
    ]);
    provSel.value = s.settings.provider;
    const keyI = el("input", { class: "hint-input", type: "password", value: s.settings.apiKey, placeholder: "Gemini APIキー（ブラウザ内のみに保存）" });
    const modelI = el("input", { class: "hint-input", type: "text", value: s.settings.model, placeholder: "モデル名（例: gemini-1.5-flash）" });

    function saveSettings() {
      s.player.name = nameI.value.trim() || "研究員";
      s.settings.provider = provSel.value;
      s.settings.apiKey = keyI.value.trim();
      s.settings.model = modelI.value.trim() || "gemini-1.5-flash";
      S.save(); toast("設定を保存しました", "good"); go("hub");
    }

    render(screen("設定", el("div", { class: "settings" }, [
      el("section", {}, [el("h3", {}, "プレイヤー"), label("研究員名", nameI)]),
      el("section", {}, [
        el("h3", {}, "AIエンジン（差し替え可能）"),
        el("p", { class: "muted" }, "デフォルトはオフライン生成。Gemini無料枠を使う場合はキーを設定。将来 OpenAI / Claude 等にも拡張可能な設計。"),
        label("プロバイダ", provSel), label("APIキー", keyI), label("モデル", modelI),
        el("p", { class: "muted small" }, "※ APIキーはこの端末のブラウザ内(localStorage)にのみ保存され、サーバーには送信しません。CSP制限のある環境ではブラウザから直接APIを呼べない場合があります。"),
      ]),
      el("section", {}, [
        el("h3", {}, "データ"),
        el("div", { class: "row" }, [
          btn("設定を保存", saveSettings, "primary"),
          btn("セーブを初期化", () => { if (confirm("全データを削除して最初から始めますか？")) { S.reset(); go("title"); } }, "danger"),
        ]),
      ]),
      el("section", {}, [el("h3", {}, "統計"), el("p", { class: "muted" }, `生成${s.stats.generated}体・戦闘勝利${s.stats.battlesWon}・探索${s.stats.explores}回`)]),
    ])));
  };
  function label(text, input) { return el("label", { class: "field" }, [el("span", {}, text), input]); }

  return { init, go, screens, toast };
})();
