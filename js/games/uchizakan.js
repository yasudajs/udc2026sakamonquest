import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  {
    q: "🚌 バスが 出発するよ！みんなの 安全は だいじょうぶ？",
    answer: "✅ シートベルト確認！",
    choices: ["✅ シートベルト確認！", "😴 ねむる", "🍬 あめをたべる"],
  },
  {
    q: "⛰️ 急な 652mの 峠道だ！もしもの ために なにを じゅんび する？",
    answer: "🪵 タイヤのわどめ！",
    choices: ["🪵 タイヤのわどめ！", "🎈 ふうせん", "⚽ ボール"],
  },
  {
    q: "🔊 カーブが つづくよ！おきゃくさんに なんと 声を かける？",
    answer: "📢 てすりに つかまってね！",
    choices: ["📢 てすりに つかまってね！", "🏃 はしってね！", "🤫 だまっててね"],
  },
  {
    q: "🛑 坂の とちゅうで とまるとき、いちばん 大切な ことは？",
    answer: "🛡️ みんなの 安全を まもる！",
    choices: ["🛡️ みんなの 安全を まもる！", "📱 よそ見する", "🎵 歌っておどる"],
  },
  {
    q: "🏁 時津町（とぎつちょう）との さかいに ついたよ！",
    answer: "🎉 ぶじに とうちゃく！",
    choices: ["🎉 ぶじに とうちゃく！", "↩️ ひきかえす", "🌧️ かさをさす"],
  },
];
const TOTAL_DIST = 652;

export function startUchizakanGame({ stage, finish }) {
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
          <span>はしった きょり: <strong id="uz-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>安全確認 <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="uz-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#1e40af;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.05rem;font-weight:700;">
          ${r.q}
        </div>
        <div class="game-feedback" id="uz-fb">車掌さんとして ただしい 行動を えらぼう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-chk="${c}" style="min-height:56px;">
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
    const btn = e.target.closest("[data-chk]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.chk;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#uz-fb");

    if (chosen === r.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#uz-dist");
        const bar = stage.querySelector("#uz-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "みんな 無事に とうちゃく！きみは 立派な あんぜん車掌さんだよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "あんぜん車掌さんとして みんなを まもり、652mの 打坂峠を ぶじに ゴールしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ナイス安全確認！つぎの チェックも よろしく！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 500);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "安全第一！おきゃくさんを まもる 行動を えらんでね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
