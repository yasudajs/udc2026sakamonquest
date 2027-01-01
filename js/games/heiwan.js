import { playGood, playTap } from "../sound.js";

const COLORS = ["🔴 あか", "🟡 きいろ", "🔵 あお", "🟢 みどり", "🩷 もも", "🟠 おれんじ"];
const TOTAL_CRANES = COLORS.length;
const TOTAL_DIST = 71;

export function startHeiwanGame({ stage, finish }) {
  const levels = Array(TOTAL_CRANES).fill(0);
  let folded = 0;
  let done = false;
  let finishTimer = null;

  function renderGrid() {
    const grid = stage.querySelector("#hw-grid");
    if (!grid) return;
    grid.innerHTML = levels
      .map((lv, i) => {
        const icon = lv === 0 ? "📄" : lv === 1 ? "📐" : "🕊️";
        const text = lv === 0 ? COLORS[i] : lv === 1 ? "おる！" : "完成！";
        const cls = lv === 2 ? "btn--green" : lv === 1 ? "btn--primary" : "btn--ghost";
        return `
          <button type="button" class="btn ${cls} btn--lg" data-crane="${i}" ${lv === 2 ? "disabled" : ""}
            style="min-height:76px;flex-direction:column;gap:4px;">
            <span style="font-size:1.45rem;">${icon}</span>
            <span style="font-size:0.8rem;">${text}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="hw-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>折り鶴 <strong id="hw-count">0 / ${TOTAL_CRANES}</strong></span>
      </div>
      <div class="progress-track">
        <div id="hw-bar" class="progress-fill" style="width:0%;background:#059669;"></div>
      </div>
      <div class="game-feedback" id="hw-fb">おりがみを 2かいずつ タップして 6わの 折り鶴を おろう！</div>
      <div id="hw-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;"></div>
    </div>
  `;

  renderGrid();

  function onStageClick(e) {
    const btn = e.target.closest("[data-crane]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.crane);
    if (levels[idx] >= 2) return;

    levels[idx] += 1;
    const fb = stage.querySelector("#hw-fb");

    if (levels[idx] === 2) {
      playGood();
      folded += 1;
      const dist = folded >= TOTAL_CRANES ? TOTAL_DIST : Math.round((folded / TOTAL_CRANES) * TOTAL_DIST);
      const distEl = stage.querySelector("#hw-dist");
      const countEl = stage.querySelector("#hw-count");
      const bar = stage.querySelector("#hw-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${folded} / ${TOTAL_CRANES}`;
      if (bar) bar.style.width = `${(folded / TOTAL_CRANES) * 100}%`;

      if (folded >= TOTAL_CRANES) {
        done = true;
        renderGrid();
        if (fb) fb.textContent = "6わの 折り鶴が 完成したね！いつまでも 平和でありますように。";
        finishTimer = setTimeout(
          () => finish({ summary: "平和への ねがいを こめて 6わの 折り鶴を おりあげ、平和坂 71mを クリアしたよ！" }),
          700
        );
        return;
      }
      if (fb) fb.textContent = `きれいな 折り鶴が できたよ！（${folded}/${TOTAL_CRANES}）`;
    } else {
      playTap();
      if (fb) fb.textContent = "もうひとタップで 折り鶴の 完成だよ！";
    }

    renderGrid();
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
