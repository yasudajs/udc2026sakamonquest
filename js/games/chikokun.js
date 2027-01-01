import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_STEPS = 6;
const STEP_M = 12;
const TOTAL_DIST = TOTAL_STEPS * STEP_M;
const TIME_LIMIT = 10;

function buildLanes(safe) {
  const obs =
    Math.random() < 0.5
      ? [{ icon: "🪨", text: "いし" }, { icon: "💧", text: "みずたまり" }]
      : [{ icon: "💧", text: "みずたまり" }, { icon: "🪨", text: "いし" }];
  let oi = 0;
  return [0, 1, 2].map((col) =>
    col === safe ? { safe: true } : { safe: false, ...obs[oi++] }
  );
}

export function startChikokunGame({ stage, finish }) {
  let step = 0;
  let timeLeft = TIME_LIMIT;
  let safeCol = Math.floor(Math.random() * 3);
  let laneItems = buildLanes(safeCol);
  let paused = false;
  let done = false;
  let timerId = null;
  let finishTimer = null;

  function renderLanes() {
    const lanes = stage.querySelector("#ck-lanes");
    if (!lanes) return;
    if (paused) {
      lanes.innerHTML = `
        <button type="button" id="ck-retry" class="btn btn--primary btn--xl" style="grid-column:1/-1;min-height:76px;">
          🔄 もういちど はしる
        </button>`;
      return;
    }
    const labels = ["左", "中", "右"];
    lanes.innerHTML = laneItems
      .map((item, col) => {
        const isSafe = item.safe;
        return `
          <button type="button" class="btn ${isSafe ? "btn--green" : "btn--ghost"} btn--lg"
            data-lane="${col}" style="min-height:86px;flex-direction:column;gap:4px;">
            <span style="font-size:1.5rem;">${isSafe ? "🏃" : item.icon}</span>
            <span style="font-size:0.9rem;">${isSafe ? `${labels[col]}をはしる` : item.text}</span>
          </button>`;
      })
      .join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>クスノキまで: <strong id="ck-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>のこり時間: <strong id="ck-time">${TIME_LIMIT}秒</strong></span>
      </div>
      <div class="progress-track">
        <div id="ck-bar" class="progress-fill" style="width:0%;background:#047857;"></div>
      </div>
      <div class="game-feedback" id="ck-fb">しょうがい物を よけて「🏃 はしる」をタップしよう！</div>
      <div id="ck-lanes" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;"></div>
    </div>
  `;

  renderLanes();

  function startCountdown() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (done || paused) return;
      timeLeft -= 1;
      const timeEl = stage.querySelector("#ck-time");
      if (timeEl) timeEl.textContent = `${Math.max(0, timeLeft)}秒`;
      if (timeLeft <= 0) {
        paused = true;
        playTryAgain();
        const fb = stage.querySelector("#ck-fb");
        if (fb) fb.textContent = "キーンコーン！チャイムが なっちゃった！もういちど ダッシュしよう！";
        renderLanes();
      }
    }, 1000);
  }

  startCountdown();

  function onStageClick(e) {
    if (done) return;

    if (e.target.closest("#ck-retry")) {
      playTap();
      paused = false;
      timeLeft = TIME_LIMIT;
      const timeEl = stage.querySelector("#ck-time");
      const fb = stage.querySelector("#ck-fb");
      if (timeEl) timeEl.textContent = `${TIME_LIMIT}秒`;
      if (fb) fb.textContent = "よし！こんどこそ クスノキまで ダッシュだ！";
      renderLanes();
      return;
    }

    const btn = e.target.closest("[data-lane]");
    if (!btn || paused) return;
    const col = Number(btn.dataset.lane);
    const fb = stage.querySelector("#ck-fb");

    if (col === safeCol) {
      playGood();
      step += 1;
      const dist = step * STEP_M;
      const distEl = stage.querySelector("#ck-dist");
      const bar = stage.querySelector("#ck-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (bar) bar.style.width = `${(step / TOTAL_STEPS) * 100}%`;

      if (step >= TOTAL_STEPS) {
        done = true;
        clearInterval(timerId);
        if (fb) fb.textContent = "セーフ！！正門の 大きな クスノキに 間にあったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "チャイムが なるまえに 72mの ちこく坂を はしりきって クスノキに とうちゃく！" }),
          700
        );
      } else {
        const nextCols = [0, 1, 2].filter((c) => c !== safeCol);
        safeCol = nextCols[Math.floor(Math.random() * nextCols.length)];
        laneItems = buildLanes(safeCol);
        renderLanes();
        if (fb) fb.textContent = `ナイスダッシュ！あと ${TOTAL_DIST - dist}m！`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと ころびそう！あいている 道を はしろう！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (timerId) clearInterval(timerId);
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
