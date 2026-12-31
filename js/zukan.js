import { MONSTERS, renderMonsterSvg } from "./monsters.js";
import {
  MILESTONES,
  getRankInfo,
  isComplete,
  getMilestoneCompanions,
  getActiveCompanionIds,
} from "./rewards.js";

const MILESTONE_SET = new Set(MILESTONES);

function renderCardMetaHtml(slope, clearedOrder) {
  const numHtml = `<span class="zukan-card-num">#${slope.map_number}</span>`;
  const orderHtml = clearedOrder
    ? `<span class="zukan-card-order ${MILESTONE_SET.has(clearedOrder) ? "zukan-card-order--milestone" : ""}">${clearedOrder}ばんめ</span>`
    : "";
  return `<div class="zukan-card-meta">${numHtml}${orderHtml}</div>`;
}

let activeTab = "cards"; // "cards" | "monsters" | "all"
let sortMode = "number"; // "number" | "name" | "place" | "cleared"

export function setZukanTab(tab) {
  activeTab = tab;
}

export function setZukanSort(mode) {
  sortMode = mode;
}

export function renderZukanHtml(slopes, state) {
  const clearedSet = new Set(state.clearedIds);
  const clearedOrderById = new Map(
    state.clearedIds.map((id, idx) => [id, idx + 1])
  );
  const slopeById = new Map(slopes.map((s) => [s.id, s]));
  const samples = slopes
    .filter((s) => s.is_sample)
    .sort((a, b) => (a.map_number || 999) - (b.map_number || 999));

  const totalSamples = samples.length || 77;
  const clearedCount = samples.filter((s) => clearedSet.has(s.id)).length;
  const rankInfo = getRankInfo(clearedCount, totalSamples);
  const complete = isComplete(state.clearedIds, totalSamples);
  const pct = Math.min(100, Math.round((clearedCount / totalSamples) * 100));

  const tabBtn = (id, labelHtml) => `
    <button type="button" class="tab-btn ${activeTab === id ? "tab-btn--active" : ""}"
      data-act="zukan-tab" data-arg="${id}">${labelHtml}</button>`;

  let bodyHtml = "";

  if (activeTab === "cards") {
    bodyHtml = `
      <p style="font-size:0.9rem;color:#4b5563;margin:4px 0 12px;">
        クリアした 坂の <ruby>物語<rt>ものがたり</rt></ruby>カードが よめるよ（${clearedCount}/${samples.length}）。
      </p>
      <div class="zukan-grid">
        ${samples
          .map((s) => {
            const unlocked = clearedSet.has(s.id);
            const order = clearedOrderById.get(s.id);
            return `
              <button type="button" class="zukan-card ${unlocked ? "zukan-card--unlocked" : ""}"
                data-act="${unlocked ? "open-card" : "zukan-locked"}" data-arg="${s.id}">
                ${renderCardMetaHtml(s, order)}
                ${renderMonsterSvg(s.monster_id, unlocked ? "happy" : "silhouette")}
                <div style="font-weight:800;margin-top:4px;">
                  ${unlocked ? `<ruby>${s.name}<rt>${s.furigana}</rt></ruby>` : `？？？の坂`}
                </div>
                ${unlocked ? `<div style="font-size:0.78rem;color:#6b7280;">タップして よむ</div>` : ""}
              </button>`;
          })
          .join("")}
      </div>`;
  } else if (activeTab === "monsters") {
    const milestoneComps = getMilestoneCompanions(state.clearedIds, slopeById);
    const milestoneMonsterSet = new Set(milestoneComps.map((c) => c.monsterId));
    const activeIds = getActiveCompanionIds(state, slopeById, totalSamples);
    const activeSet = new Set(activeIds);

    const companionBarHtml = complete
      ? `<div class="zukan-companion-bar">
           <div class="zukan-companion-head">
             <strong>🐾 ちずを 一緒に あるく あいぼう（${activeIds.length}/4たい）</strong>
             <button type="button" class="chip-btn" data-act="reset-companions">🔄 記念の4たいに もどす</button>
           </div>
           <div class="zukan-companion-slots">
             ${activeIds
               .map((id) => {
                 const mon = MONSTERS[id];
                 return mon
                   ? `<span class="zukan-companion-chip">${renderMonsterSvg(mon.id, "happy")}<span>${mon.name}</span></span>`
                   : "";
               })
               .join("")}
           </div>
           <p style="font-size:0.8rem;color:#166534;margin:6px 0 0;">
             下の さかもんを タップして、すきな あいぼう（1〜4たい）に 入れかえられるよ！
           </p>
         </div>`
      : `<p style="font-size:0.86rem;color:#4b5563;margin:4px 0 12px;">
           なかまに なった さかもんたち だよ！（77たい ぜんぶ あつめると、すきな さかもんを あいぼうに えらべるようになるよ）
         </p>`;

    bodyHtml = `
      ${companionBarHtml}
      <div class="zukan-grid">
        ${samples
          .map((s) => {
            const unlocked = clearedSet.has(s.id);
            const order = clearedOrderById.get(s.id);
            const m = MONSTERS[s.monster_id];
            const isCompanion = complete
              ? activeSet.has(s.monster_id)
              : milestoneMonsterSet.has(s.monster_id);

            const badgeHtml = isCompanion
              ? `<div class="companion-tag">${complete ? "🐾 あいぼう中" : "🐾 記念あいぼう"}</div>`
              : "";

            if (complete && unlocked) {
              return `
                <button type="button" class="zukan-card zukan-card--unlocked ${isCompanion ? "zukan-card--companion" : ""}"
                  data-act="toggle-companion" data-arg="${s.monster_id}">
                  ${renderCardMetaHtml(s, order)}
                  ${badgeHtml}
                  ${renderMonsterSvg(s.monster_id, "happy")}
                  <div style="font-weight:800;margin-top:4px;">${m.fullNameHtml}</div>
                  <div style="font-size:0.78rem;color:#4b5563;margin-top:4px;">${m.desc}</div>
                </button>`;
            }

            return `
              <div class="zukan-card ${unlocked ? "zukan-card--unlocked" : ""} ${isCompanion ? "zukan-card--companion" : ""}">
                ${renderCardMetaHtml(s, order)}
                ${badgeHtml}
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

  const masterBannerHtml = complete
    ? `<div class="zukan-master-actions">
         <button type="button" class="chip-btn chip-btn--active" data-act="open-ending">🎉 おいわい</button>
         <button type="button" class="chip-btn chip-btn--zukan" data-act="open-certificate">📜 認定しょう</button>
       </div>`
    : "";

  return `
    <div class="modal-header">
      <h2 class="modal-title">📖 さかもん<ruby>図鑑<rt>ずかん</rt></ruby></h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="zukan-rank-header ${complete ? "zukan-rank-header--master" : ""}">
      <div class="zukan-rank-top">
        <span class="zukan-rank-name">${rankInfo.current.icon} ${rankInfo.current.labelHtml}</span>
        <span class="zukan-rank-num">${clearedCount}/${totalSamples}</span>
      </div>
      <div class="progress-track" style="height:10px;">
        <div class="progress-fill" style="width:${pct}%;background:${complete ? "#eab308" : "var(--primary)"};"></div>
      </div>
      ${masterBannerHtml}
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
