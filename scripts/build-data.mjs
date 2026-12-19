import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import https from "node:https";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const XLSX_PATH = path.join(ROOT, "docs", "nagasaki_saka_data.xlsx");
const OUT_DIR = path.join(ROOT, "data");
const OUT_PATH = path.join(OUT_DIR, "slopes.json");
const KML_URL =
  "https://www.google.com/maps/d/kml?mid=1fFS8-ZjT0SFcVBHZSYRtCLUQ3jAeuXk&forcekml=1";

// --- Minimal ZIP reader using Node built-in zlib ---
function readZipEntries(buffer) {
  // Find End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("EOCD not found in xlsx");
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);

  const entries = new Map();
  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error("Invalid central directory header");
    }
    const compMethod = buffer.readUInt16LE(ptr + 10);
    const compSize = buffer.readUInt32LE(ptr + 20);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = buffer.readUInt32LE(ptr + 42);
    const name = buffer.toString("utf8", ptr + 46, ptr + 46 + nameLen);

    // Read local file header to find exact data offset
    if (buffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error("Invalid local file header");
    }
    const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const compData = buffer.subarray(dataStart, dataStart + compSize);

    let data;
    if (compMethod === 0) {
      data = compData;
    } else if (compMethod === 8) {
      data = zlib.inflateRawSync(compData);
    } else {
      throw new Error(`Unsupported compression method ${compMethod} for ${name}`);
    }
    entries.set(name, data);
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function parseSharedStrings(xml) {
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = siRegex.exec(xml)) !== null) {
    const inner = m[1];
    const tParts = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm;
    while ((tm = tRegex.exec(inner)) !== null) {
      tParts.push(decodeXmlEntities(tm[1]));
    }
    strings.push(tParts.join(""));
  }
  return strings;
}

function parseSheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rm;
  while ((rm = rowRegex.exec(xml)) !== null) {
    const rowObj = {};
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cellRegex.exec(rm[1])) !== null) {
      const attrs = cm[1];
      const cellBody = cm[2] || "";
      if (!cellBody) continue;
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
      if (!refMatch) continue;
      const col = refMatch[1];
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const type = typeMatch ? typeMatch[1] : "";
      let val = "";
      if (type === "inlineStr") {
        const tm = cellBody.match(/<t\b[^>]*>([\s\S]*?)<\/t>/);
        val = tm ? decodeXmlEntities(tm[1]) : "";
      } else {
        const vm = cellBody.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        if (vm) {
          val = type === "s" ? sharedStrings[parseInt(vm[1], 10)] ?? "" : decodeXmlEntities(vm[1]);
        }
      }
      rowObj[col] = val;
    }
    rows.push(rowObj);
  }
  return rows;
}

// workbook.xml と workbook.xml.rels から「シート名 -> ZIP内パス」の対応表を作成する
function resolveSheetPathsByName(entries) {
  const workbookXml = entries.get("xl/workbook.xml")?.toString("utf8") || "";
  const relsXml = entries.get("xl/_rels/workbook.xml.rels")?.toString("utf8") || "";

  const relMap = new Map();
  const relRegex = /<Relationship\b([^>]*?)\/?>/g;
  let rm;
  while ((rm = relRegex.exec(relsXml)) !== null) {
    const attrs = rm[1];
    const idMatch = attrs.match(/\bId="([^"]+)"/);
    const targetMatch = attrs.match(/\bTarget="([^"]+)"/);
    if (idMatch && targetMatch) {
      let target = decodeXmlEntities(targetMatch[1]).replace(/^\/+/, "");
      if (!target.startsWith("xl/")) target = `xl/${target}`;
      relMap.set(idMatch[1], target);
    }
  }

  const sheetPaths = new Map();
  const sheetRegex = /<sheet\b([^>]*?)\/?>/g;
  let sm;
  while ((sm = sheetRegex.exec(workbookXml)) !== null) {
    const attrs = sm[1];
    const nameMatch = attrs.match(/\bname="([^"]+)"/);
    const rIdMatch = attrs.match(/\br:id="([^"]+)"/);
    if (nameMatch && rIdMatch) {
      const sheetName = decodeXmlEntities(nameMatch[1]);
      const targetPath = relMap.get(rIdMatch[1]);
      if (targetPath) {
        sheetPaths.set(sheetName, targetPath);
      }
    }
  }
  return sheetPaths;
}

function fetchText(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchText(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    });
    req.on("error", reject);
  });
}

function normalizeName(name) {
  return String(name || "")
    .trim()
    .replace(/\u3000/g, " ")
    .replace(/\s+/g, "")
    .replace(/[（(].*?[）)]/g, (m) => m) // keep parens but normalize full/half
    .replace(/（/g, "(")
    .replace(/）/g, ")");
}

function baseName(name) {
  return normalizeName(name).replace(/\(.*?\)/g, "");
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeRouteLength(route) {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += haversineMeters(route[i - 1][0], route[i - 1][1], route[i][0], route[i][1]);
  }
  return total;
}

function routeMinDistanceToPoint(route, lat, lng) {
  let min = Infinity;
  for (const [rlat, rlng] of route) {
    const d = haversineMeters(lat, lng, rlat, rlng);
    if (d < min) min = d;
  }
  return min;
}

function parseKmlPlacemarks(kmlText) {
  const lines = [];
  const pmRegex = /<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/g;
  let pm;
  while ((pm = pmRegex.exec(kmlText)) !== null) {
    const body = pm[1];
    let name = "";
    const nameMatch = body.match(/<name>([\s\S]*?)<\/name>/);
    if (nameMatch) {
      name = decodeXmlEntities(nameMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim();
    }
    if (!name) {
      const extMatch = body.match(
        /<Data\s+name="坂の名前">\s*<value>([\s\S]*?)<\/value>\s*<\/Data>/
      );
      if (extMatch) {
        name = decodeXmlEntities(extMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim();
      }
    }
    const coordRegex = /<coordinates>([\s\S]*?)<\/coordinates>/g;
    let cm;
    while ((cm = coordRegex.exec(body)) !== null) {
      const coords = cm[1]
        .trim()
        .split(/\s+/)
        .map((pair) => {
          const [lngStr, latStr] = pair.split(",");
          const lat = parseFloat(latStr);
          const lng = parseFloat(lngStr);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return [Number(lat.toFixed(6)), Number(lng.toFixed(6))];
          }
          return null;
        })
        .filter(Boolean);
      if (coords.length >= 2) {
        lines.push({ name, coords });
      }
    }
  }
  return lines;
}

function parseGradientValue(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  return s;
}

function parseAngleAndDifficulty(raw) {
  const s = String(raw || "").trim();
  if (!s) return { angle_deg: null, difficulty: "？" };
  const cleaned = s.replace(/°/g, "").trim();
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const deg = parseFloat(cleaned);
    let difficulty = "？";
    if (deg < 6) difficulty = "やさしい";
    else if (deg < 12) difficulty = "ふつう";
    else difficulty = "つよい坂";
    return { angle_deg: deg, difficulty };
  }
  // Range or non-numeric string
  return { angle_deg: s, difficulty: "？" };
}

function parseAliases(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "なし" || s === "-") return [];
  return s
    .split(/[、,・/]/)
    .map((x) => x.trim())
    .filter((x) => x && x !== "なし" && x !== "-");
}

const SAMPLE_META = {
  NS118: {
    monster_id: "hoshimin",
    course_order: 1,
    story_kids:
      "長崎の まちから 見て 西の ほうに ある 急な 坂だよ。むかし 浦上へ つづく「浦上街道」の 一部で、二十六聖人殉教地へ のぼる 大切な 道なんだ。",
  },
  NS202: {
    monster_id: "idoido",
    course_order: 2,
    story_kids:
      "桜町小学校の あたりに むかし「サント・ドミンゴ教会」が あり、そのあと 末次平蔵が 長崎代官の お屋敷を 建てたよ。いまも 深さ 約9.6メートルの 大きな 井戸が 残っているんだ。",
  },
  NS201: {
    monster_id: "marumaru",
    course_order: 3,
    story_kids:
      "長崎で はじめて 石だたみが しかれた 歴史の ある 坂だよ。いまは まんまるな マンホールが たくさん ならんでいるから「マンホールの坂」と よばれているんだ。",
  },
  NS109: {
    monster_id: "ryuryu",
    course_order: 4,
    story_kids:
      "むかし この坂の 両がわに 長州屋敷と 小倉屋敷が あったことから、宮本武蔵と 佐々木小次郎が たたかった「巌流島」に ちなんで 名づけられたよ。いまは この名前で よぶ人は ほとんど いないんだ。",
  },
  NS108: {
    monster_id: "gontabunta",
    course_order: 5,
    story_kids:
      "1700年に おきた「深堀喧嘩騒動」の きっかけに なった 石だんの 坂だよ。近くに 大音寺や 天満宮が あったことから、大音寺坂・天満宮坂とも よばれて いたんだ。",
  },
  NS101: {
    monster_id: "shinobin",
    course_order: 6,
    story_kids:
      "大徳寺へ つづく ほそい うら階段の 坂だよ。むかし 大きな 門を 通るのが きが ひける 人が、人目を しのんで こっそり 通ったことから「忍び坂」と よばれたんだ。",
  },
  NS102: {
    monster_id: "makimon",
    course_order: 7,
    story_kids:
      "むかし 明治天皇の つかい（勅使）が 通る ために きれいに せいび されたことから「勅使坂」と 名づけられたよ。大徳寺公園へ つづく 歴史の ある 坂道なんだ。",
  },
  NS103: {
    monster_id: "chachamaru",
    course_order: 8,
    story_kids:
      "むかし「山崎屋」という お茶屋さんが あった 場所の まえの 石だんだよ。石だんの 石は、江戸時代から つかわれて いた 風頭石（かざがしらいし）なんだって。",
  },
  NS104: {
    monster_id: "churippun",
    course_order: 9,
    story_kids:
      "むかし 出島の オランダ屋敷や 西洋料理店へ 通う 道だったことから「オランダ坂」と よばれたよ。東山手の オランダ坂より 古いので「本家オランダ坂」とも いわれるんだ。",
  },
  NS105: {
    monster_id: "pintoko",
    course_order: 10,
    story_kids:
      "なんと 652メートルも ある 長くて 急な 坂だよ。「ぴんとこどっこいしょ」の かけ声や、唐の 商人・何旻徳（カピントク）の 名前に ちなんで つけられたと いわれているんだ。",
  },
  NS106: {
    monster_id: "janpun",
    course_order: 11,
    story_kids:
      "長崎には「地獄坂」と よばれる 急な 坂が たくさん あるよ。なかでも 南高校へ のぼる この坂は、スキーの ジャンプ台 みたいに 急なので、ちこく しそうな 生徒には とくに 大変なんだって！",
  },
  NS107: {
    monster_id: "sasayan",
    course_order: 12,
    story_kids:
      "桜町電停の ちかくから 市役所の 横を 通って 国道へ ぬける 坂道だよ。坂の とちゅうに ある 喫茶店（きっさてん）の 名前から「ささやき坂」と よばれるように なったんだって。",
  },
  NS110: {
    monster_id: "kenchon",
    course_order: 13,
    story_kids:
      "むかし 旧県庁（きゅうけんちょう）が あった 場所は「森崎（もりさき）」という 海に つき出た みさき だったんだよ。戦時中に 大きな バス通りに なって、いまも まちの 大切な 坂道なんだ。",
  },
  NS111: {
    monster_id: "pinkoro",
    course_order: 14,
    story_kids:
      "かまぼこ型の 石だたみ「ピンコロ石」の すきまに、むかしの 下駄（げた）が はさまって ころぶことが あったんだって。長久橋（ちょうきゅうばし）へ つづく 坂道で、江戸時代には「重罪場坂」とも よばれていたよ。",
  },
  NS112: {
    monster_id: "torotoron",
    course_order: 15,
    story_kids:
      "新中川町（しんなかがわまち）の 鳴滝川に かかる 古橋から つづく 坂道だよ。名前の とおり「トロトロ」と つづく ような なだらかな 坂で、むかしは 異国（いこく）の ような 石だたみ だったんだって。",
  },
  NS113: {
    monster_id: "nagasakan",
    course_order: 16,
    story_kids:
      "諏訪神社（すわじんじゃ）の 大門へ つづく 73だんの 石だんだよ。一気（いっき）に のぼるには 長いことから「長坂」と よばれるよ。秋のおまつり「長崎くんち」の おくだり・おのぼりが おこなわれる 大切な 坂なんだ。",
  },
  NS114: {
    monster_id: "spinmaru",
    course_order: 17,
    story_kids:
      "長坂の よこを ぬけて 諏訪神社の 拝殿（はいでん）へ のぼる、かたむき 21どの とても 急な 坂道だよ。交通安全祈願の 車や タクシーが タイヤを 空まわり（ホイルスピン）させながら のぼる 光景でも 有名なんだって。",
  },
  NS115: {
    monster_id: "rokkakun",
    course_order: 18,
    story_kids:
      "日本銀行長崎支店の 西がわから 立山の 長崎中学校へ のぼる、771mの くねくねした 坂道だよ。とちゅうに あった 六角形の 東屋（あずまや）「六角堂」や、カーブが 6つ あることから 名づけられたと いわれているよ。",
  },
  NS116: {
    monster_id: "tamazonon",
    course_order: 19,
    story_kids:
      "玉園町（たまぞのまち）の 聖福寺の ちかくに ある 石だんの 坂だよ。むかし ながく 親しまれた 料亭・迎陽亭（げいようてい）の そばに あって、いまも 和の ふんいきが のこる 石だたみの 石だんが 残っているんだ。",
  },
  NS117: {
    monster_id: "heifurin",
    course_order: 20,
    story_kids:
      "筑後町（ちくごまち）の 東本願寺長崎教会の 東がわに ある 石だんの 坂だよ。名前の 由来は 寺町の ヘイフリ坂と おなじで、諏訪神社の 大きな 石を はこぶとき 御幣（ごへい）を 振って 指揮したことから きているんだ。",
  },
  NS119: {
    monster_id: "chikokun",
    course_order: 21,
    story_kids:
      "長崎西高校の 正門の まえに ある 坂だよ。むかしの 中学校の ころは ほそうされて いなくて、ねぼうして 走って 登校する 生徒を くるしめたことから「遅刻坂」と よばれたんだって。正門わきの クスノキは 原爆から 生きかえった 木なんだ。",
  },
  NS120: {
    monster_id: "toriimaru",
    course_order: 22,
    story_kids:
      "大音寺と 皓台寺（こうたいじ）の あいだを 通って 風頭山へ つづく 坂道だよ。むかし 諏訪神社の 大鳥居（おおとりい）の 石を おろすとき、リーダーが 御幣（ごへい）を 振って かけ声を かけたことから「ヘイフリ坂」と よばれたんだ。",
  },
  NS121: {
    monster_id: "fukkuran",
    course_order: 23,
    story_kids:
      "寺町通りの 延命寺と 長照寺の あいだを 通って、風頭山（かざがしらやま）の ちょうじょうへ つづく 坂道だよ。御幣（ごへい）を 振った 由来にくわえて、急な 坂で おなかに 力を いれて のぼる ようすから名づけられたという おはなしも あるんだって。",
  },
  NS122: {
    monster_id: "ryoman",
    course_order: 24,
    story_kids:
      "寺町通りの 禅林寺と 深崇寺の あいだを 通って 風頭公園へ つづく 坂道だよ。この坂を のぼると、坂本龍馬が つくった 日本で はじめての 貿易（ぼうえき）の 会社「亀山社中（かめやましゃちゅう）」の あとに 行くことが できるんだ。",
  },
  NS123: {
    monster_id: "amemi",
    course_order: 25,
    story_kids:
      "中通り八幡町から 伊良林（いらばやし）の 光源寺へ のぼる ゆるやかな 坂だよ。光源寺に つたわる「飴屋（あめや）の ゆうれい」の おはなしから 名前が つけられたんだって。",
  },
  NS124: {
    monster_id: "rochin",
    course_order: 26,
    story_kids:
      "江戸時代に 外国船を 見はる 役人の 家が 10けん あったことから「十人町（じゅうにんまち）」と よばれたよ。明治時代に フランスの 作家 ピエール・ロチが この坂の とちゅうに 住んで 小説「お菊さん」を 書いたことから「ロチの坂」とも よばれているんだ。",
  },
  NS125: {
    monster_id: "matsurin",
    course_order: 27,
    story_kids:
      "大浦天主堂や グラバー園へ つづく にぎやかな 坂道だよ。むかし グラバー邸に 大きな 松の 木が あったことから「下り松（さがりまつ）」と よばれたけれど、「下がる」は えんぎが よくないから「松ヶ枝町（まつがえまち）」に 名前が かわったんだって。",
  },
  NS126: {
    monster_id: "urakomon",
    course_order: 28,
    story_kids:
      "にぎやかな グラバー通りから ひとすじ おくに ある 静かな 坂道だよ。人どおりは 少ないけれど、むかしの 外国人居留地（きょうりゅうち）の ふんいきが のこる すてきな 石だたみが あるんだ。",
  },
  NS127: {
    monster_id: "inorin",
    course_order: 29,
    story_kids:
      "大浦天主堂の すぐ 横を 通る ほそく 長い 石だたみの 坂だよ。坂の 下では 大浦天主堂・妙行寺・大浦諏訪神社の 3つが となりあっていることから「祈りの 三角ゾーン」と よばれ、坂の 上からは 長崎港も 見えるんだ。",
  },
  NS128: {
    monster_id: "aioin",
    course_order: 30,
    story_kids:
      "石橋電停の ちかくから 相生町公園を 通って 大浦展望公園へ つづく 石だんの 坂だよ。のぼり口に「相生地獄坂（体力作り坂）222段」という かんばんが たっているんだって！",
  },
  NS129: {
    monster_id: "ishibashin",
    course_order: 31,
    story_kids:
      "「オランダ坂」の 元祖（がんそ）と いわれる 坂道だよ。むかし 長崎の 人たちが 外国から きた 人を みんな「オランダさん」と よんでいて、「オランダさんが 通る 坂」と よばれたのが はじまりなんだって。",
  },
  NS130: {
    monster_id: "jokoin",
    course_order: 32,
    story_kids:
      "誠孝院（せいこういん）の まえに ある 急な 石だたみの 坂だよ（自転車は 通行禁止）。外国の 人が 教会へ 通うために つくった 最初の オランダ坂と いわれ、名前が なまって「ジョーコインの坂」とも よばれているんだ。",
  },
  NS131: {
    monster_id: "batten",
    course_order: 33,
    story_kids:
      "海星高校の 横から つづく 147だんの 石だんだよ。むかしは「オランダ坂」と よばれていたけれど、長崎らしい 坂の 名前に したいという ことから「バッテン坂」に なったんだって。",
  },
  NS132: {
    monster_id: "kassuin",
    course_order: 34,
    story_kids:
      "大浦海岸通りの オランダ坂から ふたたびに わかれて 活水学院の ほうへ むかう 坂だよ。オランダ坂の 写真に かならず うつる、よく 知られた 坂道なんだ。",
  },
  NS133: {
    monster_id: "kiridoshin",
    course_order: 35,
    story_kids:
      "明治時代の はじめに、火薬を つかって 岩を きりひらいて つくられた 坂道だよ。この 切通しから 活水坂や ジョーコインの坂などを まとめて「オランダ坂」と よぶことが おおいんだ。",
  },
  NS134: {
    monster_id: "konsuin",
    course_order: 36,
    story_kids:
      "むかし 坂の とちゅうに ロシア領事館（りょうじかん）が あったよ。領事を ロシア語で「コンスル」、英語で「コンセル」と いうことから なまって「コンスイ坂」と よばれるように なったんだって。",
  },
  NS135: {
    monster_id: "dondon",
    course_order: 37,
    story_kids:
      "マリア園から 大浦海岸へ くだる ほそく 急な 石だたみの 坂だよ。「だらだら坂」が かわって「ドンドン坂」に なり、雨が ふると 水が どんどん ながれる ようすも あらわして いるんだって。",
  },
  NS136: {
    monster_id: "purun",
    course_order: 38,
    story_kids:
      "むかし 浪平（なみひら）小学校の プールの 横に あった 坂だよ。昭和57年（1982年）に プールが できてから「プール坂」と よばれるように なったんだ。",
  },
  NS137: {
    monster_id: "kaminon",
    course_order: 39,
    story_kids:
      "「飽の浦（あきのうら）公園前」バス停から「入船が丘（いりふねがおか）」バス停まで つづく 608mの 長い 坂道だよ。長崎市の「車みち整備事業」の 第一期工事として つくられたんだ。",
  },
  NS138: {
    monster_id: "bilibirin",
    course_order: 40,
    story_kids:
      "「飽の浦」バス停の てまえから 九電の 変電所へ あがる 180mの 坂道だよ。かたむき（勾配）が 35％も あって、車が 通れる 坂としては 長崎で いちばん 急な 坂なんだって！",
  },
  NS139: {
    monster_id: "bungon",
    course_order: 41,
    story_kids:
      "桜町交差点から 桜町電停の ほうへ くだる 坂道だよ。坂の 上の ちかくに「安豊稲荷神社（あんぽういなりじんじゃ）」が あって、むかしの 町名「豊後町（ぶんごまち）」から 名づけられたんだ。",
  },
  NS140: {
    monster_id: "baikon",
    course_order: 42,
    story_kids:
      "ジークムント・D・レスナーが 道を つくったり 街並みを きれいに したりと、まちの 発展に 力をつくした 地区に ある 70mの 坂だよ。レスナーの 協力で ユダヤ教会堂も たてられたんだって。",
  },
  NS203: {
    monster_id: "ichiban",
    course_order: 43,
    story_kids:
      "昭和29年（1954年）まで 路面電車が 通っていた 線路あとの 坂に、木ぞう長屋の「勝山市場」が つくられたよ。市場の 石垣が 坂に あわせて かたむいているのが よく わかるんだ。",
  },
  NS204: {
    monster_id: "shokunin",
    course_order: 44,
    story_kids:
      "長崎三社の ひとつ「松森天満宮」の まえの 坂道だよ。本殿の まわりには、いろんな 職人さんの すがたを ほった 県指定有形文化財「職人尽（しょくにんづくし）」が はめこまれて いるんだ。",
  },
  NS205: {
    monster_id: "kamenokon",
    course_order: 45,
    story_kids:
      "左近稲荷神社の 横に ある 坂道だよ。むかし 敷石（しきいし）が 亀の子の かたちを していたことから「亀の子坂」と 名づけられたよ。いまも 一部に 亀の子のかたちの 石が 残っているんだって。",
  },
  NS206: {
    monster_id: "mirusun",
    course_order: 46,
    story_kids:
      "鳴滝高校の 南がわに ある 坂だよ。大正6年（1917年）に アメリカから きた ミルス宣教師の 家族が 洋風の おうちに 住んでいたことから、そう よばれたよ。いまは なまって「みぞ坂」とも よばれるんだ。",
  },
  NS207: {
    monster_id: "oriben",
    course_order: 47,
    story_kids:
      "鳴滝高校へ のぼる ゆるやかな 坂道だよ。むかし 唐通事（とうつうじ）の 別荘が あった 場所で、めずらしい 陶器（とうき）で できた「織部灯籠（おりべとうろう）」が 復元されて たっているんだ。",
  },
  NS208: {
    monster_id: "yoritomon",
    course_order: 48,
    story_kids:
      "源頼朝（みなもとのよりとも）が 通ったという いいつたえが ある 坂だよ（ほんとうに 長崎へ きた おはなしは ないんだって）。かたむき 30.5どの、とても 急な 石だんの 坂なんだ。",
  },
  NS209: {
    monster_id: "shuntokun",
    course_order: 49,
    story_kids:
      "桜馬場中学校の 横から 春徳寺へ のぼる 206mの 坂道だよ。1567年ごろ アルメイダが 長崎で はじめて キリスト教を つたえた 場所と いわれ、とちゅうには 日本で はじめて たばこを そだてた「烟草初植地」の 碑も あるんだ。",
  },
  NS210: {
    monster_id: "takengein",
    course_order: 50,
    story_kids:
      "若宮稲荷神社へ つづく 193mの 坂道だよ。秋の おまつりでは 青竹の うえで 演技する「竹ん芸（たけんげい）」が おこなわれ、参道の 上には 柱が 四角い めずらしい「方形の鳥居」が あるんだ。",
  },
  NS211: {
    monster_id: "umakko",
    course_order: 51,
    story_kids:
      "明治15年（1882年）に つくられた 有料道路「日見（ひみ）新道」の 一部だよ。むかし 馬が がけの 下に すべり落ちる ような 急カーブの のぼり坂 だったことから「馬落し坂」と よばれ、馬頭観音も まつられて いるんだ。",
  },
  NS212: {
    monster_id: "haikun",
    course_order: 52,
    story_kids:
      "むかし「庄現桜（しょうげんざくら）」が 咲いていた 坂道だよ。坂の とちゅうには 松尾芭蕉と 向井去来の 俳句の 石碑「渡鳥塚（わたりどりづか）」や、大きな 石塔が 残っているんだ。",
  },
  NS213: {
    monster_id: "zabonmaru",
    course_order: 53,
    story_kids:
      "聖母の騎士教会の下から 日見新道へ あがる 急な 坂道だよ。坂の わきに 長崎特産の 大きな みかん「ザボン」の 木が あることから「ざぼん坂」と 名づけられたんだって。",
  },
  NS214: {
    monster_id: "ooide",
    course_order: 54,
    story_kids:
      "中島川に かかる 大井手橋へ つづく 坂道だよ。川の上流に 大きな 堰（井手）が あったことから「大井手町」と よばれ、『長崎ぶらぶら節』にも うたわれている 坂なんだ。",
  },
  NS215: {
    monster_id: "tsubakin",
    course_order: 55,
    story_kids:
      "稲佐町にある 85mの 坂道だよ。むかしは 石だたみの まわりに たくさんの 椿（つばき）の 木が しげっていて、坂の下には「つばき坂橋」も かかって いたんだって。",
  },
  NS216: {
    monster_id: "sujin",
    course_order: 56,
    story_kids:
      "稲佐小学校の グラウンド北がわを くだる 坂道だよ。むかし 中学校の 生徒たちが、坂ぞいの 家の 表札に「八木さん」「五十嵐さん」など 数字が つく 名前が おおいことから「数字坂」と よびはじめたんだって。",
  },
  NS217: {
    monster_id: "kannain",
    course_order: 57,
    story_kids:
      "江戸時代の 1689年に つくられた「唐人屋敷（とうじんやしき）」へ 通じる 坂道で、「唐人屋敷通り」とも よばれるよ。異国情緒（いこくじょうちょ）の ある 歴史の 道なんだ。",
  },
  NS218: {
    monster_id: "izumokame",
    course_order: 58,
    story_kids:
      "出雲にある 147mの 急な 坂道だよ。むかしは 車や 人が すべらない ように 亀の子の かたちの もようが 道に つけられて いたことから「亀の子坂」と よばれるんだ。",
  },
  NS219: {
    monster_id: "kongoin",
    course_order: 59,
    story_kids:
      "丸山町の むかしの「金剛院（いまの 大崎神社）」へ のぼる 参道だよ。坂の 敷石（しきいし）には、江戸時代から つかわれて きた「風頭石（かざがしらいし）」が いまも 残っているんだ。",
  },
  NS220: {
    monster_id: "mannen",
    course_order: 60,
    story_kids:
      "南が丘町に ある 184mの 坂道だよ。コンクリートの 坂に 車の すべり止めとして 亀の子の もようが つけられていて、「鶴は千年、亀は万年」から「万年坂」と 名づけられたと いわれているよ。",
  },
  NS221: {
    monster_id: "yuzurin",
    course_order: 61,
    story_kids:
      "星取町にある 303mの 坂道だよ。平成4年（1992年）に 自動車学校の 練習用として つくられた 道で、カーブが おおいことと「おたがいに ゆずりあう 心（互譲の心）」から 名づけられたんだって。",
  },
  NS222: {
    monster_id: "yoshiharan",
    course_order: 62,
    story_kids:
      "東山町の 大浦石橋通りから むかしの 北大浦小学校へ のぼる 114mの 石だんの 坂だよ。むかしは「葦原（よしはら）」とも 書いて いたんだって。",
  },
  NS223: {
    monster_id: "gojudan",
    course_order: 63,
    story_kids:
      "吉原坂の 上から さらに のぼる 石だんの 坂だよ。13だん・5だん・53だんの 3つの 階段から できていて、うえからは 長崎港や 稲佐山が とても きれいに 見えるんだ。",
  },
  NS224: {
    monster_id: "kabezan",
    course_order: 64,
    story_kids:
      "東山町にある、かたむき 39.1どの 壁みたいに 急で ほそい 石だんの 坂だよ。のぼりおりが とても 急で こわい ことから「ゆうれい坂」と 名づけられたんだって。",
  },
  NS225: {
    monster_id: "yasashin",
    course_order: 65,
    story_kids:
      "長崎大学歯学部へ つづく 107mの 坂道だよ。もとは「旧長崎医科大学附属病院」が あった 場所で、1945年の 原爆の ときには 爆心地から 約700mの ところに あり、おおきな 被害を うけたんだ。",
  },
  NS226: {
    monster_id: "yadon",
    course_order: 66,
    story_kids:
      "平野町にある 173mの 坂道だよ。むかし 長崎からの 大切な 道だった「浦上街道」の 一部で、坂の 上には 旅人が 泊まる「平野宿（ひらのじゅく）」が あったんだって。",
  },
  NS227: {
    monster_id: "roopun",
    course_order: 67,
    story_kids:
      "江平中学校の てまえに ある 90mの ほそい 坂道だよ。むかし 冬に 坂道が こおった ときは、すべらない ように ロープを はって のぼりおり していたんだって。",
  },
  NS228: {
    monster_id: "yamazaton",
    course_order: 68,
    story_kids:
      "山里小学校の ちかくに ある 57mの 坂道だよ。永井隆博士（ながいたかしはかせ）が 書いた 本『原子雲の下に生きて』の 売上から、桜の木 50本が おくられたことに ちなんで 名づけられたんだ。",
  },
  NS229: {
    monster_id: "shiroyaman",
    course_order: 69,
    story_kids:
      "城山小学校の ちかくに ある 105mの 坂道だよ。永井隆博士の 本『この子を残して』の 売上から おくられた 桜の木が あることから「永井坂」と 名づけられたんだ。",
  },
  NS230: {
    monster_id: "heiwan",
    course_order: 70,
    story_kids:
      "城山町の 通学路に ある 71mの 坂道だよ。永井隆博士から おくられた 桜の 木が あり、のぼり口には 原爆で きずついた 木から 芽を 出して 育った「二股クス（双子クス）」が あるんだ。",
  },
  NS231: {
    monster_id: "kamabokon",
    course_order: 71,
    story_kids:
      "花丘町に ある 138mの 坂道だよ。かまぼこの かたちみたいに、のぼってから くだる ことから「かまぼこ坂」と 名づけられたんだって。一部は「亀の子坂」にも なっているよ。",
  },
  NS232: {
    monster_id: "bukatsun",
    course_order: 72,
    story_kids:
      "千歳町の 西浦上中学校の 西がわから のぼる 115mの 急な 坂道だよ。スポーツ系の 部活の 生徒たちが トレーニングに つかうため、部員たちが「地獄坂」と よんでいるんだって。",
  },
  NS233: {
    monster_id: "kyoshun",
    course_order: 73,
    story_kids:
      "赤迫の 高台に ある 288mの 急な 坂道だよ。自動車学校の 路上教習で つかわれていて、うんてんを 練習する 人たちが ドキドキする 坂なんだって。",
  },
  NS234: {
    monster_id: "akasakon",
    course_order: 74,
    story_kids:
      "赤迫の 市電終点の ちかくに ある 243mの 坂道だよ。車が 通れる 公道としては、長崎で いちばん 急で 長い 坂かもしれないと いわれて いるんだ。",
  },
  NS235: {
    monster_id: "hikokin",
    course_order: 75,
    story_kids:
      "岩屋町の 岩屋竹下公園から 東へ のぼる 18mの 急な 坂道だよ。むかし 子どもたちが「空を 見あげる みたいに 急だ」と いって「ひこうき坂」と よんでいたんだって。",
  },
  NS236: {
    monster_id: "esuji",
    course_order: 76,
    story_kids:
      "滑石（なめし）5丁目から 北栄町へ あがる 126mの 坂道だよ。道の かたちが アルファベットの「S」に にていることから、昭和40年ごろから「S字カーブ」と よばれているんだ。",
  },
  NS237: {
    monster_id: "uchizakan",
    course_order: 77,
    story_kids:
      "長崎市と 時津町の さかいに ある 652mの 坂道だよ。むかし 牛や 馬を むちで 打たないと のぼれない ほどの 難所だったことから「打坂」と よばれたよ。昭和22年の バスの 事故で 乗客を まもった 鬼塚車掌の 記念碑も あるんだ。",
  },
};

async function main() {
  console.log("Reading Excel:", XLSX_PATH);
  const xlsxBuf = fs.readFileSync(XLSX_PATH);
  const entries = readZipEntries(xlsxBuf);
  const sharedStrings = parseSharedStrings(entries.get("xl/sharedStrings.xml").toString("utf8"));
  const sheetPaths = resolveSheetPathsByName(entries);
  const part1Path = sheetPaths.get("長崎の坂part1");
  const sheet2Path = sheetPaths.get("シート2");
  if (!part1Path || !entries.has(part1Path)) {
    throw new Error(`シート「長崎の坂part1」が見つかりません（検出シート: ${[...sheetPaths.keys()].join(", ")}）`);
  }
  if (!sheet2Path || !entries.has(sheet2Path)) {
    throw new Error(`シート「シート2」が見つかりません（検出シート: ${[...sheetPaths.keys()].join(", ")}）`);
  }
  const sheet1Rows = parseSheetRows(entries.get(part1Path).toString("utf8"), sharedStrings);
  const sheet2Rows = parseSheetRows(entries.get(sheet2Path).toString("utf8"), sharedStrings);

  // Build map of sheet2 by normalized name
  const sheet2ByName = new Map();
  for (let i = 1; i < sheet2Rows.length; i++) {
    const r = sheet2Rows[i];
    const name = String(r.B || "").trim();
    if (!name) continue;
    sheet2ByName.set(normalizeName(name), {
      name,
      furigana: String(r.C || "").trim(),
      place: String(r.D || "").trim(),
      story: String(r.E || "").trim(),
      origin: String(r.F || "").trim(),
      aliases: String(r.G || "").trim(),
      gradient: String(r.H || "").trim(),
      angle: String(r.I || "").trim(),
    });
  }

  // Parse sheet1 valid rows (NSxxx)
  const slopes = [];
  for (let i = 1; i < sheet1Rows.length; i++) {
    const r = sheet1Rows[i];
    const id = String(r.A || "").trim();
    const name = String(r.B || "").trim();
    if (!id || !name) continue;

    const norm = normalizeName(name);
    const s2 = sheet2ByName.get(norm);

    const furigana = String(r.C || "").trim() || (s2 ? s2.furigana : "");
    // Prefer sheet2 for place and origin when sheet1 is empty or sheet2 has fuller detail
    let place = String(r.D || "").trim();
    if (s2 && s2.place && (!place || place === "-" || place === "なし")) {
      place = s2.place;
    }
    const story = String(r.E || "").trim() || (s2 ? s2.story : "");
    let originRaw = String(r.F || "").trim();
    if (s2 && s2.origin && (!originRaw || originRaw === "-" || originRaw === "なし")) {
      originRaw = s2.origin;
    }
    const origin = originRaw && originRaw !== "-" && originRaw !== "なし" ? originRaw : null;

    let aliasRaw = String(r.G || "").trim();
    if ((!aliasRaw || aliasRaw === "-" || aliasRaw === "なし") && s2 && s2.aliases) {
      aliasRaw = s2.aliases;
    }
    const aliases = parseAliases(aliasRaw);

    const gradRaw = String(r.H || "").trim() || (s2 ? s2.gradient : "");
    const angleRaw = String(r.I || "").trim() || (s2 ? s2.angle : "");
    const gradient = parseGradientValue(gradRaw);
    const { angle_deg, difficulty } = parseAngleAndDifficulty(angleRaw);

    const lat = parseFloat(r.J);
    const lng = parseFloat(r.K);
    const gameNum = parseInt(String(r.N || "").trim(), 10);

    const sampleMeta = SAMPLE_META[id] || null;

    slopes.push({
      id,
      name,
      furigana,
      aliases,
      place,
      gradient,
      angle_deg,
      difficulty,
      point: {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      },
      route: [],
      extra_routes: [],
      length_m: 0,
      story,
      origin,
      story_kids: sampleMeta ? sampleMeta.story_kids : null,
      is_sample: Boolean(sampleMeta),
      monster_id: sampleMeta ? sampleMeta.monster_id : null,
      course_order: sampleMeta ? sampleMeta.course_order : null,
      map_number: Number.isFinite(gameNum) ? gameNum : null,
    });
  }

  console.log(`Parsed ${slopes.length} Excel slopes.`);

  console.log("Fetching KML...");
  const kmlText = await fetchText(KML_URL);
  const kmlLines = parseKmlPlacemarks(kmlText);
  console.log(`Parsed ${kmlLines.length} KML lines.`);

  // Match each KML line to the best Excel slope by name + nearest distance
  const matchedLines = new Set();
  for (let li = 0; li < kmlLines.length; li++) {
    const line = kmlLines[li];
    const lineNorm = normalizeName(line.name);
    const lineBase = baseName(line.name);

    // Prioritize exact normalized name match before falling back to base name
    let candidates = slopes.filter((s) => normalizeName(s.name) === lineNorm);
    if (candidates.length === 0) {
      candidates = slopes.filter((s) => baseName(s.name) === lineBase);
    }
    if (candidates.length === 0) {
      // Fallback: check substring match
      candidates = slopes.filter(
        (s) =>
          normalizeName(s.name).includes(lineBase) ||
          lineBase.includes(baseName(s.name))
      );
    }

    let bestSlope = null;
    let bestDist = Infinity;
    const pool = candidates.length > 0 ? candidates : slopes;
    for (const s of pool) {
      const d = routeMinDistanceToPoint(line.coords, s.point.lat, s.point.lng);
      if (d < bestDist) {
        bestDist = d;
        bestSlope = s;
      }
    }

    if (bestSlope && (candidates.length > 0 || bestDist < 150)) {
      if (bestSlope.route.length === 0) {
        bestSlope.route = line.coords;
      } else {
        bestSlope.extra_routes.push(line.coords);
      }
      matchedLines.add(li);
    } else {
      console.warn(
        `Unmatched KML line: "${line.name}" (best=${bestSlope?.name}, dist=${Math.round(bestDist)}m)`
      );
    }
  }

  // Compute length_m for all slopes
  let missingRouteCount = 0;
  for (const s of slopes) {
    if (s.route.length > 0) {
      let len = computeRouteLength(s.route);
      for (const er of s.extra_routes) {
        len += computeRouteLength(er);
      }
      s.length_m = Math.round(len);
    } else {
      missingRouteCount++;
      s.route = [[s.point.lat, s.point.lng]];
    }
    if (s.extra_routes.length === 0) {
      delete s.extra_routes;
    }
  }

  // Fill fallback map_number only if Excel column N was missing
  const usedNums = new Set(slopes.map((s) => s.map_number).filter((n) => Number.isFinite(n)));
  let nextNum = 1;
  for (const s of [...slopes].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!Number.isFinite(s.map_number)) {
      while (usedNums.has(nextNum)) nextNum++;
      s.map_number = nextNum;
      usedNums.add(nextNum);
    }
  }

  // Trim overlapping segments around Oranda-zaka (#31/#35 vs #32/#34) while keeping all 77 slopes
  const s129 = slopes.find((s) => s.id === "NS129");
  if (s129) {
    s129.point = { lat: 32.738399, lng: 129.872733 };
    s129.route = [
      [32.738399, 129.872733],
      [32.738363, 129.872802],
      [32.738341, 129.87286],
      [32.738289, 129.87316],
      [32.738071, 129.873429],
    ];
    delete s129.extra_routes;
    s129.length_m = Math.round(computeRouteLength(s129.route));
  }
  const s133 = slopes.find((s) => s.id === "NS133");
  if (s133 && s133.route.length >= 13) {
    s133.route = [...s133.route.slice(0, 13), [32.735428, 129.873408]];
    s133.length_m = Math.round(computeRouteLength(s133.route));
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(slopes, null, 2), "utf8");

  console.log(`Wrote ${slopes.length} slopes to ${OUT_PATH}`);
  console.log(`Matched KML lines: ${matchedLines.size}/${kmlLines.length}, missingRouteCount=${missingRouteCount}`);
  for (const s of slopes.filter((x) => x.is_sample)) {
    console.log(
      `  Sample [${s.course_order}] ${s.id} ${s.name}: routePts=${s.route.length}, length_m=${s.length_m}, angle=${s.angle_deg}, diff=${s.difficulty}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
