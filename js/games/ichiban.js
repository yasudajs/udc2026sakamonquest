import { playGood, playTap, playTryAgain } from "../sound.js";

const GOODS = ["🐟 おさかな", "🥕 にんじん", "🍎 りんご", "🍙 おにぎり"];
const TOTAL_CUSTOMERS = 4;
const TOTAL_DIST = 64;

export function startIchibanGame({ stage, finish }) {
  let idx = 0;
  let need = GOODS[0];
  let done = false;
  let nextTimer = null;

  function renderOrder() {
    need = GOODS[idx % GOODS.length];
    const shuffled = [...GOODS].sort(() => Math.random() - 0.5);
    const dist = idx * 16;

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすめた きょり: <strong id="ib-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>おきゃくさん <strong>${idx + 1} / ${TOTAL_CUSTOMERS}</strong></span>
        </div>
        <div class="progress-track">
          <div id="ib-bar" class="progress-fill" style="width:${(idx / TOTAL_CUSTOMERS) * 100}%;background:#c2410c;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.12rem;font-weight:700;">
          「${need} を ひとつ ください！」
        </div>
        <div class="game-feedback" id="ib-fb">ちゅうもんされた 品物を タップして わたそう！</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          ${shuffled
            .map(
              (g) => `
              <button type="button" class="btn btn--primary btn--lg" data-good="${g}" style="min-height:70px;font-size:1.08rem;">
                ${g}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderOrder();

  function onStageClick(e) {
    const btn = e.target.closest("[data-good]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.good;
    const fb = stage.querySelector("#ib-fb");

    if (chosen === need) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= TOTAL_CUSTOMERS) {
        done = true;
        const distEl = stage.querySelector("#ib-dist");
        const bar = stage.querySelector("#ib-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "まいどあり！4人のおきゃくさん みんな にっこりだよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "勝山市場で 4人のおきゃくさんに ぴったりの 品物を わたせたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "はい、どうぞ！つぎの おきゃくさんだよ！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderOrder();
        }, 500);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = `おっと！おきゃくさんは「${need}」が ほしいみたいだよ！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
