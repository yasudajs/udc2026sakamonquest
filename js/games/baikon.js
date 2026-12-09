import { playGood, playTap } from "../sound.js";

const TOTAL_BUDS = 6;
const TOTAL_DIST = 70;

export function startBaikonGame({ stage, finish }) {
  const levels = Array(TOTAL_BUDS).fill(0);
  let bloomed = 0;
  let done = false;
  let finishTimer = null;

  function renderGrid() {
    const grid = stage.querySelector("#bk-grid");
    if (!grid) return;
    grid.innerHTML = levels
      .map((lv, i) => {
        const icon = lv === 0 ? "🌱" : lv === 1 ? "🌸" : "🌺";
        const text = lv === 0 ? "つぼみ" : lv === 1 ? "ほころぶ" : "満開！";
        const cls = lv === 2 ? "btn--green" : lv === 1 ? "btn--primary" : "btn--ghost";
        return `
          <button type="button" class="btn ${cls} btn--lg" data-bud="${i}" ${lv === 2 ? "disabled" : ""}
            style="min-height:78px;flex-direction:column;gap:4px;">
            <span style="font-size:1.6rem;">${icon}</span>
            <span style="font-size:0.88rem;">${text}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>いろどった 道: <strong id="bk-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>まんかい: <strong id="bk-count">0 / ${TOTAL_BUDS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="bk-bar" class="progress-fill" style="width:0%;background:#be185d;"></div>
      </div>
      <div class="game-feedback" id="bk-fb">つぼみを 2かいずつ タップして 梅の花を 咲かせよう！</div>
      <div id="bk-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderGrid();

  function onStageClick(e) {
    const btn = e.target.closest("[data-bud]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.bud);
    if (levels[idx] >= 2) return;

    levels[idx] += 1;
    const fb = stage.querySelector("#bk-fb");

    if (levels[idx] === 2) {
      playGood();
      bloomed += 1;
      const dist = bloomed >= TOTAL_BUDS ? TOTAL_DIST : Math.round((bloomed / TOTAL_BUDS) * TOTAL_DIST);
      const distEl = stage.querySelector("#bk-dist");
      const countEl = stage.querySelector("#bk-count");
      const bar = stage.querySelector("#bk-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${bloomed} / ${TOTAL_BUDS}`;
      if (bar) bar.style.width = `${(bloomed / TOTAL_BUDS) * 100}%`;

      if (bloomed >= TOTAL_BUDS) {
        done = true;
        renderGrid();
        if (fb) fb.textContent = "わあ、満開の 梅の 花だね！いい かおりがいっぱい！";
        finishTimer = setTimeout(
          () => finish({ summary: "6つの 梅の花を 満開にして、梅香崎の坂 70mを きれいに いろどったよ！" }),
          700
        );
        return;
      }
      if (fb) fb.textContent = `きれいに 咲いたよ！（${bloomed}/${TOTAL_BUDS}）`;
    } else {
      playTap();
      if (fb) fb.textContent = "もうひとタップで 満開になるよ！";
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
