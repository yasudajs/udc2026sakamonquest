import { MONSTERS, renderMonsterSvg } from "../monsters.js";
import { playClear, playEncounter } from "../sound.js";
import { startMarumaruGame } from "./marumaru.js";
import { startHoshiminGame } from "./hoshimin.js";
import { startGontabuntaGame } from "./gontabunta.js";
import { startRyuryuGame } from "./ryuryu.js";
import { startIdoidoGame } from "./idoido.js";
import { startShinobinGame } from "./shinobin.js";
import { startMakimonGame } from "./makimon.js";
import { startChachamaruGame } from "./chachamaru.js";
import { startChurippunGame } from "./churippun.js";
import { startPintokoGame } from "./pintoko.js";
import { startJanpunGame } from "./janpun.js";
import { startSasayanGame } from "./sasayan.js";
import { startKenchonGame } from "./kenchon.js";
import { startPinkoroGame } from "./pinkoro.js";
import { startTorotoronGame } from "./torotoron.js";
import { startNagasakanGame } from "./nagasakan.js";
import { startSpinmaruGame } from "./spinmaru.js";
import { startRokkakunGame } from "./rokkakun.js";
import { startTamazononGame } from "./tamazonon.js";
import { startHeifurinGame } from "./heifurin.js";
import { startChikokunGame } from "./chikokun.js";
import { startToriimaruGame } from "./toriimaru.js";
import { startFukkuranGame } from "./fukkuran.js";
import { startRyomanGame } from "./ryoman.js";
import { startAmemiGame } from "./amemi.js";
import { startRochinGame } from "./rochin.js";
import { startMatsurinGame } from "./matsurin.js";
import { startUrakomonGame } from "./urakomon.js";
import { startInorinGame } from "./inorin.js";
import { startAioinGame } from "./aioin.js";
import { startIshibashinGame } from "./ishibashin.js";
import { startJokoinGame } from "./jokoin.js";
import { startBattenGame } from "./batten.js";
import { startKassuinGame } from "./kassuin.js";
import { startKiridoshinGame } from "./kiridoshin.js";
import { startKonsuinGame } from "./konsuin.js";
import { startDondonGame } from "./dondon.js";
import { startPurunGame } from "./purun.js";
import { startKaminonGame } from "./kaminon.js";
import { startBilibirinGame } from "./bilibirin.js";
import { startBungonGame } from "./bungon.js";
import { startBaikonGame } from "./baikon.js";
import { startIchibanGame } from "./ichiban.js";
import { startShokuninGame } from "./shokunin.js";
import { startKamenokonGame } from "./kamenokon.js";
import { startMirusunGame } from "./mirusun.js";
import { startOribenGame } from "./oriben.js";
import { startYoritomonGame } from "./yoritomon.js";
import { startShuntokunGame } from "./shuntokun.js";
import { startTakengeinGame } from "./takengein.js";
import { startUmakkoGame } from "./umakko.js";
import { startHaikunGame } from "./haikun.js";
import { startZabonmaruGame } from "./zabonmaru.js";
import { startOoideGame } from "./ooide.js";
import { startTsubakinGame } from "./tsubakin.js";
import { startSujinGame } from "./sujin.js";
import { startKannainGame } from "./kannain.js";
import { startIzumokameGame } from "./izumokame.js";
import { startKongoinGame } from "./kongoin.js";
import { startMannenGame } from "./mannen.js";
import { startYuzurinGame } from "./yuzurin.js";
import { startYoshiharanGame } from "./yoshiharan.js";
import { startGojudanGame } from "./gojudan.js";
import { startKabezanGame } from "./kabezan.js";
import { startYasashinGame } from "./yasashin.js";
import { startYadonGame } from "./yadon.js";
import { startRoopunGame } from "./roopun.js";
import { startYamazatonGame } from "./yamazaton.js";
import { startShiroyamanGame } from "./shiroyaman.js";
import { startHeiwanGame } from "./heiwan.js";
import { startKamabokonGame } from "./kamabokon.js";
import { startBukatsunGame } from "./bukatsun.js";
import { startKyoshunGame } from "./kyoshun.js";
import { startAkasakonGame } from "./akasakon.js";
import { startHikokinGame } from "./hikokin.js";
import { startEsujiGame } from "./esuji.js";
import { startUchizakanGame } from "./uchizakan.js";

const GAME_RUNNERS = {
  marumaru: {
    title: "まるまるを さがせ！",
    rule: "石だたみの マンホールの ふたから、すこし ようすが ちがう「まるまる」を 3かい 見つけよう！",
    start: startMarumaruGame,
  },
  hoshimin: {
    title: "あかりを ともそう",
    rule: "くらい 坂道で、あかりが 光る じゅんばんを おぼえて、おなじ じゅんばんで タップしよう（3かい 成功で クリア）！",
    start: startHoshiminGame,
  },
  gontabunta: {
    title: "なかなおり大作戦",
    rule: "けんか中の ごんたと ぶんたの おはなしを 聞いて、なかなおり できる ことばを 3つ えらぼう！",
    start: startGontabuntaGame,
  },
  ryuryu: {
    title: "たいけつ！タイミング勝負",
    rule: "「よーい…」の あと、光る 合図が 出たら すばやく タップ！3かい しょうぶで 合計タイムを きそうよ。",
    start: startRyuryuGame,
  },
  idoido: {
    title: "井戸の なぞなぞ",
    rule: "代官坂の ひみつに ついて、いどいどが 出す 3つの なぞなぞに こたえよう！まちがえても だいじょうぶ。",
    start: startIdoidoGame,
  },
  shinobin: {
    title: "こっそり しのび足！",
    rule: "ちょうちんが よそ見している あいだに「こっそり すすむ！」をタップ！10ぽ すすめば クリアだよ。",
    start: startShinobinGame,
  },
  makimon: {
    title: "坂道を きれいに しよう！",
    rule: "坂道に おちている 6しゅるいの なかから、おだいに でた 3しゅるいだけを ぜんぶ タップして かたづけよう！",
    start: startMakimonGame,
  },
  chachamaru: {
    title: "お茶屋の おもてなし！",
    rule: "おきゃくさんの ちゅうもんを よく 見て、お茶と おかしを 2つ えらんで おもてなし しよう！",
    start: startChachamaruGame,
  },
  churippun: {
    title: "オランダ 絵あわせ！",
    rule: "8まいの カードを めくって、おなじ 絵の ペアを 4くみ ぜんぶ 見つけよう！",
    start: startChurippunGame,
  },
  pintoko: {
    title: "ぴんとこ どっこいしょ！坂のぼり",
    rule: "652mの 長い 坂を「ぴんとこ！どっこいしょ！」ボタンの タップで 元気に のぼりきろう！",
    start: startPintokoGame,
  },
  janpun: {
    title: "ちこく回避！急坂ジャンプダッシュ",
    rule: "うごく ゲージが みどりの ゾーンに きた タイミングで「⛷️ 大ジャンプ！」をタップしよう！3かい 成功で 90mの 急坂を のぼりきるよ。",
    start: startJanpunGame,
  },
  sasayan: {
    title: "ひそひそ ささやき聞きとり！",
    rule: "ささやんが 1もじずつ ささやく ことばを よく 見て、あてはまる ことばを えらぼう（3もん 正解で クリア）！聞きのがしても もういちど 聞けるよ。",
    start: startSasayanGame,
  },
  kenchon: {
    title: "県庁坂 バス安全うんてん！",
    rule: "375mの バス通りを 安全に はしろう！信号や 標識を よく 見て、「🚌 すすむ」か「🛑 とまる」を 5かい 正しく えらべば ゴールだよ！",
    start: startKenchonGame,
  },
  pinkoro: {
    title: "下駄（げた）で ぴょんぴょん 石だたみ！",
    rule: "ピンコロ石の すきまに 下駄が はさまらないように、「🟫 平らな石」だけを 5かい タップして 99m わたろう！",
    start: startPinkoroGame,
  },
  torotoron: {
    title: "のんびり トロトロ ペース歩き！",
    rule: "あせらず ゆっくり！「🐌 ゆっくり いっぽ」を タップして、メーターを みどりの ゾーンに 保ちながら 89m あるこう！",
    start: startTorotoronGame,
  },
  nagasakan: {
    title: "73だん！ひだり・みぎ 石だんかけあがり",
    rule: "「🦶 ひだり」と「🦶 みぎ」の ボタンを 交互に タップして、諏訪神社の 73だんの 石だんを かけあがろう！",
    start: startNagasakanGame,
  },
  spinmaru: {
    title: "ホイルスピンに 気をつけろ！急坂ドライブ",
    rule: "「🚗 アクセル」で 59mの 急坂を のぼろう！タイヤの ねつが 85%に なるまえに「🧊 冷やす」で 冷やしてね。",
    start: startSpinmaruGame,
  },
  rokkakun: {
    title: "6つの くねくねカーブを まがりきれ！",
    rule: "おだいの むきに あわせて「⬅️ ひだり」「⬆️ まっすぐ」「➡️ みぎ」をタップして、6つの カーブ（771m）を まがりきろう！",
    start: startRokkakunGame,
  },
  tamazonon: {
    title: "和の 石だたみ パズル！",
    rule: "「1」から じゅんばんに 数字の 石だたみを タップして、うつくしい 和の 石だんを 2ステージ 完成させよう！",
    start: startTamazononGame,
  },
  heifurin: {
    title: "シャンシャン！御幣（ごへい）ふり リズム",
    rule: "へいふりんの 御幣（ごへい）が かたむく むきを よく 見て、「↖ ひだり」「⬆ うえ」「↗ みぎ」を 6かい 正しく タップしよう！",
    start: startHeifurinGame,
  },
  chikokun: {
    title: "めざましダッシュ！ちこく回避ラン",
    rule: "いしや みずたまりを よけて、あいている 道の「🏃 はしる」を タップ！10秒の チャイムが なるまえに 72m はしりきろう！",
    start: startChikokunGame,
  },
  toriimaru: {
    title: "大鳥居（おおとりい）の 石はこび！みんなで せーの！",
    rule: "「✨ シャン！せーの！」の 合図が でたら「🪨 せーの！ひっぱる！」をタップ！5かい 息を あわせて 320m はこびきろう！",
    start: startToriimaruGame,
  },
  fukkuran: {
    title: "おなかに 力！ふっくらん パワーチャージ",
    rule: "「💨 力を ためる！」を 5かい タップして パワー100%に しよう！たまったら「🚀 ふんばりジャンプ！」を 3かい きめて 231m のぼりきろう！",
    start: startFukkuranGame,
  },
  ryoman: {
    title: "亀山社中！貿易の つみこみ大作戦",
    rule: "りょうまんの おねがいを よく 読んで、貿易の しなものを 4かい ただしく 船に つみこもう！",
    start: startRyomanGame,
  },
  amemi: {
    title: "やさしい ゆうれいの 水あめ集め！",
    rule: "あちこちに あらわれる「🍬 水あめ」を 6こ タップして 集めよう！ちょうちんは さわらないでね。",
    start: startAmemiGame,
  },
  rochin: {
    title: "ロチの 羽ペン！ことばパズル",
    rule: "ヒントを 見て、もじを 1もじ目から じゅんばんに タップしよう！3つの ことばを 完成させれば クリアだよ。",
    start: startRochinGame,
  },
  matsurin: {
    title: "松ヶ枝（まつがえ）ぐんぐん 育てよう！",
    rule: "まつりんが ほしい「💧 水やり」「☀️ おひさま」「🎵 おうえん」を 6かい あげて、りっぱな 松の木に 育てよう！",
    start: startMatsurinGame,
  },
  urakomon: {
    title: "ひみつの 裏道・ガス灯かぞえ！",
    rule: "暗い うら道で 一瞬だけ 光る ガス灯（💡）の かずを かぞえよう！3もん 正解で クリアだよ。",
    start: startUrakomonGame,
  },
  inorin: {
    title: "祈りの 三角ゾーン！3つの 音あわせ",
    rule: "教会・お寺・神社の 3つの 音が 鳴る じゅんばんを おぼえて、おなじ じゅんばんで タップしよう（3ステージで クリア）！",
    start: startInorinGame,
  },
  aioin: {
    title: "体力作り坂 222段 チャレンジ！",
    rule: "体力を 見ながら「🏃 一気に」「🚶 コツコツ」で 石だんを のぼろう！つかれたら「🥤 水分ほきゅう」して 222段をめざそう。",
    start: startAioinGame,
  },
  ishibashin: {
    title: "世界のみんなと あいさつクイズ！",
    rule: "いろんな 国の あいさつを 見て、どこの 国の ことばか 3もん 当ててみよう！",
    start: startIshibashinGame,
  },
  jokoin: {
    title: "石だたみの 坂・マナーまるばつクイズ！",
    rule: "誠孝院の坂（ジョーコインの坂）の ルールや ひみつに ついて、「⭕ まる」か「❌ ばつ」で 4もん こたえよう！",
    start: startJokoinGame,
  },
  batten: {
    title: "長崎べん ばってんクイズ！",
    rule: "ばってんが だす 長崎べんクイズに 3もん 正解して、147段の バッテン坂を のぼりきろう！",
    start: startBattenGame,
  },
  kassuin: {
    title: "オランダ坂の ベストショット撮影！",
    rule: "うごく 🏫 が みどりの わくに きたら「📷 パシャッ！」をタップ！3まい きれいな 写真を とろう。",
    start: startKassuinGame,
  },
  kiridoshin: {
    title: "岩を きりひらけ！切通しづくり",
    rule: "「⛏️ コンコン！」を タップして 3つの 大きな 岩を くだき、408mの 切通しの坂を ひらこう！",
    start: startKiridoshinGame,
  },
  konsuin: {
    title: "領事館の スタンプおし！",
    rule: "おてがみの おねがいに あわせて、あか・あお・きいろの スタンプを 5かい 正しく おそう！",
    start: startKonsuinGame,
  },
  dondon: {
    title: "あめの 日の どんどん水たまりジャンプ！",
    rule: "浅い 水たまりは「🚶 すすむ」、深い 水たまりは「🦘 ジャンプ！」を えらんで 114m わたりきろう！",
    start: startDondonGame,
  },
  purun: {
    title: "クロールで スイスイ！プール坂",
    rule: "「ひだり手 → みぎ手 → いきつぎ」の じゅんばんで タップして、65mの プール坂を およぎきろう！",
    start: startPurunGame,
  },
  kaminon: {
    title: "上の坂 608m バス停スタンプラリー！",
    rule: "4つの バス停で「⬆️ 上へ のぼる！」を 見つけて タップし、608mの 上の坂を のぼりきろう！まちがえると 1つ まえの バス停に もどるから きをつけてね！",
    start: startKaminonGame,
  },
  bilibirin: {
    title: "長崎No.1 急坂35%！でんきパワー充電！",
    rule: "光っている「⚡ 充電！」を 2つずつ タップして 5かい フルチャージし、180mの 変電所の坂を のぼろう！",
    start: startBilibirinGame,
  },
  bungon: {
    title: "おいなりさんの 宝さがし！",
    rule: "4つの とうろうの どこに 🦊✨ が かくれたか よく 見て、3かい 当てよう！",
    start: startBungonGame,
  },
  baikon: {
    title: "梅の花を 咲かせよう！街並みづくり",
    rule: "6つの つぼみを 2かいずつ タップして 満開の 梅の花に しよう！",
    start: startBaikonGame,
  },
  ichiban: {
    title: "勝山市場の おかいもの上手！",
    rule: "おきゃくさんの ちゅうもんを よく 見て、ぴったりの 品物を 4かい タップして わたそう！",
    start: startIchibanGame,
  },
  shokunin: {
    title: "松森天満宮・職人さん道具あわせ！",
    rule: "職人さんが お仕事で つかう 道具を 4もん 正しく えらぼう！",
    start: startShokuninGame,
  },
  kamenokon: {
    title: "亀の子いしを さがして わたろう！",
    rule: "「🐢 亀の子いし」だけを 5かい タップして 94mの 亀の子坂を わたろう！",
    start: startKamenokonGame,
  },
  mirusun: {
    title: "ミルスの坂・ABC アルファベットあわせ！",
    rule: "大文字の アルファベットと ペアになる 小文字を 4もん えらぼう！",
    start: startMirusunGame,
  },
  oriben: {
    title: "織部灯籠（おりべとうろう）の あかりリレー！",
    rule: "1ばんから 5ばんまで じゅんばんに「🔥」の 織部灯籠を タップして あかりを ともそう！",
    start: startOribenGame,
  },
  yoritomon: {
    title: "傾斜30.5度！頼朝坂 16m いっきのぼり！",
    rule: "急な 坂で ずり落ちないように「⚔️ えいっ！のぼる！」を 連打して 16m かけあがろう！",
    start: startYoritomonGame,
  },
  shuntokun: {
    title: "春徳寺の坂・歴史タイムトラベル！",
    rule: "春徳寺の坂に まつわる 歴史クイズに 3もん 正解して 206mを のぼりきろう！",
    start: startShuntokunGame,
  },
  takengein: {
    title: "若宮稲荷・竹ん芸（たけんげい）バランス！",
    rule: "「⬅️ ひだりへ」「➡️ みぎへ」を タップして、🦊を みどりの ゾーンに 保ちながら 193m すすめよう！",
    start: startTakengeinGame,
  },
  umakko: {
    title: "お馬さんの 急カーブ安全あるき！",
    rule: "急カーブは「🐴 ゆっくり」、まっすぐな道は「🏇 パカパカ」を えらんで 158m 安全に 歩こう！",
    start: startUmakkoGame,
  },
  haikun: {
    title: "五・七・五！俳句（はいく）づくり",
    rule: "庄現坂の お題に あわせて 5もじの ことばを えらび、3つの 俳句を 完成させよう！",
    start: startHaikunGame,
  },
  zabonmaru: {
    title: "ころころ ザボンを キャッチ！",
    rule: "ころがってくる「🍊 ザボン！」を 5つ タップして キャッチしよう！",
    start: startZabonmaruGame,
  },
  ooide: {
    title: "ぶらぶら節・しゃみせんリズム！",
    rule: "お題に あわせて「テン！」「トン！」「シャン！」の しゃみせんを 6かい 鳴らそう！",
    start: startOoideGame,
  },
  tsubakin: {
    title: "まっかな 椿（つばき）を さがそう！",
    rule: "葉っぱの なかに かくれた「🌺 椿」を 見つけて タップしよう（3ステージで クリア）！",
    start: startTsubakinGame,
  },
  sujin: {
    title: "表札（ひょうさつ）に かくれた 数字を たそう！",
    rule: "表札の 漢字に はいった 数字を たしざんして、4もん 正解しよう！",
    start: startSujinGame,
  },
  kannain: {
    title: "唐人屋敷通り・ランタンあかりつけ！",
    rule: "オレンジ色に ひかる「✨ ともす！」を タップして 6つの ランタンに あかりを ともそう！",
    start: startKannainGame,
  },
  izumokame: {
    title: "すべり止めペッタン！亀の子もようづくり",
    rule: "「🧊 つるつる」な 坂道を ぜんぶ タップして、6つの 🐢すべり止めを つけよう！",
    start: startIzumokameGame,
  },
  kongoin: {
    title: "風頭石（かざがしらいし）みがき！",
    rule: "「🧽 みがく！」を タップして 4つの 風頭石を ぴかぴかに みがきあげよう！",
    start: startKongoinGame,
  },
  mannen: {
    title: "つるは千年・かめは万年！おめでたペア",
    rule: "「🦢 つる」なら 千年、「🐢 かめ」なら 万年を 6かい ただしく タップしよう！",
    start: startMannenGame,
  },
  yuzurin: {
    title: "ゆずりあい！まるい坂ドライブ",
    rule: "せまい カーブや おうだんほどうを 見て、「🤝 ゆずる」か「🚗 すすむ」を 5かい 正しく えらぼう！",
    start: startYuzurinGame,
  },
  yoshiharan: {
    title: "あし原の 風にのって 石だんのぼり！",
    rule: "「🍃 おい風！」に なった タイミングで「🥾 ぐんっと のぼる！」を 6かい タップしよう！",
    start: startYoshiharanGame,
  },
  gojudan: {
    title: "13段・5段・53段！3つの階段たしざん",
    rule: "3つの 階段の 段数を たしざんして、71段 ぜんぶ のぼりきろう！",
    start: startGojudanGame,
  },
  kabezan: {
    title: "壁みたいな 39度の石段！てすりつかまり登り",
    rule: "オレンジ色に ひかる てすりを 8かい つかんで、80mの ゆうれい坂を 安全に のぼりきろう！",
    start: startKabezanGame,
  },
  yasashin: {
    title: "やさしさ おとどけ！思いやりハート",
    rule: "こまっている 人の おはなしを 聞いて、ぴったりの 思いやりを 5つ とどけよう！",
    start: startYasashinGame,
  },
  yadon: {
    title: "平野宿（ひらのじゅく）の おもてなし！",
    rule: "4人の たびびとの おねがいを 聞いて、ほしい ものを タップして おもてなし しよう！",
    start: startYadonGame,
  },
  roopun: {
    title: "こおった 坂道！ロープを つかんで のぼろう",
    rule: "「🪢 ロープをつかむ」と「🥾 いっぽのぼる」を 交互に タップして 90m のぼりきろう！",
    start: startRoopunGame,
  },
  yamazaton: {
    title: "山里の 桜を 50本 咲かせよう！",
    rule: "5つの「🌳 10本」を 2かいずつ タップして、50本の 桜を 満開に しよう！",
    start: startYamazatonGame,
  },
  shiroyaman: {
    title: "ひらひら 桜の 花びらキャッチ！",
    rule: "ひらひら まう「🌸 花びら」を 6まい タップして キャッチしよう！",
    start: startShiroyamanGame,
  },
  heiwan: {
    title: "二股クスと 平和の 折り鶴づくり！",
    rule: "5まいの おりがみを 2かいずつ タップして、平和の 折り鶴を 完成させよう！",
    start: startHeiwanGame,
  },
  kamabokon: {
    title: "のぼって おりて！かまぼこ坂ラン",
    rule: "かまぼこの かたちみたいに、のぼり坂は「⬆️ のぼる！」、くだり坂は「⬇️ おりる！」を 6かい タップしよう！",
    start: startKamabokonGame,
  },
  bukatsun: {
    title: "部活トレーニング！3しゅもくチャレンジ",
    rule: "ダッシュ・ジャンプ・ガッツポーズの 3しゅもくを 4かいずつ タップして 115mの 地獄坂を のぼりきろう！",
    start: startBukatsunGame,
  },
  kyoshun: {
    title: "坂道発進（さかみちはっしん）マスター！",
    rule: "「🛑 ブレーキ → ⚙️ ギア → 🚗 アクセル」の じゅんばんで 4かい 坂道発進を きめよう！",
    start: startKyoshunGame,
  },
  akasakon: {
    title: "おさんぽロープで みんなで のぼろう！",
    rule: "手を あげている おともだち「✋ つなぐ！」を 5にん ぜんぶ タップして 243m のぼりきろう！",
    start: startAkasakonGame,
  },
  hikokin: {
    title: "大空へ ビューン！紙ひこうきとばし",
    rule: "✈️が みどりの ゾーンに きた タイミングで「✈️ とばす！」を 3かい タップしよう！",
    start: startHikokinGame,
  },
  esuji: {
    title: "くねくね S字カーブ なぞりドライブ！",
    rule: "S字の 道に ならんだ「1」から「6」を じゅんばんに タップして 2ステージ クリアしよう！",
    start: startEsujiGame,
  },
  uchizakan: {
    title: "打坂峠 652m！あんぜん車掌さん",
    rule: "バスを まもる あんぜん車掌さんとして、5つの 安全確認を ただしく クリアしよう！",
    start: startUchizakanGame,
  },
};

let activeCleanup = null;

export function cleanupActiveGame() {
  if (typeof activeCleanup === "function") {
    try {
      activeCleanup();
    } catch {
      // ignore cleanup error
    }
  }
  activeCleanup = null;
}

export function renderEncounterHtml(slope) {
  const monster = MONSTERS[slope.monster_id];
  playEncounter();
  return `
    <div class="modal-header">
      <h2 class="modal-title">✨ さかもんが あらわれた！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};">
      ${renderMonsterSvg(monster.id, monster.id === "gontabunta" ? "angry" : "default")}
      <div style="font-size:1.3rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
        ${monster.fullNameHtml}
      </div>
      <div style="font-size:0.88rem;color:#4b5563;">
        <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
      </div>
    </div>
    <div class="speech-box">${monster.intro}</div>
    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--xl" data-act="open-rule" data-arg="${slope.id}">
        さかもんと <ruby>遊<rt>あそ</rt></ruby>ぶ！
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function renderRuleHtml(slope) {
  const monster = MONSTERS[slope.monster_id];
  const game = GAME_RUNNERS[slope.monster_id];
  return `
    <div class="modal-header">
      <h2 class="modal-title">🎮 ${game.title}</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};">
      ${renderMonsterSvg(monster.id, "default")}
      <div style="font-size:1.3rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
        ${monster.fullNameHtml}
      </div>
      <div style="font-size:0.88rem;color:#4b5563;">
        <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
      </div>
    </div>
    <div class="speech-box">${game.rule}</div>
    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--xl" data-act="start-game" data-arg="${slope.id}">
        スタート！
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function mountMinigame({ container, slope, onComplete }) {
  cleanupActiveGame();
  try {
    const game = GAME_RUNNERS[slope.monster_id];
    if (!game) throw new Error(`未知のゲームです: ${slope.monster_id}`);

    container.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">🎮 ${game.title}</h2>
        <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
      </div>
      <div id="game-stage"></div>
    `;
    const stage = container.querySelector("#game-stage");
    const cleanup = game.start({
      stage,
      slope,
      finish: (extra = {}) => {
        cleanupActiveGame();
        playClear();
        onComplete(slope, extra);
      },
    });
    if (typeof cleanup === "function") {
      activeCleanup = cleanup;
    }
  } catch (err) {
    container.innerHTML = renderErrorHtml(
      `ゲームの じゅんび中に エラーが おきたよ。（${err?.message || "不明なエラー"}）`
    );
  }
}

export function renderResultHtml(slope, extra = {}) {
  const monster = MONSTERS[slope.monster_id];
  const msg =
    extra.won && monster.winText ? monster.winText : monster.clearText;

  return `
    <div class="modal-header">
      <h2 class="modal-title">🎉 クリア！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="monster-stage" style="background:${monster.themeBg};">
      ${renderMonsterSvg(monster.id, "happy")}
      <div style="font-size:1.25rem;font-weight:800;color:${monster.themeColor};margin-top:6px;">
        ${monster.fullNameHtml} が なかまに なった！
      </div>
      <div style="font-size:0.88rem;color:#4b5563;">
        <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
      </div>
    </div>
    <div class="speech-box">
      ${msg}
      ${extra.summary ? `<div style="margin-top:8px;font-size:0.9rem;color:#4b5563;">${extra.summary}</div>` : ""}
    </div>
    <div class="stack-actions">
      <button type="button" class="btn btn--green btn--xl" data-act="open-card" data-arg="${slope.id}">
        📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カードを よむ
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        ちずに もどる
      </button>
    </div>
  `;
}

export function renderStoryCardHtml(slope, mode = "kids") {
  const monster = MONSTERS[slope.monster_id];
  const isKids = mode === "kids";

  return `
    <div class="modal-header">
      <h2 class="modal-title">📜 <ruby>坂<rt>さか</rt></ruby>の <ruby>物語<rt>ものがたり</rt></ruby>カード</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>

    <div class="card-box">
      <div style="display:flex;align-items:center;gap:12px;">
        <div style="width:72px;height:72px;flex-shrink:0;">
          ${renderMonsterSvg(monster.id, "happy")}
        </div>
        <div>
          <h3 style="margin:0;font-size:1.25rem;">
            <ruby>${slope.name}<rt>${slope.furigana}</rt></ruby>
          </h3>
          ${slope.aliases.length > 0 ? `<div style="font-size:0.84rem;color:#6b7280;">別名: ${slope.aliases.join("、")}</div>` : ""}
          <div style="font-size:0.84rem;color:#6b7280;">
            ${slope.place ? `${slope.place} / ` : ""}約${slope.length_m}m / ${slope.difficulty}
          </div>
        </div>
      </div>

      <div class="card-tabs">
        <button type="button" class="tab-btn ${isKids ? "tab-btn--active" : ""}"
          data-act="card-mode" data-arg="${slope.id}:kids">やさしい文</button>
        <button type="button" class="tab-btn ${!isKids ? "tab-btn--active" : ""}"
          data-act="card-mode" data-arg="${slope.id}:orig">大人の<ruby>原文<rt>げんぶん</rt></ruby></button>
      </div>

      <div class="story-panel">
        ${isKids ? (slope.story_kids || slope.story) : slope.story}
      </div>

      ${
        slope.origin
          ? `<div style="margin-top:10px;padding:10px 12px;background:#fef3c7;border-radius:12px;font-size:0.9rem;">
               <strong>名前の <ruby>由来<rt>ゆらい</rt></ruby>:</strong> ${slope.origin}
             </div>`
          : ""
      }
    </div>

    <div class="stack-actions">
      <button type="button" class="btn btn--primary btn--lg" data-act="open-rule" data-arg="${slope.id}">
        もういちど ミニゲームで <ruby>遊<rt>あそ</rt></ruby>ぶ
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="open-zukan">
        📖 <ruby>図鑑<rt>ずかん</rt></ruby>を みる
      </button>
      <button type="button" class="btn btn--ghost btn--lg" data-act="close-modal">
        🗺️ ちずを みる
      </button>
    </div>
  `;
}

export function renderErrorHtml(message) {
  return `
    <div class="modal-header">
      <h2 class="modal-title">おっと！</h2>
      <button type="button" class="close-x" data-act="close-modal" aria-label="とじる">✕</button>
    </div>
    <div class="speech-box">${message}</div>
    <button type="button" class="btn btn--primary btn--xl" data-act="close-modal">
      ちずに <ruby>戻<rt>もど</rt></ruby>る
    </button>
  `;
}
