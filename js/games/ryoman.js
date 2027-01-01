import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  {
    prompt: "おいしい 日本の お茶を 船に つむぜよ！",
    answer: "🍵 お茶",
    choices: ["🍵 お茶", "🪨 石ころ", "🪣 バケツ", "🧦 くつした"],
  },
  {
    prompt: "きれいな 焼きもの（とうじき）を つむぜよ！",
    answer: "🏺 焼きもの",
    choices: ["🏺 焼きもの", "🍌 バナナ", "🧸 ぬいぐるみ", "🔔 すず"],
  },
  {
    prompt: "海を わたる らしんばんを つむぜよ！",
    answer: "🧭 らしんばん",
    choices: ["🧭 らしんばん", "🖍️ クレヨン", "🍞 パン", "☂️ かさ"],
  },
  {
    prompt: "風を うける 船の 帆（ほ）を じゅんび するぜよ！",
    answer: "⛵ 船の帆",
    choices: ["⛵ 船の帆", "🎒 ランドセル", "🚲 自転車", "🎸 ギター"],
  },
];

const TOTAL_DIST = 227;

export function startRyomanGame({ stage, finish }) {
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
          <span>つみこみ: <strong id="rm-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="rm-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#1d4ed8;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.08rem;">
          「${r.prompt}」
        </div>
        <div class="game-feedback" id="rm-fb">ただしい しなものを タップして つみこもう！</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          ${shuffled
            .map(
              (item) => `
              <button type="button" class="btn btn--primary btn--lg" data-item="${item}" style="min-height:68px;font-size:1.05rem;">
                ${item}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderRound();

  function onStageClick(e) {
    const btn = e.target.closest("[data-item]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.item;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#rm-fb");

    if (chosen === r.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#rm-dist");
        const bar = stage.querySelector("#rm-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "まっこと ありがとうぜよ！亀山社中の 船が 出航だ！";
        nextTimer = setTimeout(
          () => finish({ summary: "亀山社中の 貿易の にもつを ぜんぶ 船に つみこんで 出航したよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "よし！ばっちり つみこんだぜよ！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 550);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おっと！それは 貿易の にもつじゃ ないぜよ！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
