import { playGood, playTap, playTryAgain } from "../sound.js";

const HAIKUS = [
  {
    top: "ながさきの / さかを のぼれば / （ ◯◯◯◯◯ ）",
    answer: "うみみえる",
    choices: ["うみみえる", "おおきな ふねが はしるよ", "あ"],
  },
  {
    top: "さくらさく / しょうげんざかに / （ ◯◯◯◯◯ ）",
    answer: "とりがとぶ",
    choices: ["とりがとぶ", "とても きれいな はなが さく", "うん"],
  },
  {
    top: "あきのかぜ / わたりどりづか / （ ◯◯◯◯◯ ）",
    answer: "きもちいい",
    choices: ["きもちいい", "きょうも たのしく あそぼうね", "ほ"],
  },
];
const TOTAL_DIST = 293;

export function startHaikunGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderHaiku() {
    const h = HAIKUS[idx];
    const dist = idx === 0 ? 0 : Math.round((idx / HAIKUS.length) * TOTAL_DIST);
    const shuffled = [...h.choices].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="hk-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>俳句 <strong>${idx + 1} / ${HAIKUS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="hk-bar" class="progress-fill" style="width:${(idx / HAIKUS.length) * 100}%;background:#15803d;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.05rem;font-weight:700;">
          ${h.top}
        </div>
        <div class="game-feedback" id="hk-fb">5もじに ぴったりの ことばを えらんで 俳句を 完成させよう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-haiku="${c}" style="min-height:58px;">
                ${c}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderHaiku();

  function onStageClick(e) {
    const btn = e.target.closest("[data-haiku]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.haiku;
    const h = HAIKUS[idx];
    const fb = stage.querySelector("#hk-fb");

    if (chosen === h.answer) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= HAIKUS.length) {
        done = true;
        const distEl = stage.querySelector("#hk-dist");
        const bar = stage.querySelector("#hk-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "すばらしい 俳句が 3つ できたね！";
        nextTimer = setTimeout(
          () => finish({ summary: "庄現坂で すてきな 五・七・五の 俳句を 3つ 完成させたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "いい 俳句だね！つぎの 一句も つくってみよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderHaiku();
        }, 600);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = "もじのかずを かぞえて 5もじの ことばを えらんでみてね！";
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
