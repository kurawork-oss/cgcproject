// CGC.maps — マップ生成（プログラム構築）＋NPC・ワープ・宝箱・エンカウント定義
window.CGC = window.CGC || {};
CGC.maps = (function () {
  "use strict";
  const ID = CGC.tiles.ID;

  function grid(w, h, fill) { return new Array(w * h).fill(fill); }
  function set(t, w, x, y, id) { if (x < 0 || y < 0 || x >= w || y * w + x >= t.length) return; t[y * w + x] = id; }
  function fillRect(t, w, x, y, rw, rh, id) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(t, w, x + i, y + j, id); }
  function border(t, w, h, id) { for (let x = 0; x < w; x++) { set(t, w, x, 0, id); set(t, w, x, h - 1, id); } for (let y = 0; y < h; y++) { set(t, w, 0, y, id); set(t, w, w - 1, y, id); } }
  // 建物: 屋根2段＋壁1段、中央にドア。ドア座標を返す。
  function building(t, w, x, y, bw, id) {
    fillRect(t, w, x, y, bw, 2, ID.ROOF);
    fillRect(t, w, x, y + 2, bw, 1, ID.WALL);
    const dx = x + ((bw / 2) | 0);
    set(t, w, dx, y + 2, ID.DOOR);
    return { x: dx, y: y + 2, front: { x: dx, y: y + 3 } };
  }

  // ---------------- 町 ----------------
  function buildTown() {
    const w = 22, h = 17;
    const t = grid(w, h, ID.GRASS);
    // 装飾グラス/花
    [[3, 6], [6, 12], [12, 6], [17, 11], [9, 8], [15, 13]].forEach(([x, y]) => set(t, w, x, y, ID.FLOWER));
    border(t, w, h, ID.TREE);
    // 建物
    const inn = building(t, w, 2, 2, 5, "inn");
    const shop = building(t, w, 9, 2, 5, "shop");
    const lab = building(t, w, 15, 2, 5, "lab");
    const elder = building(t, w, 3, 9, 5, "elder");
    // 広場の道
    fillRect(t, w, 10, 6, 2, 9, ID.PATH);
    fillRect(t, w, 4, 12, 14, 1, ID.PATH);
    fillRect(t, w, 5, 5, 2, 2, ID.WATER); // 井戸っぽい水場
    set(t, w, 10, 8, ID.SIGN);
    // 南ゲート（フィールドへ）
    set(t, w, 10, h - 1, ID.PATH); set(t, w, 11, h - 1, ID.PATH);

    const npcs = [
      npc("innkeeper", inn.front.x, inn.front.y, "down", "villager2", "宿屋の主人",
        ["ようこそ宿屋へ。", "10ゴールドで ゆっくり休んでいくかい？"], { service: "inn", cost: 10 }),
      npc("shopkeep", shop.front.x, shop.front.y, "down", "villager", "道具屋",
        ["やあ研究員さん。", "冒険の備えは道具屋で！"], { service: "shop" }),
      npc("mina", lab.front.x, lab.front.y, "down", "scientist", "研究員ミナ",
        ["ここはCGCの生成ラボ。", "集めたInfo Keyから、あなただけの相棒クリーチャーを生成できる。", "…設計を始める？"], { service: "lab" }),
      npc("elder", elder.front.x, elder.front.y, "down", "elder", "長老",
        ["よく来た、若きCGC研究員よ。", "東の荒野の先、廃研究所に暴走個体が巣くっておる。", "村はもう限界じゃ。どうか あれを鎮めてくれ。", "まずはラボで相棒を生成し、東へ向かうがよい。"], { service: "elder", flag: "quest" }),
      npc("girl", 7, 8, "down", "girl", "村の少女",
        ["クリーチャーって こわい…", "でも おにいちゃんのは やさしい顔してるね。"], {}),
      npc("villager", 14, 10, "left", "villager", "村人",
        ["草むらでは 野生のクリーチャーに よく出くわす。", "戦う前に ラボで相棒を作るといい。"], {}),
      npc("guard", 10, 14, "down", "guard", "門番",
        ["この先は東の荒野。", "気をつけてな。倒れても……主人公が生きていれば 村に戻される。"], {}),
    ];
    const warps = [{ x: 10, y: h - 1, to: "field", tx: 15, ty: 1 }, { x: 11, y: h - 1, to: "field", tx: 15, ty: 1 }];
    return { id: "town", name: "リンド前哨村", type: "town", w, h, tiles: t, encRate: 0, npcs, warps, chests: [] };
  }

  // ---------------- フィールド ----------------
  function buildField() {
    const w = 30, h = 24;
    const t = grid(w, h, ID.GRASS);
    // 変化のあるグラス
    for (let i = 0; i < 120; i++) set(t, w, (Math.random() * w) | 0, (Math.random() * h) | 0, ID.GRASS2);
    // 林
    const trees = [[3, 4], [4, 4], [5, 5], [8, 3], [20, 4], [22, 5], [25, 8], [6, 18], [7, 19], [3, 14], [24, 16], [26, 18], [12, 20], [18, 19]];
    trees.forEach(([x, y]) => { set(t, w, x, y, ID.TREE); set(t, w, x + 1, y, ID.TREE); });
    // 湖と橋
    fillRect(t, w, 10, 9, 6, 4, ID.WATER);
    set(t, w, 12, 9, ID.BRIDGE); set(t, w, 12, 10, ID.BRIDGE); set(t, w, 12, 11, ID.BRIDGE); set(t, w, 12, 12, ID.BRIDGE);
    // 岩
    [[16, 6], [21, 14], [8, 12], [27, 12]].forEach(([x, y]) => set(t, w, x, y, ID.ROCK));
    // 背の高い草（高エンカウント）
    fillRect(t, w, 18, 8, 5, 4, ID.TGRASS);
    fillRect(t, w, 4, 8, 4, 3, ID.TGRASS);
    // 道：北ゲート→南、東の出口へ
    fillRect(t, w, 15, 0, 1, 16, ID.PATH);
    fillRect(t, w, 15, 15, 14, 1, ID.PATH);
    border(t, w, h, ID.TREE);
    // 出入口の開口
    set(t, w, 15, 0, ID.PATH);
    set(t, w, w - 1, 15, ID.STAIRS); // 東：ダンジョンへ
    // 看板・宝箱
    set(t, w, 16, 2, ID.SIGN);
    set(t, w, 6, 20, ID.CHEST);
    const npcs = [
      npc("sign_field", 16, 2, "down", null, "立て札",
        ["→ 東 廃研究所　　↑ 北 リンド前哨村", "この先 危険。相棒とともに進め。"], { readonly: true }),
      npc("wanderer", 20, 18, "up", "villager2", "はぐれ研究員",
        ["俺は逃げてきた…あの工場の奥にいる個体は 普通じゃない。", "属性の相性を突け。弱点を突けば ダメージが伸びる。"], {}),
    ];
    const warps = [
      { x: 15, y: 0, to: "town", tx: 10, ty: h_townExitY() }, // 北→町
      { x: w - 1, y: 15, to: "dungeon", tx: 1, ty: 9 },        // 東→ダンジョン
    ];
    const chests = [{ id: "field_c1", x: 6, y: 20, gold: 40, item: "herb", n: 2 }];
    const enc = { rate: 0.12, tier: 1, level: [2, 4], elements: ["Nature", "Water", "Earth", "Wind", "Ice"] };
    return { id: "field", name: "東の荒野", type: "field", w, h, tiles: t, encRate: enc.rate, encounter: enc, npcs, warps, chests };
  }
  function h_townExitY() { return 15; } // 町に戻る位置（南ゲート付近）

  // ---------------- ダンジョン ----------------
  function buildDungeon() {
    const w = 21, h = 19;
    const t = grid(w, h, ID.DWALL);
    // 通路と部屋を掘る
    fillRect(t, w, 1, 8, 6, 3, ID.DFLOOR);   // 入口部屋（西）
    fillRect(t, w, 6, 9, 8, 1, ID.DFLOOR);   // 東西通路
    fillRect(t, w, 9, 3, 3, 12, ID.DFLOOR);  // 南北通路
    fillRect(t, w, 13, 2, 6, 5, ID.DFLOOR);  // 宝物庫（北東）
    fillRect(t, w, 13, 12, 6, 5, ID.DFLOOR); // ボス部屋（南東）
    fillRect(t, w, 12, 4, 2, 1, ID.DFLOOR);
    fillRect(t, w, 12, 14, 2, 1, ID.DFLOOR);
    fillRect(t, w, 6, 8, 1, 3, ID.DFLOOR);
    // 入口（フィールドへ戻る階段）
    set(t, w, 1, 9, ID.STAIRS);
    // 宝箱
    set(t, w, 15, 3, ID.CHEST); set(t, w, 17, 4, ID.CHEST);
    // ボスの間：ポータル演出
    set(t, w, 16, 14, ID.PORTAL);
    const npcs = [
      npc("boss", 16, 15, "up", null, "暴走個体",
        ["…ザザ…ッ…【制御信号 途絶】…", "巨大な影が こちらを睨んでいる——！"], { boss: true }),
      npc("sign_dun", 8, 9, "down", null, "警告板",
        ["【CGC廃棄区画】無許可の立ち入りを禁ず。", "…インクの上から、爪痕で消されている。"], { readonly: true }),
    ];
    const warps = [{ x: 1, y: 9, to: "field", tx: 28, ty: 15 }];
    const chests = [
      { id: "dun_c1", x: 15, y: 3, gold: 80, item: "potion", n: 1 },
      { id: "dun_c2", x: 17, y: 4, gold: 0, item: "ether", n: 2 },
    ];
    const enc = { rate: 0.16, tier: 2, level: [4, 7], elements: ["Metal", "Dark", "Thunder", "Toxic", "Fire"] };
    return { id: "dungeon", name: "廃研究所", type: "dungeon", w, h, tiles: t, encRate: enc.rate, encounter: enc, npcs, warps, chests };
  }

  function npc(id, x, y, dir, preset, name, pages, opts) {
    return Object.assign({ id, x, y, dir, preset, name, pages }, opts || {});
  }

  // ボスクリーチャー（固定）
  function makeBoss() {
    return CGC.creature.create({
      name: "暴走個体ゲノス", type: "闇/鋼・竜型", element: "Dark", element2: "Metal", form: "Draconic",
      personality: "獰猛", rarity: "Legendary",
      description: "制御を失い、廃研究所に巣くう巨大個体。CGCチップは砕け、暴走の核だけが脈打っている。",
      dexText: "暴走事件の生き残り。組織の実験体か——。",
      cry: "ガアアアッ！！",
      base: { hp: 120, atk: 34, def: 24, spd: 20 },
      level: 8, evolveLevel: 99,
      skills: [
        { name: "ダークネイル", element: "Dark", power: 60, kind: "attack" },
        { name: "メタルクラッシュ", element: "Metal", power: 55, kind: "attack" },
        { name: "オーバーロード", element: "Thunder", power: 70, kind: "special" },
      ],
      spriteSeed: 0xB055C0DE,
    });
  }

  const _cache = {};
  function get(id) {
    if (_cache[id]) return _cache[id];
    const m = id === "town" ? buildTown() : id === "field" ? buildField() : id === "dungeon" ? buildDungeon() : buildTown();
    _cache[id] = m;
    return m;
  }
  function reset() { for (const k in _cache) delete _cache[k]; }

  return { get, reset, makeBoss, tile: (m, x, y) => m.tiles[y * m.w + x] };
})();
