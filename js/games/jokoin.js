import { playGood, playTap, playTryAgain } from "../sound.js";

const QUIZZES = [
  {
    q: "誠孝院の坂は 石だたみ だけど、自転車に のったまま 下っても いい？",
    answer: false,
    okMsg: "せいかい！石だたみは すべりやすいので 自転車通行禁止だよ！",
    ngMsg: "ぶぶー！石だたみの 急な坂なので、自転車は おりて 通ろうね！",
  },
  {
    q: "誠孝院（せいこういん）の 名前が なまって「ジョーコインの坂」とも よばれている？",
    answer: true,
    okMsg: "せいかい！親しみやすい 別名だね！",
    ngMsg: "じつは 本当だよ！むかしから「ジョーコインの坂」とも よばれているんだ。",
  },
  {
    q: "この坂は 外国の 人が 教会へ 通うために つくった「オランダ坂 第一号」と いわれている？",
    answer: true,
    okMsg: "せいかい！歴史の ある 坂なんだよ！",
    ngMsg: "じつは まるだよ！ここが 最初の オランダ坂と いわれているんだ。",
  },
  {
    q: "雨の 日の 石だたみは すべりやすいので、走らずに ゆっくり 歩くのが 安全？",
    answer: true,
    okMsg: "せいかい！安全第一で あるこうね！",
    ngMsg: "あぶないよ！雨の 日の 石だたみは とくに すべりやすいから ゆっくりね！",
  },
];

const TOTAL_DIST = 61;

export function startJokoinGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderQuiz() {
    const item = QUIZZES[idx];
    const dist = idx === 0 ? 0 : Math.round((idx / QUIZZES.length) * TOTAL_DIST);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="jk-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>クイズ <strong>${idx + 1} / ${QUIZZES.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="jk-bar" class="progress-fill" style="width:${(idx / QUIZZES.length) * 100}%;background:#b45309;"></div>
        </div>
        <div class="speech-box" style="font-size:1.05rem;">
          ${item.q}
        </div>
        <div class="game-feedback" id="jk-fb">「⭕ まる」か「❌ ばつ」を タップしよう！</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <button type="button" class="btn btn--green btn--xl" data-tf="true" style="min-height:80px;font-size:1.25rem;">
            ⭕ まる
          </button>
          <button type="button" class="btn btn--primary btn--xl" data-tf="false" style="min-height:80px;font-size:1.25rem;">
            ❌ ばつ
          </button>
        </div>
      </div>
    `;
  }

  renderQuiz();

  function onStageClick(e) {
    const btn = e.target.closest("[data-tf]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.tf === "true";
    const item = QUIZZES[idx];
    const fb = stage.querySelector("#jk-fb");

    if (chosen === item.answer) {
      playGood();
      idx += 1;
      if (idx >= QUIZZES.length) {
        done = true;
        const distEl = stage.querySelector("#jk-dist");
        const bar = stage.querySelector("#jk-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "ぜんぶ せいかい！石だたみの 坂の ルール ばっちりだね！";
        nextTimer = setTimeout(
          () => finish({ summary: "誠孝院の坂（ジョーコインの坂）の ルールと ひみつを 4もん ぜんぶ クリアしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = item.okMsg;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderQuiz();
        }, 700);
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = item.ngMsg;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
