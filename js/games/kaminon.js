import { playGood, playTap, playTryAgain } from "../sound.js";

const STOPS = [
  "🚏 飽の浦公園前（あきのうらこうえんまえ）",
  "🚏 銀行のあいだの 坂道",
  "🚏 車みち ぐんぐん 坂のぼり",
  "🚏 もうすぐ 入船が丘（いりふねがおか）！",
];
const TOTAL_DIST = 608;
const CHOICES = [
  { key: "up", label: "⬆️ 上へ のぼる！" },
  { key: "down", label: "⬇️ 下へ おりる" },
  { key: "back", label: "↩️ もどる" },
];

export function startKaminonGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  function renderStop() {
    const dist = idx * 152;
    const shuffled = [...CHOICES].sort(() => Math.random() - 0.5);

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>のぼった きょり: <strong id="km-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>バス停 <strong>${idx + 1} / ${STOPS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="km-bar" class="progress-fill" style="width:${(idx / STOPS.length) * 100}%;background:#15803d;"></div>
        </div>
        <div class="speech-box" style="text-align:center;font-size:1.08rem;font-weight:700;">
          ${STOPS[idx]}
        </div>
        <div class="game-feedback" id="km-fb">「⬆️ 上へ のぼる！」を 見つけて タップしよう！</div>
        <div class="stack-actions">
          ${shuffled
            .map(
              (c) => `
              <button type="button" class="btn btn--primary btn--lg" data-dir="${c.key}" style="min-height:58px;">
                ${c.label}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  renderStop();

  function onStageClick(e) {
    const btn = e.target.closest("[data-dir]");
    if (!btn || done || nextTimer) return;
    playTap();
    const dir = btn.dataset.dir;
    const fb = stage.querySelector("#km-fb");

    if (dir === "up") {
      btn.classList.remove("btn--primary");
      btn.classList.add("btn--green");
      playGood();
      idx += 1;
      if (idx >= STOPS.length) {
        done = true;
        const distEl = stage.querySelector("#km-dist");
        const bar = stage.querySelector("#km-bar");
        if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = "100%";
        if (fb) fb.textContent = "とうちゃく！入船が丘まで 608m のぼりきったよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "4つの バス停を めぐって 608mの 上の坂を のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "ぐんぐん 上へ のぼっているよ！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderStop();
        }, 500);
      }
    } else {
      playTryAgain();
      if (idx > 0) {
        idx -= 1;
        const distEl = stage.querySelector("#km-dist");
        const bar = stage.querySelector("#km-bar");
        if (distEl) distEl.textContent = `${idx * 152} / ${TOTAL_DIST}m`;
        if (bar) bar.style.width = `${(idx / STOPS.length) * 100}%`;
        if (fb) fb.textContent = "あわわ！1つ まえの バス停へ もどっちゃった！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done) renderStop();
        }, 600);
      } else {
        if (fb) fb.textContent = "ちがう むきだよ！「⬆️ 上へ のぼる！」を タップしてね！";
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
