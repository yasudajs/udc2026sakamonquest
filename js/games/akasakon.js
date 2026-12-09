import { playGood, playTryAgain } from "../sound.js";

const FRIENDS = ["🐶", "🐱", "🐰", "🐻", "🐼"];
const TOTAL_FRIENDS = FRIENDS.length;
const TOTAL_DIST = 243;

export function startAkasakonGame({ stage, finish }) {
  let nextIdx = 0;
  let done = false;
  let finishTimer = null;

  function renderFriends() {
    const grid = stage.querySelector("#ak-grid");
    if (!grid) return;
    grid.innerHTML = FRIENDS.map((face, i) => {
      const joined = i < nextIdx;
      const isNext = i === nextIdx;
      const cls = joined ? "btn--green" : isNext ? "btn--primary" : "btn--ghost";
      const label = joined ? "🤝 OK!" : isNext ? "✋ つなぐ！" : "まち";
      return `
        <button type="button" class="btn ${cls} btn--lg" data-fr="${i}" ${joined ? "disabled" : ""}
          style="min-height:78px;flex-direction:column;gap:4px;">
          <span style="font-size:1.5rem;">${face}</span>
          <span style="font-size:0.8rem;">${label}</span>
        </button>`;
    }).join("");
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="ak-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>ともだち <strong id="ak-count">0 / ${TOTAL_FRIENDS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="ak-bar" class="progress-fill" style="width:0%;background:#db2777;"></div>
      </div>
      <div class="game-feedback" id="ak-fb">「✋ つなぐ！」を タップして みんなで ロープを つなごう！</div>
      <div id="ak-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;"></div>
    </div>
  `;

  renderFriends();

  function onStageClick(e) {
    const btn = e.target.closest("[data-fr]");
    if (!btn || btn.disabled || done) return;
    const idx = Number(btn.dataset.fr);
    const fb = stage.querySelector("#ak-fb");

    if (idx === nextIdx) {
      playGood();
      nextIdx += 1;
      const dist = nextIdx >= TOTAL_FRIENDS ? TOTAL_DIST : Math.round((nextIdx / TOTAL_FRIENDS) * TOTAL_DIST);
      const distEl = stage.querySelector("#ak-dist");
      const countEl = stage.querySelector("#ak-count");
      const bar = stage.querySelector("#ak-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (countEl) countEl.textContent = `${nextIdx} / ${TOTAL_FRIENDS}`;
      if (bar) bar.style.width = `${(nextIdx / TOTAL_FRIENDS) * 100}%`;

      renderFriends();

      if (nextIdx >= TOTAL_FRIENDS) {
        done = true;
        if (fb) fb.textContent = "わーい！みんなで 手をつないで 243m のぼりきったよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "5にん みんなで おさんぽロープを つないで、243mの 赤迫保育園の坂を のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `なかまに はいったよ！（${nextIdx}/${TOTAL_FRIENDS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "いま 手を あげている「✋ つなぐ！」を タップしてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
