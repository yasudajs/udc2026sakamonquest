import { playGood, playTryAgain } from "../sound.js";

const TARGET = 6;
const TOTAL_DIST = 105;

export function startShiroyamanGame({ stage, finish }) {
  let count = 0;
  let cells = [];
  let done = false;
  let moveTimer = null;
  let finishTimer = null;

  function shuffleCells() {
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
    cells = Array(9).fill("cloud");
    cells[indices[0]] = "petal";
    cells[indices[1]] = "petal";
  }

  function renderGrid() {
    const grid = stage.querySelector("#sy-grid");
    if (!grid) return;
    grid.innerHTML = cells
      .map((kind, i) => `
        <button type="button" class="btn ${kind === "petal" ? "btn--primary" : "btn--ghost"} btn--lg"
          data-cell="${i}" style="min-height:66px;font-size:1.55rem;">
          ${kind === "petal" ? "🌸" : "☁️"}
        </button>`)
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="sy-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>花びら <strong id="sy-count">0 / ${TARGET}</strong></span>
      </div>
      <div class="progress-track">
        <div id="sy-bar" class="progress-fill" style="width:0%;background:#be185d;"></div>
      </div>
      <div class="game-feedback" id="sy-fb">ひらひら まう「🌸 花びら」を 6まい タップして キャッチ！</div>
      <div id="sy-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;"></div>
    </div>
  `;

  shuffleCells();
  renderGrid();

  moveTimer = setInterval(() => {
    if (done) return;
    shuffleCells();
    renderGrid();
  }, 1200);

  function onStageClick(e) {
    const btn = e.target.closest("[data-cell]");
    if (!btn || done) return;
    const idx = Number(btn.dataset.cell);
    const fb = stage.querySelector("#sy-fb");

    if (cells[idx] === "petal") {
      playGood();
      count += 1;
      const dist = count >= TARGET ? TOTAL_DIST : Math.round((count / TARGET) * TOTAL_DIST);
      const distEl = stage.querySelector("#sy-dist");
      const countEl = stage.querySelector("#sy-count");
      const bar = stage.querySelector("#sy-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${count} / ${TARGET}`;
      if (bar) bar.style.width = `${(count / TARGET) * 100}%`;

      if (count >= TARGET) {
        done = true;
        clearInterval(moveTimer);
        if (fb) fb.textContent = "きれいな 花びらが 6まい 集まったね！";
        finishTimer = setTimeout(
          () => finish({ summary: "城山の 永井坂で ひらひら まう 桜の 花びらを 6まい キャッチしたよ！" }),
          700
        );
      } else {
        shuffleCells();
        renderGrid();
        if (fb) fb.textContent = `キャッチ！（${count}/${TARGET}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと くもだった！🌸を タップしてね！";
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
