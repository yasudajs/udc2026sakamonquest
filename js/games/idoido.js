import { playGood, playTap, playTryAgain } from "../sound.js";

const QUIZZES = [
  {
    q: "代官屋敷の 井戸の 深さは どれくらい かな？",
    choices: ["約 9.6メートル", "約 1メートル", "約 100メートル"],
    answer: 0,
    hint: "ヒント：口径が 約1メートル、深さは 10メートルに ちょっと たりないくらい だよ！",
  },
  {
    q: "坂の 上に 代官屋敷を 建てたのは だれ かな？",
    choices: ["坂本龍馬", "末次平蔵", "グラバー"],
    answer: 1,
    hint: "ヒント：1619年（元和5年）に 建てた 長崎代官の名前だよ！",
  },
  {
    q: "その 大きな 井戸は いまも 残っている かな？",
    choices: ["もう ない", "海の 中にある", "いまも 残っている"],
    answer: 2,
    hint: "ヒント：桜町小学校の 敷地に ただ ひとつ 残る 遺構なんだよ！",
  },
];

export function startIdoidoGame({ stage, finish }) {
  let idx = 0;
  let locked = false;

  function render() {
    const item = QUIZZES[idx];
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>なぞなぞ ${idx + 1} / ${QUIZZES.length}</span>
          <span>代官坂クイズ</span>
        </div>
        <div class="speech-box" style="margin:0;">
          <strong>Q${idx + 1}.</strong> ${item.q}
        </div>
        <div class="game-feedback" id="id-fb">これだ！と おもう ものを タップしてね。</div>
        <div class="stack-actions">
          ${item.choices
            .map(
              (c, i) => `
              <button type="button" class="btn btn--primary btn--lg" data-qchoice="${i}" style="min-height:56px;">
                ${c}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-qchoice]");
    if (!btn || locked) return;
    playTap();
    const chosen = parseInt(btn.dataset.qchoice, 10);
    const item = QUIZZES[idx];
    const fb = stage.querySelector("#id-fb");

    if (chosen === item.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      locked = true;
      playGood();
      if (fb) fb.textContent = "せいかい！！よく しっているね！";
      setTimeout(() => {
        locked = false;
        idx += 1;
        if (idx >= QUIZZES.length) {
          finish({ summary: "代官坂の なぞなぞを 3つとも といたよ！" });
        } else {
          render();
        }
      }, 800);
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = item.hint;
    }
  }

  stage.addEventListener("click", onStageClick);
  render();

  return () => {
    stage.removeEventListener("click", onStageClick);
  };
}
