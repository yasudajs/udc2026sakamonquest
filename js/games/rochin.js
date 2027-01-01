import { playGood, playTap, playTryAgain } from "../sound.js";

const WORDS = [
  { chars: ["お", "き", "く"], hint: "ロチが 書いた 小説「◯◯◯さん」" },
  { chars: ["ふ", "ら", "ん", "す"], hint: "ロチが やってきた 国" },
  { chars: ["な", "が", "さ", "き"], hint: "ロチが だいすきに なった 坂の まち" },
];

const TOTAL_DIST = 120;

export function startRochinGame({ stage, finish }) {
  let wordIdx = 0;
  let pos = 0;
  let shuffledChars = [];
  let done = false;
  let nextTimer = null;

  function setupWord() {
    const w = WORDS[wordIdx];
    pos = 0;
    shuffledChars = w.chars
      .map((ch, i) => ({ ch, id: i, used: false }))
      .sort(() => Math.random() - 0.5);
    renderWord();
  }

  function renderWord() {
    const w = WORDS[wordIdx];
    const dist = wordIdx * 40;
    const slots = w.chars
      .map((ch, i) =>
        i < pos
          ? `<span style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;background:#dcfce7;border:2px solid #16a34a;font-size:1.3rem;font-weight:800;">${ch}</span>`
          : `<span style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;background:#fff1f2;border:2px dashed #fb7185;font-size:1.3rem;font-weight:800;color:#be123c;">＿</span>`
      )
      .join("");

    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>すすんだ きょり: <strong id="rc-dist">${dist} / ${TOTAL_DIST}m</strong></span>
          <span>もんだい <strong>${wordIdx + 1} / ${WORDS.length}</strong></span>
        </div>
        <div class="progress-track">
          <div id="rc-bar" class="progress-fill" style="width:${(wordIdx / WORDS.length) * 100}%;background:#e11d48;"></div>
        </div>
        <div class="speech-box" style="text-align:center;">
          <div style="font-size:0.9rem;color:#4b5563;margin-bottom:8px;">💡 ヒント: ${w.hint}</div>
          <div id="rc-slots" style="display:flex;justify-content:center;gap:8px;">${slots}</div>
        </div>
        <div class="game-feedback" id="rc-fb">1もじ目から じゅんばんに タップしてね！</div>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          ${shuffledChars
            .map(
              (item, idx) => `
              <button type="button" class="btn ${item.used ? "btn--green" : "btn--primary"} btn--lg"
                data-idx="${idx}" ${item.used ? "disabled" : ""} style="min-width:60px;min-height:60px;font-size:1.35rem;">
                ${item.ch}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  setupWord();

  function onStageClick(e) {
    const btn = e.target.closest("[data-idx]");
    if (!btn || btn.disabled || done || nextTimer) return;
    const item = shuffledChars[Number(btn.dataset.idx)];
    const w = WORDS[wordIdx];
    const fb = stage.querySelector("#rc-fb");

    if (item.ch === w.chars[pos]) {
      item.used = true;
      pos += 1;

      if (pos >= w.chars.length) {
        playGood();
        wordIdx += 1;
        if (wordIdx >= WORDS.length) {
          done = true;
          renderWordSlotsDone();
          const distEl = stage.querySelector("#rc-dist");
          const bar = stage.querySelector("#rc-bar");
          if (distEl) distEl.textContent = `${TOTAL_DIST} / ${TOTAL_DIST}m`;
          if (bar) bar.style.width = "100%";
          if (fb) fb.textContent = "メルシー！3つの ことばが ぜんぶ できたよ！";
          nextTimer = setTimeout(
            () => finish({ summary: "十人町の坂（ロチの坂）で 3つの ことばを 羽ペンで つくりあげたよ！" }),
            700
          );
        } else {
          renderWordSlotsDone();
          if (fb) fb.textContent = `できた！「${w.chars.join("")}」だね！つぎへ いこう！`;
          nextTimer = setTimeout(() => {
            nextTimer = null;
            if (!done) setupWord();
          }, 650);
        }
      } else {
        playTap();
        renderWord();
      }
    } else {
      playTryAgain();
      if (fb) fb.textContent = "ちがう もじだよ！ヒントを よく 見てね！";
    }
  }

  function renderWordSlotsDone() {
    const w = WORDS[Math.min(wordIdx - 1, WORDS.length - 1)];
    const slotsEl = stage.querySelector("#rc-slots");
    if (slotsEl && w) {
      slotsEl.innerHTML = w.chars
        .map(
          (ch) =>
            `<span style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;background:#dcfce7;border:2px solid #16a34a;font-size:1.3rem;font-weight:800;">${ch}</span>`
        )
        .join("");
    }
    stage.querySelectorAll("[data-idx]").forEach((b) => {
      b.classList.remove("btn--primary");
      b.classList.add("btn--green");
      b.disabled = true;
    });
  }

  stage.addEventListener("click", onStageClick);
  return () => {
    done = true;
    if (nextTimer) clearTimeout(nextTimer);
    stage.removeEventListener("click", onStageClick);
  };
}
