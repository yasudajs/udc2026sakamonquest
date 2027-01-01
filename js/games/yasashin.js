import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  {
    msg: "「ころんで ちょっと いたいよ…」",
    answer: "🩹 ばんそうこう",
    choices: ["🩹 ばんそうこう", "🪨 いし", "🔔 すず"],
  },
  {
    msg: "「坂を のぼって のどが かわいたよ…」",
    answer: "💧 お水",
    choices: ["💧 お水", "📏 ものさし", "🎩 ぼうし"],
  },
  {
    msg: "「風が つめたくて さむいよ…」",
    answer: "🧣 マフラー",
    choices: ["🧣 マフラー", "🧊 こおり", "🪭 うちわ"],
  },
  {
    msg: "「なんだか 元気が でないな…」",
    answer: "💐 きれいなお花",
    choices: ["💐 きれいなお花", "🗑️ ゴミばこ", "🔩 ねじ"],
  },
  {
    msg: "「いっしょに 坂を 歩いてほしいな…」",
    answer: "🤝 手をつなぐ",
    choices: ["🤝 手をつなぐ", "🏃 ひとりで走る", "😴 ねる"],
  },
];
const TOTAL_DIST = 107;

export function startYasashinGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderRound() {
    const r = ROUNDS[idx];
    const dist = idx === 0 ? 0 : Math.round((idx / ROUNDS.length) * TOTAL_DIST);
    const shuffled = [...r.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="ys-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>おもいやり <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="ys-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#e11d48;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.08rem;font-weight:700;">
          ${r.msg}
        </div>
        <div class="game-feedback" id="ys-fb">こまっている 人に ぴったりの 思いやりを とどけよう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-care="${c}" style="min-height:56px;">
                ${c}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderRound();

  function onStageClick(e) {
    const btn = e.target.closest("[data-care]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.care;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#ys-fb");

    if (chosen === r.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#ys-dist");
        const bar = stage.querySelector("#ys-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "ありがとう！みんなの 心が あたたかく なったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "病院坂で 5つの おもいやりを とどけて、みんなの 心を あたためたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "やさしいね！にっこり 笑顔になったよ！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 500);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "うーん、いま ほしい ものを もういちど かんがえてみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
