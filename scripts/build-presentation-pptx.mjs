import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT_DIR, "docs");
const SHOTS_DIR = path.join(DOCS_DIR, "screenshots");
const OUT_PPTX = path.join(DOCS_DIR, "presentation.pptx");

async function loadPptxGenJS() {
  const customPath = process.env.PPTXGENJS_PATH;
  if (customPath) {
    const resolved = path.resolve(customPath);
    const mod = await import(pathToFileURL(resolved).href);
    return mod.default || mod;
  }
  const mod = await import("pptxgenjs");
  return mod.default || mod;
}

function readPngDimensions(pngPath) {
  const fd = fs.openSync(pngPath, "r");
  try {
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } finally {
    fs.closeSync(fd);
  }
}

const C = {
  bgCream: "FFFBF5",
  bgHero: "FFF7ED",
  bgWhite: "FFFFFF",
  bgWarm: "FFF3E0",
  bgGreen: "ECFDF5",
  bgBlue: "EFF6FF",
  orange: "F97316",
  orangeDark: "EA580C",
  orangeBadgeBg: "FFEDD5",
  orangeBadgeText: "C2410C",
  orangeBorder: "FED7AA",
  green: "16A34A",
  greenText: "15803D",
  greenBadgeBg: "DCFCE7",
  greenBorder: "BBF7D0",
  blue: "0284C7",
  blueText: "0369A1",
  blueBadgeBg: "E0F2FE",
  blueBorder: "BAE6FD",
  slate: "1E293B",
  muted: "475569",
  lightMuted: "64748B",
  border: "E2E8F0",
  pillBg: "F1F5F9",
  phoneBg: "0F172A",
  phoneBorder: "334155",
};

const FONT = "BIZ UDPGothic";
const TOTAL_SLIDES = 12;

function addTopBar(slide, pptx) {
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 8.0,
    h: 0.08,
    fill: { color: C.orange },
    line: { type: "none" },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 8.0,
    y: 0,
    w: 5.333,
    h: 0.08,
    fill: { color: C.green },
    line: { type: "none" },
  });
}

function addHeader(slide, pptx, kicker, title, subtitle) {
  addTopBar(slide, pptx);
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.55,
    y: 0.28,
    w: Math.max(2.2, kicker.length * 0.145 + 0.4),
    h: 0.3,
    rectRadius: 0.5,
    fill: { color: C.bgWarm },
    line: { color: C.orangeBorder, width: 1 },
  });
  slide.addText(kicker, {
    x: 0.55,
    y: 0.28,
    w: Math.max(2.2, kicker.length * 0.145 + 0.4),
    h: 0.3,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    color: C.orangeDark,
    align: "center",
    valign: "middle",
    margin: 0,
  });

  slide.addText(title, {
    x: 0.55,
    y: 0.62,
    w: 8.6,
    h: 0.45,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: C.slate,
    valign: "middle",
    margin: 0,
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 8.6,
      y: 0.68,
      w: 4.18,
      h: 0.36,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.muted,
      align: "right",
      valign: "bottom",
      margin: 0,
    });
  }

  slide.addShape(pptx.ShapeType.line, {
    x: 0.55,
    y: 1.15,
    w: 12.233,
    h: 0,
    line: { color: C.orangeBorder, width: 1.5 },
  });
}

function addFooter(slide, pptx, pageNum) {
  slide.addText("さかもんクエスト 〜長崎の坂の大冒険〜  |  UDC2026", {
    x: 0.55,
    y: 7.04,
    w: 7.5,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.lightMuted,
    valign: "middle",
    margin: 0,
  });

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 11.9,
    y: 7.05,
    w: 0.88,
    h: 0.28,
    rectRadius: 0.5,
    fill: { color: C.pillBg },
    line: { type: "none" },
  });
  slide.addText(`${pageNum} / ${TOTAL_SLIDES}`, {
    x: 11.9,
    y: 7.05,
    w: 0.88,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: C.muted,
    align: "center",
    valign: "middle",
    margin: 0,
  });
}

function addPhoneFrame(slide, pptx, imgPath, x, y, imgH, caption = "") {
  const imgW = imgH * (390 / 844);
  const pad = 0.08;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x - pad,
    y: y - pad,
    w: imgW + pad * 2,
    h: imgH + pad * 2,
    rectRadius: 0.14,
    fill: { color: C.phoneBg },
    line: { color: C.phoneBorder, width: 1.5 },
  });
  slide.addImage({
    path: imgPath,
    x,
    y,
    w: imgW,
    h: imgH,
  });
  if (caption) {
    slide.addText(caption, {
      x: x - 0.35,
      y: y + imgH + pad + 0.06,
      w: imgW + 0.7,
      h: 0.32,
      fontFace: FONT,
      fontSize: 10,
      bold: true,
      color: C.muted,
      align: "center",
      valign: "top",
      margin: 0,
    });
  }
}

function addCard(slide, pptx, opts) {
  const {
    x,
    y,
    w,
    h,
    bg = C.bgWhite,
    border = C.border,
    badge,
    badgeBg = C.orangeBadgeBg,
    badgeColor = C.orangeBadgeText,
    heading,
    body,
    bullets,
    bulletColor = C.orange,
    footerNote,
  } = opts;

  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: bg },
    line: { color: border, width: 1.25 },
  });

  let curY = y + 0.2;
  const innerX = x + 0.24;
  const innerW = w - 0.48;

  if (badge) {
    const bw = Math.min(innerW, Math.max(1.8, badge.length * 0.14 + 0.35));
    slide.addShape(pptx.ShapeType.roundRect, {
      x: innerX,
      y: curY,
      w: bw,
      h: 0.28,
      rectRadius: 0.5,
      fill: { color: badgeBg },
      line: { type: "none" },
    });
    slide.addText(badge, {
      x: innerX,
      y: curY,
      w: bw,
      h: 0.28,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: badgeColor,
      align: "center",
      valign: "middle",
      margin: 0,
    });
    curY += 0.38;
  }

  if (heading) {
    slide.addText(heading, {
      x: innerX,
      y: curY,
      w: innerW,
      h: 0.42,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.slate,
      valign: "top",
      margin: 0,
    });
    curY += heading.length > 22 ? 0.52 : 0.42;
  }

  if (body) {
    const bodyH = bullets ? 0.72 : h - (curY - y) - 0.2;
    slide.addText(body, {
      x: innerX,
      y: curY,
      w: innerW,
      h: bodyH,
      fontFace: FONT,
      fontSize: 12,
      color: C.muted,
      valign: "top",
      lineSpacingMultiple: 1.32,
      margin: 0,
    });
    curY += bodyH + 0.06;
  }

  if (bullets && bullets.length > 0) {
    const runs = [];
    bullets.forEach((b, idx) => {
      runs.push({
        text: "● ",
        options: { color: bulletColor, bold: true, fontSize: 10 },
      });
      if (b.lead) {
        runs.push({
          text: b.lead,
          options: { color: C.slate, bold: true, fontSize: 12 },
        });
      }
      runs.push({
        text: b.text + (idx < bullets.length - 1 ? "\n" : ""),
        options: { color: C.muted, fontSize: 12 },
      });
    });

    const availH = y + h - curY - (footerNote ? 0.68 : 0.16);
    slide.addText(runs, {
      x: innerX,
      y: curY,
      w: innerW,
      h: Math.max(0.8, availH),
      fontFace: FONT,
      valign: "top",
      lineSpacingMultiple: 1.35,
      margin: 0,
    });
  }

  if (footerNote) {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: innerX,
      y: y + h - 0.58,
      w: innerW,
      h: 0.42,
      rectRadius: 0.12,
      fill: { color: C.bgWhite },
      line: { color: border, width: 1 },
    });
    slide.addText(footerNote.text, {
      x: innerX + 0.12,
      y: y + h - 0.58,
      w: innerW - 0.24,
      h: 0.42,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: footerNote.color || C.orangeDark,
      valign: "middle",
      margin: 0,
    });
  }
}

async function main() {
  const PptxGenJS = await loadPptxGenJS();
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "さかもんクエスト制作チーム";
  pptx.subject = "アーバンデータチャレンジ 2026（UDC2026）応募発表資料";
  pptx.title = "さかもんクエスト 〜長崎の坂の大冒険〜";

  // =========================================================================
  // Slide 1: 表紙
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgHero };
    addTopBar(s, pptx);

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 0.72,
      w: 4.55,
      h: 0.36,
      rectRadius: 0.5,
      fill: { color: C.bgWarm },
      line: { color: C.orangeBorder, width: 1.2 },
    });
    s.addText("アーバンデータチャレンジ 2026（UDC2026）応募作品", {
      x: 0.65,
      y: 0.72,
      w: 4.55,
      h: 0.36,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.orangeDark,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    s.addText(
      [
        { text: "さかもんクエスト\n", options: { fontSize: 40, bold: true, color: C.slate } },
        { text: "〜長崎の坂の大冒険〜", options: { fontSize: 26, bold: true, color: C.orangeDark } },
      ],
      {
        x: 0.65,
        y: 1.32,
        w: 7.4,
        h: 1.55,
        fontFace: FONT,
        valign: "top",
        lineSpacingMultiple: 1.18,
        margin: 0,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 3.12,
      w: 5.55,
      h: 0.54,
      rectRadius: 0.14,
      fill: { color: C.bgWhite },
      line: { color: C.greenBorder, width: 1.5 },
    });
    s.addText("「歩いて、遊んで、知る。長崎の坂。」", {
      x: 0.65,
      y: 3.12,
      w: 5.55,
      h: 0.54,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: C.green,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    s.addText(
      "長崎の坂の上に住むかわいいモンスター「さかもん」と出会い、\nミニゲームで仲良くなりながら、地元の坂の歴史や名前の由来を\n楽しく学べる子ども向け位置情報対応 Web RPG（PWA）です。",
      {
        x: 0.65,
        y: 3.92,
        w: 7.4,
        h: 1.25,
        fontFace: FONT,
        fontSize: 14,
        color: C.muted,
        lineSpacingMultiple: 1.45,
        margin: 0,
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 5.38,
      w: 5.1,
      h: 0.42,
      rectRadius: 0.5,
      fill: { color: C.bgWhite },
      line: { color: C.orangeBorder, width: 1.2 },
    });
    s.addText("🌐 https://yasudajs.github.io/udc2026sakamonquest/", {
      x: 0.75,
      y: 5.38,
      w: 4.9,
      h: 0.42,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.orangeDark,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.9,
      y: 5.38,
      w: 2.95,
      h: 0.42,
      rectRadius: 0.5,
      fill: { color: C.pillBg },
      line: { color: C.border, width: 1 },
    });
    s.addText("Code for Nagasaki「長崎の坂」活用", {
      x: 5.9,
      y: 5.38,
      w: 2.95,
      h: 0.42,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: C.slate,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    addPhoneFrame(s, pptx, path.join(SHOTS_DIR, "01-title.png"), 9.45, 0.72, 5.78);
    addFooter(s, pptx, 1);
    s.addNotes("長崎の坂をテーマにした位置情報対応Web RPG「さかもんクエスト」の発表です。Code for Nagasakiのオープンデータを活用し、子どもたちが楽しく地元の坂の歴史を学べるアプリを制作しました。");
  }

  // =========================================================================
  // Slide 2: アプリを作る意義
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "01. アプリを作る意義",
      "長崎の「坂」の課題と、オープンデータが持つ可能性",
      "「しんどい坂」から「冒険したくなる坂」へ"
    );

    addCard(s, pptx, {
      x: 0.55,
      y: 1.4,
      w: 5.95,
      h: 5.4,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "地域・子どもたちの課題",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "日常の風景すぎて、魅力や歴史が伝わりにくい",
      bulletColor: C.orange,
      bullets: [
        {
          lead: "「きつい・大変」というネガティブな印象：",
          text: "長崎の街は坂と石段の連続。通学や移動の負担として捉えられがちです。",
        },
        {
          lead: "失われゆく坂の名前と物語：",
          text: "江戸・明治期から続く由来や別名があっても、地元の子どもたちほど知る機会が少ないのが現状です。",
        },
        {
          lead: "歴史資料は大人向けが中心：",
          text: "文字中心の解説や古地図は小学生にはハードルが高く、街歩きへの興味につながりにくい課題があります。",
        },
      ],
      footerNote: {
        text: "💡 地域の宝である「坂の物語」を、子ども目線で体験できる仕組みが必要",
        color: C.orangeDark,
      },
    });

    addCard(s, pptx, {
      x: 6.83,
      y: 1.4,
      w: 5.95,
      h: 5.4,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "オープンデータ × ゲーミフィケーションの意義",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "77本の坂データに「命」を吹き込む",
      bulletColor: C.green,
      bullets: [
        {
          lead: "Code for Nagasaki「長崎の坂」を活用：",
          text: "市内の全77坂・総延長約13.2kmのルート座標・勾配・歴史・名前の由来がオープンデータとして整備されています。",
        },
        {
          lead: "データからオリジナルキャラクターを創出：",
          text: "各坂の歴史や特徴をもとに、77体の「さかもん」と77種類のミニゲームを制作しました。",
        },
        {
          lead: "遊びを通じて地元への愛着を醸成：",
          text: "モンスターと仲良くなる体験が、坂の歴史を自分事として記憶するきっかけになります。",
        },
      ],
      footerNote: {
        text: "🌱 市民が作った地域データを、次世代の「シビックプライド」へつなぐ",
        color: C.greenText,
      },
    });

    addFooter(s, pptx, 2);
    s.addNotes("長崎の坂は日常的すぎて大変さばかりが意識されがちです。Code for Nagasakiが整備した77坂のオープンデータにゲーム性を掛け合わせ、子どもたちが地元の歴史に親しむきっかけを作りました。");
  }

  // =========================================================================
  // Slide 3: このアプリで実現したいこと
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "02. このアプリで実現したいこと",
      "子どもたちに届けたい「3つの体験」",
      "地元の坂の歴史を知り、親しむための設計"
    );

    addCard(s, pptx, {
      x: 0.55,
      y: 1.4,
      w: 3.9,
      h: 4.55,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "体験 ① 歴史に親しむ",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "坂の物語を「やさしい言葉」と「遊び」で知る",
      body: "ただ解説を読ませるのではなく、坂の由来にちなんだミニゲームで遊んだあとに「物語カード」を贈ります。",
      bulletColor: C.orange,
      bullets: [
        { text: "すべての漢字にふりがな（ルビ）を表示" },
        { text: "「やさしい文」と「原文」をワンタップ切替" },
        { text: "失敗してもペナルティなしで何度でも挑戦可能" },
      ],
    });

    addCard(s, pptx, {
      x: 4.716,
      y: 1.4,
      w: 3.9,
      h: 4.55,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "体験 ② 道として歩く",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "坂を「点」ではなく「線（ルート）」で冒険する",
      body: "Googleマイマップの線データ（LineString）を地図上にそのまま描画し、坂の入口から出口までを冒険の道として表現しました。",
      bulletColor: C.green,
      bullets: [
        { text: "クリアでオレンジ → 緑へ地図が変化" },
        { text: "勾配（角度）から3段階の難易度を表示" },
        { text: "坂の長さ（m）や別名も一目でわかる" },
      ],
    });

    addCard(s, pptx, {
      x: 8.883,
      y: 1.4,
      w: 3.9,
      h: 4.55,
      bg: C.bgBlue,
      border: C.blueBorder,
      badge: "体験 ③ 誰でも安全に",
      badgeBg: C.blueBadgeBg,
      badgeColor: C.blueText,
      heading: "現地でも教室でも遊べる「2つのモード」",
      body: "実際に街を歩くGPSモードに加え、遠方や坂道に出にくい日でも遊べる「おためしモード」を搭載しています。",
      bulletColor: C.blue,
      bullets: [
        { text: "GPSモード：坂から50m以内で自動出現" },
        { text: "おためしモード：RPG十字キー・タップで移動" },
        { text: "会員登録・課金・広告・位置情報の外部送信なし" },
      ],
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 6.14,
      w: 12.233,
      h: 0.68,
      rectRadius: 0.12,
      fill: { color: C.bgGreen },
      line: { color: C.orangeBorder, width: 1.5 },
    });
    s.addText(
      "🎯 目指す姿：「あ、ここ〇〇の坂だ！」「むかし△△があったんだよ」と、子どもたちが家族や友だちに地元の坂を誇らしげに話せるようになること。",
      {
        x: 0.75,
        y: 6.14,
        w: 11.833,
        h: 0.68,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.slate,
        valign: "middle",
        margin: 0,
      }
    );

    addFooter(s, pptx, 3);
    s.addNotes("本アプリで実現したいのは「歴史に親しむ」「道として歩く」「誰でも安全に遊べる」の3点です。子どもたちが自分の住む街の坂を誇らしく語れる未来を目指しています。");
  }

  // =========================================================================
  // Slide 4: アプリ概要（数字で見る）
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "03. アプリの説明",
      "数字で見る「さかもんクエスト」",
      "長崎の全77坂を完全収録したWeb RPG"
    );

    const kpis = [
      { x: 0.55, y: 1.45, val: "77", unit: "坂", label: "総延長 約13.2kmの坂ルートを完全収録" },
      { x: 4.55, y: 1.45, val: "77", unit: "体", label: "歴史・由来から生まれたオリジナルSVGさかもん" },
      { x: 0.55, y: 2.95, val: "77", unit: "種", label: "1〜3分で遊べる坂ごとの固有ミニゲーム" },
      { x: 4.55, y: 2.95, val: "0", unit: "円", label: "インストール・会員登録・サーバー通信すべて不要" },
    ];

    for (const k of kpis) {
      s.addShape(pptx.ShapeType.roundRect, {
        x: k.x,
        y: k.y,
        w: 3.78,
        h: 1.32,
        rectRadius: 0.1,
        fill: { color: C.bgWhite },
        line: { color: C.orangeBorder, width: 1.5 },
      });
      s.addText(
        [
          { text: k.val, options: { fontSize: 32, bold: true, color: C.orangeDark } },
          { text: ` ${k.unit}`, options: { fontSize: 16, bold: true, color: C.slate } },
        ],
        {
          x: k.x + 0.22,
          y: k.y + 0.14,
          w: 3.34,
          h: 0.55,
          fontFace: FONT,
          valign: "bottom",
          margin: 0,
        }
      );
      s.addText(k.label, {
        x: k.x + 0.22,
        y: k.y + 0.74,
        w: 3.34,
        h: 0.45,
        fontFace: FONT,
        fontSize: 11.5,
        bold: true,
        color: C.muted,
        valign: "top",
        margin: 0,
      });
    }

    addCard(s, pptx, {
      x: 0.55,
      y: 4.48,
      w: 7.78,
      h: 2.32,
      bg: C.bgWhite,
      border: C.border,
      heading: "スマホでそのまま遊べる PWA（Progressive Web App）",
      body: "ブラウザからURLを開くだけですぐに遊べ、スマートフォンのホーム画面に追加すればアプリのように起動できます。Web Audio API による効果音（ミュート切替可）も搭載しています。",
      footerNote: {
        text: "📱 モバイルファースト   📍 GPS 50m判定   🎮 おためし十字キー   📖 全77坂図鑑   🔊 効果音付き",
        color: C.slate,
      },
    });

    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "03-map.png"),
      9.45,
      1.42,
      5.05,
      "長崎駅周辺の地図画面（おためしモード）"
    );

    addFooter(s, pptx, 4);
    s.addNotes("長崎の77坂・総延長約13.2kmすべてに対応し、77体のさかもんと77種類のミニゲームを収録しました。PWA対応でURLを開くだけですぐに遊べます。");
  }

  // =========================================================================
  // Slide 5: 遊び方の流れ（4ステップ）
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "04. アプリの説明（ゲームフロー）",
      "遊び方の流れ：歩いて、遊んで、集める 4ステップ",
      "直感的なタップ操作だけで完結"
    );

    const steps = [
      {
        num: "1",
        title: "地図で坂を探す",
        desc: "地図上のオレンジ色の坂を目指して歩く（または十字キー）",
        img: "03-map.png",
      },
      {
        num: "2",
        title: "さかもんに出会う",
        desc: "坂に50m以内に近づくと、その坂のさかもんが登場！",
        img: "05-encounter.png",
      },
      {
        num: "3",
        title: "ミニゲームで遊ぶ",
        desc: "1〜3分の短いゲームで仲良くなる。失敗してもOK",
        img: "06-minigame-marumaru.png",
      },
      {
        num: "4",
        title: "物語カードを獲得",
        desc: "坂の歴史カードが図鑑に集まり、地図が緑色に！",
        img: "08-story-card.png",
      },
    ];

    steps.forEach((st, i) => {
      const cardX = 0.55 + i * 3.1;
      const cardW = 2.93;
      s.addShape(pptx.ShapeType.roundRect, {
        x: cardX,
        y: 1.38,
        w: cardW,
        h: 5.45,
        rectRadius: 0.1,
        fill: { color: C.bgWhite },
        line: { color: C.border, width: 1.25 },
      });

      s.addShape(pptx.ShapeType.ellipse, {
        x: cardX + cardW / 2 - 0.18,
        y: 1.52,
        w: 0.36,
        h: 0.36,
        fill: { color: C.orange },
        line: { type: "none" },
      });
      s.addText(st.num, {
        x: cardX + cardW / 2 - 0.18,
        y: 1.52,
        w: 0.36,
        h: 0.36,
        fontFace: FONT,
        fontSize: 13,
        bold: true,
        color: C.bgWhite,
        align: "center",
        valign: "middle",
        margin: 0,
      });

      s.addText(st.title, {
        x: cardX + 0.14,
        y: 1.94,
        w: cardW - 0.28,
        h: 0.3,
        fontFace: FONT,
        fontSize: 13.5,
        bold: true,
        color: C.slate,
        align: "center",
        margin: 0,
      });

      s.addText(st.desc, {
        x: cardX + 0.14,
        y: 2.26,
        w: cardW - 0.28,
        h: 0.48,
        fontFace: FONT,
        fontSize: 10.5,
        color: C.muted,
        align: "center",
        valign: "top",
        margin: 0,
      });

      const imgH = 3.72;
      const imgW = imgH * (390 / 844);
      addPhoneFrame(
        s,
        pptx,
        path.join(SHOTS_DIR, st.img),
        cardX + (cardW - imgW) / 2,
        2.88,
        imgH
      );
    });

    addFooter(s, pptx, 5);
    s.addNotes("遊び方はシンプルに4ステップです。地図で坂を探し、近づいて出会い、短いミニゲームで仲良くなって、最後に坂の物語カードを獲得します。");
  }

  // =========================================================================
  // Slide 6: 画面紹介① 地図と2つのプレイスタイル
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "05. アプリの機能紹介①",
      "地図画面と 2つのプレイスタイル",
      "クリア状態の色分けと、勾配に応じた難易度表示"
    );

    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "03-map.png"),
      0.65,
      1.42,
      5.0,
      "クリア済み（緑）と未クリア（オレンジ）"
    );
    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "04-slope-detail.png"),
      3.32,
      1.42,
      5.0,
      "坂をタップすると詳細情報を表示"
    );

    addCard(s, pptx, {
      x: 6.1,
      y: 1.42,
      w: 6.68,
      h: 2.58,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "2つの遊び方",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "GPSモード ＆ おためしモード",
      bulletColor: C.orange,
      bullets: [
        {
          lead: "GPSモード（冒険を始める）：",
          text: "スマホのGPSで現在地を追跡し、坂の50m以内に入るとバナーで出会いをお知らせ。",
        },
        {
          lead: "おためしモード（GPSオフ）：",
          text: "画面左下のRPG十字キーや地図タップでアバターを移動。「長崎駅にもどる」ボタンでいつでも起点に戻れます。",
        },
      ],
    });

    addCard(s, pptx, {
      x: 6.1,
      y: 4.18,
      w: 6.68,
      h: 2.65,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "オープンデータの可視化",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "坂の特徴がひと目でわかる詳細シート",
      bulletColor: C.green,
      bullets: [
        {
          lead: "勾配から算出した難易度：",
          text: "傾斜度に応じて「やさしい（6°未満）」「ふつう（6〜12°）」「つよい坂（12°以上）」に分類。",
        },
        {
          lead: "長さ・別名・場所：",
          text: "線データから計算した長さ（m）や、地元で呼ばれる別名も表示します。",
        },
        {
          lead: "クリア進捗の可視化：",
          text: "画面下の凡例に「クリア 8/77」のように進み具合を常時表示。",
        },
      ],
    });

    addFooter(s, pptx, 6);
    s.addNotes("地図画面ではクリア済みの坂が緑、未クリアがオレンジで表示され、達成感が一目でわかります。GPSモードとおためしモードの切り替えも簡単です。");
  }

  // =========================================================================
  // Slide 7: 画面紹介② ミニゲーム
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "06. アプリの機能紹介②",
      "坂の物語から生まれた 77種類のミニゲーム",
      "「倒す」だけではない、やさしいゲームデザイン"
    );

    addCard(s, pptx, {
      x: 0.55,
      y: 1.4,
      w: 6.72,
      h: 1.72,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "ゲーム例①：マンホールの坂（NS201）",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "「まるまるを さがせ！」（観察・探索）",
      body: "長崎で初めて石畳が敷かれた場所でありながら、現在はマンホールが多いことからこの名が付いた坂。石畳に並んだふたの中から「まるまる」を制限時間内に見つけ出します。",
    });

    addCard(s, pptx, {
      x: 0.55,
      y: 3.26,
      w: 6.72,
      h: 1.72,
      bg: C.bgBlue,
      border: C.blueBorder,
      badge: "ゲーム例②：けんか坂（NS108）",
      badgeBg: C.blueBadgeBg,
      badgeColor: C.blueText,
      heading: "「なかなおり大作戦」（言葉選びパズル）",
      body: "1700年の「深堀喧嘩騒動」の発端となった石段の坂。けんか中の2匹「ごんたとぶんた」の言い分を聞き、仲直りできる優しい言葉を選びます。最後は必ず仲直りして仲間になります。",
    });

    addCard(s, pptx, {
      x: 0.55,
      y: 5.12,
      w: 6.72,
      h: 1.72,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "子ども・歴史への配慮",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "多様なジャンルと文化・歴史への敬意",
      body: "「探す」「仲直り」「記憶」「なぞなぞ」「タイミング競争」など坂ごとに異なる体験を設計。西坂（二十六聖人殉教地）では静かにあかりを灯すゲームにするなど、場所の背景にも配慮しています。",
    });

    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "06-minigame-marumaru.png"),
      7.62,
      1.42,
      5.0,
      "マンホールの坂「まるまるをさがせ」"
    );
    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "07-minigame-gontabunta.png"),
      10.3,
      1.42,
      5.0,
      "けんか坂「なかなおり大作戦」"
    );

    addFooter(s, pptx, 7);
    s.addNotes("ミニゲームは1〜3分で遊べ、戦うだけではなく探索・仲直り・記憶・クイズなど坂の物語に合わせて設計しています。西坂など歴史的に重みのある場所への配慮も行っています。");
  }

  // =========================================================================
  // Slide 8: 画面紹介③ 物語カードと図鑑
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "07. アプリの機能紹介③",
      "歴史に親しむ「物語カード」と「さかもん図鑑」",
      "子どもにも大人にも読みやすい2段表示とコレクション機能"
    );

    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "08-story-card.png"),
      0.65,
      1.42,
      5.0,
      "物語カード（やさしい文／原文切替）"
    );
    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "09-zukan.png"),
      3.32,
      1.42,
      5.0,
      "さかもん図鑑（未獲得はシルエット）"
    );

    addCard(s, pptx, {
      x: 6.1,
      y: 1.42,
      w: 6.68,
      h: 2.85,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "学びの工夫",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "「やさしい文」と「大人の原文」の2段構成",
      bulletColor: C.orange,
      bullets: [
        {
          lead: "小学生向けのやさしい文：",
          text: "事実を変えずに短い文とひらがな中心で書き直し、子どもが自分で読んで理解できるようにしています。",
        },
        {
          lead: "大人の原文：",
          text: "保護者や歴史好きの方が詳しく読めるよう、元データの解説や名前の由来もそのまま切り替え表示できます。",
        },
        {
          lead: "別名も記録：",
          text: "たとえば「けんか坂（別名：大音寺坂、天満宮坂）」のように、忘れられかけた呼び名もしっかり残します。",
        },
      ],
    });

    addCard(s, pptx, {
      x: 6.1,
      y: 4.45,
      w: 6.68,
      h: 2.38,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "くり返し楽しめる図鑑",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "3つのタブで全77坂を探索・コレクション",
      bulletColor: C.green,
      bullets: [
        {
          lead: "物語カード / さかもんタブ：",
          text: "未入手はシルエット表示され、「全部集めたい！」という探究心を刺激します。",
        },
        {
          lead: "全77坂タブ：",
          text: "名前順・場所別などで並べ替えができ、タップすると地図上のその坂へすぐジャンプできます。",
        },
      ],
    });

    addFooter(s, pptx, 8);
    s.addNotes("クリア後にもらえる物語カードは、子ども向けの「やさしい文」と元データの「大人の原文」をワンタップで切り替え可能。親子で一緒に読んで学べる工夫です。");
  }

  // =========================================================================
  // Slide 9: 全77体のオリジナルさかもん
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "08. キャラクターデザイン",
      "全77体のオリジナル「さかもん」大集合",
      "外部画像ゼロ・すべてインラインSVGで描き下ろし"
    );

    const posterPath = path.join(DOCS_DIR, "sakamon-all-77-10x8.png");
    const posterDims = readPngDimensions(posterPath);
    const boxX = 0.55;
    const boxY = 1.4;
    const boxW = 8.15;
    const boxH = 5.42;

    s.addShape(pptx.ShapeType.roundRect, {
      x: boxX,
      y: boxY,
      w: boxW,
      h: boxH,
      rectRadius: 0.1,
      fill: { color: C.bgWhite },
      line: { color: C.orangeBorder, width: 1.5 },
    });

    const pad = 0.12;
    const maxW = boxW - pad * 2;
    const maxH = boxH - pad * 2;
    const ratio = posterDims.width / posterDims.height;
    let imgW = maxW;
    let imgH = imgW / ratio;
    if (imgH > maxH) {
      imgH = maxH;
      imgW = imgH * ratio;
    }
    s.addImage({
      path: posterPath,
      x: boxX + (boxW - imgW) / 2,
      y: boxY + (boxH - imgH) / 2,
      w: imgW,
      h: imgH,
    });

    addCard(s, pptx, {
      x: 8.92,
      y: 1.4,
      w: 3.86,
      h: 2.65,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "デザイン方針",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "丸みのある親しみやすい姿",
      body: "すべてのさかもんをプログラム生成可能なインラインSVGで制作。坂の物語にちなんだ小物（星飾り、木の刀、井戸の桶、カステラ、オランダ帽など）で個性を表現しています。",
    });

    addCard(s, pptx, {
      x: 8.92,
      y: 4.22,
      w: 3.86,
      h: 2.6,
      bg: C.bgGreen,
      border: C.greenBorder,
      badge: "技術的メリット",
      badgeBg: C.greenBadgeBg,
      badgeColor: C.greenText,
      heading: "軽量・高精細・拡張しやすい",
      bulletColor: C.green,
      bullets: [
        { text: "どんな画面サイズでもくっきり表示" },
        { text: "画像ファイル読み込み待ちがなく軽快" },
        { text: "表情（通常・よろこび・シルエット）も統一制御" },
      ],
    });

    addFooter(s, pptx, 9);
    s.addNotes("全77体のさかもんは外部画像を使わず、すべてインラインSVGで描画しています。軽快に動作し、それぞれの坂の歴史や由来をモチーフにした小物を持たせています。");
  }

  // =========================================================================
  // Slide 10: オープンデータ活用と技術構成
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "09. データ活用・技術アーキテクチャ",
      "オープンデータ統合と、サーバー不要の軽量構成",
      "維持費ゼロで誰でも動かせる静的Webアプリ（MITライセンス）"
    );

    addCard(s, pptx, {
      x: 0.55,
      y: 1.4,
      w: 5.95,
      h: 5.4,
      bg: C.bgBlue,
      border: C.blueBorder,
      badge: "オープンデータ統合パイプライン",
      badgeBg: C.blueBadgeBg,
      badgeColor: C.blueText,
      heading: "2つの地域データを結合し slopes.json を生成",
      bulletColor: C.blue,
      bullets: [
        {
          lead: "Excel「長崎の坂」（Code for Nagasaki）：",
          text: "77件のNS番号・名前・ふりがな・特徴・歴史・由来・勾配・代表座標を抽出。",
        },
        {
          lead: "Googleマイマップ「長崎の坂」KML：",
          text: "78本の線データ（LineString）から坂のルート座標と正確な距離（m）を算出。",
        },
        {
          lead: "統合ルール：",
          text: "同名異坂（ゆうれい坂、地獄坂など）があるため、名前だけでなくNS番号＋座標の近接で正確にマッピング。",
        },
      ],
      footerNote: {
        text: "📁 node scripts/build-data.mjs（Node.js標準モジュールのみで再生成可能）",
        color: C.slate,
      },
    });

    addCard(s, pptx, {
      x: 6.83,
      y: 1.4,
      w: 5.95,
      h: 5.4,
      bg: C.bgWhite,
      border: C.border,
      badge: "技術スタック ＆ プライバシー設計",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "GitHub Pages 静的配信だけで完結",
      bulletColor: C.orange,
      bullets: [
        {
          lead: "フロントエンド：",
          text: "HTML5 / CSS3 / Vanilla JS（ES Modules・ビルド不要）",
        },
        {
          lead: "地図表示：",
          text: "Leaflet 1.9.4 + OpenStreetMap タイル（APIキー不要）",
        },
        {
          lead: "ブラウザAPI：",
          text: "Geolocation API（50m接近判定）/ Web Audio API / Service Worker（PWA）",
        },
        {
          lead: "プライバシー保護：",
          text: "進行状況は端末内の localStorage にのみ保存。位置情報の外部送信や個人情報の収集は一切行いません。",
        },
      ],
      footerNote: {
        text: "Vanilla JS (ESM)  |  Leaflet + OSM  |  PWA  |  GitHub Pages  |  MIT License",
        color: C.slate,
      },
    });

    addFooter(s, pptx, 10);
    s.addNotes("ExcelとKMLの2つのオープンデータを統合スクリプトで結合し、サーバー不要の静的WebアプリとしてGitHub Pagesで公開しています。位置情報は端末外に送信しない安全設計です。");
  }

  // =========================================================================
  // Slide 11: 安全への配慮と活用シーン
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgCream };
    addHeader(
      s,
      pptx,
      "10. 安全性・教育現場での活用",
      "安全への徹底配慮と、まち歩き・教育での活用シーン",
      "子どもが安心して使える工夫と今後の展開可能性"
    );

    addPhoneFrame(
      s,
      pptx,
      path.join(SHOTS_DIR, "02-safety.png"),
      0.7,
      1.42,
      4.98,
      "初回起動時に必ず表示される安全ガイド"
    );

    addCard(s, pptx, {
      x: 3.45,
      y: 1.42,
      w: 9.33,
      h: 1.88,
      bg: C.bgWarm,
      border: C.orangeBorder,
      badge: "安全についてのおやくそく（初回必須表示）",
      badgeBg: C.orangeBadgeBg,
      badgeColor: C.orangeBadgeText,
      heading: "リアルな坂道で事故を起こさないための4つの約束",
      body: "① 歩きながら画面を見ない（立ち止まって遊ぶ） ／ ② 車や自転車に気をつける・坂道で走らない ／ ③ 大人と一緒に出かける・行く場所を伝える ／ ④ 暗くなったら冒険をおしまいにする。",
    });

    addCard(s, pptx, {
      x: 3.45,
      y: 3.48,
      w: 4.55,
      h: 1.58,
      bg: C.bgGreen,
      border: C.greenBorder,
      heading: "👨‍👩‍👧‍👦 親子の週末まち歩き",
      body: "休日に「今日はこの坂のさかもんに会いに行こう！」と、運動と郷土学習を兼ねた親子のお出かけに。",
    });

    addCard(s, pptx, {
      x: 8.23,
      y: 3.48,
      w: 4.55,
      h: 1.58,
      bg: C.bgBlue,
      border: C.blueBorder,
      heading: "🏫 小学校の総合・社会科授業",
      body: "おためしモードを使い、教室のタブレットから地域の歴史を調べる事前学習・事後学習教材として。",
    });

    addCard(s, pptx, {
      x: 3.45,
      y: 5.24,
      w: 4.55,
      h: 1.58,
      bg: C.bgWhite,
      border: C.border,
      heading: "🧳 観光客のディープな散策",
      body: "ガイドブックに載りにくい路地裏の坂にも光を当て、長崎の街の奥深さを楽しく案内。",
    });

    addCard(s, pptx, {
      x: 8.23,
      y: 5.24,
      w: 4.55,
      h: 1.58,
      bg: C.bgWhite,
      border: C.border,
      heading: "🗺️ 他地域への横展開（OSS）",
      body: "MITライセンスで公開しているため、他自治体の坂・史跡データにも同じ仕組みを応用可能。",
    });

    addFooter(s, pptx, 11);
    s.addNotes("子どもが使うことを前提に、初回起動時に安全のおやくそくを必ず表示しています。親子の街歩きだけでなく、学校の授業や観光、他地域への展開にも活用できます。");
  }

  // =========================================================================
  // Slide 12: まとめ
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: C.bgHero };
    addTopBar(s, pptx);

    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.85,
      y: 0.9,
      w: 1.63,
      h: 0.34,
      rectRadius: 0.5,
      fill: { color: C.bgWarm },
      line: { color: C.orangeBorder, width: 1 },
    });
    s.addText("11. まとめ", {
      x: 5.85,
      y: 0.9,
      w: 1.63,
      h: 0.34,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: C.orangeDark,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    s.addText("「歩いて、遊んで、知る。長崎の坂。」", {
      x: 0.8,
      y: 1.48,
      w: 11.733,
      h: 0.72,
      fontFace: FONT,
      fontSize: 32,
      bold: true,
      color: C.slate,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    s.addText(
      "オープンデータとして受け継がれた長崎77坂の記録に、\nかわいい「さかもん」とミニゲームの楽しさを掛け合わせることで、\n子どもたちが自分の足で歩き、地元の歴史を知り、街を好きになる体験を目指しました。",
      {
        x: 1.4,
        y: 2.38,
        w: 10.533,
        h: 1.35,
        fontFace: FONT,
        fontSize: 15.5,
        color: C.muted,
        align: "center",
        valign: "top",
        lineSpacingMultiple: 1.55,
        margin: 0,
      }
    );

    const endCards = [
      {
        x: 1.15,
        icon: "🌐",
        title: "公開アプリ（GitHub Pages）",
        text: "https://yasudajs.github.io/udc2026sakamonquest/",
        color: C.orangeDark,
        size: 10.5,
        bold: true,
      },
      {
        x: 4.88,
        icon: "📊",
        title: "データ出典・謝辞",
        text: "Code for Nagasaki「長崎の坂」\nOpenStreetMap / Leaflet",
        color: C.muted,
        size: 11.5,
        bold: false,
      },
      {
        x: 8.61,
        icon: "📄",
        title: "オープンソース公開",
        text: "MIT License\n（地域の学び・他都市展開を歓迎）",
        color: C.muted,
        size: 11.5,
        bold: false,
      },
    ];

    for (const ec of endCards) {
      s.addShape(pptx.ShapeType.roundRect, {
        x: ec.x,
        y: 4.02,
        w: 3.55,
        h: 1.72,
        rectRadius: 0.1,
        fill: { color: C.bgWhite },
        line: { color: C.border, width: 1.25 },
      });
      s.addText(ec.icon, {
        x: ec.x,
        y: 4.16,
        w: 3.55,
        h: 0.42,
        fontFace: FONT,
        fontSize: 22,
        align: "center",
        margin: 0,
      });
      s.addText(ec.title, {
        x: ec.x + 0.15,
        y: 4.64,
        w: 3.25,
        h: 0.34,
        fontFace: FONT,
        fontSize: 13.5,
        bold: true,
        color: C.slate,
        align: "center",
        margin: 0,
      });
      s.addText(ec.text, {
        x: ec.x + 0.12,
        y: 5.04,
        w: 3.31,
        h: 0.56,
        fontFace: FONT,
        fontSize: ec.size,
        bold: ec.bold,
        color: ec.color,
        align: "center",
        valign: "top",
        margin: 0,
      });
    }

    s.addText("ご清聴ありがとうございました！ぜひスマホで長崎の坂を冒険してみてください。", {
      x: 1.0,
      y: 6.08,
      w: 11.333,
      h: 0.42,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: C.green,
      align: "center",
      valign: "middle",
      margin: 0,
    });

    addFooter(s, pptx, 12);
    s.addNotes("以上で「さかもんクエスト 〜長崎の坂の大冒険〜」の発表を終わります。ご清聴ありがとうございました。");
  }

  await pptx.writeFile({ fileName: OUT_PPTX });
  console.log(`Generated ${OUT_PPTX} (${fs.statSync(OUT_PPTX).size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
