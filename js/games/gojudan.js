import { playGood, playTap, playTryAgain } from "../sound.js";

const STAGES = [
  {
    q: "1つめの 階段は「13段」！いくつ のぼったかな？",
    answer: "13段",
    choices: ["10段", "13段", "15段"],
  },
  {
    q: "2つめの 階段は「5段」！13 ＋ 5 ＝ ぜんぶで 何段かな？",
    answer: "18段",
    choices: ["16段", "18段", "20段"],
  },
  {
    q: "3つめの 階段は「53段」！18 ＋ 53 ＝ ぜんぶで 何段かな？",
    answer: "71段",
    choices: ["50段", "61段", "71段"],
  },
];
const TOTAL_DIST = 60;

export function startGojudanGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderStage() {
    const s = STAGES[idx];
    const dist = idx * 20;
    const shuffled = [...s.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>のぼった きょり: <strong id="gj-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>かいだん <strong>${idx + 1} / ${STAGES.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="gj-bar" class="progress-fill" style="width:${(idx / STAGES.length) * 100}%;background:#1d4ed8;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.08rem;font-weight:700;">
          ${s.q}
        </div>
        <div class="game-feedback" id="gj-fb">ただしい 段数を タップしよう！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--xl" data-ans="${c}" style="min-height:70px;font-size:1.25rem;">
                ${c}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderStage();

  function onStageClick(e) {
    const btn = e.target.closest("[data-ans]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.ans;
    const s = STAGES[idx];
    const fb = stage.querySelector("#gj-fb");

    if (chosen === s.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= STAGES.length) {
        done = true;
        const distEl = stage.querySelector("#gj-dist");
        const bar = stage.querySelector("#gj-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "せいかい！71だん のぼった けしきは さいこうだね！";
        nextTimer = setTimeout(
          () => finish({ summary: "五十段坂の 3つの階段（13段・5段・53段＝71段）を たしざんで のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかい！つぎの 階段も かぞえてみよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderStage();
        }, 550);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしい！ゆっくり たしざん してみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
