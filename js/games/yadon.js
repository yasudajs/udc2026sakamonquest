import { playGood, playTap, playTryAgain } from "../sound.js";

const ITEMS = ["🍵 お茶", "🍡 おだんご", "♨️ おふろ", "🛏️ おふとん"];
const TOTAL_GUESTS = 4;
const TOTAL_DIST = 173;

export function startYadonGame({ stage, finish }) {
  let idx = 0;
  let need = ITEMS[0];
  let done = false;
  let nextTimer = null;

  function renderGuest() {
    need = ITEMS[idx % ITEMS.length];
    const shuffled = [...ITEMS].sort(() => Math.random() - 0.5);
    const dist = idx === 0 ? 0 : Math.round((idx / TOTAL_GUESTS) * TOTAL_DIST);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="yd-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>たびびと <strong>${idx + 1} / ${TOTAL_GUESTS}</strong></span>
        </div>
        <div class="progress-track">
          <div id="yd-bar" class="progress-fill" style="width:${(idx / TOTAL_GUESTS) * 100}%;background:#b45309;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.1rem;font-weight:700;">
          「長旅で つかれたよ〜。${need} を おねがいします！」
        </div>
        <div class="game-feedback" id="yd-fb">たびびとが ほしい ものを タップして おもてなし しよう！</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          ${shuffled
            .map(
              (item) => `
              <button type="button" class="btn btn--primary btn--lg" data-item="${item}" style="min-height:70px;font-size:1.05rem;">
                ${item}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderGuest();

  function onStageClick(e) {
    const btn = e.target.closest("[data-item]");
    if (!btn || done || nextTimer) return;
    playTap();
    const chosen = btn.dataset.item;
    const fb = stage.querySelector("#yd-fb");

    if (chosen === need) {
      btn.classList.remove("btn--primary", "btn--ghost");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= TOTAL_GUESTS) {
        done = true;
        const distEl = stage.querySelector("#yd-dist");
        const bar = stage.querySelector("#yd-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "ほっと ひといき！たびびと みんな げんきになったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "浦上街道の 平野宿で 4人の 旅人を やさしく おもてなし したよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ありがとう！つぎの たびびとも おもてなし しよう！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderGuest();
        }, 500);
      }
    } else {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--ghost");
      playTryAgain();
      if (fb) fb.textContent = `たびびとは「${need}」を まってるみたいだよ！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
