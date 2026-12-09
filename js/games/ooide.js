import { playGood, playTone, playTryAgain } from "../sound.js";

const BEATS = [
  { key: "ten", label: "🎵 テン！", freq: 523.25 },
  { key: "ton", label: "🎵 トン！", freq: 659.25 },
  { key: "shan", label: "🎵 シャン！", freq: 783.99 },
];
const TOTAL_BEATS = 6;
const TOTAL_DIST = 93;

export function startOoideGame({ stage, finish }) {
  let count = 0;
  let need = BEATS[Math.floor(Math.random() * BEATS.length)];
  let done = false;
  let nextTimer = null;

  function renderPrompt() {
    const dist = count === 0 ? 0 : count >= TOTAL_BEATS ? TOTAL_DIST : Math.round((count / TOTAL_BEATS) * TOTAL_DIST);
    const distEl = stage.querySelector("#oo-dist");
    const countEl = stage.querySelector("#oo-count");
    const bar = stage.querySelector("#oo-bar");
    const reqEl = stage.querySelector("#oo-req");
    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (countEl) countEl.textContent = `${count} / ${TOTAL_BEATS}`;
    if (bar) bar.style.width = `${(count / TOTAL_BEATS) * 100}%`;
    if (reqEl) reqEl.textContent = `いまの お題: 「${need.label}」`;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="oo-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>リズム <strong id="oo-count">0 / ${TOTAL_BEATS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="oo-bar" class="progress-fill" style="width:0%;background:#0891b2;"></div>
      </div>
      <div class="speech-box" id="oo-req" style="text-align:center;font-size:1.25rem;font-weight:800;color:#0e7490;"></div>
      <div class="game-feedback" id="oo-fb">お題とおなじ しゃみせんの 音を タップしよう！</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        ${BEATS.map(
          (b) => `
          <button type="button" class="btn btn--primary btn--lg" data-beat="${b.key}" style="min-height:78px;">
            ${b.label}
          </button>`
        ).join("")}
      </div>
    </div>
  `;

  renderPrompt();

  function onStageClick(e) {
    const btn = e.target.closest("[data-beat]");
    if (!btn || done || nextTimer) return;
    const chosen = btn.dataset.beat;
    const beatObj = BEATS.find((b) => b.key === chosen);
    if (beatObj) playTone(beatObj.freq, 0.18, "triangle", 0.15);
    const fb = stage.querySelector("#oo-fb");

    if (chosen === need.key) {
      count += 1;
      if (count >= TOTAL_BEATS) {
        done = true;
        playGood();
        renderPrompt();
        if (fb) fb.textContent = "お見ごと！いい ねいろが 中島川まで ひびいたよ！";
        nextTimer = setTimeout(
          () => finish({ summary: "しゃみせんの リズムに あわせて 93mの おおいで坂を たのしく 歩いたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `テントンシャン！いい リズム！（${count}/${TOTAL_BEATS}）`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (done) return;
          const others = BEATS.filter((b) => b.key !== need.key);
          need = others[Math.floor(Math.random() * others.length)];
          renderPrompt();
        }, 300);
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = `いまは「${need.label}」だよ！もういちど！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
