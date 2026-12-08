import { MONSTERS, renderMonsterSvg } from "./monsters.js";

let activeTab = "cards"; // "cards" | "monsters" | "all"
let sortMode = "name"; // "name" | "place"

export function setZukanTab(tab) {
  activeTab = tab;
}

export function setZukanSort(mode) {
  sortMode = mode;
}

export function renderZukanHtml(slopes, state) {
  const clearedSet = new Set(state.clearedIds);
  const samples = slopes
    .filter((s) => s.is_sample)
    .sort((a, b) => a.course_order - b.course_order);

  const tabBtn = (id, labelHtml) => `
    <button type="button" class="tab-btn ${activeTab === id ? "tab-btn--active" : ""}"
      data-act="zukan-tab" data-arg="${id}">${labelHtml}</button>`;

  let bodyHtml = "";

  if (activeTab === "cards") {
    bodyHtml = `
      <p style="font-size:0.9rem;color:#4b5563;margin:4px 0 12px;">
        クリアした 坂の <ruby>物語<rt>ものがたり</rt></ruby>カードが よめるよ（${samples.filter((s) => clearedSet.has(s.id)).length}/${samples.length}）。
      </p>
      <div class="zukan-grid">
        ${samples
          .map((s) => {
            const unlocked = clearedSet.has(s.id);
            const m = MONSTERS[s.monster_id];
            return `
              <button type="button" class="zukan-card ${unlocked ? "zukan-card--unlocked" : ""}"
                data-act="${unlocked ? "open-card" : "zukan-locked"}" data-arg="${s.id}">
                ${renderMonsterSvg(s.monster_id, unlocked ? "happy" : "silhouette")}
                <div style="font-weight:800;margin-top:4px;">
                  ${unlocked ? `<ruby>${s.name}<rt>${s.furigana}</rt></ruby>` : `？？？の坂`}
                </div>
                <div style="font-size:0.78rem;color:#6b7280;">
                  ${unlocked ? "タップして よむ" : `コース${s.course_order}で ゲット`}
                </div>
              </button>`;
          })
          .join("")}
      </div>`;
  } else if (activeTab === "monsters") {
    bodyHtml = `
      <p style="font-size:0.9rem;color:#4b5563;margin:4px 0 12px;">
        なかまに なった さかもんたち だよ！
      </p>
      <div class="zukan-grid">
        ${samples
          .map((s) => {
            const unlocked = clearedSet.has(s.id);
            const m = MONSTERS[s.monster_id];
            return `
              <div class="zukan-card ${unlocked ? "zukan-card--unlocked" : ""}">
                ${renderMonsterSvg(s.monster_id, unlocked ? "happy" : "silhouette")}
                <div style="font-weight:800;margin-top:4px;">
                  ${unlocked ? m.fullNameHtml : "？？？"}
                </div>
                <div style="font-size:0.78rem;color:#4b5563;margin-top:4px;">
                  ${unlocked ? m.desc : "まだ 出会っていないよ"}
                </div>
              </div>`;
          })
          .join("")}
      </div>`;
  } else {
    const baseList =
      sortMode === "cleared"
        ? slopes.filter((s) => clearedSet.has(s.id))
        : [...slopes];

    const sorted = baseList.sort((a, b) => {
      if (sortMode === "number" || sortMode === "cleared") {
        return (a.map_number || 999) - (b.map_number || 999);
      }
      if (sortMode === "place") {
        const pa = a.place || "ん";
        const pb = b.place || "ん";
        if (pa !== pb) return pa.localeCompare(pb, "ja");
      }
      return (a.furigana || a.name).localeCompare(b.furigana || b.name, "ja");
    });

    const listContentHtml =
      sorted.length === 0
        ? `<div class="speech-box" style="margin:8px 0;">まだ クリアした 坂が ないよ！ちずで さかもんに 会いに行こう！</div>`
        : sorted
            .map((s) => {
              const cleared = clearedSet.has(s.id);
              const badge = s.is_sample
                ? cleared
                  ? '<span class="pill pill--green">✓</span>'
                  : '<span class="pill pill--orange">★</span>'
                : "";
              return `
                <button type="button" class="slope-row" data-act="zukan-pick-slope" data-arg="${s.id}">
                  <div>
                    <div style="font-weight:800;">#${s.map_number} <ruby>${s.name}<rt>${s.furigana}</rt></ruby></div>
                    <div style="font-size:0.78rem;color:#6b7280;">
                      ${s.place || "長崎市"} / 約${s.length_m}m / ${s.difficulty}
                    </div>
                  </div>
                  <div>${badge}</div>
                </button>`;
            })
            .join("");

    bodyHtml = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <button type="button" class="chip-btn ${sortMode === "number" ? "chip-btn--active" : ""}"
          data-act="zukan-sort" data-arg="number"><ruby>番号順<rt>ばんごうじゅん</rt></ruby></button>
        <button type="button" class="chip-btn ${sortMode === "name" ? "chip-btn--active" : ""}"
          data-act="zukan-sort" data-arg="name">なまえ<ruby>順<rt>じゅん</rt></ruby></button>
        <button type="button" class="chip-btn ${sortMode === "place" ? "chip-btn--active" : ""}"
          data-act="zukan-sort" data-arg="place"><ruby>場所別<rt>ばしょべつ</rt></ruby></button>
        <button type="button" class="chip-btn ${sortMode === "cleared" ? "chip-btn--active" : ""}"
          data-act="zukan-sort" data-arg="cleared">クリアした<ruby>坂<rt>さか</rt></ruby></button>
      </div>
      <div class="slope-list">
        ${listContentHtml}
      </div>`;
  }

  return `
    <div class="modal-header">
      <h2 class="modal-title">📖 さかもん<ruby>図鑑<rt>ずかん</rt></ruby></h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="card-tabs">
      ${tabBtn("cards", '<ruby>物語<rt>ものがたり</rt></ruby>カード')}
      ${tabBtn("monsters", "さかもん")}
      ${tabBtn("all", `全${slopes.length}<ruby>坂<rt>さか</rt></ruby>`)}
    </div>
    ${bodyHtml}
    <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e5e7eb;">
      <button type="button" class="btn btn--ghost btn--lg" data-act="ask-reset">
        🔄 クリアきろくを <ruby>初期化<rt>しょきか</rt></ruby>（リセット）
      </button>
    </div>
  `;
}
