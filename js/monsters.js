export const MONSTERS = {
  hoshimin: {
    id: "hoshimin",
    slopeId: "NS118",
    name: "ほしみん",
    fullNameHtml: '<ruby>西坂<rt>にしざか</rt></ruby>の<ruby>番人<rt>ばんにん</rt></ruby> ほしみん',
    themeBg: "#eef2ff",
    themeColor: "#4f46e5",
    intro: "「ここは 静かで 大切な 坂道。いっしょに やさしい あかりを ともそう。」",
    clearText: "「ありがとう。あたたかい あかりが ともったね。これからも よろしくね。」",
    desc: "星のかざりを つけた、静かで やさしい 番人さかもん。",
  },
  idoido: {
    id: "idoido",
    slopeId: "NS202",
    name: "いどいど",
    fullNameHtml: 'いどいど',
    themeBg: "#ecfeff",
    themeColor: "#0891b2",
    intro: "「ざぶーん！おいらは 井戸の 番人 いどいど。代官坂の なぞなぞに こたえられるかな？」",
    clearText: "「すごいぞ！代官坂の ひみつを よく しってくれたね！ともだちだ！」",
    desc: "井戸の つるべ桶を ぼうしのように かぶった さかもん。",
  },
  marumaru: {
    id: "marumaru",
    slopeId: "NS201",
    name: "まるまる",
    fullNameHtml: 'まるまる',
    themeBg: "#fefce8",
    themeColor: "#ca8a04",
    intro: "「ころころ〜！ぼくは まるまる。まんまるな マンホールの ふたの 下に かくれちゃうよ！」",
    clearText: "「みつかっちゃった！きみ、めが いいね！いっしょに 坂を ぼうけんしよう！」",
    desc: "マンホールの ふたみたいな まるい 体の さかもん。",
  },
  ryuryu: {
    id: "ryuryu",
    slopeId: "NS109",
    name: "りゅうりゅう",
    fullNameHtml: 'りゅうりゅう',
    themeBg: "#fef2f2",
    themeColor: "#dc2626",
    intro: "「おれは りゅうりゅう！木刀を もった しょうぶ好きさ。タイミングしょうぶで いざ たいけつ！」",
    clearText: "「いい しょうぶだった！きみは りっぱな こうてきしゅ だぜ！」",
    winText: "「うおっ、はやい！！きみの かちだ！さいこうの こうてきしゅ に なろう！」",
    desc: "小さな 木の 刀を もった、まけずぎらいな さかもん。",
  },
  gontabunta: {
    id: "gontabunta",
    slopeId: "NS108",
    name: "ごんたとぶんた",
    fullNameHtml: 'けんかっ<ruby>子<rt>こ</rt></ruby> ごんたとぶんた',
    themeBg: "#fff7ed",
    themeColor: "#ea580c",
    intro: "「ぷんぷん！」「むすっ！」あかい ごんたと あおい ぶんたが せなかあわせで けんか中みたい…",
    clearText: "「ごめんね！」「こちらこそ！」2ひきは にっこり なかなおりしたよ！",
    desc: "あかい ごんたと あおい ぶんた、2ひき1くみの さかもん。",
  },
};

export function renderMonsterSvg(monsterId, variant = "default") {
  const isSil = variant === "silhouette";
  const isHappy = variant === "happy";
  const fillBody = (hex) => (isSil ? "#374151" : hex);
  const stroke = isSil ? "#1f2937" : "#334155";
  const eyeFill = isSil ? "#374151" : "#1e293b";

  switch (monsterId) {
    case "hoshimin":
      return `
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="88" r="46" fill="${fillBody("#a5b4fc")}" stroke="${stroke}" stroke-width="4"/>
          <polygon points="80,16 88,36 109,36 92,48 98,68 80,56 62,68 68,48 51,36 72,36"
            fill="${fillBody("#fde047")}" stroke="${stroke}" stroke-width="3"/>
          ${isSil ? "" : `
            <circle cx="63" cy="84" r="5" fill="${eyeFill}"/>
            <circle cx="97" cy="84" r="5" fill="${eyeFill}"/>
            <path d="${isHappy ? "M66 99 Q80 111 94 99" : "M69 100 Q80 106 91 100"}" fill="none" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
            <circle cx="53" cy="94" r="6" fill="#f9a8d4" opacity="0.65"/>
            <circle cx="107" cy="94" r="6" fill="#f9a8d4" opacity="0.65"/>
          `}
        </svg>`;

    case "idoido":
      return `
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="94" r="44" fill="${fillBody("#67e8f9")}" stroke="${stroke}" stroke-width="4"/>
          <path d="M46 62 L54 32 L106 32 L114 62 Z" fill="${fillBody("#b45309")}" stroke="${stroke}" stroke-width="4"/>
          <rect x="44" y="56" width="72" height="10" rx="4" fill="${fillBody("#78350f")}" stroke="${stroke}" stroke-width="3"/>
          ${isSil ? "" : `
            <circle cx="64" cy="92" r="5" fill="${eyeFill}"/>
            <circle cx="96" cy="92" r="5" fill="${eyeFill}"/>
            <path d="${isHappy ? "M64 106 Q80 120 96 106" : "M68 108 Q80 114 92 108"}" fill="none" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
            <circle cx="48" cy="112" r="6" fill="#cffafe"/>
          `}
        </svg>`;

    case "marumaru":
      return `
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="84" r="52" fill="${fillBody("#fde047")}" stroke="${stroke}" stroke-width="4"/>
          <circle cx="80" cy="84" r="40" fill="none" stroke="${isSil ? "#4b5563" : "#ca8a04"}" stroke-width="3" stroke-dasharray="8 6"/>
          ${isSil ? "" : `
            <circle cx="64" cy="78" r="6" fill="${eyeFill}"/>
            <circle cx="96" cy="78" r="6" fill="${eyeFill}"/>
            <circle cx="66" cy="76" r="2" fill="#fff"/>
            <circle cx="98" cy="76" r="2" fill="#fff"/>
            <path d="${isHappy ? "M64 96 Q80 112 96 96" : "M68 98 Q80 106 92 98"}" fill="none" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
          `}
        </svg>`;

    case "ryuryu":
      return `
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="76" cy="88" r="44" fill="${fillBody("#fca5a5")}" stroke="${stroke}" stroke-width="4"/>
          <path d="M44 58 L54 32 L72 50 Z" fill="${fillBody("#ef4444")}" stroke="${stroke}" stroke-width="3"/>
          <path d="M108 58 L98 32 L80 50 Z" fill="${fillBody("#ef4444")}" stroke="${stroke}" stroke-width="3"/>
          <rect x="114" y="42" width="10" height="68" rx="4" transform="rotate(20 119 76)" fill="${fillBody("#d97706")}" stroke="${stroke}" stroke-width="3"/>
          ${isSil ? "" : `
            <path d="M56 76 L69 82" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
            <path d="M96 76 L83 82" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
            <circle cx="62" cy="86" r="5" fill="${eyeFill}"/>
            <circle cx="90" cy="86" r="5" fill="${eyeFill}"/>
            <path d="${isHappy ? "M62 104 Q76 116 90 104" : "M66 106 Q76 102 86 106"}" fill="none" stroke="${eyeFill}" stroke-width="4" stroke-linecap="round"/>
          `}
        </svg>`;

    case "gontabunta": {
      const gap = variant === "angry" ? 8 : isHappy ? 0 : 4;
      const x1 = 50 - gap;
      const x2 = 110 + gap;
      return `
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="${x1}" cy="92" r="34" fill="${fillBody("#fb7185")}" stroke="${stroke}" stroke-width="4"/>
          <circle cx="${x2}" cy="92" r="34" fill="${fillBody("#60a5fa")}" stroke="${stroke}" stroke-width="4"/>
          ${isSil ? "" : isHappy ? `
            <circle cx="${x1 - 8}" cy="88" r="4" fill="${eyeFill}"/>
            <circle cx="${x1 + 8}" cy="88" r="4" fill="${eyeFill}"/>
            <path d="M${x1 - 8} 100 Q${x1} 109 ${x1 + 8} 100" fill="none" stroke="${eyeFill}" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="${x2 - 8}" cy="88" r="4" fill="${eyeFill}"/>
            <circle cx="${x2 + 8}" cy="88" r="4" fill="${eyeFill}"/>
            <path d="M${x2 - 8} 100 Q${x2} 109 ${x2 + 8} 100" fill="none" stroke="${eyeFill}" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M74 48 C74 41 80 41 80 47 C80 41 86 41 86 48 C86 55 80 59 80 59 C80 59 74 55 74 48 Z" fill="#f43f5e"/>
          ` : `
            <circle cx="${x1 - 12}" cy="88" r="4" fill="${eyeFill}"/>
            <path d="M${x1 - 16} 79 L${x1 - 5} 83" stroke="${eyeFill}" stroke-width="3" stroke-linecap="round"/>
            <path d="M${x1 - 14} 102 L${x1 - 4} 100" stroke="${eyeFill}" stroke-width="3" stroke-linecap="round"/>
            <circle cx="${x2 + 12}" cy="88" r="4" fill="${eyeFill}"/>
            <path d="M${x2 + 16} 79 L${x2 + 5} 83" stroke="${eyeFill}" stroke-width="3" stroke-linecap="round"/>
            <path d="M${x2 + 14} 102 L${x2 + 4} 100" stroke="${eyeFill}" stroke-width="3" stroke-linecap="round"/>
          `}
        </svg>`;
    }

    default:
      return "";
  }
}
