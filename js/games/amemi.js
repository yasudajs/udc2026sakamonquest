import { playGood, playTryAgain } from "../sound.js";

const TARGET = 6;
const TOTAL_DIST = 217;

export function startAmemiGame({ stage, finish }) {
  let count = 0;
  let cells = [];
  let done = false;
  let moveTimer = null;
  let finishTimer = null;

  function shuffleCells() {
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
    cells = Array(9).fill("night");
    cells[indices[0]] = "candy";
    cells[indices[1]] = "candy";
    cells[indices[2]] = "lantern";
  }

  function renderGrid() {
    const grid = stage.querySelector("#am-grid");
    if (!grid) return;
    grid.innerHTML = cells
      .map((kind, i) => {
        const icon = kind === "candy" ? "🍬" : kind === "lantern" ? "🏮" : "🌙";
        const cls = kind === "candy" ? "btn--primary" : "btn--ghost";
        return `
          <button type="button" class="btn ${cls} btn--lg" data-cell="${i}"
            style="min-height:66px;font-size:1.6rem;">
            ${icon}
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>とどけた きょり: <strong id="am-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あつめた 水あめ: <strong id="am-count">0 / ${TARGET}</strong></span>
      </div>
      <div class="progress-track">
        <div id="am-bar" class="progress-fill" style="width:0%;background:#9333ea;"></div>
      </div>
      <div class="game-feedback" id="am-fb">「🍬 水あめ」を 6こ タップして 集めよう！</div>
      <div id="am-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;"></div>
    </div>
  `;

  shuffleCells();
  renderGrid();

  moveTimer = setInterval(() => {
    if (done) return;
    shuffleCells();
    renderGrid();
  }, 1100);

  function onStageClick(e) {
    const btn = e.target.closest("[data-cell]");
    if (!btn || done) return;
    const idx = Number(btn.dataset.cell);
    const fb = stage.querySelector("#am-fb");

    if (cells[idx] === "candy") {
      playGood();
      count += 1;
      const dist = count >= TARGET ? TOTAL_DIST : Math.round((count / TARGET) * TOTAL_DIST);
      const distEl = stage.querySelector("#am-dist");
      const countEl = stage.querySelector("#am-count");
      const bar = stage.querySelector("#am-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${count} / ${TARGET}`;
      if (bar) bar.style.width = `${(count / TARGET) * 100}%`;

      if (count >= TARGET) {
        done = true;
        clearInterval(moveTimer);
        if (fb) fb.textContent = "やったー！水あめが 6こ そろったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "あめみんと いっしょに 水あめを 6こ 集めて、217mの ゆうれい坂を とどけたよ！" }),
          700
        );
      } else {
        shuffleCells();
        renderGrid();
        if (fb) fb.textContent = `あまくて おいしそう！（${count}/${TARGET}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと それは 水あめじゃ ないよ！🍬を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (moveTimer) clearInterval(moveTimer);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
