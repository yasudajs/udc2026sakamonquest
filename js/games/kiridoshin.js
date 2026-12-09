import { playGood, playTap } from "../sound.js";

const TOTAL_ROCKS = 3;
const ROCK_HP = 5;
const TOTAL_DIST = 408;

export function startKiridoshinGame({ stage, finish }) {
  let rocksBroken = 0;
  let hp = ROCK_HP;
  let done = false;
  let nextTimer = null;

  function renderRock() {
    const rockEl = stage.querySelector("#kd-rock");
    const hpEl = stage.querySelector("#kd-hp");
    if (rockEl) {
      rockEl.textContent = hp <= 0 ? "💥" : hp <= 2 ? "🪨⚡" : "🪨";
    }
    if (hpEl) {
      hpEl.textContent = "●".repeat(hp) + "○".repeat(ROCK_HP - hp);
    }
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>ひらいた 道: <strong id="kd-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>岩 <strong id="kd-rocks">0 / ${TOTAL_ROCKS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="kd-bar" class="progress-fill" style="width:0%;background:#b45309;"></div>
      </div>
      <div style="background:#fffbeb;border:2px solid #fcd34d;border-radius:16px;padding:14px;text-align:center;">
        <div id="kd-rock" style="font-size:3rem;line-height:1.2;">🪨</div>
        <div id="kd-hp" style="margin-top:6px;font-size:1.1rem;letter-spacing:4px;color:#b45309;"></div>
      </div>
      <div class="game-feedback" id="kd-fb">「⛏️ コンコン！」を タップして 岩を くだこう！</div>
      <button type="button" id="kd-dig-btn" class="btn btn--primary btn--xl" style="min-height:80px;font-size:1.25rem;">
        ⛏️ コンコン！
      </button>
    </div>
  `;

  renderRock();

  function onStageClick(e) {
    if (!e.target.closest("#kd-dig-btn") || done || nextTimer) return;
    hp -= 1;
    renderRock();
    const fb = stage.querySelector("#kd-fb");

    if (hp <= 0) {
      playGood();
      rocksBroken += 1;
      const dist = rocksBroken * 136;
      const distEl = stage.querySelector("#kd-dist");
      const rocksEl = stage.querySelector("#kd-rocks");
      const bar = stage.querySelector("#kd-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (rocksEl) rocksEl.textContent = `${rocksBroken} / ${TOTAL_ROCKS}`;
      if (bar) bar.style.width = `${(rocksBroken / TOTAL_ROCKS) * 100}%`;

      if (rocksBroken >= TOTAL_ROCKS) {
        done = true;
        if (fb) fb.textContent = "ドカーン！りっぱな 切通しの 道が かんせいしたぞ！";
        nextTimer = setTimeout(
          () => finish({ summary: "3つの 大きな 岩を きりひらいて 408mの 切通しの坂を 完成させたよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `パッカーン！（${rocksBroken}/${TOTAL_ROCKS}）つぎの 岩も くだこう！`;
        nextTimer = setTimeout(() => {
          nextTimer = null;
          if (done) return;
          hp = ROCK_HP;
          renderRock();
        }, 450);
      }
    } else {
      playTap();
      if (fb) fb.textContent = `コンコン！あと ${hp}かい！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
