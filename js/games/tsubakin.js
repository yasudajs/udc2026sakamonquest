import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROUNDS = 3;
const TOTAL_DIST = 85;

export function startTsubakinGame({ stage, finish }) {
  let round = 0;
  let cells = [];
  let foundInRound = 0;
  let done = false;
  let nextTimer = null;

  function setupRound() {
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
    const flowers = new Set([indices[0], indices[1]]);
    cells = Array.from({ length: 9 }, (_, i) => ({
      isFlower: flowers.has(i),
      found: false,
    }));
    foundInRound = 0;
    renderRound();
  }

  function renderRound() {
    const dist = round === 0 ? 0 : Math.round((round / TOTAL_ROUNDS) * TOTAL_DIST);
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="tb-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>ステージ <strong>${round + 1} / ${TOTAL_ROUNDS}</strong></span>
        </div>
        <div class="progress-track">
          <div id="tb-bar" class="progress-fill" style="width:${(round / TOTAL_ROUNDS) * 100}%;background:#be123c;"></div>
        </div>
        <div class="game-feedback" id="tb-fb">葉っぱの なかから「🌺 椿」を 2つ 見つけて タップ！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${cells
            .map((c, i) => {
              const label = c.found ? "✅" : c.isFlower ? "🌺" : "🍃";
              const cls = c.found ? "btn--green" : c.isFlower ? "btn--primary" : "btn--ghost";
              return `
                <button type="button" class="btn ${cls} btn--lg" data-cell="${i}" ${c.found ? "disabled" : ""}
                  style="min-height:68px;font-size:1.55rem;">
                  ${label}
                </button>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  setupRound();

  function onStageClick(e) {
    const btn = e.target.closest("[data-cell]");
    if (!btn || btn.disabled || done || nextTimer) return;
    const cell = cells[Number(btn.dataset.cell)];
    const fb = stage.querySelector("#tb-fb");

    if (cell.isFlower && !cell.found) {
      cell.found = true;
      foundInRound += 1;
      btn.disabled = true;
      btn.className = "btn btn--green btn--lg";
      btn.textContent = "✅";

      if (foundInRound >= 2) {
        playGood();
        round += 1;
        if (round >= TOTAL_ROUNDS) {
          done = true;
          const distEl = stage.querySelector("#tb-dist");
          const bar = stage.querySelector("#tb-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "わあ、まっかな 椿が いっぱい 咲いたよ！";
          nextTimer = setTimeout(
            () => finish({ summary: "葉っぱの なかから まっかな 椿を 6つ 見つけて 85mの 椿坂を いろどったよ！" }),
            700
          );
        } else {
          if (fb) fb.textContent = "見つけたね！つぎの 椿も さがしてみよう！";
          nextTimer = setTimeout(() => {
            nextTimer = null;
            if (!done) setupRound();
          }, 500);
        }
      } else {
        playTap();
        if (fb) fb.textContent = "あと 1つ「🌺 椿」を 見つけてね！";
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "それは 葉っぱだよ！まっかな「🌺」を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
