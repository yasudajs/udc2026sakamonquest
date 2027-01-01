import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  { upper: "A", lower: "a", choices: ["a", "d", "o"] },
  { upper: "M", lower: "m", choices: ["m", "w", "n"] },
  { upper: "N", lower: "n", choices: ["n", "u", "h"] },
  { upper: "S", lower: "s", choices: ["s", "z", "c"] },
];
const TOTAL_DIST = 71;

export function startMirusunGame({ stage, finish }) {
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
          <span>すすんだ きょり: <strong id="mr-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="mr-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#1d4ed8;"></div>
        </div>
        <div class="speech-box" style="text-align:center;">
          <div style="font-size:0.95rem;color:#4b5563;">おなじ 文字の 小文字（こもじ）は どれかな？</div>
          <div style="font-size:2.6rem;font-weight:900;color:#1d4ed8;margin-top:4px;">${r.upper}</div>
        </div>
        <div class="game-feedback" id="mr-fb">小文字を タップして えらぼう！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--xl" data-alpha="${c}" style="min-height:74px;font-size:1.8rem;">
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
    const btn = e.target.closest("[data-alpha]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.alpha;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#mr-fb");

    if (chosen === r.lower) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#mr-dist");
        const bar = stage.querySelector("#mr-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "グレート！ABCが ばっちり わかったね！";
        nextTimer = setTimeout(
          () => finish({ summary: "ミルスの坂で 大文字と 小文字の アルファベットを 4もん ぜんぶ あわせたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `せいかい！「${r.upper}」と「${r.lower}」だね！`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 550);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = `おしい！「${r.upper}」と ペアの 小文字を さがしてね！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
