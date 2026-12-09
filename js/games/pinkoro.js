import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROWS = 5;
const TOTAL_DIST = 99;

export function startPinkoroGame({ stage, finish }) {
  let row = 0;
  let safeCol = Math.floor(Math.random() * 3);
  let done = false;
  let shiftTimer = null;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>わたった きょり: <strong id="pk-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="pk-rem">${TOTAL_ROWS}</strong> 歩</span>
      </div>
      <div class="progress-track">
        <div id="pk-bar" class="progress-fill" style="width:0%;background:#b45309;"></div>
      </div>
      <div class="game-feedback" id="pk-fb">「🟫 平らな石」を タップして わたろう！</div>
      <div id="pk-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  function renderRow() {
    const grid = stage.querySelector("#pk-grid");
    if (!grid) return;
    grid.innerHTML = [0, 1, 2]
      .map((col) => {
        const isSafe = col === safeCol;
        return `
          <button type="button" class="btn ${isSafe ? "btn--green" : "btn--ghost"} btn--lg"
            data-col="${col}" style="min-height:84px;font-size:0.95rem;flex-direction:column;gap:4px;">
            <span style="font-size:1.5rem;">${isSafe ? "🟫" : "⚠️"}</span>
            <span>${isSafe ? "平らな石" : "すきま"}</span>
          </button>`;
      })
      .join("");
  }

  renderRow();

  shiftTimer = setInterval(() => {
    if (done) return;
    const next = (safeCol + 1 + Math.floor(Math.random() * 2)) % 3;
    safeCol = next;
    renderRow();
  }, 1300);

  function onStageClick(e) {
    const btn = e.target.closest("[data-col]");
    if (!btn || done) return;
    const col = Number(btn.dataset.col);
    const fb = stage.querySelector("#pk-fb");

    if (col === safeCol) {
      playGood();
      row += 1;
      const dist = row >= TOTAL_ROWS ? TOTAL_DIST : row * 20;
      const distEl = stage.querySelector("#pk-dist");
      const remEl = stage.querySelector("#pk-rem");
      const bar = stage.querySelector("#pk-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, TOTAL_ROWS - row));
      if (bar) bar.style.width = `${(row / TOTAL_ROWS) * 100}%`;

      if (row >= TOTAL_ROWS) {
        done = true;
        clearInterval(shiftTimer);
        if (fb) fb.textContent = "やったー！下駄が はさまらずに 99m わたりきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "ピンコロ石の すきまを よけて 99mを ころばずに わたったよ！" }),
          700
        );
      } else {
        safeCol = (safeCol + 1 + Math.floor(Math.random() * 2)) % 3;
        renderRow();
        if (fb) fb.textContent = `ナイスステップ！（${row}/${TOTAL_ROWS}）つぎも 平らな石を ねらおう！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと 下駄が はさまった！平らな石を ねらってね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (shiftTimer) clearInterval(shiftTimer);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
