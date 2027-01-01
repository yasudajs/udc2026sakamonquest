import { playGood, playTap, playTryAgain } from "../sound.js";

const STEPS = [
  { text: "⬆️ のぼり坂！上へ のぼろう！", answer: "up" },
  { text: "⬆️ まだまだ のぼり坂だよ！", answer: "up" },
  { text: "⬆️ もうすぐ てっぺん！のぼろう！", answer: "up" },
  { text: "⬇️ てっぺんについた！こんどは くだり坂！", answer: "down" },
  { text: "⬇️ すーっと くだり坂を おりよう！", answer: "down" },
  { text: "⬇️ さいごも くだり坂で ゴール！", answer: "down" },
];
const TOTAL_DIST = 138;

export function startKamabokonGame({ stage, finish }) {
  let idx = 0;
  let done = false;
  let nextTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="kb2-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>あと <strong id="kb2-rem">${STEPS.length}</strong> か所</span>
      </div>
      <div class="progress-track" style="display:flex;">
        <div id="kb2-bar-up" class="progress-fill" style="width:0%;background:var(--primary);flex-shrink:0;"></div>
        <div id="kb2-bar-down" class="progress-fill" style="width:0%;background:var(--green);flex-shrink:0;"></div>
      </div>
      <div class="speech-box" id="kb2-prompt" style="text-align:center;font-size:1.1rem;font-weight:700;">
        ${STEPS[0].text}
      </div>
      <div class="game-feedback" id="kb2-fb">「⬆️ のぼる！」か「⬇️ おりる！」を えらぼう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-kb="up" style="min-height:80px;font-size:1.15rem;">
          ⬆️ のぼる！
        </button>
        <button type="button" class="btn btn--green btn--xl" data-kb="down" style="min-height:80px;font-size:1.15rem;">
          ⬇️ おりる！
        </button>
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-kb]");
    if (!btn || done || nextTimer) return;
    playTap();
    const choice = btn.dataset.kb;
    const current = STEPS[idx];
    const fb = stage.querySelector("#kb2-fb");
    const promptEl = stage.querySelector("#kb2-prompt");

    if (choice === current.answer) {
      playGood();
      idx += 1;
      const dist = idx * 23;
      const distEl = stage.querySelector("#kb2-dist");
      const remEl = stage.querySelector("#kb2-rem");
      const upBar = stage.querySelector("#kb2-bar-up");
      const downBar = stage.querySelector("#kb2-bar-down");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (remEl) remEl.textContent = String(Math.max(0, STEPS.length - idx));
      const upCount = Math.min(idx, 3);
      const downCount = Math.max(0, idx - 3);
      if (upBar) upBar.style.width = `${(upCount / STEPS.length) * 100}%`;
      if (downBar) downBar.style.width = `${(downCount / STEPS.length) * 100}%`;

      if (idx >= STEPS.length) {
        done = true;
        if (fb) fb.textContent = "ぷるるん！のぼりも くだりも バッチリだったね！";
        nextTimer = setTimeout(
          () => finish({ summary: "かまぼこの かたちみたいに のぼって おりて、138mの かまぼこ坂を クリアしたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = "いいね！その ちょうし！";
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (!done && promptEl) promptEl.textContent = STEPS[idx].text;
        }, 380);
      }
    } else {
      playTryAgain();
      if (fb) {
        fb.textContent =
          current.answer === "up"
            ? "いまは のぼり坂だよ！「⬆️ のぼる！」を押そう！"
            : "いまは くだり坂だよ！「⬇️ おりる！」を押そう！";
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
