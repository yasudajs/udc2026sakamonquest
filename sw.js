const CACHE_NAME = "sakamon-quest-v1.5.13";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./data/slopes.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon.svg",
  "./js/app.js",
  "./js/map.js",
  "./js/monsters.js",
  "./js/qrcode.js",
  "./js/rewards.js",
  "./js/sound.js",
  "./js/storage.js",
  "./js/zukan.js",
  "./js/games/common.js",
  "./js/games/gontabunta.js",
  "./js/games/hoshimin.js",
  "./js/games/idoido.js",
  "./js/games/marumaru.js",
  "./js/games/ryuryu.js",
  "./js/games/shinobin.js",
  "./js/games/makimon.js",
  "./js/games/chachamaru.js",
  "./js/games/churippun.js",
  "./js/games/pintoko.js",
  "./js/games/janpun.js",
  "./js/games/sasayan.js",
  "./js/games/kenchon.js",
  "./js/games/pinkoro.js",
  "./js/games/torotoron.js",
  "./js/games/nagasakan.js",
  "./js/games/spinmaru.js",
  "./js/games/rokkakun.js",
  "./js/games/tamazonon.js",
  "./js/games/heifurin.js",
  "./js/games/chikokun.js",
  "./js/games/toriimaru.js",
  "./js/games/fukkuran.js",
  "./js/games/ryoman.js",
  "./js/games/amemi.js",
  "./js/games/rochin.js",
  "./js/games/matsurin.js",
  "./js/games/urakomon.js",
  "./js/games/inorin.js",
  "./js/games/aioin.js",
  "./js/games/ishibashin.js",
  "./js/games/jokoin.js",
  "./js/games/batten.js",
  "./js/games/kassuin.js",
  "./js/games/kiridoshin.js",
  "./js/games/konsuin.js",
  "./js/games/dondon.js",
  "./js/games/purun.js",
  "./js/games/kaminon.js",
  "./js/games/bilibirin.js",
  "./js/games/bungon.js",
  "./js/games/baikon.js",
  "./js/games/ichiban.js",
  "./js/games/shokunin.js",
  "./js/games/kamenokon.js",
  "./js/games/mirusun.js",
  "./js/games/oriben.js",
  "./js/games/yoritomon.js",
  "./js/games/shuntokun.js",
  "./js/games/takengein.js",
  "./js/games/umakko.js",
  "./js/games/haikun.js",
  "./js/games/zabonmaru.js",
  "./js/games/ooide.js",
  "./js/games/tsubakin.js",
  "./js/games/sujin.js",
  "./js/games/kannain.js",
  "./js/games/izumokame.js",
  "./js/games/kongoin.js",
  "./js/games/mannen.js",
  "./js/games/yuzurin.js",
  "./js/games/yoshiharan.js",
  "./js/games/gojudan.js",
  "./js/games/kabezan.js",
  "./js/games/yasashin.js",
  "./js/games/yadon.js",
  "./js/games/roopun.js",
  "./js/games/yamazaton.js",
  "./js/games/shiroyaman.js",
  "./js/games/heiwan.js",
  "./js/games/kamabokon.js",
  "./js/games/bukatsun.js",
  "./js/games/kyoshun.js",
  "./js/games/akasakon.js",
  "./js/games/hikokin.js",
  "./js/games/esuji.js",
  "./js/games/uchizakan.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // OpenStreetMapタイルやCDNはそのままネットワークへ
    return;
  }

  // Network-First with Cache Fallback（更新を優先しつつオフラインでも起動可能）
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
