// CGC.ai — プロバイダ差し替え層。generateCreature() が唯一の入口。
// 設計方針: AIサービスは差し替え可能。Gemini→失敗時 Mock フォールバックで「必ず一体生まれる」。
window.CGC = window.CGC || {}; CGC.ai = CGC.ai || {};
(function () {
  "use strict";
  const U = CGC.util, D = CGC.data, P = CGC.ai.prompt;

  // 外部(AI)出力を安全な範囲に正規化。壊れた値はデフォルトへ。
  function sanitize(data, spec, seedInput) {
    const valEl = (e) => (D.ELEMENT_IDS.includes(e) ? e : null);
    const out = {};
    out.name = String(data.name || "ゼノモン").slice(0, 24);
    out.element = valEl(data.element) || spec.elements[0] || "Metal";
    out.element2 = valEl(data.element2);
    out.form = data.form || spec.forms[0] || "Amorphous";
    out.personality = String(data.personality || "沈着").slice(0, 12);
    out.rarity = P.RARITY_ORDER.includes(data.rarity) ? data.rarity : spec.rarity;
    out.type = String(data.type || (D.ELEMENTS[out.element].jp + "型")).slice(0, 24);
    out.description = String(data.description || "").slice(0, 240);
    out.dexText = String(data.dexText || data.description || "").slice(0, 160);
    out.cry = String(data.cry || "…").slice(0, 16);

    const b = data.base || {};
    out.base = {
      hp: U.clamp(Math.round(+b.hp || 45), 30, 120),
      atk: U.clamp(Math.round(+b.atk || 22), 10, 95),
      def: U.clamp(Math.round(+b.def || 20), 10, 90),
      spd: U.clamp(Math.round(+b.spd || 20), 10, 95),
    };

    let skills = Array.isArray(data.skills) ? data.skills : [];
    skills = skills.filter((s) => s && s.name).slice(0, 4).map((s) => ({
      name: String(s.name).slice(0, 18),
      element: valEl(s.element) || out.element,
      power: U.clamp(Math.round(+s.power || 50), 0, 100),
      kind: ["attack", "special", "buff"].includes(s.kind) ? s.kind : "attack",
    }));
    if (!skills.length) skills = [{ name: "タックル", element: out.element, power: 50, kind: "attack" }];
    if (!skills.some((s) => s.kind === "attack" && s.power > 0)) {
      skills.unshift({ name: "ストライク", element: out.element, power: 55, kind: "attack" });
    }
    out.skills = skills;

    out.evolveLevel = 12;
    out.evolveInto = data.evolveInto ? String(data.evolveInto).slice(0, 24) : null;
    out.evolveNote = String(data.evolveNote || "レベル12で進化する。").slice(0, 120);
    out.spriteSeed = (U.hash(out.name + out.element + out.form + (seedInput || "")) ^ (Date.now() & 0xffff)) >>> 0;
    out.origin = data.origin || "AI";
    out._spec = spec;
    return out;
  }

  // keys:[{category,id,rarity}], hint:string, config:{provider,apiKey,model}
  async function generateCreature(keys, hint, config) {
    const spec = P.buildSpec(keys || [], hint || "");
    const seedInput = (hint || "") + "|" + (keys || []).map((k) => k.category + ":" + k.id).join(",");
    config = config || { provider: "mock" };

    if (config.provider === "gemini" && config.apiKey) {
      try {
        const raw = await CGC.ai.gemini.generate(spec, seedInput, config);
        return { data: sanitize(raw, spec, seedInput), source: raw.origin || "GEMINI", fellBack: false };
      } catch (e) {
        console.warn("Gemini generation failed, falling back to Mock:", e.message);
        const data = CGC.ai.mock.generate(spec, seedInput);
        return { data, source: data.origin, fellBack: true, error: e.message };
      }
    }
    const data = CGC.ai.mock.generate(spec, seedInput);
    return { data, source: data.origin, fellBack: false };
  }

  CGC.ai.sanitize = sanitize;
  CGC.ai.generateCreature = generateCreature;
})();
