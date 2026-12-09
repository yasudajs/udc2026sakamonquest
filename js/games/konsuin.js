import { playGood, playTap, playTryAgain } from "../sound.js";

const TOTAL_LETTERS = 5;
const TOTAL_DIST = 94;
const SEALS = [
  { key: "red", label: "🔴 あかスタンプ" },
  { key: "blue", label: "🔵 あおスタンプ" },
  { key: "yellow", label: "🟡 きいろスタンプ" },
];

export function startKonsuinGame({ stage, finish }) {
  let count = 0;
  let need = SEALS[Math.floor(Math.random() * SEALS.length)];
  let done = false;
  let finishTimer = null;

  function renderLetter() {
    const dist = count === 0 ? 0 : count >= TOTAL_LETTERS ? TOTAL_DIST : Math.round((count / TOTAL_LETTERS) * TOTAL_DIST);
    const distEl = stage.querySelector("#kn-dist");
    const countEl = stage.querySelector("#kn-count");
    const bar = stage.querySelector("#kn-bar");
    const reqEl = stage.querySelector("#kn-req");
    if (distEl) distEl.textContent = `${dist} / ${TOTAL_DIST}m`;
    if (countEl) countEl.textContent = `${count} / ${TOTAL_LETTERS}`;
    if (bar) bar.style.width = `${(count / TOTAL_LETTERS) * 100}%`;
    if (reqEl) reqEl.textContent = `✉️ この おてがみには「${need.label}」を おしてね！`;
  }

  stage.innerHTML = `
    <div class="game-box">
      <div class="game-status">
        <span>すすんだ きょり: <strong id="kn-dist">0 / ${TOTAL_DIST}m</strong></span>
        <span>おてがみ <strong id="kn-count">0 / ${TOTAL_LETTERS}</strong></span>
      </div>
      <div class="progress-track">
        <div id="kn-bar" class="progress-fill" style="width:0%;background:#0891b2;"></div>
      </div>
      <div class="speech-box" id="kn-req" style="text-align:center;font-size:1.08rem;font-weight:700;"></div>
      <div class="game-feedback" id="kn-fb">おてがみに あう スタンプを タップしよう！</div>
      <div class="stack-actions">
        ${SEALS.map(
          (s) => `
          <button type="button" class="btn btn--primary btn--lg" data-seal="${s.key}" style="min-height:58px;">
            ${s.label}
          </button>`
        ).join("")}
      </div>
    </div>
  `;

  renderLetter();

  function onStageClick(e) {
    const btn = e.target.closest("[data-seal]");
    if (!btn || done) return;
    playTap();
    const chosen = btn.dataset.seal;
    const fb = stage.querySelector("#kn-fb");

    if (chosen === need.key) {
      playGood();
      count += 1;
      if (count >= TOTAL_LETTERS) {
        done = true;
        renderLetter();
        if (fb) fb.textContent = "スパシーバ！ぜんぶの おてがみに スタンプが おせたよ！";
        finishTimer = setTimeout(
          () => finish({ summary: "コンスイ坂の 領事館で 5つの おてがみに きれいに スタンプを おしたよ！" }),
          700
        );
      } else {
        const others = SEALS.filter((s) => s.key !== need.key);
        need = others[Math.floor(Math.random() * others.length)];
        renderLetter();
        if (fb) fb.textContent = `ポンッ！きれいにおせたよ！（${count}/${TOTAL_LETTERS}）`;
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = `ちがう いろだよ！「${need.label}」を えらんでね！`;
    }
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (finishTimer) clearTimeout(finishTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
