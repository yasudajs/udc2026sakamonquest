import { playGood, playTryAgain } from "../sound.js";

export function startMarumaruGame({ stage, finish }) {
  const counts = [6, 9, 12];
  let round = 0;
  let timeLeft = 20;
  let timerId = null;
  let targetIdx = 0;
  let locked = false;

  function renderLidSvg(isTarget) {
    return `
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="#64748b" stroke="#334155" stroke-width="4"/>
        <circle cx="50" cy="50" r="34" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="6 4"/>
        <circle cx="50" cy="50" r="18" fill="none" stroke="#94a3b8" stroke-width="3"/>
        ${
          isTarget
            ? `<circle cx="42" cy="46" r="4" fill="#fef08a"/>
               <circle cx="58" cy="46" r="4" fill="#fef08a"/>
               <path d="M42 58 Q50 65 58 58" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>`
            : `<line x1="26" y1="50" x2="74" y2="50" stroke="#94a3b8" stroke-width="3"/>
               <line x1="50" y1="26" x2="50" y2="74" stroke="#94a3b8" stroke-width="3"/>`
        }
      </svg>`;
  }

  function startRound() {
    clearInterval(timerId);
    locked = false;
    const total = counts[round];
    targetIdx = Math.floor(Math.random() * total);
    timeLeft = 20;

    const cols = total === 6 ? 3 : total === 9 ? 3 : 4;
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>だい ${round + 1} / 3 もん</span>
          <span id="mm-timer">のこり ${timeLeft}びょう</span>
        </div>
        <div class="game-feedback" id="mm-fb">まるまるが かくれている ふたを タップしよう！</div>
        <div class="manhole-grid" style="grid-template-columns: repeat(${cols}, 1fr);">
          ${Array.from({ length: total })
            .map(
              (_, i) => `
              <button type="button" class="manhole-btn" data-idx="${i}" aria-label="マンホール ${i + 1}">
                ${renderLidSvg(i === targetIdx)}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;

    timerId = setInterval(() => {
      timeLeft -= 1;
      const tEl = stage.querySelector("#mm-timer");
      if (tEl) tEl.textContent = `のこり ${Math.max(0, timeLeft)}びょう`;
      if (timeLeft <= 0) {
        clearInterval(timerId);
        const fb = stage.querySelector("#mm-fb");
        if (fb) fb.textContent = "じかんぎれ！もういちど おなじ もんだいに ちょうせんだ！";
        playTryAgain();
        setTimeout(() => startRound(), 1000);
      }
    }, 1000);
  }

  function onStageClick(e) {
    const btn = e.target.closest(".manhole-btn");
    if (!btn || locked) return;
    const idx = parseInt(btn.dataset.idx, 10);
    const fb = stage.querySelector("#mm-fb");

    if (idx === targetIdx) {
      locked = true;
      clearInterval(timerId);
      playGood();
      if (fb) fb.textContent = "みつけた！まるまるが ひょっこり でてきたよ！";
      round += 1;
      setTimeout(() => {
        if (round >= counts.length) {
          finish({ summary: "3かいとも まるまるを 見つけたよ！" });
        } else {
          startRound();
        }
      }, 750);
    } else {
      playTryAgain();
      if (fb) fb.textContent = "おしい！よく見ると お顔が ついている ふたが あるよ！";
    }
  }

  stage.addEventListener("click", onStageClick);
  startRound();

  return () => {
    clearInterval(timerId);
    stage.removeEventListener("click", onStageClick);
  };
}
