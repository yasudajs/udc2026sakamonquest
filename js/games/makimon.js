import { playGood, playTap } from "../sound.js";

export function startMakimonGame({ stage, finish }) {
  const ITEMS = ["🍂", "🍁", "🪨", "🍃", "🍂", "🪨", "🍁", "🍃", "🍂", "🪨", "🍁", "🍃"];
  let remaining = ITEMS.length;
  let done = false;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のこり: <strong id="mk-rem">${remaining}</strong> こ</span>
        <span>勅使坂 おそうじ</span>
      </div>
      <div class="game-feedback" id="mk-fb">落ち葉や 小石を タップして 坂道を きれいに しよう！</div>
      <div class="sweep-grid">
        ${ITEMS.map(
          (icon, i) => `
            <button type="button" class="sweep-btn" data-sweep="${i}" aria-label="おちば ${i + 1}">
              ${icon}
            </button>`
        ).join("")}
      </div>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("[data-sweep]");
    if (!btn || btn.disabled || done) return;
    btn.disabled = true;
    btn.classList.add("sweep-btn--done");
    btn.textContent = "✨";
    remaining -= 1;
    playTap();

    const remEl = stage.querySelector("#mk-rem");
    const fb = stage.querySelector("#mk-fb");
    if (remEl) remEl.textContent = String(remaining);

    if (remaining <= 0) {
      done = true;
      playGood();
      if (fb) fb.textContent = "ぴかぴかに なったよ！おつかいも 安心だね！";
      setTimeout(() => finish({ summary: "勅使坂を ぴかぴかに おそうじしたよ！" }), 650);
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => stage.removeEventListener("click", onStageClick);
}
