import { playGood, playTap, playTryAgain } from "../sound.js";

const QUIZZES = [
  {
    q: "春徳寺の坂の とちゅうに ある、日本で はじめて そだてられた 植物の 石碑は なに？",
    answer: "たばこ（烟草初植地）",
    choices: ["たばこ（烟草初植地）", "りんご", "バナナ"],
  },
  {
    q: "1567年ごろ、長崎で はじめて キリスト教を つたえた 場所は どこに あったと いわれる？",
    answer: "春徳寺の あたり",
    choices: ["春徳寺の あたり", "海の まんなか", "山の てっぺん"],
  },
  {
    q: "春徳寺の坂は、どの中学校の 横から のぼる 坂道かな？",
    answer: "桜馬場中学校",
    choices: ["桜馬場中学校", "南高校", "東小学校"],
  },
];
const TOTAL_DIST = 206;

export function startShuntokunGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderQuiz() {
    const item = QUIZZES[idx];
    const dist = idx === 0 ? 0 : Math.round((idx / QUIZZES.length) * TOTAL_DIST);
    const shuffled = [...item.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="st-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>クイズ <strong>${idx + 1} / ${QUIZZES.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="st-bar" class="progress-fill" style="width:${(idx / QUIZZES.length) * 100}%;background:#7e22ce;"></div>
        </div>
        <div class="speech-box" style="font-size:1.05rem;">
          ${item.q}
        </div>
        <div class="game-feedback" id="st-fb">ただしい こたえを タップしよう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-ans="${c}" style="min-height:58px;">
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
    const btn = e.target.closest("[data-ans]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.ans;
    const item = QUIZZES[idx];
    const fb = stage.querySelector("#st-fb");

    if (chosen === item.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= QUIZZES.length) {
        done = true;
        const distEl = stage.querySelector("#st-dist");
        const bar = stage.querySelector("#st-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "すごいぞ！春徳寺の坂の 歴史を よく 知ってくれたね！";
        nextTimer = setTimeout(
          () => finish({ summary: "春徳寺の坂の 歴史クイズに 3もん 正解して 206mを のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかい！つぎの 歴史クイズも いってみよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderQuiz();
        }, 600);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしい！もういちど かんがえてみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
