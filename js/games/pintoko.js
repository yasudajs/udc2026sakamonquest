import { playGood, playTap } from "../sound.js";

export function startPintokoGame({ stage, finish }) {
  const TARGET = 25;
  let count = 0;
  let done = false;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="pt-dist">0 / 652m</strong></span>
        <span>あと <strong id="pt-rem">${TARGET}</strong> かい</span>
      </div>
      <div class="progress-track">
        <div id="pt-bar" class="progress-fill" style="width:0%;background:#e11d48;"></div>
      </div>
      <div class="game-feedback" id="pt-fb">「ぴんとこ！どっこいしょ！」ボタンを タップして のぼろう！</div>
      <button type="button" id="pt-climb-btn" class="btn btn--primary btn--xl" style="min-height:84px;font-size:1.3rem;">
        ⛰️ ぴんとこ！どっこいしょ！
      </button>
    </div>
  `;

  function onStageClick(e) {
    const btn = e.target.closest("#pt-climb-btn");
    if (!btn || done) return;
    count += 1;
    playTap();

    const meters = Math.min(652, Math.round((count / TARGET) * 652));
    const rem = Math.max(0, TARGET - count);
    const distEl = stage.querySelector("#pt-dist");
    const remEl = stage.querySelector("#pt-rem");
    const bar = stage.querySelector("#pt-bar");
    const fb = stage.querySelector("#pt-fb");

    if (distEl) distEl.textContent = `${meters} / 652m`;
    if (remEl) remEl.textContent = String(rem);
    if (bar) bar.style.width = `${Math.min(100, (count / TARGET) * 100)}%`;
    if (fb) fb.textContent = count % 2 === 1 ? "「ぴんとこ！！」" : "「どっこいしょ！！」";

    if (count >= TARGET) {
      done = true;
      playGood();
      if (fb) fb.textContent = "652メートル のぼりきったー！！";
      setTimeout(() => finish({ summary: "652mの ピントコ坂を 元気に のぼりきったよ！" }), 700);
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => stage.removeEventListener("click", onStageClick);
}
