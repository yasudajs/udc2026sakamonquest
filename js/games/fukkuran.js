import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_JUMPS = 3;
const JUMP_DIST = 77;
const TOTAL_DIST = TOTAL_JUMPS * JUMP_DIST;

export function startFukkuranGame({ stage, finish }) {
  let jumps = 0;
  let power = 0;
  let done = false;
  let finishTimer = null;

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>のぼった きょり: <strong id="fk-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>ジャンプ <strong id="fk-jumps">0 / ${TOTAL_JUMPS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="fk-bar" class="progress-fill" style="width:0%;background:#ca8a04;"></div>
      </div>
      <div style="font-size:0.85rem;color:#4b5563;text-align:center;">
        おなかの パワー: <strong id="fk-pwr-txt">0%</strong>
      </div>
      <div class="progress-track" style="height:18px;">
        <div id="fk-pwr-bar" class="progress-fill" style="width:0%;background:#eab308;"></div>
      </div>
      <div class="game-feedback" id="fk-fb">「💨 力を ためる！」を 5かい タップして 100%に しよう！</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        <button type="button" class="btn btn--primary btn--xl" data-act-fk="charge" style="min-height:78px;font-size:1.1rem;">
          💨 力を ためる！
        </button>
        <button type="button" id="fk-jump-btn" class="btn btn--ghost btn--xl" data-act-fk="jump" style="min-height:78px;font-size:1.1rem;">
          🚀 ふんばりジャンプ！
        </button>
      </div>
    </div>
  `;

  function updatePowerUi() {
    const pwrTxt = stage.querySelector("#fk-pwr-txt");
    const pwrBar = stage.querySelector("#fk-pwr-bar");
    const jumpBtn = stage.querySelector("#fk-jump-btn");
    if (pwrTxt) pwrTxt.textContent = `${power}%`;
    if (pwrBar) {
      pwrBar.style.width = `${power}%`;
      pwrBar.style.background = power >= 100 ? "#16a34a" : "#eab308";
    }
    if (jumpBtn) {
      jumpBtn.className = `btn ${power >= 100 ? "btn--green" : "btn--ghost"} btn--xl`;
    }
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-act-fk]");
    if (!btn || done) return;
    const act = btn.dataset.actFk;
    const fb = stage.querySelector("#fk-fb");

    if (act === "charge") {
      if (power >= 100) {
        playTap();
        if (fb) fb.textContent = "パワー100%！いま「🚀 ふんばりジャンプ！」を 押そう！";
        return;
      }
      playTap();
      power = Math.min(100, power + 20);
      updatePowerUi();
      if (power >= 100) {
        playGood();
        if (fb) fb.textContent = "まんたん！🚀 ふんばりジャンプ！で かけあがろう！";
      } else {
        if (fb) fb.textContent = `ぐーっと ためてるよ！（${power}%）`;
      }
    } else if (act === "jump") {
      if (power < 100) {
        playTryAgain();
        if (fb) fb.textContent = "まだ パワーが たりないよ！100%まで ためてね！";
        return;
      }
      playGood();
      jumps += 1;
      power = 0;
      updatePowerUi();

      const dist = jumps * JUMP_DIST;
      const distEl = stage.querySelector("#fk-dist");
      const jumpsEl = stage.querySelector("#fk-jumps");
      const bar = stage.querySelector("#fk-bar");
      if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
      if (jumpsEl) jumpsEl.textContent = `${jumps} / ${TOTAL_JUMPS}`;
      if (bar) bar.style.width = `${(jumps / TOTAL_JUMPS) * 100}%`;

      if (jumps >= TOTAL_JUMPS) {
        done = true;
        if (fb) fb.textContent = "やったー！風頭山の てっぺんまで のぼりきったぞ！";
        finishTimer = setTimeout(
          () => finish({ summary: "おなかに 力を いれて、231mの ヘイフリ坂を 風頭山まで のぼりきったよ！" }),
          700
        );
      } else {
        if (fb) fb.textContent = `ナイスジャンプ！（${jumps}/${TOTAL_JUMPS}）もういちど 力を ためよう！`;
      }
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
