import { playGood, playTap, playTryAgain } from "../sound.js";

const QUIZZES = [
  {
    q: "「ばってん」って どんな 意味かな？",
    answer: "〜だけど（しかし）",
    choices: ["〜だけど（しかし）", "おはよう", "ありがとう"],
  },
  {
    q: "「よかよ！」って どんな 意味かな？",
    answer: "いいよ！",
    choices: ["いいよ！", "だめだよ", "さむいよ"],
  },
  {
    q: "「きばって！」って どんな 意味かな？",
    answer: "がんばって！",
    choices: ["がんばって！", "おやすみ", "たべてね"],
  },
];

const TOTAL_DIST = 96;

export function startBattenGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderQuiz() {
    const item = QUIZZES[idx];
    const dist = idx * 32;
    const shuffled = [...item.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>のぼった きょり: <strong id="bt-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>クイズ <strong>${idx + 1} / ${QUIZZES.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="bt-bar" class="progress-fill" style="width:${(idx / QUIZZES.length) * 100}%;background:#e11d48;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.1rem;">
          ${item.q}
        </div>
        <div class="game-feedback" id="bt-fb">ただしい 意味を タップして えらぼう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-choice="${c}" style="min-height:58px;">
                ${c}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderQuiz();

  function onStageClick(e) {
    const btn = e.target.closest("[data-choice]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.choice;
    const item = QUIZZES[idx];
    const fb = stage.querySelector("#bt-fb");

    if (chosen === item.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= QUIZZES.length) {
        done = true;
        const distEl = stage.querySelector("#bt-dist");
        const bar = stage.querySelector("#bt-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "すごかー！147段の バッテン坂を のぼりきったばい！";
        nextTimer = setTimeout(
          () => finish({ summary: "長崎べんクイズに 3もん 正解して 147段の バッテン坂を のぼったばい！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかいばい！つぎの クイズも がんばろう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderQuiz();
        }, 600);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしいばい！もういちど かんがえてみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
