import { playGood, playTryAgain } from "../sound.js";

const TOTAL_LANTERNS = 5;
const TOTAL_DIST = 108;

export function startOribenGame({ stage, finish }) {
  let nextIdx = 0;
  let done = false;
  let finishTimer = null;

  function renderLanterns() {
    const grid = stage.querySelector("#ob-grid");
    if (!grid) return;
    grid.innerHTML = Array.from({ length: TOTAL_LANTERNS }, (_, i) => {
      const lit = i < nextIdx;
      const isNext = i === nextIdx;
      const cls = lit ? "btn--green" : isNext ? "btn--primary" : "btn--ghost";
      const label = lit ? `💡 ${i + 1}` : isNext ? `🔥 ${i + 1}` : `🌙 ${i + 1}`;
      return `
        <button type="button" class="btn ${cls} btn--lg" data-lan="${i}" ${lit ? "disabled" : ""}
          style="min-height:76px;font-size:1.15rem;">
          ${label}
        </button>`;
    }).join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>あかるい 道: <strong id="ob-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>灯籠 <strong id="ob-count">0 / ${TOTAL_LANTERNS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ob-bar" class="progress-fill" style="width:0%;background:#047857;"></div>
      </div>
      <div class="game-feedback" id="ob-fb">1ばんから じゅんばんに「🔥」の 灯籠を ともそう！</div>
      <div id="ob-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;"></div>
    </div>
  `;

  renderLanterns();

  function onStageClick(e) {
    const btn = e.target.closest("[data-lan]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.lan);
    const fb = stage.querySelector("#ob-fb");

    if (idx === nextIdx) {
      playGood();
      nextIdx += 1;
      const dist = nextIdx >= TOTAL_LANTERNS ? TOTAL_DIST : Math.round((nextIdx / TOTAL_LANTERNS) * TOTAL_DIST);
      const distEl = stage.querySelector("#ob-dist");
      const countEl = stage.querySelector("#ob-count");
      const bar = stage.querySelector("#ob-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${nextIdx} / ${TOTAL_LANTERNS}`;
      if (bar) bar.style.width = `${(nextIdx / TOTAL_LANTERNS) * 100}%`;

      renderLanterns();

      if (nextIdx >= TOTAL_LANTERNS) {
        done = true;
        if (fb) fb.textContent = "あたたかい 光が 5つ ならんだね！";
        finishTimer = setTimeout(
          () => finish({ summary: "鳴滝の 遅刻坂 108mに ならぶ 5つの 織部灯籠に あかりを ともしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `ぽわっと ともったよ！つぎは ${nextIdx + 1}ばん！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = `いまは ${nextIdx + 1}ばんの 灯籠（🔥）を ともそう！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
