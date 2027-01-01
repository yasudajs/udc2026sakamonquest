import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  {
    job: "大工さん（だいくさん）",
    answer: "🪚 のこぎり",
    choices: ["🪚 のこぎり", "🖌️ えふで", "🎻 バイオリン"],
  },
  {
    job: "絵かきさん",
    answer: "🖌️ えふで",
    choices: ["🖌️ えふで", "🔨 かなづち", "🍳 フライパン"],
  },
  {
    job: "仕立て屋さん（したてやさん）",
    answer: "🧵 針と糸",
    choices: ["🧵 針と糸", "⚓ いかり", "🎺 ラッパ"],
  },
  {
    job: "焼きもの職人",
    answer: "🏺 ろくろと粘土",
    choices: ["🏺 ろくろと粘土", "✂️ はさみ", "🔭 ぼうえんきょう"],
  },
];
const TOTAL_DIST = 130;

export function startShokuninGame({ stage, finish }) {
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
          <span>すすんだ きょり: <strong id="sk-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>職人さん <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="sk-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#92400e;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.1rem;font-weight:700;">
          「${r.job}」が つかう 道具は どれかな？
        </div>
        <div class="game-feedback" id="sk-fb">ぴったりの 道具を タップしよう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-tool="${c}" style="min-height:58px;">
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
    const btn = e.target.closest("[data-tool]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.tool;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#sk-fb");

    if (chosen === r.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#sk-dist");
        const bar = stage.querySelector("#sk-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "お見ごと！4人の 職人さんの 道具が そろったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "松森天満宮の「職人尽」にちなんで、4人の 職人さんの 道具を あわせたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "そのとおり！つぎの 職人さんの 道具も あてよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 550);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = `おしい！「${r.job}」が お仕事で つかう 道具を えらんでね！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
