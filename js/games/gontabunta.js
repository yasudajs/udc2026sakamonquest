import { renderMonsterSvg } from "../monsters.js";
import { playGood } from "../sound.js";

const SCENES = [
  {
    gonta: "「さきに ぶつかったのは ぶんただよ！」",
    bunta: "「ちがうよ！ごんたが 走ってきたんだ！」",
    prompt: "ばめん 1：まずは どう声を かける？",
    choices: [
      { label: "「ふたりとも、いったん 落ち着いて おはなし きかせて」", reaction: "「う、うん…」「わかったよ…」2ひきが すこし こっちを 向いた！" },
      { label: "「どっちが わるいか きめよう！」", reaction: "「えー！でも ぼくの 話も きいてよ」2ひきが ちらっと 顔を見合わせた。" },
    ],
  },
  {
    gonta: "「ほんとは ね、いっしょに 坂を のぼりたかったんだ…」",
    bunta: "「ぼくも さきに 行かれて さみしかっただけ なんだ…」",
    prompt: "ばめん 2：ほんとうの 気もちが わかったね！なんて 言う？",
    choices: [
      { label: "「ふたりとも いっしょに いたかったんだね。素直で えらいよ」", reaction: "「てれるなあ…」「へへ…」2ひきが ちょこっと 近づいた！" },
      { label: "「じゃあ ごめんね の じゅんばんこを しよう」", reaction: "「ごめんね…」「ぼくも ごめんね！」2ひきが 前を 向いた！" },
    ],
  },
  {
    gonta: "「これから どうしようか？」",
    bunta: "「また けんかに なったら どうしよう…」",
    prompt: "ばめん 3：これからの 約束を しよう！",
    choices: [
      { label: "「これからは いっしょに『せーの』で のぼろう！」", reaction: "「せーの！」「うん、いいアイデア！」" },
      { label: "「ちからを あわせて 坂の 案内役に なろう！」", reaction: "「それ いいね！」「ふたりで がんばろう！」" },
    ],
  },
];

export function startGontabuntaGame({ stage, finish }) {
  let step = 0;
  let locked = false;

  function render() {
    const sc = SCENES[step];
    const variant = step >= 2 ? "default" : "angry";
    stage.innerHTML = `
      <div class="game-box">
        <div class="game-status">
          <span>ばめん ${step + 1} / ${SCENES.length}</span>
          <span>なかよし度 ${"💛".repeat(step + 1)}${"🤍".repeat(SCENES.length - step - 1)}</span>
        </div>
        <div class="pair-stage">
          <div style="width:140px;height:120px;margin:0 auto;">
            ${renderMonsterSvg("gontabunta", variant)}
          </div>
          <div style="font-size:0.9rem;font-weight:700;color:#be123c;margin-top:4px;">ごんた：${sc.gonta}</div>
          <div style="font-size:0.9rem;font-weight:700;color:#1d4ed8;margin-top:4px;">ぶんた：${sc.bunta}</div>
        </div>
        <div class="game-feedback" id="gb-fb">${sc.prompt}</div>
        <div class="choice-list">
          ${sc.choices
            .map(
              (c, i) => `
              <button type="button" class="choice-btn" data-choice="${i}">
                ${c.label}
              </button>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function onStageClick(e) {
    const btn = e.target.closest("[data-choice]");
    if (!btn || locked) return;
    locked = true;
    const idx = parseInt(btn.dataset.choice, 10);
    const chosen = SCENES[step].choices[idx];
    playGood();

    const fb = stage.querySelector("#gb-fb");
    if (fb) fb.textContent = chosen.reaction;

    setTimeout(() => {
      locked = false;
      step += 1;
      if (step >= SCENES.length) {
        finish({ summary: "ごんたと ぶんたは すっかり なかなおり したよ！" });
      } else {
        render();
      }
    }, 1050);
  }

  stage.addEventListener("click", onStageClick);
  render();

  return () => {
    stage.removeEventListener("click", onStageClick);
  };
}
