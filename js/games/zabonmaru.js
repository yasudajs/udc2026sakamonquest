import { playGood, playTryAgain } from "../sound.js";

const TARGET = 5;
const TOTAL_DIST = 30;

export function startZabonmaruGame({ stage, finish }) {
  let catches = 0;
  let lane = Math.floor(Math.random() * 3);
  let done = false;
  let shiftTimer = null;
  let finishTimer = null;

  function renderLanes() {
    const grid = stage.querySelector("#zb-grid");
    if (!grid) return;
    grid.innerHTML = [0, 1, 2]
      .map((col) => {
        const has = col === lane;
        return `
          <button type="button" class="btn ${has ? "btn--primary" : "btn--ghost"} btn--xl"
            data-lane="${col}" style="min-height:90px;flex-direction:column;gap:4px;">
            <span style="font-size:1.8rem;">${has ? "🍊" : "🍃"}</span>
            <span style="font-size:0.88rem;">${has ? "ザボン！" : "はっぱ"}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="zb-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>キャッチ: <strong id="zb-count">0 / ${TARGET}</strong></span>
      </div>
      <div class="progress-track">
        <div id="zb-bar" class="progress-fill" style="width:0%;background:#ca8a04;"></div>
      </div>
      <div class="game-feedback" id="zb-fb">ころがってくる「🍊 ザボン！」を 5つ タップして キャッチ！</div>
      <div id="zb-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderLanes();

  shiftTimer = setInterval(() => {
    if (done) return;
    lane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
    renderLanes();
  }, 1200);

  function onStageClick(e) {
    const btn = e.target.closest("[data-lane]");
    if (!btn || done) return;
    const col = Number(btn.dataset.lane);
    const fb = stage.querySelector("#zb-fb");

    if (col === lane) {
      playGood();
      catches += 1;
      const dist = catches * 6;
      const distEl = stage.querySelector("#zb-dist");
      const countEl = stage.querySelector("#zb-count");
      const bar = stage.querySelector("#zb-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${catches} / ${TARGET}`;
      if (bar) bar.style.width = `${(catches / TARGET) * 100}%`;

      if (catches >= TARGET) {
        done = true;
        clearInterval(shiftTimer);
        if (fb) fb.textContent = "ナイスキャッチ！ザボンが 5つ そろったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "ころがってくる ザボンを 5つ キャッチして 30mの ざぼん坂を クリアしたよ！" }),
          700
        );
      } else {
        lane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
        renderLanes();
        if (fb) fb.textContent = `いい かおり！（${catches}/${TARGET}）つぎも キャッチ！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと はっぱだった！🍊の ところを タップしてね！";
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
