// CGC.ai.prompt — Info Key と入力から「生成仕様(spec)」と Gemini 用プロンプトを組み立てる
window.CGC = window.CGC || {}; CGC.ai = CGC.ai || {};
CGC.ai.prompt = (function () {
  "use strict";
  const D = CGC.data;
  const RARITY_ORDER = ["Common", "Rare", "Epic", "Legendary"];

  // 選択された Info Key 群 → 生成仕様
  function buildSpec(keys, hint) {
    const by = { element: [], form: [], temper: [], ability: [], origin: [] };
    let rarityIdx = 0, budget = 0;
    keys.forEach((k) => {
      if (by[k.category]) by[k.category].push(k.id);
      rarityIdx = Math.max(rarityIdx, RARITY_ORDER.indexOf(k.rarity));
      budget += (D.RARITY[k.rarity] || {}).budget || 0;
    });
    return {
      elements: by.element,
      forms: by.form,
      tempers: by.temper,
      abilities: by.ability,
      origins: by.origin,
      rarity: RARITY_ORDER[Math.max(0, rarityIdx)],
      budget: Math.min(budget, 90),
      hint: (hint || "").trim(),
      keyCount: keys.length,
    };
  }

  // Gemini へ渡す指示文（JSON厳守）。無料枠の gemini-1.5-flash を想定。
  function buildGeminiPrompt(spec) {
    const jp = (cat, ids) => ids.map((id) => D.labelOf(cat, id)).join("、") || "（指定なし）";
    return [
      "あなたはSF世界『Creature Growth Control』の人工生命体を設計する研究AIです。",
      "以下の研究データ(Info Key)と設計者の要望から、世界に一体だけの新しいクリーチャーを設計してください。",
      "",
      "# 研究データ",
      `- 属性(element): ${jp("element", spec.elements)}`,
      `- 形態(form): ${jp("form", spec.forms)}`,
      `- 気質(temper): ${jp("temper", spec.tempers)}`,
      `- 能力(ability): ${jp("ability", spec.abilities)}`,
      `- 起源(origin): ${jp("origin", spec.origins)}`,
      `- レアリティ: ${spec.rarity}`,
      `- 設計者の要望: ${spec.hint || "（自由に設計してよい）"}`,
      "",
      "# 出力ルール",
      "- 必ず次のJSONのみを返す。前後に文章やコードフェンスを付けない。",
      "- element / element2 は次のIDから選ぶ: " + D.ELEMENT_IDS.join(", "),
      "- skills は2〜4個。power は 30〜95。kind は attack / special / buff のいずれか。",
      "- base の合計(hp+atk+def+spd)は約 " + (150 + spec.budget) + " に収める。hpは30〜120。",
      "- name は日本語のカタカナ主体で唯一無二な固有名。description/dexText は日本語。",
      "",
      "# JSONスキーマ",
      JSON.stringify({
        name: "string", type: "string(例: 火/竜 型)",
        element: "string", element2: "string|null",
        form: "string", personality: "string",
        description: "string(2〜3文の設定)", dexText: "string(図鑑説明1文)",
        cry: "string(鳴き声の擬音)",
        base: { hp: 0, atk: 0, def: 0, spd: 0 },
        skills: [{ name: "string", element: "string", power: 0, kind: "attack" }],
        evolveInto: "string|null(進化後の名前)", evolveNote: "string(進化条件の説明)",
      }, null, 0),
    ].join("\n");
  }

  return { buildSpec, buildGeminiPrompt, RARITY_ORDER };
})();
