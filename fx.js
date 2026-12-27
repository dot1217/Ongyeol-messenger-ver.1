/*! 온결 전체 화면 이펙트 엔진 — 관리자 ✨ 이펙트 탭 미리보기 + 메신저 실시간 공용
 *  · 모든 레이어는 pointer-events:none 이라 메신저 조작을 전혀 방해하지 않아요.
 *  · prefers-reduced-motion: reduce 사용자에게는 움직이는 효과를 띄우지 않고(전광판은 글자만 바로 표시) 조용히 넘어가요.
 *  · 사이렌은 Web Audio 로 합성하며, 자동재생이 막혀 있으면 조용히 무시하고 화면을 터치하면 그때 울려요.
 */
(function () {
  "use strict";
  if (window.ONFX) return;

  var EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
  var TAU = Math.PI * 2;

  var EMOJI_PRESETS = [
    { e: "💣", label: "💣 폭탄" },
    { e: "😂", label: "😂 웃김" },
    { e: "🔥", label: "🔥 불꽃" },
    { e: "💥", label: "💥 펑" },
    { e: "🎉", label: "🎉 축하" },
    { e: "😱", label: "😱 놀람" }
  ];

  var DEFS = [
    { id: "snow", emoji: "❄️", name: "눈 내리기", desc: "하늘 가득 눈송이가 소복소복 내려와요", toast: "❄️ 눈 내리기 전체 발사!" },
    { id: "hearts", emoji: "💖", name: "하트 비", desc: "하트가 두둥실 콕콕 내려와요", toast: "💖 하트 비 전체 발사!" },
    { id: "fireworks", emoji: "🎆", name: "폭죽 터뜨리기", desc: "밤하늘에 알록달록 불꽃이 펑펑 터져요", toast: "🎆 폭죽 터뜨리기 전체 발사!" },
    { id: "confetti", emoji: "🎉", name: "컨페티 폭발", desc: "축제 색종이가 사방으로 터져 나와요", toast: "🎉 컨페티 폭발 전체 발사!" },
    { id: "sakura", emoji: "🌸", name: "벚꽃 잎 날리기", desc: "분홍 벚꽃잎이 바람에 흩날려요", toast: "🌸 벚꽃 잎 날리기 전체 발사!" },
    { id: "stars", emoji: "🌠", name: "별똥별 샤워", desc: "별똥별이 무더기로 쏟아져요", toast: "🌠 별똥별 샤워 전체 발사!" },
    { id: "bubbles", emoji: "🫧", name: "비눗방울 둥실", desc: "무지개빛 비눗방울이 둥실둥실 올라와요", toast: "🫧 비눗방울 둥실 전체 발사!" },
    { id: "gold", emoji: "⚡", name: "황금 코인·별 비", desc: "번쩍이는 황금 코인과 별이 쏟아져요", toast: "⚡ 번쩍이는 황금 코인·별 비 전체 발사!" },
    { id: "shake", emoji: "🚨", name: "화면 흔들기 + 사이렌", desc: "긴급 출동! 화면이 흔들리고 경고등·사이렌이 울려요", toast: "🚨 화면 흔들기 + 사이렌 전체 발사!" },
    { id: "emojibomb", emoji: "💣", name: "이모지 폭탄", desc: "고른 이모지가 사방에서 펑펑 터지며 날아다녀요", toast: "💣 이모지 폭탄 전체 발사!" },
    { id: "luckybox", emoji: "🎁", name: "럭키박스 투하", desc: "흔들리는 선물 상자가 뿅! 탭하면 랜덤 칭호가 터져요", toast: "🎁 전 유저 럭키박스 투하!" },
    { id: "banner", emoji: "📟", name: "타자 치는 전광판", desc: "메신저 위쪽 네온 전광판에 한 글자씩 톡톡 쳐져요", toast: "📟 전광판 송출!" }
  ];
  var DEFMAP = {};
  for (var di = 0; di < DEFS.length; di++) DEFMAP[DEFS[di].id] = DEFS[di];

  /* 🎁 럭키박스 랜덤 칭호 (일반 12 · 희귀 8 · 영웅 5 · 전설 3 = 28종) */
  var LUCKY_RAR = {
    common: { label: "일반", color: "#9ca3af", w: 50 },
    rare: { label: "희귀", color: "#3b82f6", w: 28 },
    epic: { label: "영웅", color: "#a855f7", w: 15 },
    legendary: { label: "전설", color: "#f59e0b", w: 7 }
  };
  var LUCKY_TITLES = [
    { r: "common", e: "🌙", t: "새벽 감성 장인" },
    { r: "common", e: "🔥", t: "채팅방 불도저" },
    { r: "common", e: "🍀", t: "오늘의 행운아" },
    { r: "common", e: "🍕", t: "야식 마스터" },
    { r: "common", e: "☕", t: "커피 수혈러" },
    { r: "common", e: "🐢", t: "느긋한 관찰자" },
    { r: "common", e: "🎧", t: "플레이리스트 장인" },
    { r: "common", e: "🛌", t: "5분만 더 수면왕" },
    { r: "common", e: "🍰", t: "디저트 요정" },
    { r: "common", e: "🫧", t: "멍때리기 고수" },
    { r: "common", e: "🐼", t: "만능 리액션러" },
    { r: "common", e: "🥤", t: "탄산 충전 중독자" },
    { r: "rare", e: "⚡", t: "번개 답장왕" },
    { r: "rare", e: "🎨", t: "인생 스티커 수집가" },
    { r: "rare", e: "🌊", t: "파도 타는 드러머" },
    { r: "rare", e: "🦊", t: "재치 만렙 수다쟁이" },
    { r: "rare", e: "🍩", t: "간식 대장" },
    { r: "rare", e: "🪄", t: "마법의 밈 마법사" },
    { r: "rare", e: "🏹", t: "정조준 사격왕" },
    { r: "rare", e: "🎤", t: "숨은 노래방 고수" },
    { r: "epic", e: "👑", t: "전설의 리액션 왕" },
    { r: "epic", e: "🚀", t: "우주 최강 개그맨" },
    { r: "epic", e: "🐉", t: "드래곤 길들이기 마스터" },
    { r: "epic", e: "🎆", t: "새해 축포 담당" },
    { r: "epic", e: "🛸", t: "외계인과 수다 떠는 사람" },
    { r: "legendary", e: "🌟", t: "온결의 전설" },
    { r: "legendary", e: "💎", t: "다이아몬드 리액션" },
    { r: "legendary", e: "🦄", t: "유니콘급 희귀 인싸" }
  ];
  function pickLucky() {
    var r = Math.random() * 100, acc = 0, keys = ["common", "rare", "epic", "legendary"];
    for (var i = 0; i < keys.length; i++) { acc += LUCKY_RAR[keys[i]].w; if (r < acc) { var pool = LUCKY_TITLES.filter(function (x) { return x.r === keys[i]; }); return pool[Math.floor(Math.random() * pool.length)]; } }
    return LUCKY_TITLES[0];
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }

  /* ---------- 작은 도우미 ---------- */
  function RM() { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chars(s) {
    s = String(s == null ? "" : s);
    try {
      if (window.Intl && Intl.Segmenter) {
        var seg = new Intl.Segmenter("ko", { granularity: "grapheme" });
        return Array.from(seg.segment(s), function (x) { return x.segment; });
      }
    } catch (e) { }
    return Array.from(s);
  }
  function emojiList(s) {
    return chars(s).map(function (c) { return c.trim(); }).filter(function (c) { return c && c !== "," && c !== "·"; });
  }

  /* ---------- 스타일 (한 번만 주입) ---------- */
  var CSS = [
    ".onfx-root{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:48}",
    ".onfx-root.onfx-in{position:absolute;inset:0;z-index:6}",
    ".onfx-root canvas.onfx-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}",
    "@keyframes onfxShake{0%{transform:translate3d(0,0,0) rotate(0)}7%{transform:translate3d(-9px,6px,0) rotate(-.6deg)}14%{transform:translate3d(8px,-7px,0) rotate(.6deg)}22%{transform:translate3d(-10px,-4px,0) rotate(-.5deg)}30%{transform:translate3d(7px,8px,0) rotate(.5deg)}38%{transform:translate3d(-6px,7px,0) rotate(-.45deg)}46%{transform:translate3d(9px,-5px,0) rotate(.45deg)}54%{transform:translate3d(-8px,5px,0) rotate(-.5deg)}62%{transform:translate3d(7px,-7px,0) rotate(.5deg)}70%{transform:translate3d(-9px,4px,0) rotate(-.4deg)}78%{transform:translate3d(8px,6px,0) rotate(.4deg)}86%{transform:translate3d(-6px,-5px,0) rotate(-.35deg)}94%{transform:translate3d(5px,4px,0) rotate(.3deg)}100%{transform:translate3d(0,0,0) rotate(0)}}",
    ".onfx-shake{animation:onfxShake .42s linear infinite!important;will-change:transform}",
    ".onfx-alert{position:absolute;left:0;right:0;top:0;height:62px;display:flex;align-items:center;justify-content:center;gap:12px;background:linear-gradient(180deg,rgba(239,68,68,.95),rgba(220,38,38,.62) 55%,rgba(220,38,38,0));color:#fff;font-weight:900;font-size:clamp(16px,2.4vw,24px);letter-spacing:.1em;text-shadow:0 0 14px #ff2020,0 2px 0 #7f1d1d;animation:onfxAlert .46s steps(1) infinite;padding-top:env(safe-area-inset-top,0px)}",
    "@keyframes onfxAlert{0%,49%{opacity:1}50%,100%{opacity:.32}}",
    ".onfx-lamp{position:absolute;top:14px;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ff8a8a 30%,#ef4444 62%,#7f1d1d);box-shadow:0 0 18px 6px rgba(255,45,45,.95),0 0 48px 16px rgba(255,45,45,.5);animation:onfxLamp .3s ease-in-out infinite alternate}",
    ".onfx-lamp.l{left:14px}.onfx-lamp.r{right:14px;animation-delay:.15s}",
    "@keyframes onfxLamp{from{transform:scale(.8);opacity:.5}to{transform:scale(1.2);opacity:1}}",
    ".onfx-alert-glow{position:absolute;inset:0;box-shadow:inset 0 0 110px 14px rgba(239,68,68,.6);animation:onfxGlow .46s steps(1) infinite}",
    "@keyframes onfxGlow{0%,49%{opacity:1}50%,100%{opacity:.12}}",
    ".onfx-banner{position:absolute;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);max-width:min(95%,820px);width:max-content;pointer-events:none;z-index:3;filter:drop-shadow(0 0 14px rgba(34,211,238,.65)) drop-shadow(0 0 26px rgba(236,72,153,.4));animation:onfxBanIn .4s cubic-bezier(.2,1.35,.4,1) both}",
    "@keyframes onfxBanIn{from{opacity:0;transform:translateX(-50%) translateY(-26px) scale(.9)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}",
    ".onfx-banner-in{position:relative;display:flex;align-items:center;gap:10px;padding:10px 18px;border-radius:16px;background:linear-gradient(135deg,#090916 0%,#14102e 52%,#07141f 100%);border:2px solid #22d3ee;box-shadow:inset 0 0 0 1px rgba(236,72,153,.5),0 0 20px rgba(34,211,238,.65),0 0 44px rgba(236,72,153,.35);overflow:hidden}",
    ".onfx-banner-in::after{content:\"\";position:absolute;left:14px;right:14px;bottom:3px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#22d3ee,#ec4899,#a855f7,transparent);background-size:200% 100%;animation:onfxScan 1.5s linear infinite;opacity:.9}",
    "@keyframes onfxScan{to{background-position:-200% 0}}",
    ".onfx-banner-tag{font-size:clamp(10px,1.4vw,13px);font-weight:800;color:#67e8f9;letter-spacing:.06em;white-space:nowrap;opacity:.92;text-shadow:0 0 8px #22d3ee}",
    ".onfx-banner-text{font-weight:900;font-size:clamp(17px,3vw,28px);color:#fff;letter-spacing:.06em;white-space:pre-wrap;text-shadow:0 0 6px #22d3ee,0 0 16px #22d3ee,0 0 30px #ec4899;line-height:1.25}",
    ".onfx-typed{white-space:pre-wrap}",
    ".onfx-ch{display:inline-block;animation:onfxCh .2s cubic-bezier(.2,1.7,.4,1) both}",
    "@keyframes onfxCh{from{opacity:0;transform:translateY(-9px) scale(1.7);filter:brightness(2.6)}to{opacity:1;transform:none;filter:none}}",
    ".onfx-caret{display:inline-block;margin-left:2px;color:#f472b6;text-shadow:0 0 10px #f472b6;animation:onfxCaret .68s steps(1) infinite}",
    "@keyframes onfxCaret{0%,49%{opacity:1}50%,100%{opacity:0}}",
    /* 📟 실시간 미러 전광판 — 사용자가 절대 끄거나 가릴 수 없게 pointer-events 차단 */
    ".onfx-banner.onfx-banner-live{pointer-events:none!important;user-select:none;-webkit-user-select:none}",
    ".onfx-banner-live .onfx-banner-in,.onfx-banner-live .onfx-banner-tag,.onfx-banner-live .onfx-banner-text,.onfx-banner-live .onfx-caret{pointer-events:none!important;user-select:none;-webkit-user-select:none}",
    ".onfx-banner-live .onfx-typed{display:inline;white-space:pre-wrap;word-break:break-word}",
    ".onfx-in .onfx-banner{top:10px;max-width:92%}",
    ".onfx-in .onfx-banner-tag{display:none}",
    "@media(max-width:520px){.onfx-banner-in{padding:8px 12px;gap:6px}.onfx-banner-tag{display:none}}",
    /* 🎁 럭키박스 */
    ".onfx-lbox-wrap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;z-index:2;pointer-events:none;width:max-content;max-width:96%}",
    ".onfx-lbox-rays{position:absolute;left:50%;top:50%;width:300px;height:300px;max-width:70vmin;max-height:70vmin;transform:translate(-50%,-50%);border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,220,90,.42) 0deg 9deg,transparent 9deg 30deg);-webkit-mask:radial-gradient(circle,#000 30%,transparent 72%);mask:radial-gradient(circle,#000 30%,transparent 72%);animation:onfxSpin 7s linear infinite;pointer-events:none;z-index:0}",
    "@keyframes onfxSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}",
    ".onfx-lbox{pointer-events:auto;cursor:pointer;border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:10px;position:relative;z-index:1;animation:onfxLbIn .5s cubic-bezier(.2,1.5,.4,1) both;padding:0}",
    "@keyframes onfxLbIn{from{opacity:0;transform:scale(.3) translateY(40px)}to{opacity:1;transform:none}}",
    ".onfx-lbox-box{display:block;font-size:clamp(76px,16vw,128px);line-height:1;filter:drop-shadow(0 14px 24px rgba(0,0,0,.35)) drop-shadow(0 0 26px rgba(255,210,80,.85));transform-origin:50% 85%;animation:onfxWob .55s ease-in-out infinite alternate}",
    "@keyframes onfxWob{0%{transform:rotate(-10deg) scale(.96)}50%{transform:rotate(4deg) scale(1.05)}100%{transform:rotate(11deg) scale(1)}}",
    ".onfx-lbox-hint{font-size:13px;font-weight:800;color:#fff;background:rgba(17,24,39,.85);padding:5px 13px;border-radius:999px;border:1.5px solid rgba(255,215,90,.85);box-shadow:0 0 16px rgba(255,200,60,.55);white-space:nowrap;animation:onfxHint .9s ease-in-out infinite alternate}",
    "@keyframes onfxHint{from{transform:translateY(0)}to{transform:translateY(-4px)}}",
    ".onfx-lbox.open .onfx-lbox-box{animation:onfxBoxPop .42s cubic-bezier(.3,1.6,.4,1) forwards}",
    "@keyframes onfxBoxPop{0%{transform:scale(1)}35%{transform:scale(1.35) rotate(9deg);filter:brightness(2.1)}100%{transform:scale(0);opacity:0}}",
    ".onfx-lbox-card{pointer-events:auto;position:relative;z-index:4;width:min(86vw,330px);background:linear-gradient(160deg,#1b1d2a,#2a1f4d);color:#fff;border-radius:22px;padding:20px 18px 16px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.55),0 0 0 2px var(--lb,#3b82f6),0 0 36px color-mix(in srgb,var(--lb,#3b82f6) 55%,transparent);animation:onfxCardIn .45s cubic-bezier(.2,1.4,.4,1) both;display:flex;flex-direction:column;align-items:center;gap:6px}",
    "@keyframes onfxCardIn{from{opacity:0;transform:scale(.6) translateY(20px)}to{opacity:1;transform:none}}",
    ".onfx-lbox-rar{display:inline-block;font-size:12px;font-weight:800;padding:3px 11px;border-radius:999px;background:var(--lb);color:#fff;letter-spacing:.05em}",
    ".onfx-lbox-em{font-size:64px;line-height:1.05;filter:drop-shadow(0 0 18px var(--lb))}",
    ".onfx-lbox-tt{font-size:22px;font-weight:900;word-break:keep-all;line-height:1.3}",
    ".onfx-lbox-sub{font-size:12px;color:#c7cbe0;line-height:1.45}",
    ".onfx-lbox-ok{width:100%;margin-top:8px;border-radius:12px;padding:11px;font-weight:800;color:#fff;background:linear-gradient(135deg,#5b5bf0,#8b5cf6);cursor:pointer}",
    ".onfx-burst{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:3}",
    ".onfx-burst i{position:absolute;left:0;top:0;width:10px;height:10px;border-radius:2px;background:var(--c);opacity:0;animation:onfxBurst .95s cubic-bezier(.15,.7,.3,1) forwards;animation-delay:var(--d,0s)}",
    "@keyframes onfxBurst{0%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}70%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.4) rotate(var(--r))}}",
    ".onfx-in .onfx-lbox-card{width:min(92%,300px);padding:12px 14px 12px;border-radius:16px;gap:3px}",
    ".onfx-in .onfx-lbox-em{font-size:42px}",
    ".onfx-in .onfx-lbox-tt{font-size:17px}",
    ".onfx-in .onfx-lbox-sub{font-size:11px}",
    ".onfx-in .onfx-lbox-ok{padding:8px;margin-top:4px}",
    ".onfx-in .onfx-lbox-box{font-size:72px}",
    "@media(prefers-reduced-motion:reduce){.onfx-lbox-rays,.onfx-lbox-box,.onfx-lbox-hint,.onfx-burst i{animation:none!important}.onfx-burst{display:none}}"
  ].join("\n");
  function injectCss() {
    if (document.getElementById("onfx-style")) return;
    var st = document.createElement("style");
    st.id = "onfx-style"; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 인스턴스(채널) 저장소 ---------- */
  var INST = {};
  function getInst(ch) {
    if (!INST[ch]) INST[ch] = { ch: ch, fx: null, banner: null };
    return INST[ch];
  }

  /* ---------- 캔버스 표면 ---------- */
  function surface(container) {
    var root = document.createElement("div");
    root.className = "onfx-root" + (container ? " onfx-in" : "");
    root.setAttribute("aria-hidden", "true");
    var cv = document.createElement("canvas"); cv.className = "onfx-canvas";
    root.appendChild(cv);
    (container || document.body).appendChild(root);
    var ctx = cv.getContext("2d");
    var S = { root: root, cv: cv, ctx: ctx, W: 1, H: 1, dpr: 1 };
    S.resize = function () {
      var r = root.getBoundingClientRect();
      var w = Math.round(r.width) || window.innerWidth || 360;
      var h = Math.round(r.height) || window.innerHeight || 640;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      S.W = w; S.H = h; S.dpr = dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    S.resize();
    S.onResize = function () { S.resize(); };
    window.addEventListener("resize", S.onResize);
    S.destroy = function () { window.removeEventListener("resize", S.onResize); try { root.remove(); } catch (e) { } };
    return S;
  }
  function clearAll(S) {
    var c = S.ctx;
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.shadowBlur = 0; c.shadowColor = "transparent";
    c.clearRect(0, 0, S.W, S.H);
  }
  function fadeTrail(S, a) {
    var c = S.ctx;
    c.save(); c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    c.globalCompositeOperation = "destination-out"; c.fillStyle = "rgba(0,0,0," + a + ")";
    c.fillRect(0, 0, S.W, S.H); c.restore();
  }

  /* ============================================================
   *  이펙트 빌더들 — 각각 draw(dt, t) 함수를 돌려줍니다.
   * ============================================================ */

  /* ❄️ 눈 내리기 */
  function buildSnow(S) {
    var P = [], n = Math.round(Math.max(48, Math.min(130, S.W * S.H / 8500)));
    function mk(init) {
      var em = Math.random() < 0.24, r = em ? rnd(13, 27) : rnd(1.4, 5);
      return { x: rnd(-20, S.W + 20), y: init ? rnd(-S.H * 0.2, S.H) : -rnd(12, 90), r: r, vy: rnd(30, 86) * (em ? 0.72 : 1), sw: rnd(12, 46), ph: rnd(0, TAU), sp: rnd(0.5, 1.4), rot: rnd(0, TAU), vr: rnd(-1.2, 1.2), em: em, ch: pick(["❄️", "❅", "❆", "❄"]) };
    }
    for (var i = 0; i < n; i++) P.push(mk(true));
    return function (dt) {
      var c = S.ctx; clearAll(S);
      /* 은은한 겨울빛 틴트 */
      var amb = c.createLinearGradient(0, 0, 0, S.H);
      amb.addColorStop(0, "rgba(186,222,255,.12)"); amb.addColorStop(0.55, "rgba(186,222,255,.03)"); amb.addColorStop(1, "rgba(186,222,255,0)");
      c.fillStyle = amb; c.fillRect(0, 0, S.W, S.H);
      for (var i = 0; i < P.length; i++) {
        var f = P[i]; f.y += f.vy * dt; f.ph += f.sp * dt; f.rot += f.vr * dt;
        if (f.y > S.H + 36) { P[i] = mk(false); continue; }
        var x = f.x + Math.sin(f.ph) * f.sw;
        if (f.em) {
          c.save(); c.translate(x + Math.sin(f.ph) * 9, f.y); c.rotate(f.rot * 0.4); c.globalAlpha = 0.93;
          c.font = Math.round(f.r) + "px " + EMOJI_FONT; c.textAlign = "center"; c.textBaseline = "middle";
          c.shadowColor = "rgba(165,220,255,.95)"; c.shadowBlur = 12; c.fillText(f.ch, 0, 0); c.restore();
        } else {
          c.save(); c.globalAlpha = 0.92;
          var g = c.createRadialGradient(x, f.y, 0, x, f.y, f.r * 3.2);
          g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(226,243,255,.85)"); g.addColorStop(1, "rgba(190,225,255,0)");
          c.fillStyle = g; c.beginPath(); c.arc(x, f.y, f.r * 3.2, 0, TAU); c.fill(); c.restore();
        }
      }
    };
  }

  /* 💖 하트 비 */
  function buildHearts(S) {
    var E = ["💖", "💕", "💗", "💞", "❤️", "💘", "💝"];
    var P = [], n = Math.round(Math.max(42, Math.min(96, S.W * S.H / 10500)));
    function mk(init) { var s = rnd(18, 46); return { x: rnd(0, S.W), y: init ? rnd(-S.H * 0.1, S.H) : -rnd(24, 110), s: s, vy: rnd(42, 112), sw: rnd(14, 42), ph: rnd(0, TAU), sp: rnd(0.6, 1.6), rot: rnd(-0.4, 0.4), vr: rnd(-0.7, 0.7), ch: pick(E), al: rnd(0.75, 1) }; }
    for (var i = 0; i < n; i++) P.push(mk(true));
    return function (dt) {
      var c = S.ctx; clearAll(S);
      /* 분홍빛 은은한 광 */
      var amb = c.createLinearGradient(0, 0, 0, S.H);
      amb.addColorStop(0, "rgba(255,140,190,.10)"); amb.addColorStop(0.6, "rgba(255,140,190,.02)"); amb.addColorStop(1, "rgba(255,140,190,0)");
      c.fillStyle = amb; c.fillRect(0, 0, S.W, S.H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.y += p.vy * dt; p.ph += p.sp * dt; p.rot += p.vr * dt;
        if (p.y > S.H + 60) { P[i] = mk(false); continue; }
        var x = p.x + Math.sin(p.ph) * p.sw, sc = 1 + 0.13 * Math.sin(p.ph * 1.7);
        c.save(); c.translate(x, p.y); c.rotate(p.rot + Math.sin(p.ph) * 0.28); c.scale(sc, sc); c.globalAlpha = p.al;
        c.font = Math.round(p.s) + "px " + EMOJI_FONT; c.textAlign = "center"; c.textBaseline = "middle";
        c.shadowColor = "rgba(255,105,180,.95)"; c.shadowBlur = 16; c.fillText(p.ch, 0, 0); c.restore();
      }
    };
  }

  /* 🎆 폭죽 터뜨리기 */
  function buildFireworks(S) {
    var rockets = [], sparks = [], acc = 0, next = 0.32;
    function launch(initFrac) {
      rockets.push({ x: rnd(S.W * 0.12, S.W * 0.88), y: initFrac ? S.H * initFrac : S.H + 12, vx: rnd(-36, 36), vy: -rnd(S.H * 0.6, S.H * 0.86), ty: S.H * rnd(0.12, 0.42), hue: rnd(0, 360), px: 0, py: 0 });
    }
    function boom(x, y, hue) {
      var n = Math.round(rnd(72, 128));
      var twin = Math.random() < 0.35 ? hue + rnd(60, 180) : hue;
      for (var i = 0; i < n; i++) {
        var a = rnd(0, TAU), v = Math.pow(Math.random(), 0.55) * rnd(S.H * 0.28, S.H * 0.62);
        sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, hue: (Math.random() < 0.5 ? hue : twin) + rnd(-18, 18), life: 0, max: rnd(1.0, 2.0), size: rnd(1.1, 2.9), fl: rnd(0, TAU) });
      }
    }
    launch(0.66); launch(0.82);
    return function (dt, t) {
      var c = S.ctx;
      fadeTrail(S, 0.16);
      c.globalCompositeOperation = "lighter";
      acc += dt;
      if (acc >= next) { acc = 0; next = rnd(0.26, 0.56); launch(); if (Math.random() < 0.22) launch(); }
      for (var i = rockets.length - 1; i >= 0; i--) {
        var r = rockets[i]; r.px = r.x; r.py = r.y;
        r.x += r.vx * dt; r.y += r.vy * dt;
        c.strokeStyle = "hsla(" + r.hue + ",100%,80%,.85)"; c.lineWidth = 2.4; c.lineCap = "round";
        c.shadowColor = "hsl(" + r.hue + ",100%,65%)"; c.shadowBlur = 14;
        c.beginPath(); c.moveTo(r.px - r.vx * 0.03, r.py - r.vy * 0.03); c.lineTo(r.x, r.y); c.stroke();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(r.x, r.y, 2.2, 0, TAU); c.fill();
        if (r.y <= r.ty || r.vy > -60) { boom(r.x, r.y, r.hue); rockets.splice(i, 1); }
      }
      c.shadowBlur = 0;
      var fr = Math.exp(-1.15 * dt);
      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j]; s.life += dt;
        if (s.life >= s.max) { sparks.splice(j, 1); continue; }
        s.vx *= fr; s.vy = s.vy * fr + 150 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        var k = 1 - s.life / s.max, tw = 0.65 + 0.35 * Math.sin(s.life * 26 + s.fl);
        c.globalAlpha = Math.max(0, k * tw);
        c.fillStyle = "hsl(" + s.hue + ",100%," + Math.round(62 + 30 * k) + "%)";
        c.shadowColor = "hsl(" + s.hue + ",100%,60%)"; c.shadowBlur = 10;
        c.beginPath(); c.arc(s.x, s.y, s.size * (0.45 + 0.55 * k), 0, TAU); c.fill();
      }
      c.globalAlpha = 1; c.shadowBlur = 0; c.globalCompositeOperation = "source-over";
    };
  }

  /* 🎉 컨페티 폭발 */
  function buildConfetti(S) {
    var cols = ["#ff3d7f", "#ffd23d", "#3ddc97", "#3dc9ff", "#9d6bff", "#ff8a3d", "#ff5d5d", "#4fe3c1", "#ffffff"];
    var P = [], accB = 0, bursts = 0, rain = 0;
    function piece(x, y, vx, vy) {
      return { x: x, y: y, vx: vx, vy: vy, w: rnd(6, 13), h: rnd(4, 9), col: pick(cols), rot: rnd(0, TAU), vr: rnd(-9, 9), ph: rnd(0, TAU), vph: rnd(5, 11), shape: Math.random() < 0.28 ? "ribbon" : "rect", rs: rnd(0, 1) };
    }
    function cannon(side) {
      var x = side < 0 ? -12 : S.W + 12, y = S.H * rnd(0.82, 0.96);
      var base = side < 0 ? -Math.PI / 2 + rnd(0.22, 0.7) : -Math.PI / 2 - rnd(0.22, 0.7);
      var n = Math.round(rnd(46, 68));
      for (var i = 0; i < n; i++) {
        var a = base + rnd(-0.24, 0.24), v = rnd(S.H * 0.85, S.H * 1.6);
        P.push(piece(x + rnd(-10, 10), y + rnd(-6, 6), Math.cos(a) * v, Math.sin(a) * v));
      }
    }
    function topRain(k) {
      for (var i = 0; i < k; i++) P.push(piece(rnd(0, S.W), -rnd(0, 70), rnd(-70, 70), rnd(80, 260)));
    }
    cannon(-1); cannon(1); topRain(22);
    return function (dt, t) {
      var c = S.ctx; clearAll(S);
      accB += dt; if (accB >= 1.35) { accB = 0; bursts++; cannon(bursts % 2 ? 1 : -1); }
      rain += dt; if (rain >= 0.55) { rain = 0; topRain(9); }
      var drag = Math.exp(-1.05 * dt);
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.vy = p.vy * drag + 560 * dt; p.vx *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.ph += p.vph * dt;
        if (p.y > S.H + 46 || p.x < -60 || p.x > S.W + 60) { P.splice(i, 1); continue; }
        var sy = Math.cos(p.ph); if (Math.abs(sy) < 0.14) sy = sy < 0 ? -0.14 : 0.14;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, sy);
        c.fillStyle = p.col; c.globalAlpha = 0.95;
        if (p.shape === "ribbon") { c.beginPath(); c.ellipse(0, 0, p.w * 0.85, p.h * 0.62, 0, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-p.w * 0.5, -p.h * 0.2, p.w * 0.4, p.h * 0.25); }
        else { c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.3); }
        c.restore();
      }
      if (P.length > 700) P.splice(0, P.length - 700);
    };
  }

  /* 🌸 벚꽃 잎 날리기 */
  function buildSakura(S) {
    var P = [], n = Math.round(Math.max(42, Math.min(88, S.W * S.H / 11000)));
    function mk(init) {
      var s = rnd(8, 19);
      return { x: init ? rnd(-40, S.W) : -rnd(20, 130), y: init ? rnd(-S.H * 0.15, S.H) : rnd(-S.H * 0.15, S.H * 0.6), s: s, vy: rnd(26, 66), vx: rnd(30, 86), sw: rnd(18, 52), ph: rnd(0, TAU), sp: rnd(0.5, 1.3), rot: rnd(0, TAU), vr: rnd(-1.6, 1.6), tph: rnd(0, TAU), vt: rnd(1.2, 2.8), hue: rnd(325, 352), em: Math.random() < 0.17 ? pick(["🌸", "🌺"]) : null };
    }
    for (var i = 0; i < n; i++) P.push(mk(true));
    return function (dt) {
      var c = S.ctx; clearAll(S);
      var amb = c.createLinearGradient(0, 0, 0, S.H);
      amb.addColorStop(0, "rgba(255,190,220,.10)"); amb.addColorStop(0.6, "rgba(255,190,220,.02)"); amb.addColorStop(1, "rgba(255,190,220,0)");
      c.fillStyle = amb; c.fillRect(0, 0, S.W, S.H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph) * 42) * dt; p.ph += p.sp * dt; p.rot += p.vr * dt; p.tph += p.vt * dt;
        if (p.y > S.H + 46 || p.x > S.W + 46) { P[i] = mk(false); continue; }
        if (p.em) {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 0.92; c.font = Math.round(p.s * 1.9) + "px " + EMOJI_FONT;
          c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "rgba(255,150,200,.8)"; c.shadowBlur = 10; c.fillText(p.em, 0, 0); c.restore();
        } else {
          var tx = Math.cos(p.tph); if (Math.abs(tx) < 0.18) tx = tx < 0 ? -0.18 : 0.18;
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(tx, 1); c.globalAlpha = 0.92;
          c.beginPath(); c.moveTo(0, -p.s);
          c.bezierCurveTo(p.s * 0.95, -p.s * 0.66, p.s * 0.88, p.s * 0.44, 0, p.s);
          c.bezierCurveTo(-p.s * 0.88, p.s * 0.44, -p.s * 0.95, -p.s * 0.66, 0, -p.s);
          c.closePath();
          var g = c.createLinearGradient(0, -p.s, 0, p.s);
          g.addColorStop(0, "hsla(" + p.hue + ",100%,95%,.98)"); g.addColorStop(0.55, "hsla(" + p.hue + ",92%,84%,.95)"); g.addColorStop(1, "hsla(" + (p.hue - 12) + ",88%,72%,.92)");
          c.fillStyle = g; c.shadowColor = "rgba(255,140,190,.7)"; c.shadowBlur = 8; c.fill();
          c.restore();
        }
      }
    };
  }

  /* 🌠 별똥별 샤워 */
  function buildStars(S) {
    var bg = [], met = [], acc = 0.6;
    for (var i = 0; i < 72; i++) bg.push({ x: rnd(0, S.W), y: rnd(0, S.H), r: rnd(0.6, 1.9), ph: rnd(0, TAU), sp: rnd(1.5, 4.5), hue: pick([190, 205, 265, 320, 50]) });
    function spawn() {
      var fromTop = Math.random() < 0.62;
      var a = rnd(2.02, 2.5), sp = rnd(S.H * 1.35, S.H * 2.5);
      var x = fromTop ? rnd(S.W * 0.15, S.W * 1.02) : S.W + 24;
      var y = fromTop ? -rnd(10, S.H * 0.22) : rnd(0, S.H * 0.42);
      if (!fromTop && Math.random() < 0.45) { x = rnd(S.W * 0.2, S.W); y = -rnd(10, S.H * 0.1); }
      met.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, len: rnd(90, 260), w: rnd(1.6, 3.8), hue: pick([190, 200, 265, 300, 45]), life: 0, max: rnd(0.75, 1.35) });
    }
    for (var k = 0; k < 4; k++) { var s0 = met; spawn(); var m = s0[s0.length - 1]; m.life = -k * 0.16; }
    return function (dt, t) {
      var c = S.ctx;
      fadeTrail(S, 0.24);
      c.globalCompositeOperation = "lighter";
      for (var i = 0; i < bg.length; i++) {
        var b = bg[i], tw = 0.25 + 0.75 * Math.abs(Math.sin(t * b.sp + b.ph));
        c.globalAlpha = tw; c.fillStyle = "hsl(" + b.hue + ",100%,88%)"; c.shadowColor = "hsl(" + b.hue + ",100%,70%)"; c.shadowBlur = 8;
        c.beginPath(); c.arc(b.x, b.y, b.r * (0.7 + tw * 0.5), 0, TAU); c.fill();
      }
      c.globalAlpha = 1; c.shadowBlur = 0;
      acc += dt;
      if (acc >= 0.13) { acc = 0; spawn(); if (Math.random() < 0.5) spawn(); }
      for (var j = met.length - 1; j >= 0; j--) {
        var m2 = met[j]; m2.life += dt;
        if (m2.life < 0) continue;
        m2.x += m2.vx * dt; m2.y += m2.vy * dt;
        if (m2.life >= m2.max || m2.x < -m2.len - 40 || m2.y > S.H + m2.len) { met.splice(j, 1); continue; }
        var spd = Math.sqrt(m2.vx * m2.vx + m2.vy * m2.vy) || 1;
        var ux = m2.vx / spd, uy = m2.vy / spd, k2 = Math.min(1, m2.life / 0.12) * Math.min(1, (m2.max - m2.life) / 0.3);
        var tx = m2.x - ux * m2.len, ty = m2.y - uy * m2.len;
        var g = c.createLinearGradient(m2.x, m2.y, tx, ty);
        g.addColorStop(0, "hsla(" + m2.hue + ",100%,96%," + (0.95 * k2) + ")");
        g.addColorStop(0.3, "hsla(" + m2.hue + ",100%,78%," + (0.55 * k2) + ")");
        g.addColorStop(1, "hsla(" + m2.hue + ",100%,70%,0)");
        c.strokeStyle = g; c.lineWidth = m2.w; c.lineCap = "round"; c.shadowColor = "hsl(" + m2.hue + ",100%,72%)"; c.shadowBlur = 14;
        c.beginPath(); c.moveTo(m2.x, m2.y); c.lineTo(tx, ty); c.stroke();
        c.fillStyle = "rgba(255,255,255," + (0.95 * k2) + ")"; c.shadowBlur = 18;
        c.beginPath(); c.arc(m2.x, m2.y, m2.w * 1.15, 0, TAU); c.fill();
      }
      c.shadowBlur = 0; c.globalCompositeOperation = "source-over";
    };
  }

  /* 🫧 비눗방울 둥실 */
  function buildBubbles(S) {
    var P = [], n = Math.round(Math.max(26, Math.min(58, S.W * S.H / 15500)));
    function mk(init) { var r = rnd(8, 46); return { x: rnd(0, S.W), y: init ? rnd(0, S.H) : S.H + rnd(10, 130), r: r, vy: -rnd(26, 86) * (0.6 + r / 70), sw: rnd(10, 36), ph: rnd(0, TAU), sp: rnd(0.7, 1.8), hue: rnd(0, 360), hs: rnd(12, 44) }; }
    for (var i = 0; i < n; i++) P.push(mk(true));
    return function (dt) {
      var c = S.ctx; clearAll(S);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.y += p.vy * dt; p.ph += p.sp * dt; p.hue = (p.hue + p.hs * dt) % 360;
        if (p.y < -p.r - 24) { P[i] = mk(false); continue; }
        var x = p.x + Math.sin(p.ph) * p.sw;
        var g = c.createRadialGradient(x - p.r * 0.34, p.y - p.r * 0.36, p.r * 0.08, x, p.y, p.r);
        g.addColorStop(0, "rgba(255,255,255,.8)");
        g.addColorStop(0.2, "hsla(" + p.hue + ",100%,88%,.26)");
        g.addColorStop(0.68, "hsla(" + ((p.hue + 120) % 360) + ",100%,82%,.1)");
        g.addColorStop(0.9, "hsla(" + p.hue + ",100%,90%,.5)");
        g.addColorStop(1, "rgba(255,255,255,.88)");
        c.save(); c.shadowColor = "hsla(" + p.hue + ",100%,80%,.55)"; c.shadowBlur = 14;
        c.fillStyle = g; c.beginPath(); c.arc(x, p.y, p.r, 0, TAU); c.fill();
        c.shadowBlur = 0; c.strokeStyle = "hsla(" + p.hue + ",100%,93%,.72)"; c.lineWidth = Math.max(1, p.r * 0.05); c.stroke();
        c.fillStyle = "rgba(255,255,255,.88)"; c.beginPath(); c.ellipse(x - p.r * 0.38, p.y - p.r * 0.42, p.r * 0.22, p.r * 0.11, -0.6, 0, TAU); c.fill();
        c.restore();
      }
    };
  }

  /* ⚡ 번쩍이는 황금 코인·별 비 */
  function buildGold(S) {
    var P = [], sp = [], flash = [], accF = 0;
    var n = Math.round(Math.max(40, Math.min(84, S.W * S.H / 11000)));
    function mk(init) {
      var coin = Math.random() < 0.6, s = coin ? rnd(13, 27) : rnd(9, 21);
      return { x: rnd(0, S.W), y: init ? rnd(-S.H * 0.2, S.H) : -rnd(24, 150), s: s, vy: coin ? rnd(130, 260) : rnd(60, 135), vx: rnd(-30, 30), rot: rnd(0, TAU), vr: rnd(-3, 3), ph: rnd(0, TAU), vph: rnd(3, 7), coin: coin, em: Math.random() < 0.12 ? "⚡" : null };
    }
    for (var i = 0; i < n; i++) P.push(mk(true));
    for (var j = 0; j < 34; j++) sp.push({ x: rnd(0, S.W), y: rnd(0, S.H), r: rnd(1.2, 3.4), ph: rnd(0, TAU), sp: rnd(2.4, 6), vy: rnd(24, 70), hue: rnd(38, 54) });
    function star4(c, r, inner) {
      c.beginPath();
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, rr = k % 2 ? r * inner : r; var x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (k === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.closePath();
    }
    return function (dt, t) {
      var c = S.ctx; clearAll(S);
      var amb = c.createRadialGradient(S.W / 2, S.H * 0.15, 10, S.W / 2, S.H * 0.15, Math.max(S.W, S.H) * 0.85);
      amb.addColorStop(0, "rgba(255,216,70,.16)"); amb.addColorStop(0.55, "rgba(255,196,40,.05)"); amb.addColorStop(1, "rgba(255,196,40,0)");
      c.fillStyle = amb; c.fillRect(0, 0, S.W, S.H);
      accF += dt; if (accF >= 0.34) { accF = 0; flash.push({ x: rnd(S.W * 0.08, S.W * 0.92), y: rnd(S.H * 0.08, S.H * 0.75), r: rnd(16, 40), life: 0, max: 0.55 }); }
      c.globalCompositeOperation = "lighter";
      for (var i = 0; i < sp.length; i++) {
        var q = sp[i]; q.ph += q.sp * dt; q.y += q.vy * dt; if (q.y > S.H + 10) { q.y = -10; q.x = rnd(0, S.W); }
        var tw = 0.3 + 0.7 * Math.abs(Math.sin(q.ph));
        c.globalAlpha = tw; c.fillStyle = "hsl(" + q.hue + ",100%,82%)"; c.shadowColor = "hsl(" + q.hue + ",100%,62%)"; c.shadowBlur = 10;
        star4(c, q.r * (0.7 + tw * 0.7), 0.3); c.fill();
      }
      for (var f = flash.length - 1; f >= 0; f--) {
        var fl = flash[f]; fl.life += dt; if (fl.life >= fl.max) { flash.splice(f, 1); continue; }
        var fk = 1 - fl.life / fl.max;
        c.globalAlpha = fk; c.fillStyle = "#fff8d0"; c.shadowColor = "#ffd23d"; c.shadowBlur = 26;
        star4(c, fl.r * (1.5 - 0.5 * fk), 0.14); c.fill();
      }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.shadowBlur = 0;
      for (var p2 = 0; p2 < P.length; p2++) {
        var p = P[p2]; p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vr * dt; p.ph += p.vph * dt;
        if (p.y > S.H + 40) { P[p2] = mk(false); continue; }
        if (p.em) {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot * 0.4); c.font = Math.round(p.s * 1.9) + "px " + EMOJI_FONT; c.textAlign = "center"; c.textBaseline = "middle";
          c.shadowColor = "#ffd23d"; c.shadowBlur = 18; c.fillText(p.em, 0, 0); c.restore(); continue;
        }
        if (p.coin) {
          var rx = p.s * (0.28 + 0.72 * Math.abs(Math.cos(p.ph)));
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot * 0.35);
          var g = c.createLinearGradient(-p.s, -p.s, p.s, p.s);
          g.addColorStop(0, "#fff9cf"); g.addColorStop(0.35, "#ffd84d"); g.addColorStop(0.68, "#e0a400"); g.addColorStop(1, "#fff0a0");
          c.shadowColor = "rgba(255,200,40,.85)"; c.shadowBlur = 16;
          c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, p.s * 0.92, 0, 0, TAU); c.fill();
          c.shadowBlur = 0; c.strokeStyle = "rgba(160,100,0,.55)"; c.lineWidth = Math.max(1, p.s * 0.09); c.beginPath(); c.ellipse(0, 0, rx * 0.74, p.s * 0.68, 0, 0, TAU); c.stroke();
          c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.ellipse(-rx * 0.34, -p.s * 0.34, rx * 0.2, p.s * 0.16, -0.4, 0, TAU); c.fill();
          c.restore();
        } else {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 0.95;
          var sg = c.createRadialGradient(0, 0, 0, 0, 0, p.s);
          sg.addColorStop(0, "#fffdf0"); sg.addColorStop(0.45, "#ffe066"); sg.addColorStop(1, "rgba(255,190,20,.1)");
          c.fillStyle = sg; c.shadowColor = "#ffd23d"; c.shadowBlur = 14;
          star4(c, p.s, 0.34); c.fill(); c.restore();
        }
      }
    };
  }

  /* 💣 이모지 폭탄 */
  function buildEmojiBomb(S, opts) {
    var emo = emojiList(opts && opts.emoji);
    if (!emo.length) emo = ["💣", "💥"];
    var P = [], acc = 0.32, first = true;
    var k = Math.max(0.85, Math.min(2.2, Math.min(S.W, S.H) / 430));
    function burst(x, y, count, power) {
      for (var i = 0; i < count; i++) {
        var a = rnd(0, TAU), v = rnd(0.28, 1) * power;
        P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(38, 82) * k * rnd(0.8, 1.15), rot: rnd(0, TAU), vr: rnd(-5, 5), life: 0, max: rnd(1.3, 2.4), ch: pick(emo) });
      }
      if (P.length > 260) P.splice(0, P.length - 260);
    }
    return function (dt) {
      var c = S.ctx; clearAll(S);
      if (first) { first = false; burst(S.W / 2, S.H * 0.46, Math.round(rnd(20, 28)), S.H * 1.25); }
      acc += dt;
      if (acc >= 0.5) { acc = 0; burst(rnd(S.W * 0.12, S.W * 0.88), rnd(S.H * 0.18, S.H * 0.82), Math.round(rnd(7, 13)), S.H * rnd(0.75, 1.35)); }
      var drag = Math.exp(-0.95 * dt);
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i]; p.life += dt;
        if (p.life >= p.max) { P.splice(i, 1); continue; }
        p.vx *= drag; p.vy = p.vy * drag + 430 * k * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        var kf = p.life / p.max, al = kf > 0.68 ? Math.max(0, 1 - (kf - 0.68) / 0.32) : 1;
        if (al <= 0) continue;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = al;
        c.font = Math.round(p.r) + "px " + EMOJI_FONT; c.textAlign = "center"; c.textBaseline = "middle";
        c.shadowColor = "rgba(255,170,40,.55)"; c.shadowBlur = 14; c.fillText(p.ch, 0, 0); c.restore();
      }
    };
  }

  var BUILDERS = { snow: buildSnow, hearts: buildHearts, fireworks: buildFireworks, confetti: buildConfetti, sakura: buildSakura, stars: buildStars, bubbles: buildBubbles, gold: buildGold, emojibomb: buildEmojiBomb };

  /* ---------- 🚨 화면 흔들기 + 경고등 + 사이렌 ---------- */
  var AC = null, siren = null, sirenWanted = false, sirenGesture = null;
  function sirenStop() {
    sirenWanted = false;
    if (sirenGesture) { try { window.removeEventListener("pointerdown", sirenGesture, true); window.removeEventListener("keydown", sirenGesture, true); } catch (e) { } sirenGesture = null; }
    var s = siren; siren = null;
    if (!s) return;
    try { clearInterval(s.iv); } catch (e) { }
    try {
      var t = AC.currentTime;
      s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0.0001, t, 0.04);
      setTimeout(function () { try { s.o.stop(); s.o.disconnect(); s.g.disconnect(); } catch (e) { } }, 260);
    } catch (e) { }
  }
  function sirenStart() {
    sirenWanted = true;
    try {
      if (siren) return;
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      if (!AC) { try { AC = new A(); } catch (e) { return; } }
      var begin = function () {
        if (!sirenWanted || siren || !AC || AC.state !== "running") return;
        try {
          var o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
          o.type = "sawtooth"; lp.type = "lowpass"; lp.frequency.value = 1650; lp.Q.value = 1.2;
          o.connect(lp); lp.connect(g); g.connect(AC.destination);
          var now = AC.currentTime;
          g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.055, now + 0.08);
          var k = 0, sweep = function () {
            if (!siren) return;
            try { var t = AC.currentTime, hi = (k % 2 ? 1160 : 990), lo = (k % 2 ? 650 : 560); o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(lo, t); o.frequency.linearRampToValueAtTime(hi, t + 0.3); o.frequency.linearRampToValueAtTime(lo, t + 0.62); } catch (e) { }
            k++;
          };
          sweep(); var iv = setInterval(sweep, 620);
          o.start();
          siren = { o: o, g: g, iv: iv };
        } catch (e) { }
      };
      if (AC.state === "running") begin();
      else {
        try { var p = AC.resume(); if (p && p.then) p.then(begin).catch(function () { }); } catch (e) { }
        if (!sirenGesture) {
          sirenGesture = function () { if (!sirenWanted) return; try { AC.resume().then(begin).catch(function () { }); } catch (e) { } };
          window.addEventListener("pointerdown", sirenGesture, true);
          window.addEventListener("keydown", sirenGesture, true);
        }
      }
    } catch (e) { }
  }

  function runShake(opts) {
    var container = (opts && opts.container) || null;
    var target = container || document.body;
    var root = document.createElement("div");
    root.className = "onfx-root" + (container ? " onfx-in" : "");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = '<div class="onfx-alert"><span class="onfx-lamp l"></span><span>🚨 긴급 출동! 🚨</span><span class="onfx-lamp r"></span></div><div class="onfx-alert-glow"></div>';
    (container || document.body).appendChild(root);
    if (!RM()) { try { target.classList.add("onfx-shake"); } catch (e) { } }
    sirenStart();
    return function () {
      try { target.classList.remove("onfx-shake"); } catch (e) { }
      try { root.remove(); } catch (e) { }
      sirenStop();
    };
  }

  /* ---------- 📟 타자 치는 전광판 ---------- */
  function runBanner(text, opts) {
    var container = (opts && opts.container) || null;
    var ms = (opts && opts.typingMs) || 95;
    var root = document.createElement("div");
    root.className = "onfx-root" + (container ? " onfx-in" : "");
    root.setAttribute("aria-hidden", "true");
    var b = document.createElement("div"); b.className = "onfx-banner";
    var inner = document.createElement("div"); inner.className = "onfx-banner-in";
    var tag = document.createElement("span"); tag.className = "onfx-banner-tag"; tag.textContent = "📟 온결 전광판";
    var txt = document.createElement("span"); txt.className = "onfx-banner-text";
    var typed = document.createElement("span"); typed.className = "onfx-typed";
    var caret = document.createElement("span"); caret.className = "onfx-caret"; caret.textContent = "▌";
    txt.appendChild(typed); txt.appendChild(caret);
    inner.appendChild(tag); inner.appendChild(txt); b.appendChild(inner); root.appendChild(b);
    (container || document.body).appendChild(root);
    var timers = [];
    if (RM()) { typed.textContent = text; caret.style.display = "none"; }
    else {
      var cs = chars(text), i = 0;
      var tick = function () {
        if (i >= cs.length) return;
        var ch = cs[i++]; var sp = document.createElement("span"); sp.className = "onfx-ch"; sp.textContent = ch; typed.appendChild(sp);
        timers.push(setTimeout(tick, ms + (/[,.!?~]/.test(ch) ? ms * 1.7 : (ch === " " ? ms * 0.5 : 0))));
      };
      tick();
    }
    return { destroy: function () { for (var k = 0; k < timers.length; k++) clearTimeout(timers[k]); try { root.remove(); } catch (e) { } } };
  }

  /* ---------- 📟 실시간 타자 미러 전광판 (관리자가 친 글자 그대로 + 깜빡이는 커서) ---------- */
  function runBannerDirect(text, opts) {
    var container = (opts && opts.container) || null;
    var root = document.createElement("div");
    root.className = "onfx-root" + (container ? " onfx-in" : "");
    root.setAttribute("aria-hidden", "true");
    var b = document.createElement("div"); b.className = "onfx-banner onfx-banner-live";
    var inner = document.createElement("div"); inner.className = "onfx-banner-in";
    var tag = document.createElement("span"); tag.className = "onfx-banner-tag"; tag.textContent = "📟 온결 전광판";
    var txt = document.createElement("span"); txt.className = "onfx-banner-text";
    var typed = document.createElement("span"); typed.className = "onfx-typed";
    var caret = document.createElement("span"); caret.className = "onfx-caret"; caret.textContent = "▌";
    txt.appendChild(typed); txt.appendChild(caret);
    inner.appendChild(tag); inner.appendChild(txt); b.appendChild(inner); root.appendChild(b);
    (container || document.body).appendChild(root);
    function setText(t) {
      t = String(t == null ? "" : t).slice(0, 160);
      typed.textContent = t;
    }
    setText(text);
    return { live: true, setText: setText, destroy: function () { try { root.remove(); } catch (e) { } } };
  }

  /* ---------- 🎁 럭키박스 (탭하면 팡! 랜덤 칭호 당첨 카드) ---------- */
  function runLuckybox(opts) {
    opts = opts || {};
    var fxId = opts.fxId || ("local-" + Date.now());
    var already = false; try { already = !!(opts.isOpened && opts.isOpened(fxId)); } catch (e) { }
    if (already) return null;
    var container = opts.container || null;
    var root = document.createElement("div");
    root.className = "onfx-root" + (container ? " onfx-in" : "");
    root.setAttribute("aria-hidden", "true");
    var wrap = document.createElement("div"); wrap.className = "onfx-lbox-wrap";
    wrap.innerHTML = '<div class="onfx-lbox-rays" aria-hidden="true"></div><button type="button" class="onfx-lbox" aria-label="럭키박스 열기"><span class="onfx-lbox-box">🎁</span><span class="onfx-lbox-hint">👆 탭해서 열어보세요!</span></button>';
    root.appendChild(wrap);
    (container || document.body).appendChild(root);
    var btn = wrap.querySelector(".onfx-lbox");
    var opened = false, timers = [];
    function close() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers.length = 0; try { root.remove(); } catch (e) { } }
    btn.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (opened) return; opened = true;
      btn.classList.add("open"); try { btn.disabled = true; } catch (e) { }
      var pickd = pickLucky();
      var rec = { fxId: fxId, e: pickd.e, t: pickd.t, r: pickd.r, at: Date.now() };
      try { if (opts.onWin) opts.onWin(rec); } catch (e) { }
      var rar = LUCKY_RAR[rec.r] || LUCKY_RAR.common;
      var burst = document.createElement("div"); burst.className = "onfx-burst";
      var bcols = ["#ffd23d", "#ff3d7f", "#3dc9ff", "#9d6bff", "#3ddc97", "#ff8a3d", "#ffffff"];
      for (var i = 0; i < 28; i++) {
        var it = document.createElement("i"), a = rnd(0, TAU), d = rnd(70, 200);
        it.style.cssText = "--dx:" + (Math.cos(a) * d).toFixed(1) + "px;--dy:" + (Math.sin(a) * d).toFixed(1) + "px;--c:" + pick(bcols) + ";--r:" + Math.round(rnd(-560, 560)) + "deg;--d:" + rnd(0, 0.07).toFixed(2) + "s;width:" + Math.round(rnd(6, 13)) + "px;height:" + Math.round(rnd(6, 13)) + "px;" + (i % 3 ? "" : "border-radius:50%;");
        burst.appendChild(it);
      }
      wrap.appendChild(burst);
      timers.push(setTimeout(function () {
        try { btn.style.display = "none"; } catch (e) { }
        var card = document.createElement("div"); card.className = "onfx-lbox-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "럭키박스 당첨");
        card.style.setProperty("--lb", rar.color);
        card.innerHTML = '<span class="onfx-lbox-rar">' + rar.label + ' 칭호 당첨!</span><div class="onfx-lbox-em">' + esc(rec.e) + '</div><div class="onfx-lbox-tt">' + esc(rec.t) + '</div><div class="onfx-lbox-sub">오늘의 칭호로 설정됐어요! 설정에서 바꾸거나 해제할 수 있어요.</div><button type="button" class="onfx-lbox-ok">확인</button>';
        wrap.appendChild(card);
        var ok = card.querySelector(".onfx-lbox-ok");
        ok.addEventListener("click", function (ev2) { ev2.preventDefault(); ev2.stopPropagation(); close(); if (opts._done) opts._done(); });
      }, 360));
    });
    return function () { close(); };
  }

  /* ---------- 공개 동작 ---------- */
  function stopFx(ch) {
    ch = ch || "live"; var it = INST[ch]; if (!it || !it.fx) return;
    var rec = it.fx; it.fx = null;
    try { clearTimeout(rec.timer); } catch (e) { }
    try { rec.destroy(); } catch (e) { }
  }
  function stopBanner(ch) {
    ch = ch || "live"; var it = INST[ch]; if (!it || !it.banner) return;
    var b = it.banner; it.banner = null;
    try { b.destroy(); } catch (e) { }
  }
  function runCanvas(channel, type, opts) {
    if (RM()) return null;
    var S = surface(opts.container || null);
    var build = BUILDERS[type]; if (!build) { S.destroy(); return null; }
    var draw; try { draw = build(S, opts); } catch (e) { S.destroy(); return null; }
    if (!draw) { S.destroy(); return null; }
    var raf = 0, last = performance.now(), stopped = false;
    function step(now) {
      if (stopped) return;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      try { draw(dt, (now - (last - dt * 1000)) / 1000); } catch (e) { }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return function () { stopped = true; try { cancelAnimationFrame(raf); } catch (e) { } S.destroy(); };
  }
  function start(type, opts, ch) {
    ch = ch || "live"; opts = opts || {};
    var def = DEFMAP[type]; if (!def) return false;
    injectCss();
    var it = getInst(ch);
    stopFx(ch);
    var dur = (typeof opts.duration === "number" && isFinite(opts.duration)) ? opts.duration : 10;
    var rec = { type: type, destroy: null, stopAt: dur > 0 ? Date.now() + dur * 1000 : 0, timer: 0 };
    opts._done = function () { if (it.fx === rec) stopFx(ch); };
    var destroy;
    if (type === "shake") destroy = runShake(opts);
    else if (type === "luckybox") destroy = runLuckybox(opts);
    else destroy = runCanvas(ch, type, opts);
    if (!destroy) return false;
    rec.destroy = destroy;
    if (dur > 0) rec.timer = setTimeout(function () { if (it.fx === rec) stopFx(ch); }, Math.max(0, dur * 1000) + 30);
    it.fx = rec;
    return true;
  }
  function banner(text, opts, ch) {
    ch = ch || "live"; opts = opts || {};
    text = String(text == null ? "" : text).slice(0, 160);
    if (!text.trim()) return false;
    injectCss();
    var it = getInst(ch);
    stopBanner(ch);
    try {
      var b = runBanner(text, opts); it.banner = b; return true;
    } catch (e) { return false; }
  }
  function bannerDirect(text, opts, ch) {
    ch = ch || "live"; opts = opts || {};
    text = String(text == null ? "" : text).slice(0, 160);
    injectCss();
    var it = getInst(ch);
    if (it.banner && it.banner.live) { try { it.banner.setText(text); return true; } catch (e) { } }
    stopBanner(ch);
    try {
      var b = runBannerDirect(text, opts); it.banner = b; return true;
    } catch (e) { return false; }
  }
  function gsActive(g, now) {
    if (!g || !g.fx_type || !DEFMAP[g.fx_type]) return false;
    if (!g.fx_id) return false;
    var dur = Number(g.fx_duration) || 0;
    if (dur <= 0) return true;
    var at = Date.parse(g.fx_at || "");
    if (!isFinite(at)) return false;
    return at + dur * 1000 > (now || Date.now());
  }
  function remainingSec(g, now) {
    var dur = Number(g && g.fx_duration) || 0;
    if (dur <= 0) return 0;
    var at = Date.parse(g && g.fx_at || "");
    if (!isFinite(at)) return 0;
    return Math.max(0, (at + dur * 1000 - (now || Date.now())) / 1000);
  }

  window.ONFX = {
    DEFS: DEFS, EMOJI_PRESETS: EMOJI_PRESETS,
    LUCKY_TITLES: LUCKY_TITLES, LUCKY_RAR: LUCKY_RAR,
    rarity: function (r) { return LUCKY_RAR[r] || LUCKY_RAR.common; },
    rollLucky: pickLucky,
    def: function (id) { return DEFMAP[id] || null; },
    start: start, stop: stopFx, banner: banner, bannerDirect: bannerDirect, stopBanner: stopBanner,
    isRunning: function (ch) { var it = INST[ch || "live"]; return !!(it && it.fx); },
    hasBanner: function (ch) { var it = INST[ch || "live"]; return !!(it && it.banner); },
    runningType: function (ch) { var it = INST[ch || "live"]; return it && it.fx ? it.fx.type : null; },
    gsActive: gsActive, remainingSec: remainingSec,
    emojiList: emojiList, chars: chars, reduced: RM,
    stopAll: function () { for (var k in INST) { stopFx(k); stopBanner(k); } }
  };
})();
