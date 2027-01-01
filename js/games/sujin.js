import { playGood, playTap, playTryAgain } from "../sound.js";

const ROUNDS = [
  { text: "「三木さん」＋「五藤さん」（3 ＋ 5）", answer: "8", choices: ["7", "8", "9"] },
  { text: "「八木さん」＋「二宮さん」（8 ＋ 2）", answer: "10", choices: ["9", "10", "11"] },
  { text: "「一ノ瀬さん」＋「四谷さん」（1 ＋ 4）", answer: "5", choices: ["4", "5", "6"] },
  { text: "「七海さん」＋「六本木さん」（7 ＋ 6）", answer: "13", choices: ["12", "13", "14"] },
];
const TOTAL_DIST = 132;

export function startSujinGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderRound() {
    const r = ROUNDS[idx];
    const dist = idx * 33;
    const shuffled = [...r.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>のぼった きょり: <strong id="sj-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${idx + 1} / ${ROUNDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="sj-bar" class="progress-fill" style="width:${(idx / ROUNDS.length) * 100}%;background:#2563eb;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.1rem;font-weight:700;">
          ${r.text} ＝ ？
        </div>
        <div class="game-feedback" id="sj-fb">表札の 数字を たして、こたえを タップしよう！</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--xl" data-sum="${c}" style="min-height:72px;font-size:1.5rem;">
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
    const btn = e.target.closest("[data-sum]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.sum;
    const r = ROUNDS[idx];
    const fb = stage.querySelector("#sj-fb");

    if (chosen === r.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= ROUNDS.length) {
        done = true;
        const distEl = stage.querySelector("#sj-dist");
        const bar = stage.querySelector("#sj-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "ぜんぶ 大せいかい！さんすうマスターだね！";
        nextTimer = setTimeout(
          () => finish({ summary: "数字坂の 表札たしざんに 4もん ぜんぶ 正解したよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "せいかい！つぎの 表札も たしてみよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderRound();
        }, 550);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "おしい！もういちど ゆっくり たしざん してみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
