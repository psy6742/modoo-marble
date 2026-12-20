/* =========================================================
   우리 집 보드게임 2단계 — 게임 화면들
   1) 부루마불 자산 계산기  2) 캐스캐디아 AI 사진 점수 계산기
   3) 티켓 투 라이드 유럽 AI 사진 점수 계산기
   4) 마블 서킷 64단계 힌트  5) 우봉고 브레인 200단계 힌트
   ========================================================= */
(function () {
  "use strict";
  const BG = window.BG || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  const COLORS = ["#E53935", "#1E88E5", "#FBC02D", "#43A047"];
  const pcolor = (i) => COLORS[i % 4];
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : (d || 0); };

  const LS = {
    get(key, fallback) {
      try { const raw = localStorage.getItem(key); if (!raw) return fallback; const v = JSON.parse(raw); return v == null ? fallback : v; }
      catch (e) { return fallback; }
    },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  };

  function toast(msg) { if (BG.showToast) BG.showToast(msg); }

  /* =========================================================
     공용: 순위 발표 모달 · 3단계 고민 확인 모달
     ========================================================= */
  function ensureRankModal() {
    let el = document.getElementById("ovGameRank");
    if (el) return el;
    el = document.createElement("div");
    el.className = "overlay";
    el.id = "ovGameRank";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="modal" style="width:min(680px,100%);">' +
        '<div class="mhead"><h3 id="grTitle">🏆 최종 순위 발표</h3><button class="x" id="grClose" type="button" aria-label="닫기">✕</button></div>' +
        '<div class="mbody" id="grBody"></div>' +
        '<div class="mfoot"><button class="abtn" id="grClose2" type="button">닫기</button></div>' +
      '</div>';
    document.body.appendChild(el);
    const close = () => el.classList.remove("open");
    el.addEventListener("click", (e) => { if (e.target === el) close(); });
    $("#grClose", el).addEventListener("click", close);
    $("#grClose2", el).addEventListener("click", close);
    return el;
  }

  function openRank(gameTitle, rows, unit) {
    // rows: [{name, color, total, detail}]
    const el = ensureRankModal();
    const sorted = rows.map((r, i) => ({ ...r, idx: i })).sort((a, b) => b.total - a.total);
    const max = sorted.length ? sorted[0].total : 0;
    const rankOf = (r) => 1 + rows.filter((x) => x.total > r.total).length;
    const medals = ["🥇", "🥈", "🥉"];
    const top = sorted.slice(0, Math.min(3, sorted.length));
    const podOrder = sorted.length >= 3 ? [top[1], top[0], top[2]] : top;
    const fmt = (v) => v.toLocaleString("ko-KR") + (unit || "");
    $("#grTitle", el).textContent = "🏆 " + gameTitle + " 최종 순위";
    let html = "";
    if (rows.length && max > 0) {
      html += '<div class="podium">' + podOrder.map((r) => {
        const rk = rankOf(r);
        return '<div class="pod' + (rk === 1 ? " first" : "") + '" style="--pc:' + r.color + '">' +
          '<div class="medal">' + (medals[rk - 1] || "🎖️") + '</div>' +
          '<div class="pn">' + esc(r.name || "플레이어") + '</div>' +
          '<div class="pa">' + fmt(r.total) + '</div><div class="pbar"></div></div>';
      }).join("") + '</div>';
    }
    html += '<div class="ranklist">';
    sorted.forEach((r) => {
      const rk = rankOf(r);
      html += '<div class="rrow' + (rk === 1 && max > 0 ? " win" : "") + '" style="--pc:' + r.color + '; grid-template-columns:40px minmax(0,.9fr) minmax(0,2fr) minmax(0,.8fr);">' +
        '<div class="rk">' + (rk === 1 && max > 0 ? "🥇" : rk + "위") + '</div>' +
        '<div class="rn"><span class="dot"></span>' + esc(r.name || "플레이어") + '</div>' +
        '<div style="font-size:11.5px;font-weight:800;color:#5b6f8a;line-height:1.35;">' + (r.detail || "") + '</div>' +
        '<div class="num big">' + fmt(r.total) + '</div></div>';
    });
    html += '</div>';
    $("#grBody", el).innerHTML = html;
    el.classList.add("open");
  }

  /* ---------- 3단계 정답 확인(고민 확인) 모달 ---------- */
  let stage3Cb = null;
  function ensureStage3() {
    let el = document.getElementById("ovStage3");
    if (el) return el;
    el = document.createElement("div");
    el.className = "hg-overlay";
    el.id = "ovStage3";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="hg-modal check-modal">' +
        '<div class="hg-mhead"><h3>💬 고민 확인</h3><button class="hg-x" id="s3x" type="button" aria-label="닫기">✕</button></div>' +
        '<div class="check-body">' +
          '<div class="check-emoji" aria-hidden="true">🤔</div>' +
          '<h3>정말 3단계 정답을 볼까요?</h3>' +
          '<p id="s3msg">한 번 더 고민해 보면 스스로 풀 수 있을지도 몰라요.<br>힌트는 1단계 → 2단계 → 3단계 순서로 열려요.</p>' +
          '<span class="check-note" id="s3note">3단계 · 정답 보기</span>' +
        '</div>' +
        '<div class="check-foot">' +
          '<button class="check-btn think" type="button" id="s3think">한 번 더 생각해 볼게요</button>' +
          '<button class="check-btn" type="button" id="s3ans">3단계 정답 보기</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    const close = () => el.classList.remove("open");
    el.addEventListener("click", (e) => { if (e.target === el) close(); });
    $("#s3x", el).addEventListener("click", close);
    $("#s3think", el).addEventListener("click", () => { close(); if (stage3Cb) stage3Cb(false); });
    $("#s3ans", el).addEventListener("click", () => { close(); if (stage3Cb) stage3Cb(true); });
    return el;
  }
  function askStage3(msg, cb) {
    const el = ensureStage3();
    if (msg) $("#s3msg", el).innerHTML = msg;
    stage3Cb = cb;
    el.classList.add("open");
  }

  /* =========================================================
     공용: AI 사진 패널 (Gemini Vision)
     ========================================================= */
  function photoPanelHtml(p) {
    return '<div class="sc-panel">' +
      '<div class="phead"><h2>📷 AI 사진 점수</h2><span style="margin-left:auto;font-size:10.5px;font-weight:800;color:#8fa0b8;">Gemini Vision · 틀린 칸은 터치로 수정</span></div>' +
      '<div class="sc-body">' +
        '<div class="photo-box" id="' + p + 'PhotoBox"><div class="ph">게임판·카드 사진을 찍어 올리면<br>AI가 1차 점수 요소를 읽어 채워 줘요.<br>틀린 칸은 터치해서 고치면 돼요.</div></div>' +
        '<input type="file" id="' + p + 'File" accept="image/*" style="display:none">' +
        '<div class="photo-actions">' +
          '<button type="button" class="sc-btn" id="' + p + 'Pick">📷 사진 찍기 · 올리기</button>' +
          '<button type="button" class="sc-btn primary" id="' + p + 'AI">🤖 AI로 점수 읽기</button>' +
        '</div>' +
        '<div class="sc-status" id="' + p + 'Status"></div>' +
      '</div></div>';
  }

  function compressImage(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("사진을 읽지 못했어요."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("사진을 열지 못했어요."));
        img.onload = () => {
          try {
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
            const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
            const ctx = cv.getContext("2d");
            ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = cv.toDataURL("image/jpeg", quality || 0.82);
            resolve({ dataUrl: dataUrl, mime: "image/jpeg", data: dataUrl.split(",")[1] || "" });
          } catch (e) { reject(new Error("사진을 준비하지 못했어요.")); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function extractJSON(text) {
    if (!text) return null;
    let t = String(text).trim();
    t = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
  }

  async function callGeminiJSON(prompt, img) {
    const key = (BG.getKey ? BG.getKey() : "").trim();
    if (!key) { const e = new Error("NOKEY"); e.code = "NOKEY"; throw e; }
    const model = "gemini-2.5-flash";
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key);
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mime_type: img.mime, data: img.data } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
    };
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : ("HTTP " + res.status);
      throw new Error(msg);
    }
    const cand = data && data.candidates && data.candidates[0];
    const parts = cand && cand.content && cand.content.parts;
    const txt = parts ? parts.map((p) => p.text || "").join("") : "";
    const json = extractJSON(txt);
    if (!json) throw new Error("AI 응답을 점수로 바꾸지 못했어요.");
    return json;
  }

  /* =========================================================
     1) 부루마불 (패밀리 룰) 자산 계산기
     ========================================================= */
  const BR_GROUPS = [
    { id: "blue", name: "파랑", color: "#2f6fd6", villa: 20, building: 60, hotel: 100, cities: [
      { id: "rome", name: "로마", val: 32 }, { id: "newyork", name: "뉴욕", val: 35 }, { id: "london", name: "런던", val: 35 },
      { id: "paris", name: "파리", val: 32 }, { id: "tokyo", name: "도쿄", val: 30 }
    ]},
    { id: "black", name: "검정", color: "#2b3442", villa: 0, building: 0, hotel: 0, nobuild: true, cities: [
      { id: "seoul", name: "서울", val: 100 }, { id: "jeju", name: "제주", val: 20 }, { id: "busan", name: "부산", val: 50 },
      { id: "concorde", name: "콩코드여객기", val: 20 }, { id: "queen", name: "퀸엘리자베스호", val: 30 }, { id: "columbia", name: "컬럼비아호", val: 45 }
    ]},
    { id: "pink", name: "분홍", color: "#e8619c", villa: 5, building: 15, hotel: 25, cities: [
      { id: "cairo", name: "카이로", val: 10 }, { id: "taipei", name: "타이베이", val: 5 }, { id: "manila", name: "마닐라", val: 8 },
      { id: "singapore", name: "싱가포르", val: 10 }, { id: "beijing", name: "베이징", val: 8 }, { id: "istanbul", name: "이스탄불", val: 12 }
    ]},
    { id: "green", name: "초록", color: "#3fae6e", villa: 15, building: 45, hotel: 75, cities: [
      { id: "sydney", name: "시드니", val: 24 }, { id: "madrid", name: "마드리드", val: 28 }, { id: "hawaii", name: "하와이", val: 26 },
      { id: "buenosaires", name: "부에노스아이레스", val: 22 }, { id: "saopaulo", name: "상파울루", val: 24 }, { id: "lisbon", name: "리스본", val: 26 }
    ]},
    { id: "yellow", name: "노랑", color: "#e8b820", villa: 10, building: 30, hotel: 50, cities: [
      { id: "copenhagen", name: "코펜하겐", val: 16 }, { id: "ottawa", name: "오타와", val: 20 }, { id: "stockholm", name: "스톡홀름", val: 16 },
      { id: "athens", name: "아테네", val: 14 }, { id: "bern", name: "베른", val: 18 }, { id: "berlin", name: "베를린", val: 18 }
    ]}
  ];
  const BR_CITIES = {};
  BR_GROUPS.forEach((g) => g.cities.forEach((c) => { BR_CITIES[c.id] = { ...c, group: g }; }));
  const BR_ID = "broomarble.v1";
  const BR_BILLS = [
    { v: 100, label: "100만" }, { v: 50, label: "50만" }, { v: 10, label: "10만" },
    { v: 5, label: "5만" }, { v: 1, label: "1만" }, { v: 0.5, label: "5천" }
  ];

  function brBlank() {
    const certs = {};
    Object.keys(BR_CITIES).forEach((id) => { certs[id] = { owner: null, villa: 0, building: 0, hotel: 0 }; });
    return {
      count: 3, active: 0,
      players: [{ name: "플레이어 1" }, { name: "플레이어 2" }, { name: "플레이어 3" }, { name: "플레이어 4" }],
      certs: certs, cash: [0, 1, 2, 3].map(() => ({ mode: "bills", counts: {}, manual: 0 }))
    };
  }
  function brLoad() {
    const st = brBlank();
    const d = LS.get(BR_ID, null);
    if (d && typeof d === "object") {
      st.count = clamp(parseInt(d.count, 10) || 3, 2, 4);
      st.active = clamp(parseInt(d.active, 10) || 0, 0, 3);
      if (Array.isArray(d.players) && d.players.length === 4) st.players = d.players.map((p, i) => ({ name: (p && p.name) ? String(p.name).slice(0, 10) : "플레이어 " + (i + 1) }));
      Object.keys(BR_CITIES).forEach((id) => {
        const s = d.certs && d.certs[id];
        st.certs[id] = { owner: (s && Number.isInteger(s.owner) && s.owner >= 0 && s.owner < 4) ? s.owner : null,
          villa: s ? clamp(parseInt(s.villa, 10) || 0, 0, 2) : 0,
          building: s ? (s.building ? 1 : 0) : 0, hotel: s ? (s.hotel ? 1 : 0) : 0 };
      });
      if (Array.isArray(d.cash) && d.cash.length === 4) {
        st.cash = d.cash.map((c) => {
          const clean = {};
          BR_BILLS.forEach((b) => { const n = clamp(parseInt(c && c.counts && c.counts[b.v], 10) || 0, 0, 999); if (n > 0) clean[b.v] = n; });
          return { mode: (c && c.mode === "manual") ? "manual" : "bills", counts: clean, manual: Math.max(0, num(c && c.manual, 0)) };
        });
      }
    }
    return st;
  }
  function brSave(st) { LS.set(BR_ID, st); }

  function brCertValue(id) {
    const st = brState; const c = st.certs[id]; const meta = BR_CITIES[id]; const g = meta.group;
    if (!c || c.owner === null) return 0;
    let v = meta.val;
    if (!g.nobuild) { v += c.villa * g.villa + c.building * g.building + c.hotel * g.hotel; }
    return v;
  }
  function brLandValue(idx) {
    let sum = 0;
    Object.keys(BR_CITIES).forEach((id) => { if (brState.certs[id].owner === idx) sum += brCertValue(id); });
    return sum;
  }
  function brCashValue(idx) {
    const c = brState.cash[idx]; if (!c) return 0;
    if (c.mode === "manual") return Math.max(0, Math.round(num(c.manual, 0) * 10) / 10);
    let s = 0; BR_BILLS.forEach((b) => { s += (Number(c.counts[b.v]) || 0) * b.v; });
    return s;
  }
  const brTotal = (idx) => brLandValue(idx) + brCashValue(idx);
  const brName = (i) => (brState.players[i] && brState.players[i].name) ? brState.players[i].name : ("플레이어 " + (i + 1));
  const fmtWon = (v) => {
    const r = Math.round(v * 10) / 10;
    return r.toLocaleString("ko-KR") + "만";
  };

  let brState = null;

  function brRenderBar(bar) {
    const right = $(".gbar-right", bar);
    if (!right) return;
    right.insertAdjacentHTML("afterbegin",
      '<div class="cntctl2" id="brCount" aria-label="참여 인원"><span>인원</span>' +
        '<button type="button" data-brc="2">2</button><button type="button" data-brc="3">3</button><button type="button" data-brc="4">4</button></div>');
    $$("#brCount [data-brc]", bar).forEach((b) => b.addEventListener("click", () => {
      brState.count = clamp(Number(b.dataset.brc), 2, 4);
      if (brState.active >= brState.count) brState.active = 0;
      brSave(brState); brRenderAll();
    }));
  }

  function brRenderPlayers() {
    const wrap = $("#brPlayers"); if (!wrap) return;
    wrap.style.setProperty("--n", String(brState.count));
    let html = "";
    for (let i = 0; i < 4; i++) {
      const on = i === brState.active;
      html += '<div class="pcard' + (on ? " on" : "") + '" data-brp="' + i + '" style="--pc:' + pcolor(i) + '"' + (i >= brState.count ? " hidden" : "") + '>' +
        '<span class="crown" data-crown>👑</span>' +
        '<div class="pname"><span class="pdot"></span>' +
        '<input type="text" maxlength="10" data-brname="' + i + '" aria-label="플레이어 ' + (i + 1) + ' 이름" value="' + esc(brState.players[i].name) + '">' +
        '</div>' +
        '<div class="pstats">' +
          '<div class="stat"><b>땅+건물</b><span data-brst="land">0</span></div>' +
          '<div class="stat"><b>현금</b><span data-brst="cash">0</span></div>' +
          '<div class="stat total"><b>총 자산</b><span data-brst="total">0</span></div>' +
        '</div></div>';
    }
    wrap.innerHTML = html;
    $$("#brPlayers .pcard").forEach((el, i) => {
      el.addEventListener("click", (e) => { if (e.target.closest("input")) return; brSetActive(i); });
      const inp = $("input", el);
      inp.addEventListener("input", () => { brState.players[i].name = inp.value.slice(0, 10); brSave(brState); brUpdateWho(); });
      inp.addEventListener("focus", () => brSetActive(i));
    });
    brUpdatePlayers();
  }

  function brSetActive(i) {
    if (i >= brState.count) return;
    brState.active = i; brSave(brState);
    $$("#brPlayers .pcard").forEach((el, k) => el.classList.toggle("on", k === i));
    brUpdateWho(); brRenderLand(); brRenderCash();
  }

  function brUpdateWho() {
    const chip = $("#brWho"); if (!chip) return;
    chip.style.setProperty("--pc", pcolor(brState.active));
    const nm = $("#brWhoName"); if (nm) nm.textContent = brName(brState.active);
  }

  function brUpdatePlayers() {
    for (let i = 0; i < 4; i++) {
      const el = $('#brPlayers .pcard[data-brp="' + i + '"]'); if (!el) continue;
      el.hidden = i >= brState.count;
      $('[data-brst="land"]', el).textContent = fmtWon(brLandValue(i));
      $('[data-brst="cash"]', el).textContent = fmtWon(brCashValue(i));
      $('[data-brst="total"]', el).textContent = fmtWon(brTotal(i));
    }
    let max = 0; for (let i = 0; i < brState.count; i++) max = Math.max(max, brTotal(i));
    $$("#brPlayers .pcard").forEach((el, i) => {
      const cr = $("[data-crown]", el);
      if (cr) cr.style.opacity = (max > 0 && brTotal(i) === max && i < brState.count) ? "1" : "0";
    });
    const ls = $("#brLandSum"), cs = $("#brCashSum"), cl = $("#brCashLine");
    if (ls) ls.textContent = fmtWon(brLandValue(brState.active));
    if (cs) cs.textContent = fmtWon(brCashValue(brState.active));
    if (cl) cl.textContent = fmtWon(brCashValue(brState.active)) + "원";
    brUpdateFoot();
    brUpdateCashList();
  }

  function brUpdateFoot() {
    const el = $("#brLandFoot"); if (!el) return;
    let certs = 0, builds = 0, marks = 0;
    Object.keys(BR_CITIES).forEach((id) => {
      const c = brState.certs[id]; if (c.owner !== brState.active) return;
      certs++; if (!BR_CITIES[id].group.nobuild) { builds += c.villa + c.building + c.hotel; marks += c.villa > 0 ? 1 : 0; }
    });
    el.innerHTML = '보유 증서 <b>' + certs + '개</b> · 건물 <b>' + builds + '채</b> <span style="margin-left:auto">' + esc(brName(brState.active)) + '의 땅+건물 <b>' + fmtWon(brLandValue(brState.active)) + '</b></span>';
  }

  function brRenderLand() {
    const body = $("#brLandBody"); if (!body) return;
    let html = '<div class="br-groups">';
    BR_GROUPS.forEach((g) => {
      html += '<div class="br-gblock" style="--gc:' + g.color + '">' +
        '<div class="br-ghead"><span class="sw"></span>' + esc(g.name) + ' <span style="font-weight:800;color:#7f8fa6;">' + g.cities.length + '곳</span>' +
        '<span class="gcost">' + (g.nobuild ? "건물을 지을 필요 없음" : "별장 " + g.villa + " · 빌딩 " + g.building + " · 호텔 " + g.hotel + "만") + '</span></div>' +
        '<div class="br-grid">';
      g.cities.forEach((c) => {
        const st = brState.certs[c.id]; const mine = st.owner === brState.active;
        const cls = "city br-city" + (mine ? " mine" : (st.owner !== null ? " other" : ""));
        html += '<div class="' + cls + '" data-brcity="' + c.id + '" style="border-left-color:' + g.color + (mine ? ";--pc:" + pcolor(brState.active) : "") + '">' +
          '<div class="ctop"><span class="cname">' + esc(c.name) + '</span><span class="cval" data-brval>' + c.val + '만</span></div>' +
          '<button class="owner" type="button" data-browner="' + c.id + '"><span class="od"></span><span class="olabel">' +
            (st.owner === null ? "빈 증서" : esc(brName(st.owner))) + '</span></button>';
        if (mine) {
          if (g.nobuild) html += '<div class="nobuild">건물 불가</div>';
          else html += '<div class="blds">' +
            '<button class="bld' + (st.villa ? " on" : "") + '" type="button" data-brb="' + c.id + ':villa" title="별장 (누를 때마다 0→1→2채)">별장' + st.villa + '</button>' +
            '<button class="bld' + (st.building ? " on" : "") + '" type="button" data-brb="' + c.id + ':building">빌딩</button>' +
            '<button class="bld' + (st.hotel ? " on" : "") + '" type="button" data-brb="' + c.id + ':hotel">호텔</button>' +
            '</div>';
        }
        html += '</div>';
      });
      html += '</div></div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  function brCardVisuals() {
    Object.keys(BR_CITIES).forEach((id) => {
      const el = $('[data-brcity="' + id + '"]'); if (!el) return;
      const g = BR_CITIES[id].group; const c = brState.certs[id]; const mine = c.owner === brState.active;
      el.classList.toggle("mine", mine);
      el.classList.toggle("other", c.owner !== null && !mine);
      if (mine) el.style.setProperty("--pc", pcolor(brState.active));
      const od = $(".od", el); const ol = $(".olabel", el);
      if (c.owner === null) { ol.textContent = "빈 증서"; od.style.background = "#c8d4e4"; }
      else { ol.textContent = brName(c.owner); od.style.background = pcolor(c.owner); }
      const valEl = $("[data-brval]", el); if (valEl) valEl.textContent = c.owner === null ? (BR_CITIES[id].val + "만") : (brCertValue(id) + "만");
    });
  }

  function brAfterChange() { brSave(brState); brUpdatePlayers(); brRenderLand(); }

  function brTapOwner(id) {
    const c = brState.certs[id];
    if (c.owner === null) { c.owner = brState.active; c.villa = c.building = c.hotel = 0; toast(brName(brState.active) + " · " + BR_CITIES[id].name + " 증서 획득"); }
    else if (c.owner === brState.active) { c.owner = null; c.villa = c.building = c.hotel = 0; toast(BR_CITIES[id].name + " 증서 해제"); }
    else { const prev = brName(c.owner); c.owner = brState.active; c.villa = c.building = c.hotel = 0; toast(prev + " → " + brName(brState.active) + " · " + BR_CITIES[id].name + " 인수"); }
    brAfterChange();
  }
  function brTapBuild(id, key) {
    const g = BR_CITIES[id].group; const c = brState.certs[id];
    if (g.nobuild) return;
    if (c.owner !== brState.active) { c.owner = brState.active; c.villa = c.building = c.hotel = 0; }
    if (key === "villa") c.villa = (c.villa + 1) % 3;
    else if (key === "building") c.building = c.building ? 0 : 1;
    else if (key === "hotel") c.hotel = c.hotel ? 0 : 1;
    brAfterChange();
  }

  function brRenderCash() {
    const st = brState; const c = st.cash[st.active];
    const billsView = $("#brBillsView"), manualView = $("#brManualView");
    if (!billsView) return;
    $("#brModeBills").classList.toggle("on", c.mode !== "manual");
    $("#brModeManual").classList.toggle("on", c.mode === "manual");
    billsView.hidden = c.mode === "manual";
    manualView.hidden = c.mode !== "manual";
    let html = "";
    BR_BILLS.forEach((b) => {
      const n = Number(c.counts[b.v]) || 0;
      html += '<div class="bill" data-brbill="' + b.v + '">' +
        '<div class="billlabel"><span class="money" style="background:#ffe9a8"></span>' + b.label + '원권</div>' +
        '<button class="stepper" type="button" data-brstep="-1" aria-label="' + b.label + ' 한 장 빼기">−</button>' +
        '<input class="cnt" type="number" inputmode="numeric" min="0" max="999" value="' + (n || "") + '" placeholder="0" aria-label="' + b.label + '원권 장수">' +
        '<button class="stepper" type="button" data-brstep="1" aria-label="' + b.label + ' 한 장 더">+</button>' +
        '<div class="sub">' + (n ? fmtWon(n * b.v) + "원" : "") + '</div>' +
        '</div>';
    });
    billsView.innerHTML = html;
    $$("#brBillsView .bill").forEach((row) => {
      const v = Number(row.dataset.brbill);
      const inp = $(".cnt", row);
      $$(".stepper", row).forEach((b) => b.addEventListener("click", () => {
        const cur = brState.cash[brState.active];
        cur.counts[v] = clamp((Number(cur.counts[v]) || 0) + Number(b.dataset.brstep), 0, 999);
        if (!cur.counts[v]) delete cur.counts[v];
        brSave(brState); brRenderCash(); brUpdatePlayers();
      }));
      inp.addEventListener("input", () => {
        const cur = brState.cash[brState.active];
        const n = clamp(parseInt(inp.value, 10) || 0, 0, 999);
        if (n > 0) cur.counts[v] = n; else delete cur.counts[v];
        const sub = $(".sub", row); sub.textContent = n ? fmtWon(n * v) + "원" : "";
        brSave(brState); brUpdatePlayers();
      });
    });
    const mi = $("#brManualInput");
    if (mi && document.activeElement !== mi) mi.value = c.manual ? String(c.manual) : "";
    const hintEl = $("#brManualHint");
    if (hintEl) hintEl.textContent = c.manual ? "= " + fmtWon(c.manual) + "원" : "예: 250 → 250만원";
  }

  function brUpdateCashList() {
    const wrap = $("#brCashList"); if (!wrap) return;
    let html = '<div class="ttl">참여자별 현금</div>';
    for (let i = 0; i < brState.count; i++) {
      html += '<button class="cashrow' + (i === brState.active ? " on" : "") + '" type="button" data-brgoto="' + i + '">' +
        '<span style="width:9px;height:9px;border-radius:50%;background:' + pcolor(i) + ';display:inline-block"></span>' +
        '<span class="nm">' + esc(brName(i)) + '</span>' +
        '<span class="amt">' + fmtWon(brCashValue(i)) + '원</span></button>';
    }
    wrap.innerHTML = html;
    $$("#brCashList [data-brgoto]").forEach((b) => b.addEventListener("click", () => {
      brSetActive(Number(b.dataset.brgoto));
    }));
  }

  function brRenderAll() {
    $$("#brCount [data-brc]").forEach((b) => b.classList.toggle("on", Number(b.dataset.brc) === brState.count));
    brRenderPlayers();
    brUpdateWho();
    brRenderLand();
    brRenderCash();
    brUpdatePlayers();
  }

  function brWire() {
    const body = $("#gameBody");
    body.addEventListener("click", (e) => {
      const owner = e.target.closest("[data-browner]");
      if (owner) { brTapOwner(owner.dataset.browner); return; }
      const bb = e.target.closest("[data-brb]");
      if (bb) { const [id, key] = bb.dataset.brb.split(":"); brTapBuild(id, key); return; }
      const goto = e.target.closest("[data-brgoto]");
      if (goto) return;
    });
    $("#brNew").addEventListener("click", () => {
      const names = brState.players.map((p) => p.name);
      brState = brBlank(); brState.players.forEach((p, i) => { p.name = names[i] || p.name; });
      brSave(brState); brRenderAll();
      toast("새 게임을 시작했어요. (증서·건물·현금을 모두 지웠어요)");
    });
    $("#brRank").addEventListener("click", () => {
      const rows = [];
      for (let i = 0; i < brState.count; i++) {
        rows.push({
          name: brName(i), color: pcolor(i), total: brTotal(i),
          detail: "증서·건물 " + fmtWon(brLandValue(i)) + " + 현금 " + fmtWon(brCashValue(i))
        });
      }
      openRank("부루마불", rows, "만원");
    });
    $("#brModeBills").addEventListener("click", () => { brState.cash[brState.active].mode = "bills"; brSave(brState); brRenderCash(); });
    $("#brModeManual").addEventListener("click", () => { brState.cash[brState.active].mode = "manual"; brSave(brState); brRenderCash(); });
    $("#brManualInput").addEventListener("input", (e) => {
      const c = brState.cash[brState.active];
      const v = Number(e.target.value);
      c.manual = (!isFinite(v) || v < 0) ? 0 : Math.round(v * 100) / 100;
      $("#brManualHint").textContent = c.manual ? "= " + fmtWon(c.manual) + "원" : "예: 250 → 250만원";
      brSave(brState); brUpdatePlayers();
    });
    $$("#brManualView [data-bradd]").forEach((b) => b.addEventListener("click", () => {
      const c = brState.cash[brState.active];
      if (b.id === "brManualClear") c.manual = 0;
      else c.manual = Math.max(0, Math.round((num(c.manual, 0) + Number(b.dataset.bradd)) * 100) / 100);
      $("#brManualInput").value = c.manual ? String(c.manual) : "";
      $("#brManualHint").textContent = c.manual ? "= " + fmtWon(c.manual) + "원" : "예: 250 → 250만원";
      brSave(brState); brUpdatePlayers();
    }));
  }

  window.GAMES_IMPL = window.GAMES_IMPL || {};
  window.GAMES_IMPL.broomarble = function (bar, body) {
    brState = brLoad();
    brRenderBar(bar);
    body.innerHTML =
      '<div class="gapp br-app">' +
        '<div class="br-head">' +
          '<span class="br-title">🌱 씨앗증서 29개 · 점수는 <b>건설비용</b>(증서값+건물값)과 현금으로 계산해요</span>' +
          '<span style="flex:1"></span>' +
          '<button class="gmini" id="brNew" type="button">🔄 새 게임</button>' +
          '<button class="gmini rank" id="brRank" type="button">🏆 순위 발표</button>' +
        '</div>' +
        '<section class="players" id="brPlayers" aria-label="참여자"></section>' +
        '<main class="panels">' +
          '<section class="panel" aria-label="씨앗증서와 건물">' +
            '<div class="phead"><h2>🌱 씨앗증서 · 건물</h2>' +
              '<span style="font-size:10.5px;font-weight:800;color:#8fa0b8;">증서를 눌러 소유 표시 · 건물은 내 증서에서 클릭</span>' +
              '<div class="who">편집 중 <span class="chip" id="brWho"><span class="dot"></span><span id="brWhoName">플레이어 1</span></span></div>' +
              '<div class="sum" id="brLandSum">0만</div></div>' +
            '<div class="pbody" id="brLandBody"></div>' +
            '<div class="landfoot" id="brLandFoot"></div>' +
          '</section>' +
          '<section class="panel" aria-label="현금">' +
            '<div class="phead"><h2>💵 현금</h2><div class="sum" id="brCashSum">0만</div></div>' +
            '<div class="cashhead"><div class="modeswitch" role="tablist"><button id="brModeBills" role="tab">💵 권종별 입력</button><button id="brModeManual" role="tab">⌨️ 직접 금액 입력</button></div></div>' +
            '<div class="pbody" style="padding-top:6px;">' +
              '<div id="brBillsView" class="bills"></div>' +
              '<div id="brManualView" class="manualbox" hidden>' +
                '<div class="biginput"><input id="brManualInput" type="number" inputmode="decimal" min="0" step="1" placeholder="0" aria-label="현금 금액(만원)"><span class="unit">만원</span></div>' +
                '<div class="quick"><button type="button" data-bradd="100">+100만</button><button type="button" data-bradd="50">+50만</button><button type="button" data-bradd="10">+10만</button><button type="button" data-bradd="1">+1만</button></div>' +
                '<div class="quick"><button type="button" data-bradd="5">+5만</button><button type="button" data-bradd="-1">-1만</button><button type="button" data-bradd="-10">-10만</button><button type="button" class="clear" id="brManualClear">지우기</button></div>' +
                '<div class="hint" id="brManualHint">예: 250 → 250만원</div>' +
              '</div>' +
              '<div class="line-total"><b>현금 합계</b><span id="brCashLine">0만원</span></div>' +
              '<div class="cashlist" id="brCashList"></div>' +
            '</div>' +
          '</section>' +
        '</main>' +
      '</div>';
    brWire();
    brRenderAll();
  };

  /* =========================================================
     2) 캐스캐디아 · 티켓 투 라이드 유럽 — AI 사진 점수 계산기 공통 뼈대
     ========================================================= */
  function scBlank(count) {
    return {
      count: count || 3, active: 0,
      players: [1, 2, 3, 4].map((i) => ({ name: "플레이어 " + i })),
      data: [0, 1, 2, 3].map(() => ({})),
      photo: null
    };
  }

  function scStripHtml(p) {
    return '<div class="sc-strip" id="' + p + 'Strip" style="--n:3"></div>';
  }
  function scRenderStrip(prefix, st, totals, onPick) {
    const strip = $("#" + prefix + "Strip"); if (!strip) return;
    strip.style.setProperty("--n", String(st.count));
    let html = "";
    for (let i = 0; i < 4; i++) {
      if (i >= st.count) continue;
      html += '<div class="sc-pcard' + (i === st.active ? " on" : "") + '" data-scp="' + i + '" style="--pc:' + pcolor(i) + '">' +
        '<span class="pdot"></span>' +
        '<input type="text" maxlength="10" data-scname="' + i + '" aria-label="플레이어 ' + (i + 1) + ' 이름" value="' + esc(st.players[i].name) + '">' +
        '<span class="tot" data-sctot="' + i + '">' + totals[i] + '<small>점</small></span>' +
        '</div>';
    }
    strip.innerHTML = html;
    $$("#" + prefix + "Strip .sc-pcard").forEach((el) => {
      el.addEventListener("click", (e) => { if (e.target.closest("input")) return; onPick(Number(el.dataset.scp)); });
      const inp = $("input", el);
      inp.addEventListener("input", () => { st.players[Number(el.dataset.scp)].name = inp.value.slice(0, 10); });
      inp.addEventListener("focus", () => onPick(Number(el.dataset.scp)));
    });
  }
  function scUpdateTotals(prefix, totals) {
    $$("#" + prefix + "Strip [data-sctot]").forEach((el, i) => { el.innerHTML = totals[i] + '<small>점</small>'; });
  }
  function scWireCount(bar, prefix, st, onChange) {
    const right = $(".gbar-right", bar); if (!right) return;
    right.insertAdjacentHTML("afterbegin",
      '<div class="cntctl2" id="' + prefix + 'Count" aria-label="참여 인원"><span>인원</span>' +
        [1, 2, 3, 4].map((n) => '<button type="button" data-scc="' + n + '">' + n + '</button>').join("") + '</div>');
    $$("#" + prefix + "Count [data-scc]", bar).forEach((b) => b.addEventListener("click", () => {
      st.count = Number(b.dataset.scc);
      if (st.active >= st.count) st.active = 0;
      onChange();
    }));
  }
  function scPaintCount(prefix, st) {
    $$("#" + prefix + "Count [data-scc]").forEach((b) => b.classList.toggle("on", Number(b.dataset.scc) === st.count));
  }

  /* ---------- AI 사진 패널 동작 연결 ---------- */
  function wirePhotoPanel(prefix, st, opts) {
    const pick = $("#" + prefix + "Pick"), file = $("#" + prefix + "File"), aiBtn = $("#" + prefix + "AI");
    const box = $("#" + prefix + "PhotoBox"), status = $("#" + prefix + "Status");
    function setStatus(msg, cls) { status.className = "sc-status" + (cls ? " " + cls : ""); status.innerHTML = msg; }
    function refreshKeyStatus() {
      const key = (BG.getKey ? BG.getKey() : "").trim();
      if (key) setStatus("✅ Gemini API 키가 저장되어 있어요. 사진을 올리고 <b>[🤖 AI로 점수 읽기]</b>를 누르면 현재 플레이어 칸을 채워요.", "");
      else setStatus('🔑 Gemini API 키가 없어도 모든 항목을 손으로 입력해 계산할 수 있어요. AI로 자동으로 읽으려면 <button type="button" class="sc-btn" data-open-settings style="height:28px;padding:0 8px;font-size:11.5px;margin-left:4px;">⚙️ 키 설정</button>', "");
    }
    function showPhoto() {
      if (st.photo) {
        box.innerHTML = '<img id="' + prefix + 'Prev" alt="올린 사진" src="' + st.photo.dataUrl + '">';
      } else {
        box.innerHTML = '<div class="ph">게임판·카드 사진을 찍어 올리면<br>AI가 1차 점수 요소를 읽어 채워 줘요.<br>틀린 칸은 터치해서 고치면 돼요.</div>';
      }
    }
    pick.addEventListener("click", () => file.click());
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0]; if (!f) return;
      try {
        setStatus("사진을 준비하고 있어요…", "");
        const img = await compressImage(f, 1280, 0.82);
        st.photo = img; showPhoto();
        setStatus("🖼️ 사진이 준비됐어요. <b>[🤖 AI로 점수 읽기]</b>를 누르면 AI가 읽어요. (인물이 나오면 가려도 괜찮아요)", "ok");
      } catch (e) { setStatus("❌ " + esc(e.message || "사진을 준비하지 못했어요."), "err"); }
      file.value = "";
    });
    aiBtn.addEventListener("click", async () => {
      const key = (BG.getKey ? BG.getKey() : "").trim();
      if (!key) { setStatus('🔑 먼저 ⚙️ 설정에서 Gemini API 키를 등록해 주세요. <button type="button" class="sc-btn" data-open-settings style="height:28px;padding:0 8px;font-size:11.5px;margin-left:4px;">⚙️ 키 설정</button>', "err"); return; }
      if (!st.photo) { setStatus("📷 먼저 게임판·카드 사진을 찍거나 올려 주세요.", "err"); return; }
      aiBtn.disabled = true;
      setStatus("🤖 Gemini가 사진을 읽고 있어요… 잠시만 기다려 주세요.", "");
      try {
        const json = await callGeminiJSON(opts.prompt, st.photo);
        const applied = opts.apply(json, st);
        setStatus("✅ AI가 점수를 채웠어요. <b>틀리게 읽은 칸은 눌러서 바로 고치세요.</b>" + (applied.note ? " <span style='font-weight:700;color:#5b6f8a;'>(" + esc(String(applied.note).slice(0, 80)) + ")</span>" : ""), "ok");
      } catch (e) {
        if (e && e.code === "NOKEY") setStatus('🔑 Gemini API 키가 없어요. ⚙️ 설정에서 키를 등록해 주세요.', "err");
        else setStatus("❌ AI가 읽지 못했어요: " + esc(e.message || "오류") + " — 손으로 입력해도 계산할 수 있어요.", "err");
      } finally { aiBtn.disabled = false; }
    });
    showPhoto(); refreshKeyStatus();
    return { refreshKeyStatus: refreshKeyStatus, setStatus: setStatus };
  }

  /* ---------- 캐스캐디아 ---------- */
  const CS_HAB = [
    { key: "mountain", name: "산", icon: "⛰️" }, { key: "forest", name: "숲", icon: "🌳" }, { key: "meadow", name: "초원", icon: "🌿" },
    { key: "wetland", name: "습지", icon: "🪷" }, { key: "river", name: "강", icon: "🏞️" }
  ];
  const CS_ANI = [
    { key: "bear", name: "곰", icon: "🐻" }, { key: "elk", name: "엘크", icon: "🦌" }, { key: "salmon", name: "연어", icon: "🐟" },
    { key: "hawk", name: "매", icon: "🦅" }, { key: "fox", name: "여우", icon: "🦊" }
  ];
  const CS_ID = "woori-bg-cascadia.v1";
  let csState = null;

  function csBlank(count) {
    const st = scBlank(count || 3);
    st.data = [0, 1, 2, 3].map(() => ({ hab: [0, 0, 0, 0, 0], ani: [0, 0, 0, 0, 0], pine: 0 }));
    return st;
  }
  function csLoad() {
    const st = csBlank(3);
    const d = LS.get(CS_ID, null);
    if (d && typeof d === "object") {
      st.count = clamp(parseInt(d.count, 10) || 3, 1, 4);
      st.active = clamp(parseInt(d.active, 10) || 0, 0, 3);
      if (Array.isArray(d.players) && d.players.length === 4) st.players = d.players.map((p, i) => ({ name: p && p.name ? String(p.name).slice(0, 10) : "플레이어 " + (i + 1) }));
      if (Array.isArray(d.data) && d.data.length === 4) {
        st.data = d.data.map((x) => ({
          hab: CS_HAB.map((_, i) => clamp(parseInt(x && x.hab && x.hab[i], 10) || 0, 0, 20)),
          ani: CS_ANI.map((_, i) => clamp(parseInt(x && x.ani && x.ani[i], 10) || 0, 0, 200)),
          pine: clamp(parseInt(x && x.pine, 10) || 0, 0, 30)
        }));
      }
    }
    return st;
  }
  function csSave() { LS.set(CS_ID, { count: csState.count, active: csState.active, players: csState.players, data: csState.data }); }
  const csName = (i) => (csState.players[i] && csState.players[i].name) || ("플레이어 " + (i + 1));

  function csBonuses() {
    const n = csState.count;
    const b = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]);
    for (let h = 0; h < 5; h++) {
      const vals = [];
      for (let i = 0; i < n; i++) vals.push(csState.data[i].hab[h] || 0);
      if (n === 1) { if (vals[0] >= 7) b[0][h] = 2; continue; }
      if (n === 2) {
        const a = vals[0], c = vals[1];
        if (a === 0 && c === 0) continue;
        if (a > c) b[0][h] = 2; else if (c > a) b[1][h] = 2; else { b[0][h] = 1; b[1][h] = 1; }
        continue;
      }
      const max = Math.max.apply(null, vals);
      if (max <= 0) continue;
      const tops = [];
      for (let i = 0; i < n; i++) if (vals[i] === max) tops.push(i);
      if (tops.length === 1) {
        b[tops[0]][h] = 3;
        const sec = Math.max.apply(null, vals.map((v, i) => i === tops[0] ? -1 : v));
        if (sec > 0) {
          const sidx = [];
          for (let i = 0; i < n; i++) if (i !== tops[0] && vals[i] === sec) sidx.push(i);
          if (sidx.length === 1) b[sidx[0]][h] = 1;
        }
      } else if (tops.length === 2) {
        b[tops[0]][h] = 2; b[tops[1]][h] = 2;
      } else {
        tops.forEach((i) => { b[i][h] = 1; });
      }
    }
    return b;
  }
  function csBreakdown(i, bonuses) {
    const d = csState.data[i];
    let habPts = 0, habParts = [], bonPts = 0;
    CS_HAB.forEach((h, k) => {
      const sz = d.hab[k] || 0; const bo = (bonuses[i] && bonuses[i][k]) || 0;
      habPts += sz; bonPts += bo;
      if (sz > 0 || bo > 0) habParts.push(h.name + " " + sz + (bo ? "(+" + bo + ")" : ""));
    });
    let aniPts = 0;
    CS_ANI.forEach((a, k) => { aniPts += d.ani[k] || 0; });
    const pine = d.pine || 0;
    return { habPts, bonPts, aniPts, pine, total: habPts + bonPts + aniPts + pine, habParts };
  }
  function csTotals() {
    const b = csBonuses(); const out = [0, 0, 0, 0], bd = [];
    for (let i = 0; i < 4; i++) { bd.push(csBreakdown(i, b)); out[i] = bd[i].total; }
    return { totals: out, bonuses: b, bd: bd };
  }

  const CS_PROMPT =
    "너는 보드게임 '캐스캐디아(Cascadia)'의 최종 점수 계산을 돕는 도우미야. 사진은 한 플레이어의 캐스캐디아 게임판(생태계)이다.\n" +
    "캐스캐디아 서식지 5종은 산악(mountain), 삼림(forest), 초원(meadow), 습지(wetland), 하천(river)이고 각 서식지 타일은 1~2가지 지형이 겹쳐 그려져 있다.\n" +
    "사진에서 ① 각 지형의 가장 크게 연결된(서로 맞닿은) 서식지 타일 개수(정수, 없으면 0) ② 동물 토큰(곰 bear, 엘크 elk, 연어 salmon, 매 hawk, 여우 fox)으로 얻는 동물 점수(정수, 카드가 안 보이면 0) ③ 사용하지 않고 남은 솔방울(pinecones) 개수를 가능한 한 읽어라.\n" +
    "결과는 아래 키만 가진 JSON 하나로만 답해라(설명 문장 금지): " +
    '{"mountain":0,"forest":0,"meadow":0,"wetland":0,"river":0,"bear":0,"elk":0,"salmon":0,"hawk":0,"fox":0,"pinecones":0,"note":"짧은 한국어 메모"}';

  let csPhotoApi = null;

  function csRender() {
    scPaintCount("cs", csState);
    const info = csTotals();
    scRenderStrip("cs", csState, info.totals, (i) => { csState.active = i; csSave(); csRender(); });
    const i = csState.active; const d = csState.data[i];
    const bon = info.bonuses[i] || [0, 0, 0, 0, 0];
    const bd = info.bd[i];
    let html = "";
    // 서식지
    html += '<div class="sc-sec"><div class="sc-sech">🌿 서식지 광역 지형 <small>최대 연결 타일 수 = 점수 · 상위권 보너스 자동</small></div>';
    CS_HAB.forEach((h, k) => {
      const sz = d.hab[k] || 0; const bo = bon[k] || 0;
      html += '<div class="strow"><span class="nm">' + h.icon + ' ' + h.name + '</span>' +
        '<button type="button" class="stp" data-cshab="' + k + ':-1" aria-label="' + h.name + ' 줄이기">−</button>' +
        '<input type="number" inputmode="numeric" min="0" max="20" value="' + (sz || "") + '" placeholder="0" data-cshabin="' + k + '" aria-label="' + h.name + ' 최대 연결 수">' +
        '<button type="button" class="stp" data-cshab="' + k + ':1" aria-label="' + h.name + ' 늘리기">+</button>' +
        '<span class="pts">' + sz + '점 <span class="bon' + (bo ? "" : " zero") + '">상위 +' + bo + '</span></span></div>';
    });
    html += '</div>';
    // 동물
    html += '<div class="sc-sec"><div class="sc-sech">🐻 야생동물 점수 <small>동물 점수 카드로 얻은 점수</small></div><div class="cs-anigrid">';
    CS_ANI.forEach((a, k) => {
      html += '<div class="cs-acell"><span class="anm">' + a.icon + ' ' + a.name + '</span>' +
        '<input type="number" inputmode="numeric" min="0" max="200" value="' + ((d.ani[k] || 0) || "") + '" placeholder="0" data-csani="' + k + '" aria-label="' + a.name + ' 점수"></div>';
    });
    html += '</div></div>';
    // 솔방울
    html += '<div class="sc-sec"><div class="sc-sech">🌰 솔방울 <small>남은 개수 1개당 1점</small></div>' +
      '<div class="strow" style="grid-template-columns:116px 102px minmax(0,1fr);"><span class="nm">🌰 남은 솔방울</span>' +
      '<input type="number" inputmode="numeric" min="0" max="30" value="' + ((d.pine || 0) || "") + '" placeholder="0" data-cspine="1" aria-label="남은 솔방울 개수">' +
      '<span class="pts">' + (d.pine || 0) + '점</span></div></div>';
    // 합계
    html += '<div class="sumline"><b>합계 (서식지 ' + (bd.habPts + bd.bonPts) + ' + 동물 ' + bd.aniPts + ' + 솔방울 ' + bd.pine + ')</b><span>' + bd.total + '점</span></div>';
    $("#csScore").innerHTML = html;

    $$("#csScore [data-cshab]").forEach((b) => b.addEventListener("click", () => {
      const [k, dv] = b.dataset.cshab.split(":").map(Number);
      const cur = csState.data[csState.active].hab[k] || 0;
      csState.data[csState.active].hab[k] = clamp(cur + dv, 0, 20);
      csSave(); csRender();
    }));
    $$("#csScore [data-cshabin]").forEach((inp) => inp.addEventListener("input", () => {
      const k = Number(inp.dataset.cshabin);
      csState.data[csState.active].hab[k] = clamp(parseInt(inp.value, 10) || 0, 0, 20);
      csSave(); csRender();
    }));
    $$("#csScore [data-csani]").forEach((inp) => inp.addEventListener("input", () => {
      const k = Number(inp.dataset.csani);
      csState.data[csState.active].ani[k] = clamp(parseInt(inp.value, 10) || 0, 0, 200);
      csSave(); csRender();
    }));
    const pi = $("#csScore [data-cspine]");
    if (pi) pi.addEventListener("input", () => {
      csState.data[csState.active].pine = clamp(parseInt(pi.value, 10) || 0, 0, 30);
      csSave(); csRender();
    });
  }

  window.GAMES_IMPL.cascadia = function (bar, body) {
    csState = csLoad();
    body.innerHTML =
      '<div class="sc-app">' +
        scStripHtml("cs") +
        '<div class="sc-main">' +
          '<div class="sc-panel"><div class="phead"><h2>🧮 점수 입력 <span style="margin-left:6px;font-size:11px;font-weight:800;color:#8fa0b8;" id="csWho"></span></h2>' +
            '<span style="margin-left:auto;display:flex;gap:6px;"><button class="gmini" id="csNew" type="button">🔄 새 게임</button><button class="gmini rank" id="csRank" type="button">🏆 순위</button></span></div>' +
            '<div class="sc-body" id="csScore"></div></div>' +
          photoPanelHtml("cs") +
        '</div>' +
      '</div>';
    scWireCount(bar, "cs", csState, () => { csSave(); csRender(); });
    csRender();
    csPhotoApi = wirePhotoPanel("cs", csState, {
      prompt: CS_PROMPT,
      apply(json) {
        const d = csState.data[csState.active];
        const g = (k) => clamp(Math.round(num(json[k], 0)), 0, 200);
        CS_HAB.forEach((h, i) => { d.hab[i] = clamp(Math.round(num(json[h.key], d.hab[i])), 0, 20); });
        CS_ANI.forEach((a, i) => { d.ani[i] = g(a.key); });
        d.pine = clamp(Math.round(num(json.pinecones, d.pine)), 0, 30);
        csSave(); csRender();
        return { note: json.note || "" };
      }
    });
    $("#csNew").addEventListener("click", () => {
      const names = csState.players.slice();
      csState = csBlank(csState.count); csState.players = names;
      csSave(); csRender();
      if (csPhotoApi) csPhotoApi.refreshKeyStatus();
      toast("새 게임을 시작했어요. 점수를 모두 지웠어요.");
    });
    $("#csRank").addEventListener("click", () => {
      const info = csTotals(); const rows = [];
      for (let i = 0; i < csState.count; i++) {
        const b = info.bd[i];
        rows.push({ name: csName(i), color: pcolor(i), total: b.total,
          detail: "서식지 " + (b.habPts + b.bonPts) + (b.bonPts ? " (상위 +" + b.bonPts + ")" : "") + " · 동물 " + b.aniPts + " · 솔방울 " + b.pine });
      }
      openRank("캐스캐디아", rows, "점");
    });
  };

  /* ---------- 티켓 투 라이드 유럽 ---------- */
  const TTR_LENS = [{ n: 1, pts: 1 }, { n: 2, pts: 2 }, { n: 3, pts: 4 }, { n: 4, pts: 7 }, { n: 6, pts: 15 }, { n: 8, pts: 21 }];
  const TTR_ID = "woori-bg-ttr.v1";
  let ttrState = null;

  function ttrBlank(count) {
    const st = scBlank(count || 3);
    st.data = [0, 1, 2, 3].map(() => ({ routes: [0, 0, 0, 0, 0, 0], ticketsDone: 0, ticketsFail: 0, stations: 0, express: false }));
    return st;
  }
  function ttrLoad() {
    const st = ttrBlank(3);
    const d = LS.get(TTR_ID, null);
    if (d && typeof d === "object") {
      st.count = clamp(parseInt(d.count, 10) || 3, 1, 4);
      st.active = clamp(parseInt(d.active, 10) || 0, 0, 3);
      if (Array.isArray(d.players) && d.players.length === 4) st.players = d.players.map((p, i) => ({ name: p && p.name ? String(p.name).slice(0, 10) : "플레이어 " + (i + 1) }));
      if (Array.isArray(d.data) && d.data.length === 4) {
        st.data = d.data.map((x) => ({
          routes: TTR_LENS.map((_, i) => clamp(parseInt(x && x.routes && x.routes[i], 10) || 0, 0, 20)),
          ticketsDone: Math.max(0, parseInt(x && x.ticketsDone, 10) || 0),
          ticketsFail: Math.max(0, parseInt(x && x.ticketsFail, 10) || 0),
          stations: clamp(parseInt(x && x.stations, 10) || 0, 0, 3),
          express: !!(x && x.express)
        }));
      }
    }
    return st;
  }
  function ttrSave() { LS.set(TTR_ID, { count: ttrState.count, active: ttrState.active, players: ttrState.players, data: ttrState.data }); }
  const ttrName = (i) => (ttrState.players[i] && ttrState.players[i].name) || ("플레이어 " + (i + 1));
  function ttrBreakdown(i) {
    const d = ttrState.data[i];
    let routePts = 0;
    TTR_LENS.forEach((l, k) => { routePts += (d.routes[k] || 0) * l.pts; });
    const stPts = (d.stations || 0) * 4;
    const exPts = d.express ? 10 : 0;
    const total = routePts + (d.ticketsDone || 0) - (d.ticketsFail || 0) + stPts + exPts;
    return { routePts, stPts, exPts, total };
  }
  function ttrTotals() {
    const out = [0, 0, 0, 0], bd = [];
    for (let i = 0; i < 4; i++) { bd.push(ttrBreakdown(i)); out[i] = bd[i].total; }
    return { totals: out, bd: bd };
  }

  const TTR_PROMPT =
    "너는 보드게임 '티켓 투 라이드 유럽(Ticket to Ride Europe)'의 최종 점수 계산을 돕는 도우미야. 사진은 한 플레이어의 게임판과 목적지 카드·기차역이다.\n" +
    "티켓 투 라이드 유럽의 노선 점수는 1칸=1점, 2칸=2점, 3칸=4점, 4칸=7점, 6칸=15점, 8칸=21점이고, 완료한 목적지 티켓은 +점수, 실패한 목적지 티켓은 -점수, 사용하지 않은 기차역은 개당 +4점, 가장 긴 노선의 유럽 특급 보너스는 +10점이다.\n" +
    "사진에서 읽은 값을 아래 키만 가진 JSON 하나로만 답해라(설명 문장 금지): " +
    '{"len1":0,"len2":0,"len3":0,"len4":0,"len6":0,"len8":0,"ticketsDone":0,"ticketsFail":0,"stationsUnused":0,"europeanExpress":false,"note":"짧은 한국어 메모"}\n' +
    "len1~len8은 플레이어가 연결한 해당 길이의 노선 개수, ticketsDone은 완료한 목적지 카드 점수 합(양수), ticketsFail은 완료하지 못한 목적지 카드 점수 합(양수로), stationsUnused는 건설하지 않은 기차역 수(0~3)다.";

  let ttrPhotoApi = null;

  function ttrRender() {
    scPaintCount("tt", ttrState);
    const info = ttrTotals();
    scRenderStrip("tt", ttrState, info.totals, (i) => { ttrState.active = i; ttrSave(); ttrRender(); });
    const i = ttrState.active; const d = ttrState.data[i]; const bd = info.bd[i];
    let html = "";
    html += '<div class="sc-sec"><div class="sc-sech">🚂 놓은 노선 점수 <small>1칸 1 · 2칸 2 · 3칸 4 · 4칸 7 · 6칸 15 · 8칸 21점</small></div><div class="ttr-lens">';
    TTR_LENS.forEach((l, k) => {
      const c = d.routes[k] || 0;
      html += '<div class="ttr-len"><span class="ln">' + l.n + '칸</span>' +
        '<input type="number" inputmode="numeric" min="0" max="20" value="' + (c || "") + '" placeholder="0" data-ttrl="' + k + '" aria-label="' + l.n + '칸 노선 개수">' +
        '<span class="lv">= ' + (c * l.pts) + '점</span></div>';
    });
    html += '</div><div style="margin-top:6px;font-size:12px;font-weight:900;color:var(--royal-dark);">노선 합계 ' + bd.routePts + '점</div></div>';
    html += '<div class="sc-sec"><div class="sc-sech">🎫 목적지 티켓 <small>완료는 +, 미완료는 −</small></div>' +
      '<div class="twoin">' +
        '<div class="inbox"><label for="ttDone">✅ 완료한 티켓 점수 합 (+)</label><input id="ttDone" type="number" inputmode="numeric" min="0" value="' + (d.ticketsDone || "") + '" placeholder="0"></div>' +
        '<div class="inbox"><label for="ttFail">❌ 미완료 티켓 점수 합 (−)</label><input id="ttFail" type="number" inputmode="numeric" min="0" value="' + (d.ticketsFail || "") + '" placeholder="0"></div>' +
      '</div></div>';
    html += '<div class="sc-sec"><div class="sc-sech">🚉 기차역 · 유럽 특급 <small>미사용 기차역 개당 +4점 · 유럽 특급 +10점</small></div>' +
      '<div class="strow" style="grid-template-columns:118px 30px 52px 30px minmax(0,1fr);"><span class="nm">🚉 미사용 기차역</span>' +
        '<button type="button" class="stp" data-ttrs="-1">−</button>' +
        '<input type="number" inputmode="numeric" min="0" max="3" value="' + ((d.stations || 0) || "") + '" placeholder="0" id="ttStations" aria-label="미사용 기차역 수">' +
        '<button type="button" class="stp" data-ttrs="1">+</button>' +
        '<span class="pts">+' + bd.stPts + '점</span></div>' +
      '<label class="chktog' + (d.express ? " on" : "") + '" style="margin-top:6px;" for="ttExpress"><input type="checkbox" id="ttExpress"' + (d.express ? " checked" : "") + '> 🏆 유럽 특급 보너스 (+10점 · 가장 긴 노선)</label></div>';
    html += '<div class="sumline"><b>합계 (노선 ' + bd.routePts + ' + 티켓 ' + ((d.ticketsDone || 0) - (d.ticketsFail || 0)) + ' + 기차역 ' + bd.stPts + ' + 특급 ' + bd.exPts + ')</b><span>' + bd.total + '점</span></div>';
    $("#ttScore").innerHTML = html;

    $$("#ttScore [data-ttrl]").forEach((inp) => inp.addEventListener("input", () => {
      const k = Number(inp.dataset.ttrl);
      ttrState.data[ttrState.active].routes[k] = clamp(parseInt(inp.value, 10) || 0, 0, 20);
      ttrSave(); ttrRender();
    }));
    $("#ttDone").addEventListener("input", (e) => { ttrState.data[ttrState.active].ticketsDone = Math.max(0, parseInt(e.target.value, 10) || 0); ttrSave(); ttrRender(); });
    $("#ttFail").addEventListener("input", (e) => { ttrState.data[ttrState.active].ticketsFail = Math.max(0, parseInt(e.target.value, 10) || 0); ttrSave(); ttrRender(); });
    $$("#ttScore [data-ttrs]").forEach((b) => b.addEventListener("click", () => {
      const cur = ttrState.data[ttrState.active].stations || 0;
      ttrState.data[ttrState.active].stations = clamp(cur + Number(b.dataset.ttrs), 0, 3);
      ttrSave(); ttrRender();
    }));
    $("#ttStations").addEventListener("input", (e) => { ttrState.data[ttrState.active].stations = clamp(parseInt(e.target.value, 10) || 0, 0, 3); ttrSave(); ttrRender(); });
    $("#ttExpress").addEventListener("change", (e) => { ttrState.data[ttrState.active].express = !!e.target.checked; ttrSave(); ttrRender(); });
  }

  window.GAMES_IMPL.ttr = function (bar, body) {
    ttrState = ttrLoad();
    body.innerHTML =
      '<div class="sc-app">' +
        scStripHtml("tt") +
        '<div class="sc-main">' +
          '<div class="sc-panel"><div class="phead"><h2>🧮 점수 입력</h2>' +
            '<span style="margin-left:auto;display:flex;gap:6px;"><button class="gmini" id="ttNew" type="button">🔄 새 게임</button><button class="gmini rank" id="ttRank" type="button">🏆 순위</button></span></div>' +
            '<div class="sc-body" id="ttScore"></div></div>' +
          photoPanelHtml("tt") +
        '</div>' +
      '</div>';
    scWireCount(bar, "tt", ttrState, () => { ttrSave(); ttrRender(); });
    ttrRender();
    ttrPhotoApi = wirePhotoPanel("tt", ttrState, {
      prompt: TTR_PROMPT,
      apply(json) {
        const d = ttrState.data[ttrState.active];
        const keys = ["len1", "len2", "len3", "len4", "len6", "len8"];
        TTR_LENS.forEach((l, i) => { d.routes[i] = clamp(Math.round(num(json[keys[i]], d.routes[i])), 0, 20); });
        d.ticketsDone = Math.max(0, Math.round(num(json.ticketsDone, d.ticketsDone)));
        d.ticketsFail = Math.max(0, Math.round(num(json.ticketsFail, d.ticketsFail)));
        d.stations = clamp(Math.round(num(json.stationsUnused, d.stations)), 0, 3);
        d.express = (typeof json.europeanExpress === "boolean") ? json.europeanExpress : !!json.europeanExpress;
        ttrSave(); ttrRender();
        return { note: json.note || "" };
      }
    });
    $("#ttNew").addEventListener("click", () => {
      const names = ttrState.players.slice();
      ttrState = ttrBlank(ttrState.count); ttrState.players = names;
      ttrSave(); ttrRender();
      if (ttrPhotoApi) ttrPhotoApi.refreshKeyStatus();
      toast("새 게임을 시작했어요. 점수를 모두 지웠어요.");
    });
    $("#ttRank").addEventListener("click", () => {
      const info = ttrTotals(); const rows = [];
      for (let i = 0; i < ttrState.count; i++) {
        const d = ttrState.data[i], b = info.bd[i];
        rows.push({ name: ttrName(i), color: pcolor(i), total: b.total,
          detail: "노선 " + b.routePts + " · 티켓 " + ((d.ticketsDone || 0) - (d.ticketsFail || 0)) + " · 기차역 " + b.stPts + (d.express ? " · 특급 +10" : "") });
      }
      openRank("티켓 투 라이드 유럽", rows, "점");
    });
  };

  /* =========================================================
     4) 마블 서킷 — 64단계 힌트
     ========================================================= */
  const MC_COLORS = {
    o: { name: "오른쪽 출구", short: "→", fill: "#e8703a", text: "오른쪽 출구 조각" },
    y: { name: "왼쪽 출구", short: "←", fill: "#e8bd2a", text: "왼쪽 출구 조각" },
    m: { name: "교차", short: "✕", fill: "#c2407f", text: "교차 조각" },
    t: { name: "분할", short: "Y", fill: "#2fa8a0", text: "분할 조각" }
  };
  let mcState = { level: 1, stage: 0 };

  function mcCells() {
    // 10칸: 1~4행 피라미드 (위→아래, 왼→오른쪽)
    const out = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) out.push({ r: r, c: c, i: out.length });
    return out;
  }
  const MC_CELLS = mcCells();

  function mcMissing(level) {
    const lv = window.MARBLE_DATA[String(level)];
    const out = [];
    for (let i = 0; i < 10; i++) if (lv.given[i] === "." && lv.sol[i] !== ".") out.push(i);
    return out;
  }
  function mcRevealCount(level, stage) {
    const miss = mcMissing(level);
    if (stage <= 0) return 0;
    if (stage === 1) return Math.min(miss.length, miss.length <= 2 ? miss.length : 2);
    if (stage === 2) return Math.ceil(miss.length / 2);
    return miss.length;
  }

  function mcSvg(level, revealN) {
    const lv = window.MARBLE_DATA[String(level)];
    const miss = mcMissing(level);
    const revealed = {};
    miss.slice(0, revealN).forEach((idx) => { revealed[idx] = true; });
    const xc = 320, y0 = 70, dy = 62, dx = 140, hw = 60, hh = 44;
    const esc2 = esc;
    let s = '<svg class="mc-svg" viewBox="0 0 640 470" role="img" aria-label="마블 서킷 ' + level + '단계 보드">';
    // 구슬 8개 (위쪽 통로)
    for (let k = 0; k < 8; k++) {
      const mx = 130 + k * 54.3;
      s += '<circle cx="' + mx.toFixed(1) + '" cy="38" r="11" fill="#f3f6fb" stroke="#8aa0bd" stroke-width="2.5"/>';
    }
    s += '<text x="320" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#7b8ba3">구슬 8개가 위 통로에서 내려와요</text>';
    // 피라미드 10칸
    MC_CELLS.forEach((cell) => {
      const cx = xc + (cell.c - (cell.r) / 2) * dx;
      const cy = y0 + cell.r * dy;
      const giv = lv.given[cell.i], sol = lv.sol[cell.i];
      let key = null, state = "empty";
      if (giv !== ".") { key = giv; state = "given"; }
      else if (revealed[cell.i]) { key = sol; state = "hint"; }
      const fill = key ? MC_COLORS[key].fill : "#a7b1bd";
      const pts = [cx, cy - hh, cx + hw, cy, cx, cy + hh, cx - hw, cy].map((v) => v.toFixed(1)).join(",");
      s += '<g>';
      if (state === "hint") s += '<polygon points="' + pts + '" fill="#ffd76a" stroke="#ffd76a" stroke-width="11" stroke-linejoin="round" opacity="0.95"/>';
      s += '<polygon points="' + pts + '" fill="' + fill + '" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>';
      if (key) {
        s += '<text x="' + cx.toFixed(1) + '" y="' + (cy + 8).toFixed(1) + '" text-anchor="middle" font-size="24" font-weight="900" fill="#ffffff" style="paint-order:stroke" stroke="rgba(0,0,0,.35)" stroke-width="3">' + MC_COLORS[key].short + '</text>';
      } else {
        s += '<text x="' + cx.toFixed(1) + '" y="' + (cy + 8).toFixed(1) + '" text-anchor="middle" font-size="22" font-weight="900" fill="#ffffff">?</text>';
      }
      s += '</g>';
    });
    // 아래 목표 칸 5개
    const binY = y0 + 4 * dy + 14;
    for (let k = 0; k < 5; k++) {
      const cx = xc + (k - 2) * 118;
      s += '<rect x="' + (cx - 44) + '" y="' + binY + '" width="88" height="46" rx="10" fill="#fff" stroke="#c5d4e6" stroke-width="2.5"/>';
      s += '<text x="' + cx + '" y="' + (binY + 33) + '" text-anchor="middle" font-size="26" font-weight="900" fill="#1b4fd8">' + lv.targets[k] + '</text>';
    }
    s += '<text x="320" y="' + (binY + 66) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#7b8ba3">목표: 아래 5칸에 구슬이 적힌 개수만큼 모여야 해요</text>';
    s += '</svg>';
    return s;
  }

  function mcHintMessage(level, stage) {
    const lv = window.MARBLE_DATA[String(level)];
    const miss = mcMissing(level);
    if (!miss.length) return { msg: "이 단계는 처음부터 모든 조각이 놓여 있어요. 구슬을 굴려 목표 개수를 확인해 보세요!", cls: "ok" };
    if (stage <= 0) return { msg: "1단계부터 차례로 힌트를 열어 보세요. 회색 '?' 칸이 내가 놓아야 할 미스터리 조각 자리예요.", cls: "idle" };
    const n = mcRevealCount(level, stage);
    const idxs = miss.slice(0, n);
    if (stage === 1) {
      const desc = idxs.map((i) => "‘" + MC_COLORS[lv.sol[i]].text + "’").join(", ");
      return { msg: "💡 <b>1단계 힌트</b> · 초록 테두리로 빛나는 " + n + "칸에 " + desc + "을 놓아 보세요.", cls: "" };
    }
    if (stage === 2) {
      return { msg: "💡 <b>2단계 힌트</b> · 미스터리 " + miss.length + "칸 중 " + n + "칸을 색으로 표시했어요. 남은 " + (miss.length - n) + "칸은 이어지는 길을 생각해 보세요.", cls: "" };
    }
    return { msg: "✅ <b>3단계 · 정답</b> · 모든 타일을 정답 카드와 똑같이 놓았어요. 구슬 8개가 목표 개수대로 떨어지는지 확인해 보세요!", cls: "ok" };
  }

  function mcRender() {
    const level = mcState.level, stage = mcState.stage;
    const lv = window.MARBLE_DATA[String(level)];
    const miss = mcMissing(level);
    const rev = mcRevealCount(level, stage);
    $("#mcBoard").innerHTML = mcSvg(level, rev);
    const msg = mcHintMessage(level, stage);
    const hm = $("#mcMsg");
    if (hm) { hm.className = "hint-msg" + (msg.cls ? " " + msg.cls : ""); hm.innerHTML = msg.msg; }
    $$("#mcStage .stagebtn").forEach((b) => {
      const st = Number(b.dataset.mcstage);
      b.classList.toggle("on", st === stage);
      b.classList.toggle("done", st < stage || (stage === 3 && st === 3));
    });
    const info = $("#mcInfo");
    if (info) info.textContent = "미스터리 " + miss.length + "칸 · 지금 " + rev + "칸 공개";
    const sel = $("#mcLv"); if (sel && sel.value !== String(level)) sel.value = String(level);
    const prev = $("#mcPrev"), next = $("#mcNext");
    if (prev) prev.disabled = level <= 1;
    if (next) next.disabled = level >= 64;
  }

  function mcSetLevel(n) {
    mcState.level = clamp(n, 1, 64); mcState.stage = 0; mcRender();
  }

  window.GAMES_IMPL.marble_circuit = function (bar, body) {
    const right = $(".gbar-right", bar);
    if (right) {
      right.insertAdjacentHTML("afterbegin",
        '<span class="lvlab">단계</span><button class="navb" id="mcPrev" type="button" aria-label="이전 단계">◀</button>' +
        '<select class="gsel" id="mcLv" aria-label="마블 서킷 단계 선택">' + Array.from({ length: 64 }, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '단계</option>').join("") + '</select>' +
        '<button class="navb" id="mcNext" type="button" aria-label="다음 단계">▶</button>');
    }
    body.innerHTML =
      '<div class="hint-app">' +
        '<div class="hint-board-panel"><div class="hint-board-head">🌀 마블 서킷 보드 <span class="tipb">회색 ? 칸 = 내가 놓을 미스터리 조각</span></div>' +
          '<div class="hint-board-body" id="mcBoard"></div></div>' +
        '<div class="hint-stage-panel"><div class="hint-board-head">💡 단계별 힌트 <span class="tipb" id="mcInfo"></span></div>' +
          '<div class="hint-stage-body" id="mcStage">' +
            '<button class="stagebtn s1" type="button" data-mcstage="1"><span class="n">1</span><span><b>1단계 · 핵심 힌트</b><span>꼭 필요한 1~2칸의 조각을 알려 줘요</span></span></button>' +
            '<button class="stagebtn s2" type="button" data-mcstage="2"><span class="n">2</span><span><b>2단계 · 절반 힌트</b><span>미스터리 칸의 절반을 채워 줘요</span></span></button>' +
            '<button class="stagebtn s3" type="button" data-mcstage="3"><span class="n">3</span><span><b>3단계 · 정답 보기</b><span>고민 확인 팝업을 거친 뒤 전체 정답</span></span></button>' +
            '<div class="hint-msg idle" id="mcMsg"></div>' +
            '<div class="mc-legend">' +
              '<span><i style="background:#e8703a"></i>오른쪽 출구 →</span><span><i style="background:#e8bd2a"></i>왼쪽 출구 ←</span>' +
              '<span><i style="background:#c2407f"></i>교차 ✕</span><span><i style="background:#2fa8a0"></i>분할 Y</span>' +
              '<span><i style="background:#a7b1bd"></i>내가 놓을 칸 ?</span>' +
            '</div>' +
          '</div></div>' +
      '</div>';
    $("#mcPrev").addEventListener("click", () => mcSetLevel(mcState.level - 1));
    $("#mcNext").addEventListener("click", () => mcSetLevel(mcState.level + 1));
    $("#mcLv").addEventListener("change", (e) => mcSetLevel(Number(e.target.value)));
    $$("#mcStage .stagebtn").forEach((b) => b.addEventListener("click", () => {
      const st = Number(b.dataset.mcstage);
      if (st === 3) {
        askStage3("한 번 더 고민해 보면 스스로 풀 수 있을지도 몰라요.<br>1·2단계 힌트를 먼저 보고 와도 좋아요.", (go) => {
          if (go) { mcState.stage = 3; mcRender(); }
        });
        return;
      }
      mcState.stage = Math.max(mcState.stage, st) === mcState.stage && mcState.stage === st ? 0 : st;
      mcRender();
    }));
    mcRender();
  };

  /* =========================================================
     5) 우봉고 브레인 — 200단계 힌트 (제시 조각 위 · 보드 아래)
     ========================================================= */
  const UB_COLORS = { B: { name: "파랑", css: "#2a6fd6" }, O: { name: "주황", css: "#f2a51c" }, M: { name: "분홍", css: "#c02f7a" }, L: { name: "연두", css: "#8fbf2a" }, T: { name: "청록", css: "#1fa9a0" } };
  let ubState = { level: 1, stage: 0 };

  function ubData(level) { return window.UBONGO_DATA[String(level)]; }
  function ubStageTiles(level, stage) {
    const d = ubData(level); const n = d.tiles.length;
    if (stage <= 0) return 0;
    if (stage === 1) return n <= 4 ? 1 : 2;
    if (stage === 2) return Math.max(Math.ceil(n / 2), n <= 4 ? 1 : 2);
    return n;
  }

  function ubPieceSvg(tile) {
    const shape = tile.shape;
    const rows = Math.max.apply(null, shape.map((p) => p[0])) + 1;
    const cols = Math.max.apply(null, shape.map((p) => p[1])) + 1;
    const has = {}; shape.forEach(([r, c]) => { has[r + "," + c] = true; });
    const col = UB_COLORS[tile.color].css;
    let h = '<div class="pgrid" style="grid-template-columns:repeat(' + cols + ',10px);">';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      h += has[r + "," + c] ? '<span class="pc" style="--tc:' + col + '"></span>' : '<span class="pc e"></span>';
    }
    h += '</div>';
    return h;
  }

  function ubRender() {
    const level = ubState.level, stage = ubState.stage;
    const d = ubData(level); const rows = d.rows, cols = d.cols;
    const shown = ubStageTiles(level, stage);
    const tiles = d.tiles;

    // 조각(항상 위쪽): hinted/배치된 조각 표시
    let pHtml = '<div class="ptitle">🧩 제시 조각<small>' + tiles.length + '개 · ' + level + '단계</small></div><div class="ub-plist">';
    tiles.forEach((t, i) => {
      const used = i < shown;
      pHtml += '<div class="ub-piece' + (used ? " used" : "") + '" data-ubpiece="' + i + '" title="' + UB_COLORS[t.color].name + ' 조각' + (used ? ' · 놓인 위치 표시 중' : '') + '">' +
        ubPieceSvg(t) + '<span class="pl">' + (used ? "✔ " : "") + UB_COLORS[t.color].name + '</span></div>';
    });
    pHtml += '</div>';
    $("#ubPieces").innerHTML = pHtml;

    // 보드
    const wrap = $("#ubBoardWrap");
    const bw = wrap.clientWidth - 16, bh = wrap.clientHeight - 16;
    const cs = Math.max(16, Math.floor(Math.min(bw / cols, bh / rows)));
    // 칸별 소유 타일
    const tileOf = {};
    for (let i = 0; i < shown; i++) tiles[i].cells.forEach(([r, c]) => { tileOf[r + "," + c] = i; });
    let g = '<div class="ub-grid" style="grid-template-columns:repeat(' + cols + ',' + cs + 'px); grid-template-rows:repeat(' + rows + ',' + cs + 'px);">';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ch = d.board[r][c];
      const key = r + "," + c;
      if (ch === "." ) { g += '<div class="ub-cell empty"></div>'; continue; }
      if (ch === "X") { g += '<div class="ub-cell blocked" title="이 칸은 채울 수 없어요"></div>'; continue; }
      const ti = tileOf[key];
      if (ti === undefined) { g += '<div class="ub-cell board"></div>'; continue; }
      const t = tiles[ti]; const tc = UB_COLORS[t.color].css;
      const s = Math.max(2, Math.round(cs * 0.09));
      let border = "border:" + s + "px solid #1d2b44;";
      // 같은 조각 옆면은 테두리 없앰 (조각 경계를 또렷하게)
      const inTile = (rr, cc) => t.cells.some(([a, b]) => a === rr && b === cc);
      border = "border-style:solid;border-color:#1d2b44;border-width:" + (inTile(r - 1, c) ? 0 : s) + "px " + (inTile(r, c + 1) ? 0 : s) + "px " + (inTile(r + 1, c) ? 0 : s) + "px " + (inTile(r, c - 1) ? 0 : s) + "px;";
      g += '<div class="ub-cell tile' + (stage === 3 ? " solved" : "") + '" style="background:' + tc + ';' + border + '"></div>';
    }
    g += '</div>';
    wrap.innerHTML = g;

    // 안내 문구 + 단계 버튼
    const msg = ubHintMessage(level, stage, shown);
    const hm = $("#ubMsg"); if (hm) { hm.className = "hint-msg" + (msg.cls ? " " + msg.cls : ""); hm.innerHTML = msg.msg; }
    $$("#ubStage .stagebtn").forEach((b) => {
      const st = Number(b.dataset.ubstage);
      b.classList.toggle("on", st === stage);
      b.classList.toggle("done", st < stage || (stage === 3 && st === 3));
    });
    const info = $("#ubInfo"); if (info) info.textContent = "조각 " + tiles.length + "개 · " + shown + "개 공개";
    const sel = $("#ubLv"); if (sel && sel.value !== String(level)) sel.value = String(level);
    const prev = $("#ubPrev"), next = $("#ubNext");
    if (prev) prev.disabled = level <= 1;
    if (next) next.disabled = level >= 200;
  }

  function ubHintMessage(level, stage, shown) {
    const d = ubData(level); const n = d.tiles.length;
    if (stage <= 0) return { msg: "🧩 위쪽 <b>제시 조각</b>을 모두 써서 아래 보드의 <b>흰 칸</b>을 빈틈없이 채우면 돼요. (빗금 친 칸은 채울 수 없어요)", cls: "idle" };
    if (stage === 1) {
      const names = d.tiles.slice(0, shown).map((t) => UB_COLORS[t.color].name + " 조각").join(", ");
      return { msg: "💡 <b>1단계 힌트</b> · " + names + "은(는) 보드에서 색으로 칠한 자리에 놓여요.", cls: "" };
    }
    if (stage === 2) return { msg: "💡 <b>2단계 힌트</b> · 조각 " + shown + "개까지 놓아 봤어요. 나머지 " + (n - shown) + "개를 어디에 놓을지 생각해 보세요.", cls: "" };
    return { msg: "✅ <b>3단계 · 정답</b> · 모든 조각을 정답대로 채웠어요. 칸을 하나도 남기지 않고 덮었는지 확인해 보세요!", cls: "ok" };
  }

  function ubSetLevel(n) { ubState.level = clamp(n, 1, 200); ubState.stage = 0; ubRender(); }

  let ubResizeBound = false;
  window.GAMES_IMPL.ubongo = function (bar, body) {
    const right = $(".gbar-right", bar);
    if (right) {
      right.insertAdjacentHTML("afterbegin",
        '<span class="lvlab">단계</span><button class="navb" id="ubPrev" type="button" aria-label="이전 단계">◀</button>' +
        '<select class="gsel" id="ubLv" aria-label="우봉고 브레인 단계 선택">' + Array.from({ length: 200 }, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + '단계</option>').join("") + '</select>' +
        '<button class="navb" id="ubNext" type="button" aria-label="다음 단계">▶</button>');
    }
    body.innerHTML =
      '<div class="ub-app">' +
        '<div class="ub-left">' +
          '<div class="ub-pieces" id="ubPieces"></div>' +
          '<div class="ub-boardwrap" id="ubBoardWrap"></div>' +
        '</div>' +
        '<div class="hint-stage-panel"><div class="hint-board-head">💡 단계별 힌트 <span class="tipb" id="ubInfo"></span></div>' +
          '<div class="hint-stage-body" id="ubStage">' +
            '<button class="stagebtn s1" type="button" data-ubstage="1"><span class="n">1</span><span><b>1단계 · 핵심 힌트</b><span>핵심 1~2조각의 위치를 알려 줘요</span></span></button>' +
            '<button class="stagebtn s2" type="button" data-ubstage="2"><span class="n">2</span><span><b>2단계 · 절반 힌트</b><span>조각의 절반을 놓아 줘요</span></span></button>' +
            '<button class="stagebtn s3" type="button" data-ubstage="3"><span class="n">3</span><span><b>3단계 · 정답 보기</b><span>고민 확인 팝업을 거친 뒤 전체 정답</span></span></button>' +
            '<div class="hint-msg idle" id="ubMsg"></div>' +
            '<div class="hint-msg idle" style="font-size:11.5px;">🧩 <b>제시 조각</b>은 카드처럼 <b>위쪽</b>에 있고, 아래 보드에 조각을 채워요. 조각은 돌리고 뒤집어도 돼요.</div>' +
          '</div></div>' +
      '</div>';
    $("#ubPrev").addEventListener("click", () => ubSetLevel(ubState.level - 1));
    $("#ubNext").addEventListener("click", () => ubSetLevel(ubState.level + 1));
    $("#ubLv").addEventListener("change", (e) => ubSetLevel(Number(e.target.value)));
    $$("#ubStage .stagebtn").forEach((b) => b.addEventListener("click", () => {
      const st = Number(b.dataset.ubstage);
      if (st === 3) {
        askStage3("한 번 더 고민해 보면 스스로 풀 수 있을지도 몰라요.<br>1·2단계 힌트를 먼저 보고 와도 좋아요.", (go) => {
          if (go) { ubState.stage = 3; ubRender(); }
        });
        return;
      }
      ubState.stage = (ubState.stage === st) ? 0 : st;
      ubRender();
    }));
    ubRender();
    if (!ubResizeBound) {
      ubResizeBound = true;
      window.addEventListener("resize", () => {
        if (document.getElementById("ubBoardWrap") && !document.getElementById("viewGame").hidden) ubRender();
      });
    }
  };

  window.GAME_CLEANUP = function () { /* 화면을 떠날 때 정리할 타이머 없음 */ };
})();
