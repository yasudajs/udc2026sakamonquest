import { playGood, playTryAgain } from "../sound.js";

const TOTAL_LANTERNS = 6;
const TOTAL_DIST = 238;

export function startKannainGame({ stage, finish }) {
  const lit = Array(TOTAL_LANTERNS).fill(false);
  let litCount = 0;
  let activeIdx = Math.floor(Math.random() * TOTAL_LANTERNS);
  let done = false;
  let finishTimer = null;

  function renderGrid() {
    const grid = stage.querySelector("#ka-grid");
    if (!grid) return;
    grid.innerHTML = lit
      .map((isLit, i) => {
        const isActive = i === activeIdx;
        const cls = isLit ? "btn--green" : isActive ? "btn--primary" : "btn--ghost";
        const icon = isLit ? "🏮" : isActive ? "✨" : "🌙";
        const label = isLit ? "ともった！" : isActive ? "ともす！" : "まち";
        return `
          <button type="button" class="btn ${cls} btn--lg" data-lan="${i}" ${isLit ? "disabled" : ""}
            style="min-height:78px;flex-direction:column;gap:4px;">
            <span style="font-size:1.5rem;">${icon}</span>
            <span style="font-size:0.88rem;">${label}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="ka-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>ランタン <strong id="ka-count">0 / ${TOTAL_LANTERNS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ka-bar" class="progress-fill" style="width:0%;background:#dc2626;"></div>
      </div>
      <div class="game-feedback" id="ka-fb">「✨ ともす！」を タップして ランタンに あかりを ともそう！</div>
      <div id="ka-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderGrid();

  function onStageClick(e) {
    const btn = e.target.closest("[data-lan]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.lan);
    const fb = stage.querySelector("#ka-fb");

    if (idx === activeIdx) {
      playGood();
      lit[idx] = true;
      litCount += 1;

      const dist = litCount >= TOTAL_LANTERNS ? TOTAL_DIST : Math.round((litCount / TOTAL_LANTERNS) * TOTAL_DIST);
      const distEl = stage.querySelector("#ka-dist");
      const countEl = stage.querySelector("#ka-count");
      const bar = stage.querySelector("#ka-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${litCount} / ${TOTAL_LANTERNS}`;
      if (bar) bar.style.width = `${(litCount / TOTAL_LANTERNS) * 100}%`;

      if (litCount >= TOTAL_LANTERNS) {
        done = true;
        activeIdx = -1;
        renderGrid();
        if (fb) fb.textContent = "シェイシェイ！唐人屋敷通りが あたたかい 光で いっぱいになったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "唐人屋敷通り（館内の坂）238mの 6つの ランタンに あかりを ともしたよ！" }),
          700
        );
      } else {
        const remaining = lit.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);
        activeIdx = remaining[Math.floor(Math.random() * remaining.length)];
        renderGrid();
        if (fb) fb.textContent = `ぽわっと ともったよ！（${litCount}/${TOTAL_LANTERNS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "オレンジ色に ひかる「✨ ともす！」を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
