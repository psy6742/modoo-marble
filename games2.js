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
  const COLOR_NAMES = ["빨강", "파랑", "노랑", "초록"];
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

  /* 계산기 SVG 아이콘 — 점수 입력 제목 앞 주판(🧮) 이모지 대신 (v5) */
  function calcIconSvg() {
    return '<svg class="calcico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<rect x="4.5" y="2.5" width="15" height="19" rx="3"/>' +
      '<rect x="8" y="5.5" width="8" height="4" rx="1" fill="currentColor" stroke="none"/>' +
      '<circle cx="8.7" cy="13.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="13.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '<circle cx="15.3" cy="13.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '<circle cx="8.7" cy="17.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '<circle cx="12" cy="17.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '<circle cx="15.3" cy="17.2" r="1.05" fill="currentColor" stroke="none"/>' +
      '</svg>';
  }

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

  /* ---------- 힌트 확인(고민 확인) 모달 — 💡 힌트를 누를 때마다 뜨는 확인 팝업 (v5) ---------- */
  let hintCheckCb = null;
  function ensureHintCheck() {
    let el = document.getElementById("ovHintCheck");
    if (el) return el;
    el = document.createElement("div");
    el.className = "hg-overlay";
    el.id = "ovHintCheck";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="hg-modal check-modal">' +
        '<div class="hg-mhead"><h3>💬 고민 확인</h3><button class="hg-x" id="hcX" type="button" aria-label="닫기">✕</button></div>' +
        '<div class="check-body">' +
          '<div class="check-emoji" aria-hidden="true">🤔</div>' +
          '<h3 id="hcTitle">충분히 고민해 보았나요? 힌트를 볼까요?</h3>' +
          '<p id="hcMsg">확인을 누르면 정답 조각을 1조각씩 순서대로 공개해요.</p>' +
          '<span class="check-note" id="hcNote">힌트 · 1조각 공개</span>' +
        '</div>' +
        '<div class="check-foot">' +
          '<button class="check-btn think" type="button" id="hcThink">한 번 더 생각해 볼게요</button>' +
          '<button class="check-btn" type="button" id="hcAns">힌트 보기</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    const close = () => el.classList.remove("open");
    el.addEventListener("click", (e) => { if (e.target === el) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("open")) close(); });
    $("#hcX", el).addEventListener("click", close);
    $("#hcThink", el).addEventListener("click", () => { close(); if (hintCheckCb) hintCheckCb(false); });
    $("#hcAns", el).addEventListener("click", () => { close(); if (hintCheckCb) hintCheckCb(true); });
    return el;
  }
  function askHintCheck(msg, note, cb) {
    const el = ensureHintCheck();
    $("#hcTitle", el).textContent = "충분히 고민해 보았나요? 힌트를 볼까요?";
    if (msg) $("#hcMsg", el).innerHTML = msg;
    if (note) $("#hcNote", el).textContent = note;
    hintCheckCb = cb;
    el.classList.add("open");
  }

  /* =========================================================
     공용: AI 사진 패널 (Gemini Vision)
     ========================================================= */
  function photoPanelHtml(p) {
    return '<div class="sc-panel ai-panel" id="' + p + 'AiPanel">' +
      '<div class="phead"><h2>📷 AI 사진 점수</h2><span class="ai-sub">Gemini Vision</span></div>' +
      '<div class="sc-body">' +
        '<div class="photo-box" id="' + p + 'PhotoBox"><div class="ph">게임판·카드 사진을 찍어 올리면<br>여기에 미리보기가 보여요.<br>AI가 읽어 왼쪽 칸을 자동으로 채워 줘요</div></div>' +
        '<input type="file" id="' + p + 'File" accept="image/*" style="display:none">' +
        '<div class="photo-actions">' +
          '<button type="button" class="pbtn" id="' + p + 'Pick">📷 사진 찍기 · 올리기</button>' +
          '<button type="button" class="pbtn primary" id="' + p + 'AI">🤖 AI로 점수 읽기</button>' +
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

  /* ---------- Gemini 모델 선택 (2.5-pro → 2.5-flash → 2.5-flash-lite 순위 + 자동 폴백) ---------- */
  // 무료 키로 호출 가능한 상위 모델부터 차례로 시도하고, 한도 초과·오류가 나면 다음 모델로 넘어간다.
  const GEMINI_MODEL_CHAIN = ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite"];
  let geminiResolvedModel = "";
  let geminiModelCache = { key: "", models: null };

  function geminiModelVersion(name) {
    const m = /gemini-(\d+(?:\.\d+)?)/i.exec(String(name || ""));
    return m ? parseFloat(m[1]) : 0;
  }
  function geminiIsVisionFlash(name, meta) {
    const id = String(name || "").replace(/^models\//, "");
    if (!/^gemini/i.test(id)) return false;
    if (!/flash/i.test(id)) return false;
    if (/embed|tts|audio|image-gen|imagen|native|live|robotics|computer-use|veo|learnlm|thinking-exp/i.test(id)) return false;
    const methods = meta && meta.supportedGenerationMethods;
    if (Array.isArray(methods) && methods.length && methods.indexOf("generateContent") < 0) return false;
    const inputs = meta && (meta.inputModalities || meta.supportedInputModalities);
    if (Array.isArray(inputs) && inputs.length && !inputs.some((x) => /image/i.test(String(x)))) return false;
    return true;
  }
  async function listGeminiModels(key) {
    if (geminiModelCache.models && geminiModelCache.key === key) return geminiModelCache.models;
    const models = [];
    let token = "";
    for (let page = 0; page < 8; page++) {
      const url = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=" + encodeURIComponent(key) + (token ? "&pageToken=" + encodeURIComponent(token) : "");
      const res = await fetch(url, { method: "GET" });
      let data = null; try { data = await res.json(); } catch (e) {}
      if (!res.ok) {
        const msg = data && data.error && data.error.message ? data.error.message : ("HTTP " + res.status);
        throw new Error(msg);
      }
      const arr = (data && Array.isArray(data.models)) ? data.models : [];
      arr.forEach((m) => models.push(m));
      token = (data && data.nextPageToken) ? String(data.nextPageToken) : "";
      if (!token) break;
    }
    geminiModelCache = { key: key, models: models };
    return models;
  }
  function geminiFallbackModels(models, tried) {
    const list = [];
    (models || []).forEach((m) => {
      const name = String((m && m.name) || "").replace(/^models\//, "");
      if (!name || tried.indexOf(name) >= 0) return;
      if (!geminiIsVisionFlash(name, m)) return;
      list.push({
        name: name,
        version: geminiModelVersion(name),
        stable: !/(preview|exp|experimental|latest|thinking)/i.test(name) ? 1 : 0,
        lite: /flash-lite/i.test(name) ? 1 : 0
      });
    });
    list.sort((a, b) => (b.version - a.version) || (b.stable - a.stable) || (b.lite - a.lite) || a.name.localeCompare(b.name));
    return list.map((x) => x.name);
  }
  async function requestGeminiModel(model, prompt, img, key) {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(key);
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mime_type: img.mime, data: img.data } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
    };
    let res;
    try { res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error("네트워크 오류: " + ((e && e.message) ? e.message : e)); }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : ("HTTP " + res.status);
      const err = new Error(msg); err.status = res.status; throw err;
    }
    const cand = data && data.candidates && data.candidates[0];
    const parts = cand && cand.content && cand.content.parts;
    const txt = parts ? parts.map((p) => p.text || "").join("") : "";
    const json = extractJSON(txt);
    if (!json) throw new Error("AI 응답을 점수로 바꾸지 못했어요.");
    return json;
  }
  async function callGeminiJSON(prompt, img) {
    const key = (BG.getKey ? BG.getKey() : "").trim();
    if (!key) { const e = new Error("NOKEY"); e.code = "NOKEY"; throw e; }
    const tried = [];
    const errors = [];
    async function tryModel(model) {
      if (!model || tried.indexOf(model) >= 0) return null;
      tried.push(model);
      try {
        const json = await requestGeminiModel(model, prompt, img, key);
        geminiResolvedModel = model;
        return json;
      } catch (e) {
        errors.push(model + ": " + ((e && e.message) ? e.message : e));
        return null;
      }
    }
    // 1) 무료 키로 쓸 수 있는 모델을 gemini-2.5-pro → gemini-2.5-flash → gemini-2.5-flash-lite 순서로 시도
    //    (상위 모델의 한도 초과·오류 시 다음 모델로 자동 폴백)
    for (let i = 0; i < GEMINI_MODEL_CHAIN.length; i++) {
      const j = await tryModel(GEMINI_MODEL_CHAIN[i]);
      if (j) return j;
    }
    // 2) 세 모델이 모두 실패하면 v1beta/models 목록에서 최신 flash(vision) 모델을 골라 차례로 재시도
    let candidates = [];
    try {
      const models = await listGeminiModels(key);
      candidates = geminiFallbackModels(models, tried).slice(0, 6);
    } catch (e) {
      geminiModelCache = { key: "", models: null };
      errors.push("모델 목록 조회: " + ((e && e.message) ? e.message : e));
    }
    for (let i = 0; i < candidates.length; i++) {
      const j = await tryModel(candidates[i]);
      if (j) return j;
    }
    const first = errors.length ? errors[0] : "AI 호출에 실패했어요.";
    const tail = candidates.length
      ? " (대체 모델 " + candidates.length + "개도 실패했어요)"
      : " (사용할 수 있는 대체 flash 모델을 찾지 못했어요)";
    const err = new Error(first + tail);
    err.detail = errors.join(" / ");
    throw err;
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
    { v: 50, label: "50만" }, { v: 10, label: "10만" }, { v: 5, label: "5만" },
    { v: 2, label: "2만" }, { v: 1, label: "1만" }, { v: 0.5, label: "5천" }, { v: 0.1, label: "1천" }
  ];
  const BR_TIMER_DEFAULT = { duration: 3600000, remaining: 3600000, running: false, endAt: 0 };
  let brState = null;
  let brTimerBound = false;

  function brBlank() {
    const certs = {};
    Object.keys(BR_CITIES).forEach((id) => { certs[id] = { owner: null, villa: 0, building: 0, hotel: 0 }; });
    return {
      count: 3, active: 0,
      players: [
        { name: "플레이어 1", color: 0 }, { name: "플레이어 2", color: 1 },
        { name: "플레이어 3", color: 2 }, { name: "플레이어 4", color: 3 }
      ],
      certs: certs,
      cash: [0, 1, 2, 3].map(() => ({ mode: "bills", counts: {}, manual: 0 })),
      timer: { duration: BR_TIMER_DEFAULT.duration, remaining: BR_TIMER_DEFAULT.remaining, running: false, endAt: 0 }
    };
  }
  function brLoad() {
    const st = brBlank();
    const d = LS.get(BR_ID, null);
    if (d && typeof d === "object") {
      st.count = clamp(parseInt(d.count, 10) || 3, 2, 4);
      st.active = clamp(parseInt(d.active, 10) || 0, 0, 3);
      if (Array.isArray(d.players) && d.players.length === 4) {
        st.players = d.players.map((p, i) => ({
          name: (p && p.name) ? String(p.name).slice(0, 10) : "플레이어 " + (i + 1),
          color: (p && Number.isInteger(p.color) && p.color >= 0 && p.color < 4) ? p.color : i
        }));
      }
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
          return { mode: (c && c.mode === "manual") ? "manual" : "bills", counts: clean, manual: Math.max(0, Math.round(num(c && c.manual, 0) * 10) / 10) };
        });
      }
      if (d.timer && typeof d.timer === "object") {
        const t = d.timer;
        st.timer.duration = clamp(Math.round(num(t.duration, BR_TIMER_DEFAULT.duration)), 60000, 240 * 60 * 1000);
        st.timer.remaining = clamp(Math.round(num(t.remaining, st.timer.duration)), 0, 240 * 60 * 1000);
        st.timer.running = !!t.running;
        st.timer.endAt = num(t.endAt, 0);
        if (st.timer.running) {
          const rem = st.timer.endAt - Date.now();
          if (rem > 0) st.timer.remaining = rem;
          else { st.timer.running = false; st.timer.remaining = 0; }
        }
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
    return Math.round(s * 10) / 10;
  }
  const brTotal = (idx) => Math.round((brLandValue(idx) + brCashValue(idx)) * 10) / 10;
  const brName = (i) => (brState.players[i] && brState.players[i].name) ? brState.players[i].name : ("플레이어 " + (i + 1));
  const fmtWon = (v) => {
    const r = Math.round(v * 10) / 10;
    return r.toLocaleString("ko-KR") + "만";
  };

  /* ---------- 참여자 색 (모두의 마블과 동일: 고르면 겹치는 색은 서로 교환) ---------- */
  function brEnsureColors() {
    const used = {};
    brState.players.forEach((p, i) => {
      if (!p) return;
      const c = Number(p.color);
      if (!(Number.isInteger(c) && c >= 0 && c < COLORS.length) || used[c]) {
        let cc = 0; while (used[cc]) cc++;
        p.color = cc;
      }
      used[p.color] = true;
    });
  }
  function brPcolor(i) {
    const p = brState && brState.players ? brState.players[i] : null;
    const c = p ? Number(p.color) : i;
    return COLORS[(Number.isInteger(c) && c >= 0 && c < COLORS.length) ? c : (i % COLORS.length)] || COLORS[0];
  }
  function brApplyColors() {
    $$("#brPlayers .pcard").forEach((el, i) => {
      const pc = brPcolor(i);
      const cur = brState.players[i] ? Number(brState.players[i].color) : i;
      el.style.setProperty("--pc", pc);
      const pd = $(".pdot", el); if (pd) pd.style.background = pc;
      $$(".palette .sw", el).forEach((sw) => {
        const on = Number(sw.dataset.brcolor) === cur;
        sw.classList.toggle("on", on);
        sw.setAttribute("aria-checked", on ? "true" : "false");
      });
    });
  }
  function brPickColor(i, ci) {
    if (!(ci >= 0 && ci < COLORS.length)) return;
    brEnsureColors();
    if (brState.players[i].color === ci) return;
    const prev = brState.players[i].color;
    const other = brState.players.findIndex((p, j) => j !== i && p.color === ci);
    brState.players[i].color = ci;
    if (other >= 0) brState.players[other].color = prev;   // 겹치면 서로 맞바꿈
    brSave(brState);
    brRenderAll();
    toast(brName(i) + " 색 → " + COLOR_NAMES[ci] + (other >= 0 ? " · " + brName(other) + "와 교환" : ""));
  }

  /* ---------- 타이머 (모두의 마블과 동일한 구성·기능) ---------- */
  let brActx = null;
  let brTickId = null;
  let brAlarmUntil = 0;
  function brAudio() {
    if (!brActx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      brActx = new AC();
    }
    if (brActx.state === "suspended") brActx.resume();
    return brActx;
  }
  function brTone(freq, startAt, dur, type, vol) {
    const ac = brAudio(); if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(freq, startAt);
    g.gain.setValueAtTime(0, startAt);
    g.gain.linearRampToValueAtTime(vol || 0.18, startAt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, startAt + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(startAt); o.stop(startAt + dur + 0.02);
  }
  function brPlayAlarm(cycles) {
    const ac = brAudio(); if (!ac) return;
    const t0 = ac.currentTime + 0.02;
    const n = cycles || 6;
    for (let i = 0; i < n; i++) {
      const b = t0 + i * 1.05;
      brTone(880, b, 0.22, "square", 0.16);
      brTone(1245, b + 0.24, 0.22, "square", 0.16);
      brTone(880, b + 0.48, 0.22, "square", 0.16);
      brTone(1245, b + 0.72, 0.18, "square", 0.16);
      brTone(220, b, 0.92, "sawtooth", 0.05);
    }
  }
  function brStartAlarm() { brPlayAlarm(8); brAlarmUntil = Date.now() + 9000; }
  function brStopAlarm() { brAlarmUntil = 0; }
  function brFmtClock(ms) {
    const t = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return h > 0 ? h + ":" + pad(m) + ":" + pad(s) : pad(m) + ":" + pad(s);
  }
  function brEnsureEndModal() {
    let el = document.getElementById("ovBrEnd");
    if (el) return el;
    el = document.createElement("div");
    el.className = "overlay";
    el.id = "ovBrEnd";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="modal" style="width:min(520px,100%);">' +
        '<div class="endbox">' +
          '<div class="big">⏰ 시간 종료!</div>' +
          '<p>부루마불 게임을 마무리하고 <b>🏆 순위 발표</b>를 눌러 주세요.</p>' +
          '<button class="abtn rank" id="brEndStop" type="button" style="height:46px;font-size:16px;">알람 끄기</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    const stop = () => { brStopAlarm(); el.classList.remove("open"); };
    $("#brEndStop", el).addEventListener("click", stop);
    el.addEventListener("click", (e) => { if (e.target === el) stop(); });
    return el;
  }
  function brShowEnd() { brEnsureEndModal().classList.add("open"); }
  function brCloseEnd() { const el = document.getElementById("ovBrEnd"); if (el) el.classList.remove("open"); }
  function brPaintTimer() {
    const box = $("#brTimerBox"), clock = $("#brClock"); if (!box || !clock || !brState) return;
    const rem = brState.timer.running ? Math.max(0, brState.timer.endAt - Date.now()) : brState.timer.remaining;
    clock.textContent = brFmtClock(rem);
    box.classList.toggle("warn", rem > 0 && rem <= 5 * 60 * 1000);
    box.classList.toggle("done", rem <= 0);
    const sb = $("#brTimerStart");
    if (sb) {
      sb.textContent = brState.timer.running ? "❚❚" : "▶";
      sb.setAttribute("aria-label", brState.timer.running ? "타이머 일시정지" : "타이머 시작");
    }
  }
  function brClearTick() { if (brTickId) { clearInterval(brTickId); brTickId = null; } }
  function brEnsureTick() { if (!brTickId) brTickId = setInterval(brTick, 200); }
  function brTick() {
    if (!brState || !$("#brClock")) { brClearTick(); return; }
    if (!brState.timer.running) { brPaintTimer(); return; }
    const rem = brState.timer.endAt - Date.now();
    if (rem <= 0) {
      brState.timer.running = false;
      brState.timer.remaining = 0;
      brSave(brState);
      brPaintTimer();
      brClearTick();
      brShowEnd();
      brStartAlarm();
      return;
    }
    brPaintTimer();
  }
  function brStartTimer() {
    if (!brState) return;
    if (brState.timer.remaining <= 0) brState.timer.remaining = brState.timer.duration;
    brState.timer.endAt = Date.now() + brState.timer.remaining;
    brState.timer.running = true;
    brAudio();
    brPaintTimer(); brSave(brState); brEnsureTick();
  }
  function brPauseTimer() {
    if (!brState) return;
    brState.timer.remaining = Math.max(0, brState.timer.endAt - Date.now());
    brState.timer.running = false;
    brPaintTimer(); brSave(brState); brClearTick();
  }
  function brResetTimer() {
    if (!brState) return;
    brState.timer.running = false;
    brState.timer.remaining = brState.timer.duration;
    brClearTick(); brStopAlarm(); brCloseEnd();
    brPaintTimer(); brSave(brState);
  }
  function brSetDuration(minutes) {
    if (!brState) return;
    const ms = clamp(Math.round(minutes * 60 * 1000), 60000, 240 * 60 * 1000);
    brState.timer.duration = ms;
    brState.timer.remaining = ms;
    brState.timer.running = false;
    brClearTick(); brStopAlarm(); brCloseEnd();
    brPaintTimer(); brSave(brState);
  }
  function brAdjust(minutes) {
    if (!brState) return;
    const d = minutes * 60 * 1000;
    if (brState.timer.running) {
      brState.timer.endAt = Math.max(Date.now(), brState.timer.endAt + d);
      brState.timer.remaining = brState.timer.endAt - Date.now();
      if (brState.timer.remaining <= 0) { brState.timer.running = false; brState.timer.remaining = 0; }
    } else {
      brState.timer.remaining = clamp(brState.timer.remaining + d, 0, 240 * 60 * 1000);
    }
    brPaintTimer(); brSave(brState);
  }

  /* ---------- 참여자 카드 ---------- */
  function brRenderPlayers() {
    const wrap = $("#brPlayers"); if (!wrap) return;
    wrap.style.setProperty("--n", String(brState.count));
    let html = "";
    for (let i = 0; i < 4; i++) {
      const on = i === brState.active;
      html += '<div class="pcard' + (on ? " on" : "") + '" data-brp="' + i + '" style="--pc:' + brPcolor(i) + '"' + (i >= brState.count ? " hidden" : "") + '>' +
        '<span class="crown" data-crown>👑</span>' +
        '<div class="pname"><span class="pdot"></span>' +
        '<input type="text" maxlength="10" data-brname="' + i + '" aria-label="플레이어 ' + (i + 1) + ' 이름" value="' + esc(brState.players[i].name) + '">' +
        '<div class="palette" role="radiogroup" aria-label="플레이어 ' + (i + 1) + ' 색깔">' +
          COLORS.map((c, ci) => '<button class="sw" type="button" role="radio" data-brcolor="' + ci + '" aria-checked="false" aria-label="' + COLOR_NAMES[ci] + '" title="' + COLOR_NAMES[ci] + '" style="--c:' + c + '"></button>').join("") +
        '</div></div>' +
        '<div class="pstats">' +
          '<div class="stat"><b>땅+건물</b><span data-brst="land">0</span></div>' +
          '<div class="stat"><b>현금</b><span data-brst="cash">0</span></div>' +
          '<div class="stat total"><b>총 자산</b><span data-brst="total">0</span></div>' +
        '</div></div>';
    }
    wrap.innerHTML = html;
    $$("#brPlayers .pcard").forEach((el, i) => {
      el.addEventListener("click", (e) => { if (e.target.closest("input") || e.target.closest(".palette")) return; brSetActive(i); });
      const inp = $("input", el);
      inp.addEventListener("click", (e) => e.stopPropagation());
      inp.addEventListener("input", () => {
        brState.players[i].name = inp.value.slice(0, 10);
        brSave(brState); brUpdateWho(); brRenderLand(); brUpdateCashList();
      });
      inp.addEventListener("focus", () => brSetActive(i));
      $(".palette", el).addEventListener("click", (e) => {
        e.stopPropagation();
        const sw = e.target.closest(".sw");
        if (sw) brPickColor(i, Number(sw.dataset.brcolor));
      });
    });
    brApplyColors();
    brUpdatePlayers();
  }

  function brSetActive(i) {
    if (i >= brState.count) return;
    brState.active = i; brSave(brState);
    $$("#brPlayers .pcard").forEach((el, k) => el.classList.toggle("on", k === i));
    brApplyColors();
    brUpdateWho(); brRenderLand(); brRenderCash(); brUpdatePlayers(); brUpdateCashList();
  }

  function brUpdateWho() {
    const chip = $("#brWho"); if (!chip) return;
    chip.style.setProperty("--pc", brPcolor(brState.active));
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
    let certs = 0, builds = 0;
    Object.keys(BR_CITIES).forEach((id) => {
      const c = brState.certs[id]; if (c.owner !== brState.active) return;
      certs++; if (!BR_CITIES[id].group.nobuild) builds += c.villa + c.building + c.hotel;
    });
    el.innerHTML = '보유 <b>' + certs + '개</b> · 건물 <b>' + builds + '채</b>';
    el.title = brName(brState.active) + "의 땅+건물 " + fmtWon(brLandValue(brState.active));
  }

  /* ---------- 씨앗증서 · 건물 (4열 · 타일 높이·버튼 배치는 모두의 마블과 동일) ---------- */
  function brRenderLand() {
    const body = $("#brLandBody"); if (!body) return;
    let html = '<div class="br-legend">';
    BR_GROUPS.forEach((g) => {
      html += '<span class="lg" style="--gc:' + g.color + '" title="' + esc(g.name + (g.nobuild ? " · 건물 불가" : " · 별장 " + g.villa + "만 · 빌딩 " + g.building + "만 · 호텔 " + g.hotel + "만")) + '">' +
        '<i></i>' + esc(g.name) + ' <b>' + (g.nobuild ? "건물없음" : "별" + g.villa + "·빌" + g.building + "·호" + g.hotel) + '</b></span>';
    });
    html += '</div><div class="br-grid4">';
    BR_GROUPS.forEach((g) => {
      g.cities.forEach((c) => {
        const st = brState.certs[c.id]; const mine = st.owner === brState.active;
        const cls = "city br-city" + (mine ? " mine" : (st.owner !== null ? " other" : ""));
        html += '<div class="' + cls + '" data-brcity="' + c.id + '" style="border-left-color:' + g.color + (mine ? ";--pc:" + brPcolor(brState.active) : "") + '" title="' + esc(c.name + " · " + g.name + (g.nobuild ? " · 건물 불가" : " · 별장 " + g.villa + " · 빌딩 " + g.building + " · 호텔 " + g.hotel + "만")) + '">' +
          '<div class="ctop"><span class="cname">' + esc(c.name) + '</span><span class="cval" data-brval>' + (st.owner === null ? c.val + "만" : fmtWon(brCertValue(c.id))) + '</span></div>' +
          '<button class="owner" type="button" data-browner="' + c.id + '"><span class="od"></span><span class="olabel">' + (st.owner === null ? "빈 증서" : esc(brName(st.owner))) + '</span></button>' +
          '<div class="bldrow">';
        if (mine) {
          html += '<button class="bld land on" type="button" data-brb="' + c.id + ':land" title="땅 (누르면 증서 해제)">땅</button>';
          if (g.nobuild) html += '<span class="nobuild">건물 불가</span>';
          else html += '<button class="bld' + (st.villa ? " on" : "") + '" type="button" data-brb="' + c.id + ':villa" title="별장 (누를 때마다 1채 → 2채 → 0채)">별장' + st.villa + '</button>' +
            '<button class="bld' + (st.building ? " on" : "") + '" type="button" data-brb="' + c.id + ':building" title="빌딩">빌딩</button>' +
            '<button class="bld' + (st.hotel ? " on" : "") + '" type="button" data-brb="' + c.id + ':hotel" title="호텔">호텔</button>';
        }
        html += '</div></div>';
      });
    });
    html += '</div>';
    body.innerHTML = html;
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
    // 1) 먼저 내 증서로 (빈 증서 구매 / 남의 증서 인수)
    if (c.owner !== brState.active) {
      c.owner = brState.active; c.villa = 0; c.building = 0; c.hotel = 0;
      toast(brName(brState.active) + " · " + BR_CITIES[id].name + " 증서 획득");
      brAfterChange();
      return;
    }
    // 2) 땅 버튼: 모두의 마블처럼 땅(증서)을 끄면 소유·건물이 모두 해제된다
    if (key === "land") {
      c.owner = null; c.villa = 0; c.building = 0; c.hotel = 0;
      toast(BR_CITIES[id].name + " 증서 해제");
      brAfterChange();
      return;
    }
    if (g.nobuild) return;
    if (key === "villa") c.villa = c.villa >= 2 ? 0 : c.villa + 1;   // 0 → 1채 → 2채 → 0채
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
        const sub = $(".sub", row); if (sub) sub.textContent = n ? fmtWon(n * v) + "원" : "";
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
        '<span style="width:9px;height:9px;border-radius:50%;background:' + brPcolor(i) + ';display:inline-block"></span>' +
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
    brPaintTimer();
  }

  function brWire() {
    const landBody = $("#brLandBody");
    landBody.addEventListener("click", (e) => {
      const owner = e.target.closest("[data-browner]");
      if (owner) { brTapOwner(owner.dataset.browner); return; }
      const bb = e.target.closest("[data-brb]");
      if (bb) { const [id, key] = bb.dataset.brb.split(":"); brTapBuild(id, key); return; }
    });
    $$("#brCount [data-brc]").forEach((b) => b.addEventListener("click", () => {
      brState.count = clamp(Number(b.dataset.brc), 2, 4);
      if (brState.active >= brState.count) brState.active = 0;
      brSave(brState); brRenderAll();
    }));
    $("#brTimerStart").addEventListener("click", () => { if (brState.timer.running) brPauseTimer(); else brStartTimer(); });
    $("#brTimerReset").addEventListener("click", brResetTimer);
    $$("#brTimerBox [data-bradj]").forEach((b) => b.addEventListener("click", () => brAdjust(Number(b.dataset.bradj))));
    $$("#brTimerBox [data-brpreset]").forEach((b) => b.addEventListener("click", () => {
      brSetDuration(Number(b.dataset.brpreset));
      toast(b.dataset.brpreset + "분으로 맞췄어요");
    }));
    $("#brCustomMin").addEventListener("change", (e) => {
      const v = Number(e.target.value);
      if (v > 0) { brSetDuration(v); e.target.value = ""; toast(v + "분으로 맞췄어요"); }
    });
    $("#brBell").addEventListener("click", () => { brPlayAlarm(2); toast("🔔 알람 소리 테스트"); });
    $("#brNew").addEventListener("click", () => {
      const names = brState.players.map((p) => p.name);
      const colors = brState.players.map((p) => p.color);
      const count = brState.count, timer = brState.timer;
      brState = brBlank();
      brState.count = count;
      brState.timer = timer;
      brState.players.forEach((p, i) => { p.name = names[i] || p.name; p.color = colors[i]; });
      brSave(brState); brRenderAll();
      toast("새 게임을 시작했어요. (증서·건물·현금을 모두 지웠어요)");
    });
    $("#brRank").addEventListener("click", () => {
      const rows = [];
      for (let i = 0; i < brState.count; i++) {
        rows.push({
          name: brName(i), color: brPcolor(i), total: brTotal(i),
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
      c.manual = (!isFinite(v) || v < 0) ? 0 : Math.round(v * 10) / 10;
      $("#brManualHint").textContent = c.manual ? "= " + fmtWon(c.manual) + "원" : "예: 250 → 250만원";
      brSave(brState); brUpdatePlayers();
    });
    $$("#brManualView [data-bradd]").forEach((b) => b.addEventListener("click", () => {
      const c = brState.cash[brState.active];
      if (b.id === "brManualClear") c.manual = 0;
      else c.manual = Math.max(0, Math.round((num(c.manual, 0) + Number(b.dataset.bradd)) * 10) / 10);
      $("#brManualInput").value = c.manual ? String(c.manual) : "";
      $("#brManualHint").textContent = c.manual ? "= " + fmtWon(c.manual) + "원" : "예: 250 → 250만원";
      brSave(brState); brUpdatePlayers();
    }));
  }

  window.GAMES_IMPL = window.GAMES_IMPL || {};
  window.GAMES_IMPL.broomarble = function (bar, body) {
    brState = brLoad();
    brEnsureColors();
    body.innerHTML =
      '<div class="gapp br-app">' +
        '<header class="topbar">' +
          '<div class="brand">' +
            '<span class="dice">🎲</span>' +
            '<div>부루마불 자산 계산기' +
              '<div class="countctl" id="brCount" aria-label="참여 인원">' +
                '<span class="ccemoji">👥</span><span class="cctext">인원</span>' +
                '<button type="button" data-brc="2">2</button><button type="button" data-brc="3">3</button><button type="button" data-brc="4">4</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="timer" id="brTimerBox">' +
            '<button class="tbtn primary" id="brTimerStart" aria-label="타이머 시작">▶</button>' +
            '<div class="clock" id="brClock">60:00</div>' +
            '<button class="tbtn" id="brTimerReset" aria-label="타이머 초기화">↺</button>' +
            '<div class="tchips">' +
              '<button class="tchip" data-bradj="-5" aria-label="5분 줄이기">-5</button>' +
              '<button class="tchip" data-bradj="-1" aria-label="1분 줄이기">-1</button>' +
              '<button class="tchip" data-bradj="1" aria-label="1분 늘리기">+1</button>' +
              '<button class="tchip" data-bradj="5" aria-label="5분 늘리기">+5</button>' +
            '</div>' +
            '<div class="tchips">' +
              '<button class="tchip" data-brpreset="30">30</button>' +
              '<button class="tchip" data-brpreset="45">45</button>' +
              '<button class="tchip" data-brpreset="60">60</button>' +
              '<button class="tchip" data-brpreset="90">90</button>' +
            '</div>' +
            '<input class="tcust" id="brCustomMin" type="number" inputmode="numeric" min="1" max="240" placeholder="분" aria-label="원하는 시간(분)">' +
            '<button class="tbtn bell" id="brBell" aria-label="알람 테스트">🔔</button>' +
          '</div>' +
          '<div class="actions">' +
            '<button class="abtn" id="brNew" type="button">🔄 새 게임</button>' +
            '<button class="abtn rank" id="brRank" type="button">🏆 순위 발표</button>' +
          '</div>' +
        '</header>' +
        '<section class="players" id="brPlayers" aria-label="참여자"></section>' +
        '<main class="panels">' +
          '<section class="panel" aria-label="씨앗증서와 건물">' +
            '<div class="phead"><h2>🎲 씨앗증서 · 건물</h2>' +
              '<span class="br-foot" id="brLandFoot"></span>' +
              '<span class="br-tip">증서를 눌러 소유 표시 · 건물은 내 증서에서 클릭</span>' +
              '<div class="who">편집 중 <span class="chip" id="brWho"><span class="dot"></span><span id="brWhoName">플레이어 1</span></span></div>' +
              '<div class="sum" id="brLandSum">0만</div></div>' +
            '<div class="pbody" id="brLandBody"></div>' +
          '</section>' +
          '<section class="panel" aria-label="현금">' +
            '<div class="phead"><h2>💵 현금</h2><div class="sum" id="brCashSum">0만</div></div>' +
            '<div class="cashhead"><div class="modeswitch" role="tablist"><button id="brModeBills" role="tab">💵 권종별 입력</button><button id="brModeManual" role="tab">⌨️ 직접 금액 입력</button></div></div>' +
            '<div class="pbody" style="padding-top:5px;">' +
              '<div id="brBillsView" class="bills"></div>' +
              '<div id="brManualView" class="manualbox" hidden>' +
                '<div class="biginput"><input id="brManualInput" type="number" inputmode="decimal" min="0" step="1" placeholder="0" aria-label="현금 금액(만원)"><span class="unit">만원</span></div>' +
                '<div class="quick"><button type="button" data-bradd="50">+50만</button><button type="button" data-bradd="10">+10만</button><button type="button" data-bradd="5">+5만</button><button type="button" data-bradd="1">+1만</button></div>' +
                '<div class="quick"><button type="button" data-bradd="2">+2만</button><button type="button" data-bradd="-1">-1만</button><button type="button" data-bradd="-10">-10만</button><button type="button" class="clear" id="brManualClear">지우기</button></div>' +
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
    if (brState.timer.running) { brEnsureTick(); brTick(); }
    if (!brTimerBound) {
      brTimerBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && brState && brState.timer.running && $("#brClock")) { brAudio(); brTick(); brEnsureTick(); }
      });
    }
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
  /* v8: 인원 버튼(1·2·3·4) — '새 게임'으로 상태 객체가 새로 바뀌어도 항상 현재 상태를 고치도록 getter를 받고,
     컨테이너에 한 번만 위임 이벤트를 단다 (버튼별 리스너가 옛 상태를 붙들던 버그 수정). */
  function scWireCount(bar, prefix, stOrGet, onChange) {
    const right = $(".gbar-right", bar); if (!right) return;
    const getSt = () => (typeof stOrGet === "function" ? stOrGet() : stOrGet);
    right.insertAdjacentHTML("afterbegin",
      '<div class="cntctl2" id="' + prefix + 'Count" aria-label="참여 인원"><span>인원</span>' +
        [1, 2, 3, 4].map((n) => '<button type="button" data-scc="' + n + '">' + n + '</button>').join("") + '</div>');
    const box = document.getElementById(prefix + "Count");
    if (!box) return;
    box.addEventListener("click", (e) => {
      const b = e.target.closest ? e.target.closest("[data-scc]") : null;
      if (!b || !box.contains(b)) return;
      const st = getSt(); if (!st) return;
      st.count = Number(b.dataset.scc);
      if (st.active >= st.count) st.active = 0;
      onChange();
    });
  }
  function scPaintCount(prefix, st) {
    $$("#" + prefix + "Count [data-scc]").forEach((b) => b.classList.toggle("on", Number(b.dataset.scc) === st.count));
  }

  /* ---------- AI 사진 패널 동작 연결 ---------- */
  function wirePhotoPanel(prefix, stOrGet, opts) {
    const getSt = () => (typeof stOrGet === "function" ? stOrGet() : stOrGet);
    const pick = $("#" + prefix + "Pick"), file = $("#" + prefix + "File"), aiBtn = $("#" + prefix + "AI");
    const box = $("#" + prefix + "PhotoBox"), status = $("#" + prefix + "Status");
    function setStatus(msg, cls) { status.className = "sc-status" + (cls ? " " + cls : ""); status.innerHTML = msg; }
    function refreshKeyStatus() {
      const key = (BG.getKey ? BG.getKey() : "").trim();
      if (key) setStatus("✅ Gemini API 키 준비됨 · 사진을 올리고 <b>[🤖 AI로 점수 읽기]</b>를 누르세요.", "");
      else setStatus('🔑 키 없이도 손으로 입력해 계산할 수 있어요. AI로 읽으려면 <button type="button" class="sc-btn" data-open-settings>⚙️ 키 설정</button>', "");
    }
    function showPhoto() {
      const st = getSt();
      if (st && st.photo) {
        box.innerHTML = '<img id="' + prefix + 'Prev" alt="올린 사진" src="' + st.photo.dataUrl + '">';
      } else {
        box.innerHTML = '<div class="ph">게임판·카드 사진을 찍어 올리면<br>여기에 미리보기가 보여요.<br>AI가 읽어 왼쪽 칸을 자동으로 채워 줘요</div>';
      }
    }
    function resetPhoto() { const st = getSt(); if (st) st.photo = null; showPhoto(); refreshKeyStatus(); }
    pick.addEventListener("click", () => file.click());
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0]; if (!f) return;
      try {
        setStatus("사진을 준비하고 있어요…", "");
        // 사진 선명도를 위해 과도하게 줄이지 않는다 (긴 변 2048px · 품질 0.92)
        const img = await compressImage(f, 2048, 0.92);
        getSt().photo = img; showPhoto();
        setStatus("🖼️ 사진이 준비됐어요. <b>[🤖 AI로 점수 읽기]</b>를 누르면 AI가 읽어요. (인물이 나오면 가려도 괜찮아요)", "ok");      } catch (e) { setStatus("❌ " + esc(e.message || "사진을 준비하지 못했어요."), "err"); }
      file.value = "";
    });
    aiBtn.addEventListener("click", async () => {
      const key = (BG.getKey ? BG.getKey() : "").trim();
      if (!key) { setStatus('🔑 먼저 ⚙️ 설정에서 Gemini API 키를 등록해 주세요. <button type="button" class="sc-btn" data-open-settings>⚙️ 키 설정</button>', "err"); return; }
      if (!getSt().photo) { setStatus("📷 먼저 게임판·카드 사진을 찍거나 올려 주세요.", "err"); return; }
      aiBtn.disabled = true;
      setStatus("🤖 Gemini가 사진을 읽고 있어요… 잠시만 기다려 주세요.", "");
      try {
        const promptText = (typeof opts.prompt === "function") ? opts.prompt() : opts.prompt;
        const json = await callGeminiJSON(promptText, getSt().photo);
        const applied = opts.apply(json, getSt());
        setStatus("✅ AI가 점수를 채웠어요. <b>틀리게 읽은 칸은 눌러서 바로 고치세요.</b>" + (applied.note ? " <span style='font-weight:700;color:#5b6f8a;'>(" + esc(String(applied.note).slice(0, 80)) + ")</span>" : ""), "ok");
      } catch (e) {
        if (e && e.code === "NOKEY") setStatus('🔑 Gemini API 키가 없어요. ⚙️ 설정에서 키를 등록해 주세요.', "err");
        else setStatus("❌ AI가 읽지 못했어요: " + esc(e.message || "오류") + " — 손으로 입력해도 계산할 수 있어요.", "err");
      } finally { aiBtn.disabled = false; }
    });
    showPhoto(); refreshKeyStatus();
    return { refreshKeyStatus: refreshKeyStatus, setStatus: setStatus, resetPhoto: resetPhoto };
  }

  /* ---------- 캐스캐디아 (v7 · 안 A 동물 탭 전환형) ---------- */
  const CS_HAB = [
    { key: "mountain", name: "산", icon: "⛰️" }, { key: "forest", name: "숲", icon: "🌳" }, { key: "meadow", name: "초원", icon: "🌿" },
    { key: "wetland", name: "습지", icon: "🪷" }, { key: "river", name: "강", icon: "🏞️" }
  ];
  /* 동물 탭 순서: 곰 · 매 · 여우 · 엘크 · 연어 (v7부터). v6 이전 저장 순서는 CS_ANI_OLD로 옮겨 불러온다. */
  const CS_ANI = [
    { key: "bear", name: "곰", icon: "🐻" }, { key: "hawk", name: "매", icon: "🦅" }, { key: "fox", name: "여우", icon: "🦊" },
    { key: "elk", name: "엘크", icon: "🦌" }, { key: "salmon", name: "연어", icon: "🐟" }
  ];
  const CS_ANI_OLD = ["bear", "elk", "salmon", "hawk", "fox"];
  const CS_ID = "woori-bg-cascadia.v1";
  let csState = null;
  let csSel = "bear";
  const CS_VARIANTS = [
    { key: "standard", name: "표준", tip: "동물마다 A·B·C·D 카드 중 하나를 골라 그 카드 규칙으로 계산" },
    { key: "family", name: "초심자", tip: "초심자 카드 하나로 다섯 동물 모두 계산 · 무리 크기 1마리 2점, 2마리 5점, 3마리 이상 9점" },
    { key: "intermediate", name: "중급자", tip: "중급자 카드 하나로 다섯 동물 모두 계산 · 무리 크기 2마리 5점, 3마리 8점, 4마리 이상 12점 (1마리 0점)" }
  ];
  const CS_CARD_KEYS = ["A", "B", "C", "D"];
  /* 22장 실물 동물 점수 카드 기준(표준 A~D 20장) — 카운터 타일(lookup=개수→점수 표, unit=개당 점수)과 기준 전체 문장 */
  const CS_CARDS = {
    bear: {
      A: { rule: "짝(2마리 무리) 수 — 1쌍 4 · 2쌍 11 · 3쌍 19 · 4쌍+ 27점 · 1마리·3마리+ 무리 0점",
           tiles: [{ id: "pairs", lb: "짝(2마리) 수", lookup: [0, 4, 11, 19, 27] }] },
      B: { rule: "정확히 3마리 무리마다 10점 · 다른 크기 무리 0점",
           tiles: [{ id: "g3", lb: "3마리 무리", unit: 10 }] },
      C: { rule: "1마리 무리 2 · 2마리 5 · 3마리 8점 · 세 규모 모두 있으면 +3점 · 4마리+ 무리 0점",
           tiles: [
             { id: "g1", lb: "1마리 무리", unit: 2 },
             { id: "g2", lb: "2마리 무리", unit: 5 },
             { id: "g3", lb: "3마리 무리", unit: 8 }
           ],
           bonus: { lb: "세 규모 모두", pt: "+3점", pts: 3, test: (c) => (Number(c.g1) || 0) > 0 && (Number(c.g2) || 0) > 0 && (Number(c.g3) || 0) > 0 } },
      D: { rule: "2마리 5 · 3마리 8 · 4마리 13점 · 1마리·5마리+ 무리 0점",
           tiles: [
             { id: "g2", lb: "2마리 무리", unit: 5 },
             { id: "g3", lb: "3마리 무리", unit: 8 },
             { id: "g4", lb: "4마리 무리", unit: 13 }
           ] }
    },
    hawk: {
      A: { rule: "다른 매와 인접하지 않은 매 — 1마리 2 · 2 5 · 3 8 · 4 11 · 5 14 · 6 18 · 7 22 · 8마리+ 26점",
           tiles: [{ id: "n", lb: "인접하지 않은 매", lookup: [0, 2, 5, 8, 11, 14, 18, 22, 26] }] },
      B: { rule: "인접하지 않고 가시선으로 이어진 매 — 2마리 5 · 3 9 · 4 12 · 5 16 · 6 20 · 7 24 · 8 28점 · 1·9마리+ 0점",
           tiles: [{ id: "n", lb: "가시선 연결 매", lookup: [0, 0, 5, 9, 12, 16, 20, 24, 28, 0] }] },
      C: { rule: "인접하지 않은 매 2마리 사이 가시선 1줄당 3점 (한 매가 여러 줄에 걸칠 수 있음)",
           tiles: [{ id: "lines", lb: "가시선 수", unit: 3 }] },
      D: { rule: "매 2마리를 짝지어(한 매는 한 짝) 가시선 위 다른 동물 가짓수 — 1종 4 · 2종 7 · 3종+ 9점",
           tiles: [
             { id: "k1", lb: "1종", unit: 4 },
             { id: "k2", lb: "2종", unit: 7 },
             { id: "k3", lb: "3종+", unit: 9 }
           ] }
    },
    fox: {
      A: { rule: "여우마다 인접한 동물 가짓수 만큼 — 1종 1 · 2종 2 · 3종 3 · 4종 4 · 5종 5점 (여우 포함)",
           tiles: [
             { id: "k1", lb: "1종", unit: 1 }, { id: "k2", lb: "2종", unit: 2 },
             { id: "k3", lb: "3종", unit: 3 }, { id: "k4", lb: "4종", unit: 4 },
             { id: "k5", lb: "5종", unit: 5 }
           ] },
      B: { rule: "여우마다 인접한 동물 중 2마리+ 무리 종류 수 — 1종 3 · 2종 5 · 3종 7점 (여우 제외)",
           tiles: [
             { id: "k1", lb: "1종", unit: 3 }, { id: "k2", lb: "2종", unit: 5 }, { id: "k3", lb: "3종", unit: 7 }
           ] },
      C: { rule: "여우마다 인접한 동물 1종의 최대 마릿수 — 1~6마리 = 1~6점 (여우 제외)",
           tiles: [
             { id: "m1", lb: "1마리", unit: 1 }, { id: "m2", lb: "2마리", unit: 2 },
             { id: "m3", lb: "3마리", unit: 3 }, { id: "m4", lb: "4마리", unit: 4 },
             { id: "m5", lb: "5마리", unit: 5 }, { id: "m6", lb: "6마리", unit: 6 }
           ] },
      D: { rule: "인접한 여우 1쌍마다 주변 8칸의 2마리+ 무리 동물 종류 수 — 1종 5 · 2종 7 · 3종 9 · 4종 11점",
           tiles: [
             { id: "k1", lb: "1종", unit: 5 }, { id: "k2", lb: "2종", unit: 7 },
             { id: "k3", lb: "3종", unit: 9 }, { id: "k4", lb: "4종", unit: 11 }
           ] }
    },
    elk: {
      A: { rule: "곧게 한 줄로 이어진 무리 — 1마리 2 · 2마리 5 · 3마리 9 · 4마리 13점",
           tiles: [
             { id: "s1", lb: "1마리", unit: 2 }, { id: "s2", lb: "2마리", unit: 5 },
             { id: "s3", lb: "3마리", unit: 9 }, { id: "s4", lb: "4마리", unit: 13 }
           ] },
      B: { rule: "카드 모양 그대로(회전 가능) — 1마리 2 · 나란히 2마리 5 · 삼각형 3마리 9 · 다이아몬드 4마리 13점",
           tiles: [
             { id: "s1", lb: "1마리", unit: 2 }, { id: "s2", lb: "나란히 2마리", unit: 5 },
             { id: "s3", lb: "삼각형 3마리", unit: 9 }, { id: "s4", lb: "다이아몬드 4마리", unit: 13 }
           ] },
      C: { rule: "이어진 무리 크기 — 1마리 2 · 2 4 · 3 7 · 4 10 · 5 14 · 6 18 · 7 23 · 8마리+ 28점",
           tiles: [
             { id: "g1", lb: "1마리", unit: 2 }, { id: "g2", lb: "2마리", unit: 4 },
             { id: "g3", lb: "3마리", unit: 7 }, { id: "g4", lb: "4마리", unit: 10 },
             { id: "g5", lb: "5마리", unit: 14 }, { id: "g6", lb: "6마리", unit: 18 },
             { id: "g7", lb: "7마리", unit: 23 }, { id: "g8", lb: "8마리+", unit: 28 }
           ] },
      D: { rule: "중심 타일 주위 고리(최대 6마리) — 1마리 2 · 2 5 · 3 8 · 4 12 · 5 16 · 6 21점",
           tiles: [
             { id: "r1", lb: "1마리", unit: 2 }, { id: "r2", lb: "2마리", unit: 5 },
             { id: "r3", lb: "3마리", unit: 8 }, { id: "r4", lb: "4마리", unit: 12 },
             { id: "r5", lb: "5마리", unit: 16 }, { id: "r6", lb: "6마리", unit: 21 }
           ] }
    },
    salmon: {
      A: { rule: "떼 크기 — 1마리 2 · 2 5 · 3 8 · 4 12 · 5 16 · 6 20 · 7마리+ 25점",
           tiles: [
             { id: "g1", lb: "1마리", unit: 2 }, { id: "g2", lb: "2마리", unit: 5 },
             { id: "g3", lb: "3마리", unit: 8 }, { id: "g4", lb: "4마리", unit: 12 },
             { id: "g5", lb: "5마리", unit: 16 }, { id: "g6", lb: "6마리", unit: 20 },
             { id: "g7", lb: "7마리+", unit: 25 }
           ] },
      B: { rule: "떼 크기 — 1마리 2 · 2 4 · 3 9 · 4 11 · 5마리+ 17점",
           tiles: [
             { id: "g1", lb: "1마리", unit: 2 }, { id: "g2", lb: "2마리", unit: 4 },
             { id: "g3", lb: "3마리", unit: 9 }, { id: "g4", lb: "4마리", unit: 11 },
             { id: "g5", lb: "5마리+", unit: 17 }
           ] },
      C: { rule: "3마리+ 떼만 — 3마리 10 · 4마리 12 · 5마리+ 15점 · 1~2마리 떼 0점",
           tiles: [
             { id: "g3", lb: "3마리", unit: 10 }, { id: "g4", lb: "4마리", unit: 12 },
             { id: "g5", lb: "5마리+", unit: 15 }
           ] },
      D: { rule: "3마리+ 떼의 연어 1마리당 1점 + 그 떼에 인접한 다른 동물 1마리당 1점 · 1~2마리 떼 0점",
           tiles: [
             { id: "sch", lb: "3마리+ 떼 연어", unit: 1 },
             { id: "adj", lb: "인접 다른 동물", unit: 1 }
           ] }
    }
  };
  /* 초심자·중급자 카드 — 다섯 동물 모두 같은 규칙 */
  const CS_VAR = {
    family: { rule: "초심자 — 무리 크기별 1마리 2 · 2마리 5 · 3마리+ 9점 (다섯 동물 공통)",
      tiles: [{ id: "g1", lb: "1마리 무리", unit: 2 }, { id: "g3", lb: "2마리 무리", unit: 5 }, { id: "g4", lb: "3마리+ 무리", unit: 9 }] },
    intermediate: { rule: "중급자 — 2마리 5 · 3마리 8 · 4마리+ 12점 (1마리 0점, 다섯 동물 공통)",
      tiles: [{ id: "g2", lb: "2마리 무리", unit: 5 }, { id: "g3", lb: "3마리 무리", unit: 8 }, { id: "g4", lb: "4마리+ 무리", unit: 12 }] }
  };
  const CS_ANIMAL_RULES = {
    common: "공통: 서식지 타일은 육각형이다. '인접/맞닿음'은 두 타일이 변(모서리가 아닌 면)을 공유하는 것이다. 꼭짓점만 닿은 것은 인접이 아니다.",
    bear: {
      intro: "곰: 무리는 변으로 맞닿은 곰 토큰들의 연결 덩어리(모양·방향 무관). 서로 다른 무리는 맞닿을 수 없고, 맞닿으면 한 무리로 센다. 무리 크기가 카드 숫자와 정확히 같아야 점수.",
      A: "곰 카드 A: 짝(정확히 2마리 무리)의 총 개수로 점수 — 1쌍 4점, 2쌍 11점, 3쌍 19점, 4쌍 이상 27점. 3마리 이상 또는 1마리 무리는 짝이 아니므로 0점.",
      B: "곰 카드 B: 정확히 3마리짜리 무리마다 10점. 다른 크기의 무리는 0점.",
      C: "곰 카드 C: 1마리 무리 2점, 2마리 무리 5점, 3마리 무리 8점. 1마리·2마리·3마리 무리가 각각 하나 이상 있으면 +3점. 4마리 이상 무리는 0점.",
      D: "곰 카드 D: 2마리 무리 5점, 3마리 무리 8점, 4마리 무리 13점. 1마리나 5마리 이상 무리는 0점."
    },
    elk: {
      intro: "엘크: 무리끼리 맞닿아도 되지만 각 엘크는 한 무리에만 쓰이며, 연결된 엘크들은 점수가 가장 많이 나오는 조합으로 나누어 계산.",
      A: "엘크 카드 A: 변과 변을 따라 곧게 한 줄로 이어진 무리(어느 방향이든) — 1마리 2점, 2마리 5점, 3마리 9점, 4마리 13점.",
      B: "엘크 카드 B: 카드 그림 모양 그대로(회전 가능) 배치된 무리 — 1마리 2점, 나란한 2마리 5점, 삼각형 3마리 9점, 다이아몬드형(삼각형 두 개) 4마리 13점.",
      C: "엘크 카드 C: 모양 무관하게 하나로 이어진 무리 크기별 — 1마리 2점, 2마리 4점, 3마리 7점, 4마리 10점, 5마리 14점, 6마리 18점, 7마리 23점, 8마리 이상 28점.",
      D: "엘크 카드 D: 한 중심 타일 주위를 둘러싸는 고리 모양(최대 6마리, 고리의 일부만 있어도 인정) — 1마리 2점, 2마리 5점, 3마리 8점, 4마리 12점, 5마리 16점, 6마리 21점."
    },
    salmon: {
      intro: "연어: 떼는 변으로 연속해서 붙어 있는 연어들의 덩어리이며, 각 연어는 다른 연어와 최대 2마리까지만 인접할 수 있다(삼각형 3마리는 가능하지만 거기에 더 붙으면 떼가 아니다). 다른 연어가 떼에 인접하면 그 무리는 무효.",
      A: "연어 카드 A: 떼 크기별 — 1마리 2점, 2마리 5점, 3마리 8점, 4마리 12점, 5마리 16점, 6마리 20점, 7마리 이상 25점.",
      B: "연어 카드 B: 떼 크기별 — 1마리 2점, 2마리 4점, 3마리 9점, 4마리 11점, 5마리 이상 17점.",
      C: "연어 카드 C: 3마리 이상 떼만 점수 — 3마리 10점, 4마리 12점, 5마리 이상 15점. 1~2마리 떼는 0점.",
      D: "연어 카드 D: 3마리 이상으로 이루어진 연어 떼만 점수 인정(1~2마리 떼는 0점). 조건을 만족하는 떼마다 연어 1마리당 1점 + 그 떼에 변으로 인접한 다른 동물 토큰(연어 제외, 종류 무관) 1마리당 1점. 토큰 하나는 한 번만 센다."
    },
    hawk: {
      intro: "매: 가시선은 서식지 타일 두 개의 변(꼭짓점 아님)에서 수직으로 지나 중심을 잇는 일직선(어느 방향이든). 가시선 중간에 다른 매가 있으면 끊기지만, 빈칸이나 다른 동물은 방해하지 않는다.",
      A: "매 카드 A: 다른 매와 변으로 인접하지 않은 매의 수 — 1마리 2점, 2마리 5점, 3마리 8점, 4마리 11점, 5마리 14점, 6마리 18점, 7마리 22점, 8마리 이상 26점.",
      B: "매 카드 B: 다른 매와 인접하지 않으면서 다른 매와 가시선으로 이어진 매의 수 — 2마리 5점, 3마리 9점, 4마리 12점, 5마리 16점, 6마리 20점, 7마리 24점, 8마리 28점 (1마리는 0점, 9마리 이상은 0점).",
      C: "매 카드 C: 매와 매를 잇는 가시선 1줄당 3점 (한 매가 여러 줄에 걸칠 수 있음).",
      D: "매 카드 D: 매를 짝지어 계산(한 매는 한 짝에만). 짝마다 두 매 사이 가시선 위에 있는 다른 동물 종류 수(다른 매 제외, 빈칸 무시) — 1종 4점, 2종 7점, 3종 이상 9점."
    },
    fox: {
      intro: "여우: 한 마리 기준 주변 6칸(맞닿은 타일들)이 인접이며, 여우 1쌍 기준은 두 여우 주변 8칸이다.",
      A: "여우 카드 A: 여우마다 변으로 인접한 동물 종류 수(다른 여우 포함)만큼 점수 — 종류 1개당 1점(1~5점).",
      B: "여우 카드 B: 여우마다 인접한 동물 중 '2마리 이상 무리(짝)'를 이룬 동물 종류 수(여우 제외; 둘이 꼭 붙어 있지 않아도 됨) — 1종 3점, 2종 5점, 3종 7점.",
      C: "여우 카드 C: 여우마다 인접한 동물 중 가장 많은 한 종류의 마릿수만큼 점수(다른 여우 제외, 1~6점).",
      D: "여우 카드 D: 서로 변으로 인접한 여우 1쌍마다, 두 여우 주변 8칸 안에 '2마리 이상 무리'를 이룬 다른 동물 종류 수(여우 제외) — 1종 5점, 2종 7점, 3종 9점, 4종 11점."
    }
  };
  function csVariant() { return (csState && csState.variant) ? csState.variant : "standard"; }
  function csSelectedCards() {
    const out = {};
    CS_ANI.forEach((a) => {
      const v = csState && csState.cards ? csState.cards[a.key] : "A";
      out[a.key] = CS_CARD_KEYS.indexOf(v) >= 0 ? v : "A";
    });
    return out;
  }
  function csCardOf(ani) {
    const v = csState && csState.cards ? csState.cards[ani] : "A";
    return CS_CARD_KEYS.indexOf(v) >= 0 ? v : "A";
  }
  function csCorridorOn() { return !(csState && csState.corridor === false); }

  function csBlankPlayer() {
    const cnt = {};
    CS_ANI.forEach((a) => { cnt[a.key] = { A: {}, B: {}, C: {}, D: {}, VAR: {} }; });
    return { hab: [0, 0, 0, 0, 0], pine: 0, cnt: cnt, ai: [null, null, null, null, null] };
  }
  function csBlank(count) {
    const st = scBlank(count || 3);
    st.data = [0, 1, 2, 3].map(() => csBlankPlayer());
    st.corridor = true;
    st.variant = "standard";
    st.cards = { bear: "A", hawk: "A", fox: "A", elk: "A", salmon: "A" };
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
        st.data = d.data.map((x) => {
          const np = csBlankPlayer();
          np.hab = CS_HAB.map((_, i) => clamp(parseInt(x && x.hab && x.hab[i], 10) || 0, 0, 20));
          np.pine = clamp(parseInt(x && x.pine, 10) || 0, 0, 30);
          // v7 저장분: 동물별·카드별 카운터(cnt)와 AI 판독 점수(ai)
          if (x && x.cnt && typeof x.cnt === "object") {
            CS_ANI.forEach((a) => {
              const src = x.cnt[a.key]; if (!src || typeof src !== "object") return;
              ["A", "B", "C", "D", "VAR"].forEach((ck) => {
                const box = src[ck]; if (!box || typeof box !== "object") return;
                const clean = {};
                Object.keys(box).forEach((tid) => { const n = clamp(parseInt(box[tid], 10) || 0, 0, 99); if (n > 0) clean[tid] = n; });
                np.cnt[a.key][ck] = clean;
              });
            });
          }
          if (Array.isArray(x && x.ai)) {
            np.ai = CS_ANI.map((_, i) => {
              const v = x.ai[i];
              return (v == null || v === "" || !isFinite(Number(v))) ? null : clamp(Math.round(Number(v)), 0, 200);
            });
          } else if (x && Array.isArray(x.ani)) {
            // v6 이전 저장: ani[5](동물별 최종 점수, 옛 순서) → AI/수동 판독 점수로 보존
            CS_ANI_OLD.forEach((key, oi) => {
              const v = clamp(parseInt(x.ani[oi], 10) || 0, 0, 200);
              const ni = CS_ANI.findIndex((a) => a.key === key);
              if (v > 0 && ni >= 0) np.ai[ni] = v;
            });
          }
          return np;
        });
      }
      st.corridor = d.corridor !== false;
      st.variant = (d.variant === "family" || d.variant === "intermediate") ? d.variant : "standard";
      if (d.cards && typeof d.cards === "object") {
        CS_ANI.forEach((a) => { const v = d.cards[a.key]; if (CS_CARD_KEYS.indexOf(v) >= 0) st.cards[a.key] = v; });
      }
    }
    return st;
  }
  function csSave() { LS.set(CS_ID, { count: csState.count, active: csState.active, players: csState.players, data: csState.data, corridor: csState.corridor, variant: csState.variant, cards: csState.cards }); }
  const csName = (i) => (csState.players[i] && csState.players[i].name) || ("플레이어 " + (i + 1));

  function csBonuses() {
    const n = csState.count;
    const b = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]);
    if (!csCorridorOn()) return b;   // 광역 지형 점수 OFF → 상위권 보너스 0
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

  /* v7 카운터 계산 — 선택된 변형/카드의 타일 정의·기록 칸 */
  function csTileDefs(ani) {
    const v = csVariant();
    if (v !== "standard") { const V = CS_VAR[v]; return { rule: V.rule, tiles: V.tiles, bonus: null }; }
    const C = CS_CARDS[ani][csCardOf(ani)];
    return { rule: C.rule, tiles: C.tiles, bonus: C.bonus || null };
  }
  /* v8: 동물 점수 설명 — 작은 칩(알약) 형태 [무엇을 세나 | 점수] · 표준 A~D 20장 + 초심자 + 중급자 전체
     수치는 전부 실물 카드 기준 CS_CARDS·CS_ANIMAL_RULES와 같다 (단위: 쌍·무리·마리·종류·줄·점). */
  const CS_RULE_CHIPS = {
    bear: {
      A: { lead: "짝(2마리 무리) 수", items: [["1쌍", "4점"], ["2쌍", "11점"], ["3쌍", "19점"], ["4쌍+", "27점"]], note: "1마리·3마리+ 무리 0점" },
      B: { lead: "정확히 3마리 무리", items: [["1무리", "10점"], ["2무리", "20점"], ["3무리", "30점"]], note: "다른 크기 무리 0점" },
      C: { lead: "무리 크기별 (1·2·3마리)", items: [["1마리", "2점"], ["2마리", "5점"], ["3마리", "8점"]], note: "세 규모 모두 +3점 · 4마리+ 무리 0점" },
      D: { lead: "무리 크기별 (2·3·4마리)", items: [["2마리", "5점"], ["3마리", "8점"], ["4마리", "13점"]], note: "1마리·5마리+ 무리 0점" }
    },
    hawk: {
      A: { lead: "다른 매와 인접하지 않은 매", items: [["1마리", "2점"], ["2마리", "5점"], ["3마리", "8점"], ["4마리", "11점"], ["5마리", "14점"], ["6마리", "18점"], ["7마리", "22점"], ["8마리+", "26점"]] },
      B: { lead: "인접하지 않고 가시선으로 이어진 매", items: [["2마리", "5점"], ["3마리", "9점"], ["4마리", "12점"], ["5마리", "16점"], ["6마리", "20점"], ["7마리", "24점"], ["8마리", "28점"]], note: "1마리·9마리+ 0점" },
      C: { lead: "인접하지 않은 매 2마리 사이 가시선", items: [["1줄", "3점"], ["2줄", "6점"], ["3줄", "9점"], ["4줄", "12점"]], note: "한 매가 여러 줄에 걸칠 수 있음" },
      D: { lead: "짝지은 두 매 사이 가시선 위 다른 동물", items: [["1종류", "4점"], ["2종류", "7점"], ["3종류+", "9점"]], note: "다른 매 제외 · 한 매는 한 짝" }
    },
    fox: {
      A: { lead: "여우마다 인접한 동물 가짓수", items: [["1종류", "1점"], ["2종류", "2점"], ["3종류", "3점"], ["4종류", "4점"], ["5종류", "5점"]], note: "여우 포함" },
      B: { lead: "여우마다 인접한 2마리+ 무리 동물 종류", items: [["1종류", "3점"], ["2종류", "5점"], ["3종류", "7점"]], note: "여우 제외 · 2마리+ 무리만" },
      C: { lead: "여우마다 인접한 동물 1종의 최대 마릿수", items: [["1마리", "1점"], ["2마리", "2점"], ["3마리", "3점"], ["4마리", "4점"], ["5마리", "5점"], ["6마리", "6점"]], note: "여우 제외" },
      D: { lead: "인접한 여우 1쌍 주변 8칸의 동물 종류", items: [["1종류", "5점"], ["2종류", "7점"], ["3종류", "9점"], ["4종류", "11점"]], note: "여우 제외 · 2마리+ 무리만" }
    },
    elk: {
      A: { lead: "곧게 한 줄로 이어진 무리", items: [["1마리", "2점"], ["2마리", "5점"], ["3마리", "9점"], ["4마리", "13점"]] },
      B: { lead: "카드 모양 그대로 (회전 가능)", items: [["1마리", "2점"], ["나란히 2마리", "5점"], ["삼각형 3마리", "9점"], ["다이아 4마리", "13점"]] },
      C: { lead: "이어진 무리 크기", items: [["1마리", "2점"], ["2마리", "4점"], ["3마리", "7점"], ["4마리", "10점"], ["5마리", "14점"], ["6마리", "18점"], ["7마리", "23점"], ["8마리+", "28점"]] },
      D: { lead: "중심 타일 주위 고리 (최대 6마리)", items: [["1마리", "2점"], ["2마리", "5점"], ["3마리", "8점"], ["4마리", "12점"], ["5마리", "16점"], ["6마리", "21점"]] }
    },
    salmon: {
      A: { lead: "떼 크기", items: [["1마리", "2점"], ["2마리", "5점"], ["3마리", "8점"], ["4마리", "12점"], ["5마리", "16점"], ["6마리", "20점"], ["7마리+", "25점"]] },
      B: { lead: "떼 크기", items: [["1마리", "2점"], ["2마리", "4점"], ["3마리", "9점"], ["4마리", "11점"], ["5마리+", "17점"]] },
      C: { lead: "3마리+ 떼만 점수", items: [["3마리", "10점"], ["4마리", "12점"], ["5마리+", "15점"]], note: "1~2마리 떼 0점" },
      D: { lead: "3마리+ 연어 떼만 점수", items: [["연어 1마리", "1점"], ["인접 다른 동물 1마리", "1점"]], note: "1~2마리 떼 0점" }
    }
  };
  const CS_VAR_CHIPS = {
    family: { lead: "무리 크기 (다섯 동물 공통)", items: [["1마리 무리", "2점"], ["2마리 무리", "5점"], ["3마리+ 무리", "9점"]] },
    intermediate: { lead: "무리 크기 (다섯 동물 공통)", items: [["2마리 무리", "5점"], ["3마리 무리", "8점"], ["4마리+ 무리", "12점"]], note: "1마리 무리 0점" }
  };
  function csRuleHtml(ani, variant, card, def) {
    const cc = variant === "standard" ? ((CS_RULE_CHIPS[ani] || {})[card] || null) : (CS_VAR_CHIPS[variant] || null);
    if (!cc) return '<div class="selrule">' + esc(def.rule) + '</div>';
    let h = '<div class="selchips" role="note" aria-label="' + esc(def.rule) + '"><span class="lead">' + esc(cc.lead) + '</span>';
    cc.items.forEach((it) => { h += '<span class="scchip"><span class="k">' + esc(it[0]) + '</span><span class="v">' + esc(it[1]) + '</span></span>'; });
    if (cc.note) h += '<span class="cnote">' + esc(cc.note) + '</span>';
    return h + '</div>';
  }
  function csTileScore(t, n) {
    if (t.lookup) return t.lookup[Math.min(n, t.lookup.length - 1)] || 0;
    return n * (t.unit || 0);
  }
  function csCountsFor(d, ani) {
    const card = csVariant() === "standard" ? csCardOf(ani) : "VAR";
    if (!d.cnt) d.cnt = {};
    if (!d.cnt[ani]) d.cnt[ani] = { A: {}, B: {}, C: {}, D: {}, VAR: {} };
    if (!d.cnt[ani][card]) d.cnt[ani][card] = {};
    return d.cnt[ani][card];
  }
  function csAiOverride(d, aniIdx) {
    const v = d && d.ai ? d.ai[aniIdx] : null;
    return (v != null && v !== "" && isFinite(Number(v))) ? Math.round(Number(v)) : null;
  }
  function csAnimalScore(d, aniIdx) {
    const ani = CS_ANI[aniIdx].key;
    const def = csTileDefs(ani);
    const counts = csCountsFor(d, ani);
    let any = false, pts = 0;
    def.tiles.forEach((t) => {
      const n = Number(counts[t.id]) || 0;
      if (n > 0) any = true;
      pts += csTileScore(t, n);
    });
    if (def.bonus && def.bonus.test(counts)) pts += def.bonus.pts;
    if (any) return pts;
    const ov = csAiOverride(d, aniIdx);
    return ov != null ? ov : 0;
  }
  function csBreakdown(i, bonuses) {
    const d = csState.data[i];
    const corridorOn = csCorridorOn();
    let habPts = 0, habParts = [], bonPts = 0;
    CS_HAB.forEach((h, k) => {
      const sz = d.hab[k] || 0; const bo = corridorOn ? ((bonuses[i] && bonuses[i][k]) || 0) : 0;
      if (corridorOn) { habPts += sz; bonPts += bo; }
      if (sz > 0 || bo > 0) habParts.push(h.name + " " + sz + (bo ? "(+" + bo + ")" : ""));
    });
    const ani = CS_ANI.map((_, k) => csAnimalScore(d, k));
    let aniPts = 0;
    ani.forEach((v) => { aniPts += v; });
    const pine = d.pine || 0;
    return { corridorOn, habPts, bonPts, aniPts, pine, total: habPts + bonPts + aniPts + pine, habParts, ani };
  }
  function csTotals() {
    const b = csBonuses(); const out = [0, 0, 0, 0], bd = [];
    for (let i = 0; i < 4; i++) { bd.push(csBreakdown(i, b)); out[i] = bd[i].total; }
    return { totals: out, bonuses: b, bd: bd };
  }

  function csBuildPrompt() {
    const sel = csSelectedCards();
    const variant = csVariant();
    const lines = [];
    lines.push("너는 보드게임 '캐스캐디아(Cascadia)'의 최종 점수 계산을 돕는 도우미야. 사진은 한 플레이어의 생태계(개인 서식지 타일판)와 그 위의 동물 토큰·남은 솔방울이다. 사진에 동물 점수 카드는 없어도 되고, 카드가 안 보인다고 0점 처리하지 마라.");
    lines.push("반드시 아래 [0단계] → [1단계] → [2단계] → [3단계] → [4단계] 순서대로 처리하고, 각 단계의 결과를 JSON에 모두 적어라. 뒤 단계의 모든 계산은 앞 단계에서 적은 tiles 목록을 근거로만 해라.");
    lines.push("");
    lines.push("[0단계] 모든 서식지 타일 번호 매기기 → tiles 목록 (모든 계산의 유일한 근거)");
    lines.push("- 판 위의 서식지 타일(육각형)을 하나도 빠뜨리지 말고, 화면의 위 → 아래, 같은 줄에서는 왼 → 오른쪽 순서로 1번부터 번호를 매겨라.");
    lines.push("- tiles 배열의 각 항목: {\"id\":번호, \"row\":줄(맨 위 0부터), \"col\":그 줄의 왼쪽부터 순서(0부터), \"habitats\":[\"…\"], \"animal\":null 또는 \"bear\"|\"elk\"|\"salmon\"|\"hawk\"|\"fox\"}.");
    lines.push("- habitats는 그 타일에 그려진 지형 1~2종을 mountain(산악), forest(삼림), meadow(초원), wetland(습지), river(하천) 중에서 적는다. 두 지형이 섞인 타일은 둘 다 적는다.");
    lines.push("- animal은 그 타일 위에 놓인 동물 토큰 1마리(없으면 null). 동물 이름은 반드시 영어 키 bear(곰)·elk(엘크)·salmon(연어)·hawk(매)·fox(여우)로 적는다.");
    lines.push("- row·col은 사진에서 본 육각 타일판의 줄·칸을 그대로 옮긴 근사값이면 된다. 번호 순서(위→아래, 좌→우)만 지키면 된다.");
    lines.push("");
    lines.push("[1단계] 서식지 광역 지형 — tiles 목록으로만 계산");
    lines.push("- 5가지 지형: 산악(mountain·산), 삼림(forest·숲), 초원(meadow), 습지(wetland), 하천(river·강).");
    lines.push("- 각 지형의 '광역 지형(connected corridor)'은 tiles 목록에서 같은 지형이 있는 타일들이 변(edge)과 변으로 직접 맞닿아 이어진 하나의 단일 덩어리다.");
    lines.push("- 연결 판정: 두 타일이 육각형 이웃(변을 공유)이고, 그 맞닿은 변에서 양쪽 모두 같은 지형일 때만 연결이다. 두 지형이 섞인 타일은 해당 지형이 그려진 반쪽 변이 이웃 타일의 같은 지형 반쪽 변과 맞닿아야만 연결로 인정한다. 꼭짓점만 닿았거나, 맞닿은 변의 반대쪽에 다른 지형이 있으면 연결이 아니다.");
    lines.push("- tiles 목록의 이웃 관계를 따라 지형별로 연결 덩어리(component)를 모두 만들고, 각 덩어리의 타일 수를 groups에 큰 순서로 적어라. largest는 그중 가장 큰 단일 덩어리 하나의 타일 수다.");
    lines.push("- 판에 떨어져 있는 같은 지형 타일들을 절대 합산하지 마라. 판 전체의 해당 지형 타일 총합도 절대 쓰지 마라. largest는 보통 1~8칸 수준이다.");
    lines.push("- boardReading.corridors.<지형>에 {\"groups\":[덩어리 크기들], \"largest\":최대 단일 덩어리 크기, \"tiles\":[그 최대 덩어리의 타일 id들], \"evidence\":\"근거\"}를 적고, mountain~river 최종 점수 필드에는 largest를 그대로 넣어라.");
    lines.push("");
    lines.push("[2단계] 야생동물 점수 카드 규칙 — " + (variant === "standard" ? "표준(동물별 카드 선택)" : (variant === "family" ? "초심자 카드" : "중급자 카드")));
    lines.push(CS_ANIMAL_RULES.common);
    if (variant === "family") {
      lines.push("- 이번 게임은 '초심자' 카드 하나만 쓴다. 다섯 동물 모두 같은 규칙: 같은 동물이 변으로 맞닿아 이어진 무리마다(모양 무관, 서로 다른 무리는 맞닿을 수 없고 맞닿으면 한 무리) 크기별 점수 — 1마리 무리 2점, 2마리 무리 5점, 3마리 이상 무리 9점.");
    } else if (variant === "intermediate") {
      lines.push("- 이번 게임은 '중급자' 카드 하나만 쓴다. 다섯 동물 모두 같은 규칙: 같은 동물이 변으로 맞닿아 이어진 무리마다(모양 무관) 크기별 점수 — 2마리 무리 5점, 3마리 무리 8점, 4마리 이상 무리 12점. 1마리짜리는 0점.");
    } else {
      CS_ANI.forEach((a) => {
        const rule = CS_ANIMAL_RULES[a.key];
        lines.push("- " + rule.intro);
        lines.push("  → 이번에 적용할 카드 [" + a.name + " 카드 " + sel[a.key] + "] " + rule[sel[a.key]]);
      });
    }
    lines.push("");
    lines.push("[3단계] 동물 토큰 읽기와 점수 계산 — tiles 목록으로만");
    lines.push("- tiles 목록에서 animal이 null이 아닌 항목을 모아 동물별 토큰 위치(tile id)를 먼저 적어라: boardReading.animals.<동물> = {\"tiles\":[타일 id들], \"count\":마릿수, \"groups\":[무리 크기들], \"evidence\":\"근거\"}.");
    lines.push("- '변으로 맞닿음(인접)'은 tiles의 row·col을 육각 격자로 보고 두 타일이 변을 공유(육각 이웃)하는지로 판단한다. 꼭짓점만 닿은 것은 인접이 아니다. 가시선(직선)은 같은 줄이나 대각선 방향으로 타일 중심을 잇는 일직선이다.");
    lines.push("- 그 다음에 각 동물에 대해 [2단계]에서 고른 카드 규칙을 적용해 점수를 계산하고 bear~fox 필드에 정수를 넣어라. tiles 목록과 최종 점수가 서로 모순되면 안 된다.");
    lines.push("");
    lines.push("[4단계] 솔방울: 사용하지 않고 남은 솔방울 개수(사진에 보이는 것, 없으면 0)를 pinecones에 적어라.");
    lines.push("");
    lines.push("결과는 아래 구조의 JSON 하나로만 답해라(설명 문장 금지, 모든 점수는 정수):");
    lines.push('{"tiles":[{"id":1,"row":0,"col":0,"habitats":["forest","river"],"animal":"bear"}],"boardReading":{"corridors":{"mountain":{"groups":[0],"largest":0,"tiles":[],"evidence":"..."},"forest":{"groups":[0],"largest":0,"tiles":[],"evidence":"..."},"meadow":{"groups":[0],"largest":0,"tiles":[],"evidence":"..."},"wetland":{"groups":[0],"largest":0,"tiles":[],"evidence":"..."},"river":{"groups":[0],"largest":0,"tiles":[],"evidence":"..."}},"animals":{"bear":{"tiles":[],"count":0,"groups":[0],"evidence":"..."},"elk":{"tiles":[],"count":0,"groups":[0],"evidence":"..."},"salmon":{"tiles":[],"count":0,"groups":[0],"evidence":"..."},"hawk":{"tiles":[],"count":0,"groups":[0],"evidence":"..."},"fox":{"tiles":[],"count":0,"groups":[0],"evidence":"..."}},"pinecones":0},"mountain":0,"forest":0,"meadow":0,"wetland":0,"river":0,"bear":0,"elk":0,"salmon":0,"hawk":0,"fox":0,"pinecones":0,"note":"짧은 한국어 메모"}');
    lines.push("tiles에는 사진에 보이는 모든 서식지 타일을 위→아래, 좌→우 순서로 번호 매겨 빠짐없이 적어라. boardReading.corridors의 largest와 최종 점수 필드(mountain~river)는 같아야 하고, 동물 점수(bear~fox)는 [2단계]에서 선택된 카드 규칙으로 tiles의 토큰 배치를 세어 계산해라.");
    return lines.join("\n");
  }

  let csPhotoApi = null;

  function csHabTileHtml(k, h, d, bon, corridorOn) {
    const sz = d.hab[k] || 0;
    const bo = corridorOn ? (bon[k] || 0) : 0;
    return '<div class="tile hab">' +
      '<div class="lb"><span class="nm">' + h.icon + ' ' + h.name + '</span><span class="sp"></span>' +
        '<span class="pt">' + (corridorOn ? sz : 0) + '점</span>' +
        (corridorOn ? '<span class="bonchip' + (bo ? "" : " zero") + '">상위 +' + bo + '</span>' : '') +
      '</div>' +
      '<div class="ctl">' +
        '<button type="button" class="stp" data-cshab="' + k + ':-1" aria-label="' + h.name + ' 줄이기"' + (corridorOn ? "" : " disabled") + '>−</button>' +
        '<span class="val">' + (corridorOn ? sz : 0) + '</span>' +
        '<button type="button" class="stp" data-cshab="' + k + ':1" aria-label="' + h.name + ' 늘리기"' + (corridorOn ? "" : " disabled") + '>+</button>' +
      '</div></div>';
  }

  function csRender() {
    scPaintCount("cs", csState);
    const info = csTotals();
    scRenderStrip("cs", csState, info.totals, (i) => { csState.active = i; csSave(); csRender(); });
    const i = csState.active; const d = csState.data[i]; const bd = info.bd[i];
    const bon = info.bonuses[i] || [0, 0, 0, 0, 0];
    const corridorOn = csCorridorOn();
    const variant = csVariant();
    const sel = csSelectedCards();
    const who = $("#csWho"); if (who) who.textContent = csName(i);
    if (!CS_ANI.some((a) => a.key === csSel)) csSel = "bear";
    let h = "";

    /* ① 야생동물 점수 카드 — A·B·C·D 선택 (표준/가족/중급) */
    h += '<div class="sc-sec"><div class="sc-sech">🃏 야생동물 점수 카드<small>동물 탭을 누르면 그 기준이 아래에 크게 펼쳐져요</small>' +
      '<span class="cs-variant" role="group" aria-label="점수 카드 변형">' +
      CS_VARIANTS.map((v) => '<button type="button" data-csvar="' + v.key + '" class="' + (variant === v.key ? "on" : "") + '" title="' + esc(v.tip) + '">' + esc(v.name) + '</button>').join("") +
      '</span></div><div class="cchips">';
    CS_ANI.forEach((a) => {
      const card = sel[a.key];
      h += '<div class="cchip2" data-cardbox="' + a.key + '"><span class="anm">' + a.icon + ' ' + a.name + '</span>' +
        '<div class="cseg" role="group" aria-label="' + a.name + ' 점수 카드">' +
        CS_CARD_KEYS.map((k) => '<button type="button" data-cscard="' + a.key + ':' + k + '" class="' + (variant === "standard" && card === k ? "on" : "") + '" aria-pressed="' + (variant === "standard" && card === k ? "true" : "false") + '"' + (variant !== "standard" ? " disabled" : "") + '>' + k + '</button>').join("") +
        '</div></div>';
    });
    h += '</div></div>';

    /* ② 동물 탭 줄 — 곰·매·여우·엘크·연어 (각 소계 배지) */
    h += '<div class="atabs" role="tablist" aria-label="동물 선택">';
    CS_ANI.forEach((a, k) => {
      const on = csSel === a.key;
      h += '<button type="button" class="atab' + (on ? " on" : "") + '" role="tab" aria-selected="' + on + '" data-cstab="' + a.key + '">' +
        '<span class="ico">' + a.icon + '</span><span class="nm">' + a.name + '</span>' +
        (variant === "standard" ? '<i class="cc">' + sel[a.key] + '</i>' : '') +
        '<span class="sc">' + bd.ani[k] + '<small>점</small></span></button>';
    });
    h += '</div>';

    /* ③ 선택한 동물 — 기준 전체 문장 + 큰 +/− 카운터 */
    const selIdx = Math.max(0, CS_ANI.findIndex((a) => a.key === csSel));
    const selA = CS_ANI[selIdx]; const selKey = selA.key;
    const def = csTileDefs(selKey);
    const counts = csCountsFor(d, selKey);
    const hasCounts = def.tiles.some((t) => (Number(counts[t.id]) || 0) > 0);
    const aiVal = (!hasCounts && csAiOverride(d, selIdx) != null) ? csAiOverride(d, selIdx) : null;
    const tileCount = def.tiles.length + (def.bonus ? 1 : 0);
    const tileCols = tileCount <= 2 ? 2 : Math.min(4, tileCount);
    h += '<div class="sc-sec selsec"><div class="selhead"><span class="sn">' + selA.icon + ' ' + selA.name + ' ' +
      (variant === "standard" ? '<i class="cchip">' + sel[selKey] + '</i>' : '') + ' 기준</span>' +
      (variant === "standard" ? '<span class="stag">점수 카드 ' + sel[selKey] + '</span>' : '<span class="stag">변형 카드</span>') +
      (aiVal != null ? '<span class="aitag">🤖 AI 판독</span>' : '') +
      '<span class="sp">' + bd.ani[selIdx] + '<small>점</small></span></div>' +
      csRuleHtml(selKey, variant, variant === "standard" ? sel[selKey] : "", def) +
      '<div class="selgrid" style="grid-template-columns:repeat(' + tileCols + ',minmax(0,1fr))">';
    def.tiles.forEach((t) => {
      const n = Number(counts[t.id]) || 0;
      h += '<div class="bigtile"><div class="lb"><span>' + t.lb + '</span><span class="pt">= ' + csTileScore(t, n) + '점</span></div>' +
        '<div class="ctl">' +
          '<button type="button" class="bstp" data-csdec="' + selKey + ':' + t.id + '" aria-label="' + t.lb + ' 줄이기">−</button>' +
          '<span class="bval">' + n + '</span>' +
          '<button type="button" class="bstp" data-csinc="' + selKey + ':' + t.id + '" aria-label="' + t.lb + ' 늘리기">+</button>' +
        '</div></div>';
    });
    if (def.bonus) {
      const ok = def.bonus.test(counts);
      h += '<div class="bigtile bonus' + (ok ? " on" : "") + '"><div class="lb"><span>' + def.bonus.lb + '</span><span class="pt">' + def.bonus.pt + '</span></div>' +
        '<div class="bonchk">' + (ok ? "✓ 받음 +" + def.bonus.pts : "아직 없음") + '</div></div>';
    }
    h += '</div></div>';

    /* ④ 서식지 광역 지형 */
    h += '<div class="sc-sec' + (corridorOn ? "" : " off") + '"><div class="sc-sech">🌿 서식지 광역 지형' +
      '<small>' + (corridorOn ? "최대 연결 타일 수 = 점수 · 상위권 보너스 자동" : "꺼짐 · 서식지 점수 0점 처리") + '</small>' +
      '<label class="cs-toggle push" title="광역 지형·상위권 보너스 ON/OFF"><span>광역 보너스</span>' +
        '<input type="checkbox" id="csCorridor"' + (corridorOn ? " checked" : "") + '><span class="knob"></span>' +
        '<span class="onoff">' + (corridorOn ? "ON" : "OFF") + '</span></label></div><div class="habgrid">';
    CS_HAB.forEach((hb, k) => { h += csHabTileHtml(k, hb, d, bon, corridorOn); });
    h += '</div></div>';

    /* ⑤ 남은 솔방울 */
    h += '<div class="sc-sec pinesec"><div class="pinerow">' +
      '<span class="pnm">🌰 남은 솔방울<small>1개당 1점</small></span>' +
      '<button type="button" class="stp" data-cspine="-1" aria-label="남은 솔방울 줄이기">−</button>' +
      '<span class="val">' + bd.pine + '</span>' +
      '<button type="button" class="stp" data-cspine="1" aria-label="남은 솔방울 늘리기">+</button>' +
      '<span class="pres">' + bd.pine + '점</span>' +
    '</div></div>';

    /* ⑥ 합계 바 (고정) */
    h += '<div class="totalbar"><span class="tlab">합계</span>' +
      '<span class="tbreak">' + (corridorOn
        ? ('서식지 <b>' + (bd.habPts + bd.bonPts) + '</b> (기본 ' + bd.habPts + ' + 상위 ' + bd.bonPts + ') + ')
        : '서식지 <b>0</b> (꺼짐) + ') +
      '동물 <b>' + bd.aniPts + '</b> + 솔방울 <b>' + bd.pine + '</b></span>' +
      '<span class="tval">' + bd.total + '<small>점</small></span></div>';

    $("#csScore").innerHTML = h;
  }

  function csWireScore() {
    const root = $("#csScore"); if (!root || root.dataset.wired === "1") return;
    root.dataset.wired = "1";
    root.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-cstab]");
      if (tab) { csSel = tab.dataset.cstab; csRender(); return; }
      const vr = e.target.closest("[data-csvar]");
      if (vr) { csState.variant = vr.dataset.csvar; csSave(); csRender(); return; }
      const cd = e.target.closest("[data-cscard]");
      if (cd) {
        if (csVariant() !== "standard") return;
        const parts = cd.dataset.cscard.split(":");
        csState.cards[parts[0]] = parts[1]; csSave(); csRender(); return;
      }
      const inc = e.target.closest("[data-csinc],[data-csdec]");
      if (inc) {
        const isInc = !!inc.dataset.csinc;
        const parts = (isInc ? inc.dataset.csinc : inc.dataset.csdec).split(":");
        const ani = parts[0], tid = parts[1];
        const d = csState.data[csState.active];
        const box = csCountsFor(d, ani);
        box[tid] = clamp((Number(box[tid]) || 0) + (isInc ? 1 : -1), 0, 99);
        // 카운터를 직접 누르면 그 동물의 AI 판독 점수는 지우고 카운터 계산으로 바꾼다
        const ai = CS_ANI.findIndex((a) => a.key === ani);
        if (ai >= 0 && d.ai) d.ai[ai] = null;
        csSave(); csRender(); return;
      }
      const hb = e.target.closest("[data-cshab]");
      if (hb) {
        if (!csCorridorOn()) return;
        const parts = hb.dataset.cshab.split(":").map(Number);
        const d = csState.data[csState.active];
        d.hab[parts[0]] = clamp((d.hab[parts[0]] || 0) + parts[1], 0, 20);
        csSave(); csRender(); return;
      }
      const pn = e.target.closest("[data-cspine]");
      if (pn) {
        const d = csState.data[csState.active];
        d.pine = clamp((d.pine || 0) + Number(pn.dataset.cspine), 0, 30);
        csSave(); csRender();
      }
    });
    root.addEventListener("change", (e) => {
      if (e.target && e.target.id === "csCorridor") {
        csState.corridor = !!e.target.checked; csSave(); csRender();
        toast(csState.corridor ? "서식지 광역 지형 점수를 켰어요" : "서식지 광역 지형 점수를 껐어요 (0점 처리)");
      }
    });
  }

  window.GAMES_IMPL.cascadia = function (bar, body) {
    csState = csLoad();
    body.innerHTML =
      '<div class="sc-app">' +
        scStripHtml("cs") +
        '<div class="sc-main">' +
          '<div class="sc-panel"><div class="phead"><h2>' + calcIconSvg() + '점수 입력 <span class="who" id="csWho"></span></h2>' +
            '<span style="margin-left:auto;display:flex;gap:6px;"><button class="gmini" id="csNew" type="button">🔄 새 게임</button><button class="gmini rank" id="csRank" type="button">🏆 순위</button></span></div>' +
            '<div class="sc-body" id="csScore"></div></div>' +
          photoPanelHtml("cs") +
        '</div>' +
      '</div>';
    scWireCount(bar, "cs", () => csState, () => { csSave(); csRender(); });
    csWireScore();
    csRender();
    csPhotoApi = wirePhotoPanel("cs", () => csState, {
      prompt: () => csBuildPrompt(),
      apply(json) {
        const d = csState.data[csState.active];
        const br = (json && json.boardReading) || {};
        const cor = br.corridors || {};
        const g = (k) => clamp(Math.round(num(json[k], 0)), 0, 200);
        CS_HAB.forEach((h, i) => {
          // 판독 근거(boardReading.corridors.<지형>.largest)를 먼저 신뢰하고, 없을 때만 최종 점수 필드를 쓴다.
          const read = cor[h.key] && cor[h.key].largest;
          const v = (read != null && isFinite(Number(read))) ? read : json[h.key];
          d.hab[i] = clamp(Math.round(num(v, d.hab[i])), 0, 20);
        });
        // AI가 읽은 동물 점수는 'AI 판독 점수'로 표시 — 카운터를 누르면 그 동물은 카운터 계산으로 바뀐다
        CS_ANI.forEach((a, i) => {
          d.ai[i] = g(a.key);
          CS_CARD_KEYS.forEach((k) => { d.cnt[a.key][k] = {}; });
          d.cnt[a.key].VAR = {};
        });
        d.pine = clamp(Math.round(num(json.pinecones, d.pine)), 0, 30);
        csSave(); csRender();
        const cardTxt = csVariant() === "standard" ? CS_ANI.map((a) => a.name + " " + csSelectedCards()[a.key]).join("·") : (csVariant() === "family" ? "초심자" : "중급자");
        const tileN = Array.isArray(json.tiles) ? "타일 " + json.tiles.length + "개 판독 · " : "";
        return { note: tileN + (json.note ? String(json.note) + " · " : "") + "적용 카드 " + cardTxt };
      }
    });
    $("#csNew").addEventListener("click", () => {
      const names = csState.players.slice();
      const variant = csState.variant, cards = csState.cards, corridor = csState.corridor;
      csState = csBlank(csState.count); csState.players = names; csState.variant = variant; csState.cards = cards; csState.corridor = corridor;
      csSave(); csRender();
      if (csPhotoApi) csPhotoApi.resetPhoto();
      toast("새 게임을 시작했어요. 점수를 모두 지웠어요.");
    });
    $("#csRank").addEventListener("click", () => {
      const info = csTotals(); const rows = [];
      for (let i = 0; i < csState.count; i++) {
        const b = info.bd[i];
        rows.push({ name: csName(i), color: pcolor(i), total: b.total,
          detail: (b.corridorOn ? ("서식지 " + (b.habPts + b.bonPts) + (b.bonPts ? " (상위 +" + b.bonPts + ")" : "")) : "서식지 0 (꺼짐)") + " · 동물 " + b.aniPts + " + 솔방울 " + b.pine });
      }
      openRank("캐스캐디아", rows, "점");
    });
  };

  /* ---------- 티켓 투 라이드 유럽 (v7 · 2열 분할) ---------- */
  const TTR_LENS = [{ n: 1, pts: 1 }, { n: 2, pts: 2 }, { n: 3, pts: 4 }, { n: 4, pts: 7 }, { n: 6, pts: 15 }, { n: 8, pts: 21 }];
  const TTR_ID = "woori-bg-ttr.v1";
  let ttrState = null;

  function ttrSum(arr) { return (arr || []).reduce((a, b) => a + (Number(b) || 0), 0); }
  function ttrSyncTickets(d) { d.ticketsDone = ttrSum(d.doneList); d.ticketsFail = ttrSum(d.failList); }

  function ttrBlank(count) {
    const st = scBlank(count || 3);
    st.data = [0, 1, 2, 3].map(() => ({ routes: [0, 0, 0, 0, 0, 0], ticketsDone: 0, ticketsFail: 0, doneList: [], failList: [], stations: 0, express: false }));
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
        st.data = d.data.map((x) => {
          const routes = TTR_LENS.map((_, i) => clamp(parseInt(x && x.routes && x.routes[i], 10) || 0, 0, 20));
          // 개별 티켓 목록(doneList·failList)을 저장한다. 이전 저장값의 합계 숫자는 목록 1개로 옮겨 보존한다.
          const toList = (arr, fallback) => {
            if (Array.isArray(arr)) return arr.map((v) => Math.max(0, Math.round(Number(v) || 0))).filter((v) => v > 0).slice(0, 30);
            const f = Math.max(0, Math.round(Number(fallback) || 0));
            return f > 0 ? [f] : [];
          };
          const doneList = toList(x && x.doneList, x && x.ticketsDone);
          const failList = toList(x && x.failList, x && x.ticketsFail);
          return {
            routes: routes, doneList: doneList, failList: failList,
            ticketsDone: ttrSum(doneList), ticketsFail: ttrSum(failList),
            stations: clamp(parseInt(x && x.stations, 10) || 0, 0, 3),
            express: !!(x && x.express)
          };
        });
      }
    }
    return st;
  }
  function ttrSave() {
    const data = ttrState.data.map((d) => ({ routes: d.routes, doneList: d.doneList, failList: d.failList, ticketsDone: d.ticketsDone, ticketsFail: d.ticketsFail, stations: d.stations, express: d.express }));
    LS.set(TTR_ID, { count: ttrState.count, active: ttrState.active, players: ttrState.players, data: data });
  }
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
    "너는 보드게임 '티켓 투 라이드 유럽(Ticket to Ride Europe)'의 최종 점수 계산을 돕는 도우미야. 사진은 한 플레이어의 게임판(내 색 기차가 놓인 노선과 기차역)과 목적지 티켓 카드다.\n" +
    "티켓 투 라이드 유럽의 노선 점수는 1칸=1점, 2칸=2점, 3칸=4점, 4칸=7점, 6칸=15점, 8칸=21점이고(5칸·7칸 노선은 없다), 완료한 목적지 티켓은 +점수, 실패한 목적지 티켓은 -점수, 사용하지 않은 기차역은 개당 +4점, 가장 긴 노선의 유럽 특급 보너스는 +10점이다.\n" +
    "반드시 아래 [1단계] → [2단계] → [3단계] → [4단계] 순서대로 읽고, 각 단계의 결과를 JSON에 모두 적어라.\n" +
    "[1단계] 기차 노선 읽기 — 내 색 기차가 놓인 노선을 하나씩 찾아 색깔과 칸 수를 읽어 routes 배열에 {\"color\":\"색 이름\", \"length\":칸 수}로 적어라(회색 노선·터널·페리 포함, 칸 수는 노선 칸 수 그대로). 칸 수는 1·2·3·4·6·8 중 하나다. 그 다음 칸 수별 노선 개수를 세어 len1·len2·len3·len4·len6·len8에 적어라.\n" +
    "[2단계] 기차역 읽기 — 내가 놓은 기차역 수를 세고, 건설하지 않고 남은 기차역 수(0~3)를 stationsUnused에 적어라.\n" +
    "[3단계] 가장 긴 경로 — 내 노선이 끊기지 않고 이어진 가장 긴 연속 경로의 칸 수를 longestRoute에 적고, 유럽 특급 보너스(+10점)를 받을 수 있으면 europeanExpress를 true로 적어라.\n" +
    "[4단계] 목적지 티켓 카드 읽기 — 사진에 보이는 목적지 티켓 카드를 한 장씩 모두 읽어, 카드에 적힌 점수를 완료한 카드는 ticketsCompleted 배열에, 완료하지 못한 카드는 ticketsFailed 배열에 각각 숫자 하나로 적어라(예: ticketsCompleted [12, 8, 15], ticketsFailed [7]). 카드가 여러 장이면 한 장도 빠뜨리지 마라. ticketsDone은 ticketsCompleted의 합, ticketsFail은 ticketsFailed의 합(양수)으로 적어라. 완료/미완료 구분이 사진만으로 확실하지 않으면 게임판에서 두 도시가 내 노선으로 이어져 있는지로 판단해라.\n" +
    "결과는 아래 구조의 JSON 하나로만 답해라(설명 문장 금지): " +
    '{"routes":[{"color":"red","length":3}],"len1":0,"len2":0,"len3":0,"len4":0,"len6":0,"len8":0,"longestRoute":0,"ticketsCompleted":[12,8,15],"ticketsFailed":[7],"ticketsDone":35,"ticketsFail":7,"stationsUnused":0,"europeanExpress":false,"note":"짧은 한국어 메모"}';

  let ttrPhotoApi = null;

  function ttrBreakHtml(d, bd) {
    const tk = (d.ticketsDone || 0) - (d.ticketsFail || 0);
    return '노선 <b>' + bd.routePts + '</b> + 티켓 <b>' + tk + '</b> (' + (d.ticketsDone || 0) + '−' + (d.ticketsFail || 0) + ') + 기차역 <b>' + bd.stPts + '</b> + 특급 <b>' + bd.exPts + '</b>';
  }
  function ttrChipsHtml(list, kind) {
    if (!list || !list.length) {
      return '<span class="empty">' + (kind === "done" ? "완료한 티켓 점수를 하나씩 추가하세요" : "미완료 티켓이 없으면 비워 두세요") + '</span>';
    }
    let h = "";
    list.forEach((v, idx) => {
      h += '<span class="chip" data-ttrchip="' + kind + ':' + idx + '">' + v + '점<button type="button" data-ttrdel="' + kind + ':' + idx + '" aria-label="' + v + '점 티켓 빼기">✕</button></span>';
    });
    return h;
  }
  /* 입력 중에는 패널 전체를 다시 그리지 않고 바뀐 숫자만 부분 갱신 → <input> 포커스 유지 */
  function ttrUpdateLive() {
    const i = ttrState.active, d = ttrState.data[i];
    ttrSyncTickets(d);
    const bd = ttrBreakdown(i);
    TTR_LENS.forEach((l, k) => {
      const v = document.querySelector('#ttScore [data-ttrval="' + k + '"]');
      if (v) v.textContent = String(d.routes[k] || 0);
      const el = document.querySelector('#ttScore [data-ttrlv="' + k + '"]');
      if (el) el.textContent = ((d.routes[k] || 0) * l.pts) + '점';
    });
    const rs = document.querySelector('#ttScore [data-ttrroutesum]'); if (rs) rs.textContent = String(bd.routePts);
    const sv = document.querySelector('#ttScore [data-ttrstval]'); if (sv) sv.textContent = String(d.stations || 0);
    const stp = document.querySelector('#ttScore [data-ttrstpts]'); if (stp) stp.textContent = '+' + bd.stPts + '점';
    const exb = document.querySelector('#ttScore [data-ttrexpress]');
    if (exb) { exb.classList.toggle("on", !!d.express); exb.setAttribute("aria-pressed", d.express ? "true" : "false"); exb.textContent = d.express ? "✓ 받아요" : "안 받아요"; }
    const exp = document.querySelector('#ttScore [data-ttrexpts]'); if (exp) exp.textContent = '+' + bd.exPts + '점';
    const dsum = document.querySelector('#ttScore [data-ttrtixsum="done"]'); if (dsum) dsum.textContent = '+' + (d.ticketsDone || 0) + '점';
    const fsum = document.querySelector('#ttScore [data-ttrtixsum="fail"]'); if (fsum) fsum.textContent = '−' + (d.ticketsFail || 0) + '점';
    const dc = document.querySelector('#ttScore [data-ttrchips="done"]'); if (dc) dc.innerHTML = ttrChipsHtml(d.doneList, "done");
    const fc = document.querySelector('#ttScore [data-ttrchips="fail"]'); if (fc) fc.innerHTML = ttrChipsHtml(d.failList, "fail");
    const sl = document.querySelector('#ttScore [data-ttrsum]'); if (sl) sl.innerHTML = ttrBreakHtml(d, bd);
    const tv = document.querySelector('#ttScore [data-ttrtotal]'); if (tv) tv.innerHTML = bd.total + '<small>점</small>';
    scUpdateTotals("tt", ttrTotals().totals);
  }
  function ttrAddTicket(kind) {
    const d = ttrState.data[ttrState.active];
    const inp = document.getElementById(kind === "done" ? "ttDoneAdd" : "ttFailAdd");
    if (!inp) return;
    const v = clamp(Math.round(parseInt(inp.value, 10) || 0), 0, 999);
    if (!v) { inp.focus(); return; }
    (kind === "done" ? d.doneList : d.failList).push(v);
    inp.value = "";
    ttrUpdateLive(); ttrSave();
    inp.focus();
  }

  function ttrRender() {
    scPaintCount("tt", ttrState);
    const info = ttrTotals();
    scRenderStrip("tt", ttrState, info.totals, (i) => { ttrState.active = i; ttrSave(); ttrRender(); });
    const i = ttrState.active; const d = ttrState.data[i]; const bd = info.bd[i];
    let h = "";

    /* ① 놓은 노선 점수 — 3×2 큰 +/− 타일 (48px) */
    h += '<div class="sc-sec"><div class="sc-sech">🚂 놓은 노선 점수' +
      '<small>1칸 1 · 2칸 2 · 3칸 4 · 4칸 7 · 6칸 15 · 8칸 21점 (5·7칸 노선은 없어요)</small>' +
      '<span class="routesum">노선 합계 <b data-ttrroutesum>' + bd.routePts + '</b>점</span></div><div class="routegrid">';
    TTR_LENS.forEach((l, k) => {
      const c = d.routes[k] || 0;
      h += '<div class="tile rtile">' +
        '<div class="lb"><span class="nm">' + l.n + '칸 노선</span><span class="sp"></span><span class="pt">칸당 ' + l.pts + '점</span></div>' +
        '<div class="ctl">' +
          '<button type="button" class="stp" data-ttrroute="' + k + ':-1" aria-label="' + l.n + '칸 노선 줄이기">−</button>' +
          '<span class="val" data-ttrval="' + k + '">' + c + '</span>' +
          '<button type="button" class="stp" data-ttrroute="' + k + ':1" aria-label="' + l.n + '칸 노선 늘리기">+</button>' +
          '<span class="res" data-ttrlv="' + k + '">' + (c * l.pts) + '점</span>' +
        '</div></div>';
    });
    h += '</div></div>';

    /* ② 목적지 티켓 — 완료·미완료 두 칸 + 칩 자동 합산 */
    h += '<div class="sc-sec"><div class="sc-sech">🎫 목적지 티켓' +
      '<small>점수를 하나씩 입력해 추가하면 자동으로 합산돼요 · 칩의 ✕로 뺄 수 있어요</small></div>' +
      '<div class="tixgrid">' +
        '<div class="tixcol done"><div class="tixhead"><span>✅ 완료 티켓</span><span class="tixsum" data-ttrtixsum="done">+' + (d.ticketsDone || 0) + '점</span></div>' +
          '<div class="tixrow"><input class="tixinp" id="ttDoneAdd" type="number" inputmode="numeric" min="0" max="999" step="1" placeholder="티켓 점수" aria-label="완료한 목적지 티켓 점수">' +
          '<button type="button" class="addbtn" data-ttradd="done">추가</button></div>' +
          '<div class="chips" data-ttrchips="done">' + ttrChipsHtml(d.doneList, "done") + '</div></div>' +
        '<div class="tixcol fail"><div class="tixhead"><span>❌ 미완료 티켓</span><span class="tixsum" data-ttrtixsum="fail">−' + (d.ticketsFail || 0) + '점</span></div>' +
          '<div class="tixrow"><input class="tixinp" id="ttFailAdd" type="number" inputmode="numeric" min="0" max="999" step="1" placeholder="티켓 점수" aria-label="미완료 목적지 티켓 점수">' +
          '<button type="button" class="addbtn" data-ttradd="fail">추가</button></div>' +
          '<div class="chips" data-ttrchips="fail">' + ttrChipsHtml(d.failList, "fail") + '</div></div>' +
      '</div></div>';

    /* ③ 기차역 · 최장 노선(유럽 특급) */
    h += '<div class="sc-sec"><div class="sc-sech">🚉 기차역 · 최장 노선' +
      '<small>사용하지 않은 기차역 개당 +4점 · 가장 긴 노선 유럽 특급 +10점</small></div>' +
      '<div class="twogrid wgrid">' +
        '<div class="tile"><div class="lb"><span>🚉 사용하지 않은 기차역</span><span class="sp"></span><span class="pt">개당 +4점</span></div>' +
          '<div class="ctl">' +
            '<button type="button" class="stp" data-ttrstation="-1" aria-label="미사용 기차역 줄이기">−</button>' +
            '<span class="val" data-ttrstval>' + (d.stations || 0) + '</span>' +
            '<button type="button" class="stp" data-ttrstation="1" aria-label="미사용 기차역 늘리기">+</button>' +
            '<span class="res" data-ttrstpts>+' + bd.stPts + '점</span>' +
          '</div></div>' +
        '<div class="tile"><div class="lb"><span>🏆 가장 긴 노선 · 유럽 특급</span><span class="sp"></span><span class="pt">+10점</span></div>' +
          '<div class="ctl">' +
            '<button type="button" class="exbtn' + (d.express ? " on" : "") + '" data-ttrexpress="1" aria-pressed="' + (d.express ? "true" : "false") + '">' + (d.express ? "✓ 받아요" : "안 받아요") + '</button>' +
            '<span class="res" data-ttrexpts>+' + bd.exPts + '점</span>' +
          '</div></div>' +
      '</div></div>';

    /* ④ 합계 점수 바 (고정) */
    h += '<div class="totalbar"><span class="tlab">합계</span>' +
      '<span class="tbreak" data-ttrsum>' + ttrBreakHtml(d, bd) + '</span>' +
      '<span class="tval" data-ttrtotal>' + bd.total + '<small>점</small></span></div>';

    $("#ttScore").innerHTML = h;
  }

  function ttrWireScore() {
    const root = $("#ttScore"); if (!root || root.dataset.wired === "1") return;
    root.dataset.wired = "1";
    root.addEventListener("click", (e) => {
      const rt = e.target.closest("[data-ttrroute]");
      if (rt) {
        const parts = rt.dataset.ttrroute.split(":").map(Number);
        const d = ttrState.data[ttrState.active];
        d.routes[parts[0]] = clamp((d.routes[parts[0]] || 0) + parts[1], 0, 20);
        ttrSave(); ttrUpdateLive(); return;
      }
      const st = e.target.closest("[data-ttrstation]");
      if (st) {
        const d = ttrState.data[ttrState.active];
        d.stations = clamp((d.stations || 0) + Number(st.dataset.ttrstation), 0, 3);
        ttrSave(); ttrUpdateLive(); return;
      }
      const ex = e.target.closest("[data-ttrexpress]");
      if (ex) {
        const d = ttrState.data[ttrState.active];
        d.express = !d.express;
        ttrSave(); ttrUpdateLive(); return;
      }
      const add = e.target.closest("[data-ttradd]");
      if (add) { ttrAddTicket(add.dataset.ttradd); return; }
      const del = e.target.closest("[data-ttrdel]");
      if (del) {
        const parts = String(del.dataset.ttrdel).split(":");
        const kind = parts[0], idx = Number(parts[1]);
        const d = ttrState.data[ttrState.active];
        const list = kind === "done" ? d.doneList : d.failList;
        if (idx >= 0 && idx < list.length) { list.splice(idx, 1); ttrUpdateLive(); ttrSave(); }
      }
    });
    root.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      if (e.target && e.target.id === "ttDoneAdd") { e.preventDefault(); ttrAddTicket("done"); }
      if (e.target && e.target.id === "ttFailAdd") { e.preventDefault(); ttrAddTicket("fail"); }
    });
  }

  window.GAMES_IMPL.ttr = function (bar, body) {
    ttrState = ttrLoad();
    body.innerHTML =
      '<div class="sc-app">' +
        scStripHtml("tt") +
        '<div class="sc-main">' +
          '<div class="sc-panel"><div class="phead"><h2>' + calcIconSvg() + '점수 입력</h2>' +
            '<span style="margin-left:auto;display:flex;gap:6px;"><button class="gmini" id="ttNew" type="button">🔄 새 게임</button><button class="gmini rank" id="ttRank" type="button">🏆 순위</button></span></div>' +
            '<div class="sc-body" id="ttScore"></div></div>' +
          photoPanelHtml("tt") +
        '</div>' +
      '</div>';
    scWireCount(bar, "tt", () => ttrState, () => { ttrSave(); ttrRender(); });
    ttrWireScore();
    ttrRender();
    ttrPhotoApi = wirePhotoPanel("tt", () => ttrState, {
      prompt: TTR_PROMPT,
      apply(json) {
        const d = ttrState.data[ttrState.active];
        const keys = ["len1", "len2", "len3", "len4", "len6", "len8"];
        TTR_LENS.forEach((l, i) => { d.routes[i] = clamp(Math.round(num(json[keys[i]], d.routes[i])), 0, 20); });
        const cleanList = (arr) => (Array.isArray(arr) ? arr : []).map((v) => Math.max(0, Math.round(num(v, 0)))).filter((v) => v > 0).slice(0, 30);
        let doneList = cleanList(json.ticketsCompleted);
        let failList = cleanList(json.ticketsFailed);
        if (!doneList.length && num(json.ticketsDone, 0) > 0) doneList = [Math.max(0, Math.round(num(json.ticketsDone, 0)))];
        if (!failList.length && num(json.ticketsFail, 0) > 0) failList = [Math.max(0, Math.round(num(json.ticketsFail, 0)))];
        d.doneList = doneList; d.failList = failList;
        ttrSyncTickets(d);
        d.stations = clamp(Math.round(num(json.stationsUnused, d.stations)), 0, 3);
        d.express = (typeof json.europeanExpress === "boolean") ? json.europeanExpress : !!json.europeanExpress;
        ttrSave(); ttrRender();
        const cardNote = "완료 티켓 " + (doneList.length ? doneList.join("·") + "=" + d.ticketsDone : "없음") + ", 미완료 " + (failList.length ? failList.join("·") + "=−" + d.ticketsFail : "없음");
        return { note: (json.note ? String(json.note) + " · " : "") + cardNote };
      }
    });
    $("#ttNew").addEventListener("click", () => {
      const names = ttrState.players.slice();
      ttrState = ttrBlank(ttrState.count); ttrState.players = names;
      ttrSave(); ttrRender();
      if (ttrPhotoApi) ttrPhotoApi.resetPhoto();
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
     4) 마블 서킷 — 64단계 힌트 (v5: 💡 힌트 확인 팝업 → 정답 조각 1조각씩 순서대로 공개 · 힌트 초기화)
     ========================================================= */
  const MC_COLORS = {
    o: { name: "오른쪽 출구", short: "→", fill: "#e8703a", text: "오른쪽 출구 조각" },
    y: { name: "왼쪽 출구", short: "←", fill: "#e8bd2a", text: "왼쪽 출구 조각" },
    m: { name: "교차", short: "✕", fill: "#c2407f", text: "교차 조각" },
    t: { name: "분할", short: "Y", fill: "#2fa8a0", text: "분할 조각" }
  };
  // stage = 지금까지 공개한 정답 조각 수 (0 = 모두 가려진 상태)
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
  // 공개 수 = stage (0 ~ 미스터리 칸 수). miss는 위→아래, 왼→오른쪽 순서라 그 순서대로 1조각씩 공개된다.
  function mcRevealCount(level, stage) {
    const miss = mcMissing(level);
    return clamp(Math.floor(Number(stage) || 0), 0, miss.length);
  }

  function mcSvg(level, revealN) {
    const lv = window.MARBLE_DATA[String(level)];
    const miss = mcMissing(level);
    const revealed = {};
    miss.slice(0, revealN).forEach((idx) => { revealed[idx] = true; });
    const xc = 320, y0 = 104, dy = 62, dx = 140, hw = 60, hh = 44;
    let s = '<svg class="mc-svg" viewBox="0 0 640 440" role="img" aria-label="마블 서킷 ' + level + '단계 보드">';
    // 구슬 8개 (위쪽 통로) — 맨 위 마름모(꼭대기 y=60)와 겹치지 않게 위로 띄움 (구슬 아랫면 y=51)
    for (let k = 0; k < 8; k++) {
      const mx = 130 + k * 54.3;
      s += '<circle cx="' + mx.toFixed(1) + '" cy="40" r="11" fill="#f3f6fb" stroke="#8aa0bd" stroke-width="2.5"/>';
    }
    s += '<text x="320" y="15" text-anchor="middle" font-size="12" font-weight="800" fill="#7b8ba3">구슬 8개가 위 통로에서 내려와요</text>';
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
      s += '<g data-mccell="' + cell.i + '" data-mcstate="' + state + '">';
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
    const binY = y0 + 4 * dy + 12;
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
    const n = mcRevealCount(level, stage);
    if (n <= 0) return { msg: "💡 <b>힌트</b> 버튼을 누르면 ‘충분히 고민해 보았나요?’ 확인 뒤 정답 조각을 1조각씩 순서대로 공개해요. 회색 '?' 칸이 내가 놓아야 할 미스터리 조각 자리예요.", cls: "idle" };
    const desc = miss.slice(0, n).map((i) => "‘" + MC_COLORS[lv.sol[i]].text + "’").join(", ");
    if (n < miss.length) {
      return { msg: "💡 <b>힌트 " + n + " / " + miss.length + "조각</b> · 노란 테두리로 빛나는 " + n + "칸에 " + desc + "을 놓아 보세요. 남은 " + (miss.length - n) + "칸은 더 고민한 뒤 💡 힌트를 눌러요.", cls: "" };
    }
    return { msg: "✅ <b>정답 조각 모두 공개</b> (" + n + " / " + miss.length + "조각) · " + desc + " 까지 모든 미스터리 조각을 공개했어요. 구슬 8개가 목표 개수대로 떨어지는지 확인해 보세요!", cls: "ok" };
  }

  function mcRender() {
    const level = mcState.level;
    const miss = mcMissing(level);
    const rev = mcRevealCount(level, mcState.stage);
    $("#mcBoard").innerHTML = mcSvg(level, rev);
    const msg = mcHintMessage(level, mcState.stage);
    const hm = $("#mcMsg");
    if (hm) { hm.className = "hint-msg" + (msg.cls ? " " + msg.cls : ""); hm.innerHTML = msg.msg; }
    const info = $("#mcInfo");
    if (info) info.textContent = "미스터리 " + miss.length + "칸 · 지금 " + rev + "칸 공개";
    const prog = $("#mcProg"); if (prog) prog.textContent = rev + " / " + miss.length + "조각 공개";
    const hb = $("#mcHintBtn"); if (hb) hb.disabled = (!miss.length) || (rev >= miss.length);
    const hr = $("#mcHintReset"); if (hr) hr.disabled = rev <= 0;
    const sel = $("#mcLv"); if (sel && sel.value !== String(level)) sel.value = String(level);
    const prev = $("#mcPrev"), next = $("#mcNext");
    if (prev) prev.disabled = level <= 1;
    if (next) next.disabled = level >= 64;
  }

  function mcAskHint() {
    const level = mcState.level;
    const miss = mcMissing(level);
    const rev = mcRevealCount(level, mcState.stage);
    if (!miss.length) { toast("이 단계는 처음부터 모든 조각이 놓여 있어요."); return; }
    if (rev >= miss.length) { toast("모든 힌트 조각을 공개했어요. ‘힌트 초기화’로 다시 가릴 수 있어요."); return; }
    askHintCheck(
      "확인을 누르면 정답 조각 <b>" + (rev + 1) + "번째 조각</b>을 1조각만 공개해요. 남은 조각은 더 고민한 뒤 다시 💡 힌트를 눌러 주세요.",
      "힌트 · " + (rev + 1) + " / " + miss.length + "조각 공개",
      (go) => { if (go) { mcState.stage = rev + 1; mcRender(); } }
    );
  }

  function mcResetHints() {
    if (mcRevealCount(mcState.level, mcState.stage) <= 0) return;
    mcState.stage = 0;
    mcRender();
    toast("힌트를 모두 가렸어요. 다시 고민해 보세요!");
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
        '<div class="hint-stage-panel"><div class="hint-board-head">💡 힌트 <span class="tipb" id="mcInfo"></span></div>' +
          '<div class="hint-stage-body" id="mcStage">' +
            '<div class="hint-actions">' +
              '<button class="hint-btn" type="button" id="mcHintBtn">💡 힌트</button>' +
              '<button class="hint-reset" type="button" id="mcHintReset">↺ 힌트 초기화</button>' +
            '</div>' +
            '<div class="hint-count">공개한 정답 조각 <b id="mcProg">0 / 0조각 공개</b></div>' +
            '<div class="hint-msg idle" id="mcMsg"></div>' +
            '<div class="hint-msg idle" style="font-size:11.5px;">💡 <b>힌트</b>를 누르면 확인 팝업에서 한 번 더 고민할 기회를 주고, 확인을 누르면 정답 조각을 위→아래·왼→오른쪽 순서로 <b>1조각씩</b> 공개해요. <b>힌트 초기화</b>로 다시 가릴 수 있어요.</div>' +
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
    $("#mcHintBtn").addEventListener("click", mcAskHint);
    $("#mcHintReset").addEventListener("click", mcResetHints);
    mcRender();
  };

  /* =========================================================
     5) 우봉고 브레인 — 200단계 힌트 (제시 조각 위 · 보드 아래)
     v5: 💡 힌트 확인 팝업 → 정답 조각 1조각씩 순서대로 공개 · 힌트 초기화
     ========================================================= */
  const UB_COLORS = { B: { name: "파랑", css: "#2a6fd6" }, O: { name: "주황", css: "#f2a51c" }, M: { name: "분홍", css: "#c02f7a" }, L: { name: "연두", css: "#8fbf2a" }, T: { name: "청록", css: "#1fa9a0" } };
  // stage = 지금까지 공개한 정답 조각 수 (0 = 모두 가려진 상태)
  let ubState = { level: 1, stage: 0 };

  function ubData(level) { return window.UBONGO_DATA[String(level)]; }
  function ubStageTiles(level, stage) {
    const d = ubData(level); const n = d.tiles.length;
    return clamp(Math.floor(Number(stage) || 0), 0, n);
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
    const level = ubState.level;
    const d = ubData(level); const rows = d.rows, cols = d.cols;
    const shown = ubStageTiles(level, ubState.stage);
    const tiles = d.tiles;
    const allShown = tiles.length > 0 && shown >= tiles.length;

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
      // 같은 조각 옆면은 테두리 없앰 (조각 경계를 또렷하게)
      const inTile = (rr, cc) => t.cells.some(([a, b]) => a === rr && b === cc);
      const border = "border-style:solid;border-color:#1d2b44;border-width:" + (inTile(r - 1, c) ? 0 : s) + "px " + (inTile(r, c + 1) ? 0 : s) + "px " + (inTile(r + 1, c) ? 0 : s) + "px " + (inTile(r, c - 1) ? 0 : s) + "px;";
      g += '<div class="ub-cell tile' + (allShown ? " solved" : "") + '" data-ubtile="' + ti + '" style="background:' + tc + ';' + border + '"></div>';
    }
    g += '</div>';
    wrap.innerHTML = g;

    // 안내 문구
    const msg = ubHintMessage(level, ubState.stage, shown);
    const hm = $("#ubMsg"); if (hm) { hm.className = "hint-msg" + (msg.cls ? " " + msg.cls : ""); hm.innerHTML = msg.msg; }
    const info = $("#ubInfo"); if (info) info.textContent = "조각 " + tiles.length + "개 · " + shown + "개 공개";
    const prog = $("#ubProg"); if (prog) prog.textContent = shown + " / " + tiles.length + "조각 공개";
    const hb = $("#ubHintBtn"); if (hb) hb.disabled = shown >= tiles.length;
    const hr = $("#ubHintReset"); if (hr) hr.disabled = shown <= 0;
    const sel = $("#ubLv"); if (sel && sel.value !== String(level)) sel.value = String(level);
    const prev = $("#ubPrev"), next = $("#ubNext");
    if (prev) prev.disabled = level <= 1;
    if (next) next.disabled = level >= 200;
  }

  function ubHintMessage(level, stage, shown) {
    const d = ubData(level); const n = d.tiles.length;
    if (shown <= 0) return { msg: "🧩 위쪽 <b>제시 조각</b>을 모두 써서 아래 보드의 <b>흰 칸</b>을 빈틈없이 채우면 돼요. (빗금 친 칸은 채울 수 없어요) 💡 <b>힌트</b>를 누르면 확인 후 1조각씩 공개해요.", cls: "idle" };
    const names = d.tiles.slice(0, shown).map((t) => UB_COLORS[t.color].name + " 조각").join(", ");
    if (shown < n) return { msg: "💡 <b>힌트 " + shown + " / " + n + "조각</b> · " + names + "을 보드에서 색으로 칠한 자리에 놓아요. 남은 " + (n - shown) + "조각은 더 고민한 뒤 💡 힌트를 눌러요.", cls: "" };
    return { msg: "✅ <b>정답 조각 모두 공개</b> (" + n + " / " + n + "조각) · " + names + "을 정답대로 채웠어요. 칸을 하나도 남기지 않고 덮었는지 확인해 보세요!", cls: "ok" };
  }

  function ubAskHint() {
    const level = ubState.level;
    const d = ubData(level); const n = d.tiles.length;
    const shown = ubStageTiles(level, ubState.stage);
    if (shown >= n) { toast("모든 힌트 조각을 공개했어요. ‘힌트 초기화’로 다시 가릴 수 있어요."); return; }
    askHintCheck(
      "확인을 누르면 정답 조각 <b>" + (shown + 1) + "번째 조각</b>을 1조각만 보드에 공개해요. 남은 조각은 더 고민한 뒤 다시 💡 힌트를 눌러 주세요.",
      "힌트 · " + (shown + 1) + " / " + n + "조각 공개",
      (go) => { if (go) { ubState.stage = shown + 1; ubRender(); } }
    );
  }

  function ubResetHints() {
    if (ubStageTiles(ubState.level, ubState.stage) <= 0) return;
    ubState.stage = 0;
    ubRender();
    toast("힌트를 모두 가렸어요. 다시 고민해 보세요!");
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
        '<div class="hint-stage-panel"><div class="hint-board-head">💡 힌트 <span class="tipb" id="ubInfo"></span></div>' +
          '<div class="hint-stage-body" id="ubStage">' +
            '<div class="hint-actions">' +
              '<button class="hint-btn" type="button" id="ubHintBtn">💡 힌트</button>' +
              '<button class="hint-reset" type="button" id="ubHintReset">↺ 힌트 초기화</button>' +
            '</div>' +
            '<div class="hint-count">공개한 정답 조각 <b id="ubProg">0 / 0조각 공개</b></div>' +
            '<div class="hint-msg idle" id="ubMsg"></div>' +
            '<div class="hint-msg idle" style="font-size:11.5px;">🧩 <b>제시 조각</b>은 카드처럼 <b>위쪽</b>에 있고, 아래 보드에 조각을 채워요. 조각은 돌리고 뒤집어도 돼요. 💡 <b>힌트</b>를 누르면 확인 팝업 후 <b>1조각씩</b> 공개해요.</div>' +
          '</div></div>' +
      '</div>';
    $("#ubPrev").addEventListener("click", () => ubSetLevel(ubState.level - 1));
    $("#ubNext").addEventListener("click", () => ubSetLevel(ubState.level + 1));
    $("#ubLv").addEventListener("change", (e) => ubSetLevel(Number(e.target.value)));
    $("#ubHintBtn").addEventListener("click", ubAskHint);
    $("#ubHintReset").addEventListener("click", ubResetHints);
    ubRender();
    // 첫 렌더는 화면이 보이기 전(hidden)이라 보드 크기를 0으로 읽을 수 있다 → 화면이 보이면 한 번 더 그려 칸 크기를 맞춘다.
    requestAnimationFrame(() => { if (document.getElementById("ubBoardWrap") && !document.getElementById("viewGame").hidden) ubRender(); });
    setTimeout(() => { if (document.getElementById("ubBoardWrap") && !document.getElementById("viewGame").hidden) ubRender(); }, 60);
    if (!ubResizeBound) {
      ubResizeBound = true;
      window.addEventListener("resize", () => {
        if (document.getElementById("ubBoardWrap") && !document.getElementById("viewGame").hidden) ubRender();
      });
    }
  };

  window.GAME_CLEANUP = function () {
    if (typeof brTickId !== "undefined" && brTickId) { clearInterval(brTickId); brTickId = null; }
    if (typeof brActx !== "undefined" && brActx) { try { brStopAlarm(); } catch (e) {} }
  };
})();
