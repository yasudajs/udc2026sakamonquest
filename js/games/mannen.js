import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_ROUNDS = 6;
const TOTAL_DIST = 184;
const NEXT_DELAY_MS = 400;
const PROMPTS = [
  { text: "🦢 つるは…？", answer: "1000" },
  { text: "🐢 かめは…？", answer: "10000" },
];

export function startMannenGame({ stage, finish }) {
  let count = 0;
  let current = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
  let done = false;
  let nextTimer = null;

  function renderProgress() {
    const dist = count === 0 ? 0 : count >= TOTAL_ROUNDS ? TOTAL_DIST : Math.round((count / TOTAL_ROUNDS) * TOTAL_DIST);
    const distEl = stage.querySelector("#mn-dist");
    const countEl = stage.querySelector("#mn-count");
    const bar = stage.querySelector("#mn-bar");
    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (countEl) countEl.textContent = `${count} / ${TOTAL_ROUNDS}`;
    if (bar) bar.style.width = `${(count / TOTAL_ROUNDS) * 100}%`;
  }

  function renderPrompt() {
    renderProgress();
    const reqTextEl = stage.querySelector("#mn-req-text");
    if (reqTextEl) {
      reqTextEl.textContent = current.text;
      reqTextEl.style.opacity = "1";
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="mn-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="mn-count">0 / ${TOTAL_ROUNDS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="mn-bar" class="progress-fill" style="width:0%;background:#d97706;"></div>
      </div>
      <div class="speech-box" id="mn-req" style="text-align:center;font-size:1.3rem;font-weight:800;"><span id="mn-req-text"></span></div>
      <div class="game-feedback" id="mn-fb">「つるは千年、かめは万年」！ただしい ほうを タップしよう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-yr="1000" style="min-height:80px;font-size:1.1rem;">
          ✨ 千年（せんねん）！
        </button>
        <button type="button" class="btn btn--green btn--xl" data-yr="10000" style="min-height:80px;font-size:1.1rem;">
          🌟 万年（まんねん）！
        </button>
      </div>
    </div>
  `;

  renderPrompt();

  function onStageClick(e) {
    const btn = e.target.closest("[data-yr]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.yr;
    const fb = stage.querySelector("#mn-fb");

    if (chosen === current.answer) {
      playGood();
      count += 1;
      if (count >= TOTAL_ROUNDS) {
        done = true;
        renderPrompt();
        if (fb) fb.textContent = "おめでたーい！6かい ばっちり あわせたよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "「鶴は千年、亀は万年」の かけ声を 6かい ばっちり あわせたよ！" }),
          700
        );
      } else {
        renderProgress();
        const reqTextEl = stage.querySelector("#mn-req-text");
        if (reqTextEl) reqTextEl.style.opacity = "0";
        if (fb) fb.textContent = `めでたい！（${count}/${TOTAL_ROUNDS}）つぎも いこう！`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (done) return;
          current = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
          renderPrompt();
        }, NEXT_DELAY_MS);
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おっと！「つるは千年、かめは万年」だよ！もういちど！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
