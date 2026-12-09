import { playGood, playTryAgain } from "../sound.js";

const TOTAL_ROWS = 5;
const TOTAL_DIST = 94;

export function startKamenokonGame({ stage, finish }) {
  let row = 0;
  let turtleCol = Math.floor(Math.random() * 3);
  let done = false;
  let finishTimer = null;

  function renderRow() {
    const grid = stage.querySelector("#kk-grid");
    if (!grid) return;
    grid.innerHTML = [0, 1, 2]
      .map((col) => {
        const isTurtle = col === turtleCol;
        return `
          <button type="button" class="btn ${isTurtle ? "btn--green" : "btn--ghost"} btn--lg"
            data-stone="${col}" style="min-height:84px;flex-direction:column;gap:4px;">
            <span style="font-size:1.6rem;">${isTurtle ? "🐢" : "🪨"}</span>
            <span style="font-size:0.88rem;">${isTurtle ? "亀の子いし" : "ふつうの石"}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>わたった きょり: <strong id="kk-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="kk-rem">${TOTAL_ROWS}</strong> 歩</span>
      </div>
      <div class="progress-track">
        <div id="kk-bar" class="progress-fill" style="width:0%;background:#15803d;"></div>
      </div>
      <div class="game-feedback" id="kk-fb">「🐢 亀の子いし」を タップして わたろう！</div>
      <div id="kk-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderRow();

  function onStageClick(e) {
    const btn = e.target.closest("[data-stone]");
    if (!btn || done) return;
    const col = Number(btn.dataset.stone);
    const fb = stage.querySelector("#kk-fb");

    if (col === turtleCol) {
      playGood();
      row += 1;
      const dist = row >= TOTAL_ROWS ? TOTAL_DIST : Math.round((row / TOTAL_ROWS) * TOTAL_DIST);
      const distEl = stage.querySelector("#kk-dist");
      const remEl = stage.querySelector("#kk-rem");
      const bar = stage.querySelector("#kk-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_ROWS - row));
      if (bar) bar.style.width = `${(row / TOTAL_ROWS) * 100}%`;

      if (row >= TOTAL_ROWS) {
        done = true;
        if (fb) fb.textContent = "やったー！亀の子いしを 5つ 見つけて わたりきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "亀の子のかたちの 敷石を 5つ 見つけて 94mの 亀の子坂を わたったよ！" }),
          700
        );
      } else {
        turtleCol = Math.floor(Math.random() * 3);
        renderRow();
        if (fb) fb.textContent = `のしのし！いいね！（${row}/${TOTAL_ROWS}）つぎの 亀の子いしへ！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "それは ふつうの石だよ！「🐢 亀の子いし」を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
