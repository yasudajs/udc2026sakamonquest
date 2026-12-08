import { playGood, playTap, playTryAgain } from "../sound.js";

const ORDERS = [
  { customer: "旅人さん", need: ["🍵", "🍡"], label: "「あつい お茶（🍵）と おだんご（🍡）を ください！」" },
  { customer: "まちの人", need: ["🍵", "🍰"], label: "「お茶（🍵）と 長崎カステラ（🍰）を おねがい！」" },
  { customer: "お侍さん", need: ["🍵", "🍘"], label: "「お茶（🍵）と おせんべい（🍘）を たのむぞ！」" },
];

const MENU = [
  { icon: "🍵", name: "お茶" },
  { icon: "🍡", name: "おだんご" },
  { icon: "🍰", name: "カステラ" },
  { icon: "🍘", name: "おせんべい" },
];

export function startChachamaruGame({ stage, finish }) {
  let idx = 0;
  let picked = [];
  let locked = false;

  function render() {
    const ord = ORDERS[idx];
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>おきゃくさん ${idx + 1} / ${ORDERS.length}</span>
          <span>山崎屋のお茶屋</span>
        </div>
        <div class="speech-box" style="margin:0;">
          <strong>${ord.customer}</strong>：${ord.label}
        </div>
        <div class="game-feedback" id="cc-fb">おぼん：${picked.length ? picked.join(" ＋ ") : "まだ 空だよ"}</div>
        <div class="menu-grid">
          ${MENU.map(
            (m) => `
              <button type="button" class="choice-btn" style="text-align:center;" data-menu="${m.icon}">
                <div style="font-size:1.7rem;">${m.icon}</div>
                <div>${m.name}</div>
              </button>`
          ).join("")}
        </div>
      </div>
    `;
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-menu]");
    if (!btn || locked) return;
    const item = btn.dataset.menu;
    const ord = ORDERS[idx];
    const fb = stage.querySelector("#cc-fb");

    if (!ord.need.includes(item) || picked.includes(item)) {
      playTryAgain();
      if (fb) fb.textContent = "おっと、ちゅうもんと ちがうみたい！もういちど よく見てね。";
      return;
    }

    picked.push(item);
    playTap();
    if (fb) fb.textContent = `おぼん：${picked.join(" ＋ ")}`;

    if (picked.length === ord.need.length) {
      locked = true;
      playGood();
      if (fb) fb.textContent = "「ありがとう！おいしい！」おまたせしました！";
      setTimeout(() => {
        locked = false;
        picked = [];
        idx += 1;
        if (idx >= ORDERS.length) {
          finish({ summary: "3にんの おきゃくさんを おもてなし したよ！" });
        } else {
          render();
        }
      }, 800);
    }
  }

  stage.addEventListener("click", onStageClick);
  render();
  return () => stage.removeEventListener("click", onStageClick);
}
