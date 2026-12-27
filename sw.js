/* 우리 집 보드게임 — 오프라인 Service Worker
 * v1 (2026-12-27)
 *
 * ■ 하는 일
 *   - install  : 앱 셸(index.html·rulebooks.js·marble-data.js·ubongo-data.js·games2.js·manifest) ·
 *                아이콘 4종 · 홈 박스 사진 24장 · 규칙서 4종 첫 쪽(page-01)을 프리캐시한다.
 *                (프리캐시 39개 ≈ 4.2MB. 규칙서 나머지 페이지는 열 때마다 런타임 캐시에 저장 — 아래 참고)
 *                파일마다 따로 받고 실패하면 한 번 더 시도 — 한 파일 실패로 설치 전체가 무너지지 않는다.
 *   - activate : 이전 버전 캐시(modoo-marble-*)만 지우고 clients.claim().
 *                ※ 같은 도메인(psy6742.github.io)의 다른 앱 캐시는 절대 건드리지 않는다.
 *   - fetch
 *       · HTML · JS · CSS · JSON (내비게이션 포함) → 네트워크 우선(no-cache 재검증)
 *            온라인이면 새 버전이 즉시 반영되고, 실패(오프라인)하면 캐시로 폴백한다.
 *            내비게이션(/ 또는 /index.html, 쿼리 주소)은 캐시의 index.html로 폴백하고,
 *            온라인에서 받은 HTML은 index.html 자리에 다시 저장해 둔다(캐시가 비었어도 한 번 열면 회복).
 *       · 사진 · 아이콘 · 규칙서 페이지 이미지 → 캐시 우선(즉시 응답) + 온라인이면 백그라운드 재검증(SWR).
 *            규칙서 페이지(assets/rulebooks/…/page-NN.webp, 46장 ≈ 6.6MB)는 첫 쪽만 프리캐시하고
 *            나머지는 처음 열 때 런타임 캐시에 저장한다(오프라인에서는 한 번 열어 본 쪽만 보임).
 *       · navigator.onLine === false 이면 네트워크 요청을 아예 시도하지 않는다 (실패 요청 0 · 콘솔 오류 0)
 *       · 외부 URL(구글 Gemini API 등)과 이 앱 범위(/modoo-marble/) 밖 요청은 건드리지 않고 그대로 통과.
 *            사진 점수 계산(Gemini)은 인터넷이 있어야 동작한다 — 캐시하지 않는다.
 *
 * ■ 버전을 올릴 때
 *   - 아래 CACHE 를 'modoo-marble-v2' 처럼 바꾸면 activate 에서 옛 modoo-marble-* 캐시가 자동 정리된다.
 *   - 저장소에 파일을 더하거나 빼면 아래 PRECACHE 목록을 함께 고친다.
 */
'use strict';

var CACHE_PREFIX = 'modoo-marble-';
var CACHE = CACHE_PREFIX + 'v1';                  /* modoo-marble-v1 */

var SW_BASE = new URL('./', self.location.href);  /* https://…/modoo-marble/ */
var SCOPE_PATH = SW_BASE.pathname;                /* /modoo-marble/ */
var ROOT_URL = SW_BASE.href;
var INDEX_URL = new URL('index.html', SW_BASE).href;

/* 설치 때 이 파일들이 빠지면 설치를 실패로 본다 (앱이 열리지 않으면 안 되는 핵심 파일) */
var CORE_REQUIRED = [
  'index.html', 'games2.js', 'rulebooks.js', 'marble-data.js', 'ubongo-data.js'
];

var PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  /* ── 앱 스크립트 ── */
  'rulebooks.js',
  'marble-data.js',
  'ubongo-data.js',
  'games2.js',
  /* ── 아이콘 ── */
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/icon-1024.png',
  'assets/apple-touch-icon.png',
  /* ── 홈 박스 사진 24장 ── */
  'assets/games/99pokemon.jpg',
  'assets/games/broomarble.jpg',
  'assets/games/cascadia.jpg',
  'assets/games/catan.jpg',
  'assets/games/catan_jr.jpg',
  'assets/games/chess.jpg',
  'assets/games/coffee_winter.jpg',
  'assets/games/dobble.jpg',
  'assets/games/halligalli_dx.jpg',
  'assets/games/marble_circuit.jpg',
  'assets/games/math_island.jpg',
  'assets/games/modoo.jpg',
  'assets/games/pokemon_splendor.jpg',
  'assets/games/rabbit.jpg',
  'assets/games/raon.jpg',
  'assets/games/rummikub_twist.jpg',
  'assets/games/rush_hour.jpg',
  'assets/games/sky_team.jpg',
  'assets/games/splendor.jpg',
  'assets/games/ttr_europe.jpg',
  'assets/games/ttr_sf.jpg',
  'assets/games/ubongo.jpg',
  'assets/games/uno_mario.jpg',
  'assets/games/yut.jpg',
  /* ── 규칙서 4종 첫 쪽 (나머지 페이지는 열 때 런타임 캐시) ── */
  'assets/rulebooks/cascadia/page-01.webp',
  'assets/rulebooks/broomarble/page-01.webp',
  'assets/rulebooks/modoo/page-01.webp',
  'assets/rulebooks/ttr/page-01.webp'
];

/* ──────────────────────────────────────────────────────────
   설치 · 활성화
   ────────────────────────────────────────────────────────── */
self.addEventListener('install', function (event) {
  event.waitUntil(precache().then(function () {
    return self.skipWaiting();          /* 새 버전이 기다리지 않고 바로 활성화 */
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (key) {
      /* 이 앱의 옛 캐시(modoo-marble-*)만 정리한다. 같은 도메인의 다른 앱 캐시는 그대로 둔다. */
      if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE) return caches.delete(key);
    }));
    await self.clients.claim();         /* 열려 있던 탭도 바로 새 Service Worker가 맡는다 */
  })());
});

/* 설치: 전체 프리캐시 — 동시 6개씩 받고, 실패한 파일은 한 번 더 시도한다 */
async function precache() {
  var cache = await caches.open(CACHE);
  var failed = [];
  var queue = PRECACHE.slice();

  async function worker() {
    while (queue.length) {
      var url = queue.shift();
      try { await cache.add(url); }
      catch (e) { failed.push(url); }
    }
  }
  var workers = [];
  for (var i = 0; i < 6; i++) workers.push(worker());
  await Promise.all(workers);

  if (failed.length) {
    var retry = failed;
    failed = [];
    for (var j = 0; j < retry.length; j++) {
      try { await cache.add(retry[j]); }
      catch (e) { failed.push(retry[j]); }
    }
  }

  var fatal = failed.filter(function (u) { return CORE_REQUIRED.indexOf(u) >= 0; });
  if (fatal.length) throw new Error('[modoo-marble sw] 핵심 파일을 프리캐시하지 못했어요: ' + fatal.join(', '));
  if (failed.length) {
    console.warn('[modoo-marble sw] 일부 파일은 설치 때 저장하지 못했어요(처음 열 때 캐시에 저장): ' + failed.join(', '));
  }
}

/* ──────────────────────────────────────────────────────────
   요청 처리
   ────────────────────────────────────────────────────────── */
function isOnline() { return self.navigator.onLine !== false; }

function isCodeRequest(req, url) {
  if (req.mode === 'navigate') return true;
  var d = req.destination;
  if (d === 'document' || d === 'script' || d === 'style' || d === 'worker' || d === 'manifest') return true;
  return /\.(?:html?|js|css|json|webmanifest)$/i.test(url.pathname);
}

async function matchCached(cache, req) {
  var hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  if (req.mode === 'navigate') {
    hit = await cache.match(INDEX_URL);
    if (hit) return hit;
    hit = await cache.match(ROOT_URL);
    if (hit) return hit;
  }
  return null;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;        /* 외부(Gemini API 등)는 그대로 통과 */
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;     /* 같은 도메인의 다른 앱 경로도 통과 */

  if (isCodeRequest(req, url)) {
    event.respondWith(networkFirst(req));                 /* HTML · JS · CSS · manifest */
  } else {
    staleWhileRevalidate(event);                          /* 사진 · 아이콘 · 규칙서 페이지 */
  }
});

/* HTML · JS · CSS · manifest — 네트워크 우선(온라인이면 새 버전 즉시 반영) → 실패하면 캐시 폴백 */
async function networkFirst(req) {
  var cache = await caches.open(CACHE);
  var isNav = req.mode === 'navigate';

  /* 오프라인: 네트워크를 아예 건드리지 않고 캐시에서 바로 — 실패 요청 · 콘솔 오류 0 */
  if (!isOnline()) {
    var offHit = await matchCached(cache, req);
    if (offHit) return offHit;
  }

  try {
    /* no-cache 재검증 — 온라인이면 HTTP 캐시의 옛 사본이 아니라 새 파일을 받는다 */
    var netReq = isNav
      ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      : new Request(req, { cache: 'no-cache' });
    var res = await fetch(netReq);

    if (res && res.status === 200) {
      try {
        if (isNav) {
          /* 내비게이션 응답(HTML)은 index.html 자리에 항상 다시 저장 — 캐시가 비었어도 한 번 열면 회복 */
          if (!res.redirected) await cache.put(INDEX_URL, res.clone());
        } else if (!new URL(req.url).search) {
          await cache.put(req, res.clone());
        }
      } catch (e) { /* 캐시 저장 실패는 응답에 영향 없음 */ }
      return res;
    }
    var stale = await matchCached(cache, req);
    return stale || res;
  } catch (e) {
    var hit = await matchCached(cache, req);
    if (hit) return hit;
    if (isNav) return offlinePage();
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

function offlinePage() {
  return new Response(
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>우리 집 보드게임 · 오프라인</title>' +
    '<body style="margin:0;font-family:system-ui,-apple-system,sans-serif;background:#eef2ff;color:#231a5c;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;padding:0 20px">' +
    '<div><div style="font-size:46px">📶</div><h2 style="margin:8px 0 10px;font-size:22px">인터넷 연결이 없어요</h2>' +
    '<p style="margin:0;font-size:15px;line-height:1.5">한 번 인터넷에 연결해 앱을 열고 나면,<br>다음부터는 오프라인에서도 열려요.</p></div></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

/* 사진 · 아이콘 · 규칙서 페이지 — 캐시 우선(즉시 응답) + 온라인이면 백그라운드 재검증(SWR) */
function staleWhileRevalidate(event) {
  var req = event.request;
  var release;
  var lifetime = new Promise(function (resolve) { release = resolve; });
  event.waitUntil(lifetime);            /* 백그라운드 재검증이 끝날 때까지 Service Worker 수명 유지 */

  event.respondWith((async function () {
    try {
      var cache = await caches.open(CACHE);
      var hit = await cache.match(req, { ignoreSearch: true });
      if (hit) {
        if (isOnline()) revalidate(cache, req).then(release, release);  /* 응답은 즉시, 갱신은 뒤에서 */
        else release();
        return hit;
      }
      /* 캐시에 없는 파일: 네트워크에서 받아 런타임 캐시에 저장 (규칙서 나머지 페이지 등) */
      var res = await fetch(req);
      if (res && res.status === 200) {
        try { await cache.put(req, res.clone()); } catch (e) { }
      }
      release();
      return res;
    } catch (e) {
      release();
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
}

async function revalidate(cache, req) {
  try {
    var res = await fetch(new Request(req, { cache: 'no-cache' }));
    if (res && res.status === 200) await cache.put(req, res.clone());
  } catch (e) { /* 오프라인 · 실패는 조용히 무시 — 캐시 사본을 그대로 쓴다 */ }
}
