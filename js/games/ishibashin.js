import { playGood, playTap, playTryAgain } from "../sound.js";

const QUIZZES = [
  {
    greeting: "「フーデンダッハ！」",
    hint: "チューリップと 風車の 国だよ！",
    answer: "🇳🇱 オランダ",
    choices: ["🇳🇱 オランダ", "🇯🇵 日本", "🇧🇷 ブラジル"],
  },
  {
    greeting: "「ボンジュール！」",
    hint: "エッフェル塔が 有名な 国だよ！",
    answer: "🇫🇷 フランス",
    choices: ["🇫🇷 フランス", "🇮🇹 イタリア", "🇨🇳 中国"],
  },
  {
    greeting: "「ハロー！」",
    hint: "英語を はなす 国の あいさつだよ！",
    answer: "🇬🇧 イギリス",
    choices: ["🇬🇧 イギリス", "🇪🇸 スペイン", "🇰🇷 韓国"],
  },
];

const TOTAL_DIST = 77;

export function startIshibashinGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderQuiz() {
    const q = QUIZZES[idx];
    const dist = idx === 0 ? 0 : Math.round((idx / QUIZZES.length) * TOTAL_DIST);
    const shuffled = [...q.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="ib-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${idx + 1} / ${QUIZZES.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="ib-bar" class="progress-fill" style="width:${(idx / QUIZZES.length) * 100}%;background:#2563eb;"></div>
        </div>
        <div class="speech-box" style="text-align:center;">
          <div style="font-size:1.3rem;font-weight:800;color:#1d4ed8;">${q.greeting}</div>
          <div style="font-size:0.9rem;color:#4b5563;margin-top:6px;">💡 ヒント: ${q.hint}</div>
        </div>
        <div class="game-feedback" id="ib-fb">どこの 国の あいさつかな？</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-country="${c}" style="min-height:58px;">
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
    const btn = e.target.closest("[data-country]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.country;
    const q = QUIZZES[idx];
    const fb = stage.querySelector("#ib-fb");

    if (chosen === q.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= QUIZZES.length) {
        done = true;
        const distEl = stage.querySelector("#ib-dist");
        const bar = stage.querySelector("#ib-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "ワンダフル！世界中の あいさつが ぜんぶ わかったね！";
        nextTimer = setTimeout(
          () => finish({ summary: "元祖オランダ坂で 世界中の あいさつクイズに 3もん ぜんぶ 正解したよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかい！つぎの 国の あいさつも 当ててみよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderQuiz();
        }, 600);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしい！ヒントを よく 読んで もういちど えらんでね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
