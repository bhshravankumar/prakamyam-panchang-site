/* Ashta Chamma – the board, same-phone play, the computer and online rooms.
   The same frame as vaikunthapali.js (row, pop-ups, sounds, rooms); its own board, pieces and rules.
   Online: the phone that opened the room keeps the game. It sends "roll" (how the four shells fell) and "mv" (which piece), every phone
   plays them the same way, and the whole state follows after each. */
(function () {
  "use strict";
  var root = document.getElementById("vp");
  if (!root) return;
  var D = JSON.parse(document.getElementById("vpdata").textContent), W = D.s;
  var NS = "http://www.w3.org/2000/svg", PFX_ID = "prakamyam-ac-", END = 24;
  var COLORS = ["#A3271B", "#2B5C8A", "#2C6E49", "#BD7D08"];

  function $(id) { return document.getElementById(id); }
  function fmt(s) { var a = [].slice.call(arguments, 1), i = 0; return s.replace(/%[sd]/g, function () { return a[i++]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function mem(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function four() { var a = new Uint8Array(4); window.crypto.getRandomValues(a); return [].map.call(a, function (x) { return x & 1; }); }      // how the shells fall: 1 = mouth up
  function cid() { var c = mem("vp-cid"); if (!c) { c = Math.random().toString(36).slice(2, 10); mem("vp-cid", c); } return c; }

  /* ═════════ the board and the way round it ═════════
     Red's way: 0 = its house, 1–15 the outer ring (against the clock), 16–23 the inner ring (with the clock), 24 = panta, the middle. The others' is the same, turned a quarter each. */
  var WAY0 = [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -2], [-2, -2], [-2, -1], [-2, 0], [-2, 1], [-2, 2], [-1, 2], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [0, 0]];
  var WAY = [0, 1, 2, 3].map(function (s) { return WAY0.map(function (p) { for (var i = 0, q = p; i < s; i++) q = [q[1], -q[0]]; return [q[0] + 2, q[1] + 2]; }); });
  var HOME = WAY.map(function (w) { return w[0]; });
  function cellOf(s, n) { return WAY[s][n]; }
  function safe(c) { return c[0] === 2 && c[1] === 2 || HOME.some(function (h) { return h[0] === c[0] && h[1] === c[1]; }); }

  var svg = $("vpsvg"), cv = $("vpart"), ctx = cv.getContext("2d"), tv = $("actop"), top = tv.getContext("2d"), box = svg.parentNode, noteBox = $("acsay");
  var BW = 0, BH = 0, S0 = 0, OX = 0, CC = 0, MM = 0, MX = 0, MY = 0, MW = 0, MH = 0, WIDE = false, TALL = false, DPR = 1;      // the square of five by five, and the mat beside or below it where the shells fall
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
  function navH() { var n = document.querySelector(".nav"); return n && getComputedStyle(n).position === "sticky" ? n.offsetHeight : 0; }
  function side() { return window.matchMedia("(max-height:520px) and (orientation:landscape)").matches; }      // a phone held sideways: the row stands at the right of the board
  var art = "";
  var touched = false, SIDE = false;                       // until the first touch the page keeps itself at the game (fonts and the address bar move things)
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach(function (e) { window.addEventListener(e, function () { touched = true; }, { passive: true }); });
  function goGame(smooth) { var y = Math.max(0, box.getBoundingClientRect().top + window.pageYOffset - navH() - 5); window.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" }); }
  function size() {
    var dock = $("vpmore").parentNode; SIDE = side();
    var wide = document.documentElement.clientWidth - (SIDE ? dock.offsetWidth : 0), room = window.innerHeight - navH() - 6 - (SIDE ? 6 : dock.querySelector(".vp-row").offsetHeight + 2 + (parseFloat(getComputedStyle(dock).paddingBottom) || 0) + 6);
    var phone = wide < 600 && !SIDE, full = wide - (phone ? 8 : SIDE ? 12 : 32), mat = Math.max(62, Math.min(110, room * .14));
    WIDE = !phone && Math.min(room, full - 130) > Math.min(full, room - mat, 760); TALL = false;
    if (!WIDE) { S0 = Math.max(150, Math.min(full, room - mat, 760)); BW = phone ? full : S0; MH = Math.max(56, Math.min(room - S0, S0 * .7)); TALL = MH > 150; if (!TALL) MH = Math.min(MH, 118); BH = S0 + MH; MX = 0; MY = S0; MW = BW; }
    else { S0 = Math.max(150, Math.min(room, full - (SIDE ? 96 : 130))); MW = Math.min(full - S0, Math.max(SIDE ? 96 : 130, S0 * .42)); BW = S0 + MW; BH = S0; MX = S0; MY = 0; MH = S0; }
    BW = Math.round(BW); BH = Math.round(BH); OX = WIDE ? 0 : (BW - S0) / 2; MM = Math.max(6, S0 * .03); CC = (S0 - 2 * MM) / 5;
    root.classList.toggle("tight", !SIDE && room - BH < 34); box.style.minHeight = 0; box.style.width = BW + "px"; box.style.height = BH + "px"; box.style.marginLeft = Math.round((wide - BW) / 2 - root.getBoundingClientRect().left) + "px";
    DPR = Math.min(window.devicePixelRatio || 1, 2.5); svg.setAttribute("viewBox", "0 0 " + BW + " " + BH);
    [cv, tv].forEach(function (c) { var w = Math.round(BW * DPR), h = Math.round(BH * DPR); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; art = ""; } c.getContext("2d").setTransform(c.width / BW, 0, 0, c.height / BH, 0, 0); });
    var m = WIDE ? [MX + 6, MY + MH * .52, MW - 12, MH * .42] : TALL ? [MX + 8, MY + MH * .5, MW - 16, MH * .44] : [MX + MW * .48, MY, MW * .5, MH];
    noteBox.style.cssText = "left:" + m[0] + "px;top:" + m[1] + "px;width:" + m[2] + "px;height:" + m[3] + "px;font-size:" + Math.max(11.5, Math.min(WIDE || TALL ? 21 : 16, WIDE ? MW * .08 : TALL ? MH * .11 : MH * .17)) + "px";
  }
  function cx(c) { return OX + MM + (c + .5) * CC; }
  function cy(r) { return MM + (r + .5) * CC; }

  /* four boards: palm leaf (the site's own), wood, rice-flour on a red floor, chalk on a slate */
  var STY = [
    { bg: "#FCF5E3", ln: "#C9A46A", house: "#F2E4C0", ink: "#7A2E1A", sub: "#6E4F2E", ar: "rgba(160,120,60,.34)", hi: "rgba(201,138,18,.26)", ring: "#2E1C0E" },
    { bg: "#D3A468", ln: "#70441D", house: "rgba(96,54,20,.2)", ink: "#4A260C", sub: "#4A2A10", ar: "rgba(80,44,14,.3)", hi: "rgba(255,240,200,.45)", ring: "#2E1C0E" },
    { bg: "#9C4A30", ln: "#FFF6E6", house: "rgba(255,240,220,.1)", ink: "#FFF1D2", sub: "#FBE3C4", ar: "rgba(255,244,225,.34)", hi: "rgba(255,226,150,.3)", ring: "#FFF6DC", dark: 1 },
    { bg: "#35413E", ln: "#E9E8DD", house: "rgba(255,255,255,.07)", ink: "#F4F1E2", sub: "#DCDDD2", ar: "rgba(240,240,225,.28)", hi: "rgba(255,232,160,.25)", ring: "#FFF6DC", dark: 1 }];
  function paint(x, w, h, ox, sz, k, words) {
    var T = STY[k], m = Math.max(sz > 120 ? 6 : 3, sz * .03), C = (sz - 2 * m) / 5, seed = 11, i, X, t;
    function R() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    function G1() { return (R() + R() + R() - 1.5) / 1.5; }
    function px(c) { return ox + m + (c + .5) * C; } function py(r) { return m + (r + .5) * C; }
    x.fillStyle = T.bg; x.fillRect(0, 0, w, h);
    if (k === 1) for (i = 0; i < h; i += 1.6) {
      t = Math.sin(i * .07) + Math.sin(i * .023 + 2) + R() * .9; x.fillStyle = t > 0 ? "rgba(120,72,28," + (.03 + .035 * t) + ")" : "rgba(255,232,190," + (.04 - .03 * t) + ")";
      x.beginPath(); x.moveTo(0, i); for (X = 0; X <= 8; X++) x.lineTo(w * X / 8, i + Math.sin(X * 1.1 + i * .01) * 4); for (X = 8; X >= 0; X--) x.lineTo(w * X / 8, i + 1.7 + Math.sin(X * 1.1 + i * .01) * 4); x.fill();
    }
    if (k > 1) for (i = 0; i < w * h / 70; i++) { x.fillStyle = R() > .5 ? "rgba(255,235,210,.05)" : "rgba(0,0,0,.07)"; x.fillRect(R() * w, R() * h, 1.2, 1.2); }
    var lw = Math.max(1, sz * (k === 1 ? .0045 : .0035));
    function line(a, b, c, e, f) {
      if (k < 2) { x.strokeStyle = T.ln; x.lineWidth = lw * f; x.lineCap = "round"; x.beginPath(); x.moveTo(a, b); x.lineTo(c, e); x.stroke(); return; }
      var n = Math.hypot(c - a, e - b) / .8, z = lw * f * (k === 2 ? 1.05 : .9); x.fillStyle = T.ln;      // powder or chalk: many small grains
      for (var j = 0; j < n; j++) for (var q = 0; q < 2; q++) { x.globalAlpha = .35 + R() * .6; var g = .7 + R() * z * .6; x.fillRect(a + (c - a) * j / n + G1() * z * .7 - g / 2, b + (e - b) * j / n + G1() * z * .7 - g / 2, g, g); }
      x.globalAlpha = 1;
    }
    x.fillStyle = T.house; HOME.concat([[2, 2]]).forEach(function (p) { x.fillRect(px(p[0]) - C / 2, py(p[1]) - C / 2, C, C); });
    for (i = 0; i <= 5; i++) { var f = i % 5 ? 1 : 1.5; line(ox + m + i * C, m, ox + m + i * C, sz - m, f); line(ox + m, m + i * C, ox + sz - m, m + i * C, f); }
    HOME.forEach(function (p, s) {
      var a = px(p[0]), b = py(p[1]), z = C / 2, g = Math.max(1.5, C * .04); line(a - z, b - z, a + z, b + z, .8); line(a + z, b - z, a - z, b + z, .8);
      x.strokeStyle = COLORS[s]; x.lineWidth = g; x.strokeRect(a - z + g * .7, b - z + g * .7, C - g * 1.4, C - g * 1.4);
    });
    if (words) { x.textAlign = "center"; x.fillStyle = T.ink; x.font = C * .24 + "px Ramabhadra,Mandali,serif"; x.fillText(W.panta, px(2), py(2) - C * .14); }
  }

  /* four kinds of pieces: dots, turned wood, tamarind seeds, marbles. r = half the width */
  function mixc(h, to, k) { var n = parseInt(h.slice(1), 16); return "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v + (to - v) * k); }) + ")"; }
  function piece(x, X, Y, r, c, k) {
    var g; x.save(); x.translate(X, Y); x.scale(r, r); x.lineJoin = x.lineCap = "round";
    function oval(a, b, u, v, col) { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, u, v, 0, 0, 7); x.fill(); }
    if (k === 0) { oval(0, .13, 1.03, 1.03, "rgba(30,14,4,.25)"); oval(0, 0, 1, 1, c); x.strokeStyle = "#fff"; x.lineWidth = .17; x.stroke(); }
    else if (k === 1) {
      oval(.15, .95, 1.05, .4, "rgba(30,14,4,.3)"); g = x.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, mixc(c, 255, .25)); g.addColorStop(.4, c); g.addColorStop(1, mixc(c, 0, .35));
      x.beginPath(); x.moveTo(-.95, .95); x.quadraticCurveTo(-.95, .5, -.5, .35); x.quadraticCurveTo(-.22, 0, -.3, -.35); x.arc(0, -.82, .55, 2.2, .94); x.quadraticCurveTo(.22, 0, .5, .35); x.quadraticCurveTo(.95, .5, .95, .95); x.quadraticCurveTo(0, 1.25, -.95, .95); x.closePath();
      x.strokeStyle = "#fff"; x.lineWidth = .26; x.stroke(); x.fillStyle = g; x.fill(); oval(-.18, -1, .14, .11, "rgba(255,255,255,.5)");
    } else if (k === 2) {
      x.rotate(-.35); oval(.08, .16, 1.1, .86, "rgba(30,14,4,.28)"); x.beginPath(); x.moveTo(-1.05, -.1); x.bezierCurveTo(-1, -.75, -.35, -.9, .2, -.82); x.bezierCurveTo(.85, -.75, 1.1, -.35, 1.05, .15); x.bezierCurveTo(1, .75, .4, .88, -.15, .8); x.bezierCurveTo(-.75, .75, -1.1, .45, -1.05, -.1); x.closePath();
      g = x.createRadialGradient(-.3, -.4, .05, 0, 0, 1.2); g.addColorStop(0, mixc(c, 255, .35)); g.addColorStop(.5, c); g.addColorStop(1, mixc(c, 0, .45)); x.strokeStyle = "#fff"; x.lineWidth = .28; x.stroke(); x.fillStyle = g; x.fill();
      x.strokeStyle = mixc(c, 0, .4); x.lineWidth = .07; x.beginPath(); x.ellipse(0, 0, .62, .45, 0, 0, 7); x.stroke();
    } else {
      oval(.16, .22, 1, .95, "rgba(30,14,4,.32)"); g = x.createRadialGradient(-.3, -.35, .05, 0, 0, 1.05); g.addColorStop(0, mixc(c, 255, .8)); g.addColorStop(.3, mixc(c, 255, .25)); g.addColorStop(.75, c); g.addColorStop(1, mixc(c, 0, .45)); oval(0, 0, 1, 1, g);
      x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = .15; x.beginPath(); x.arc(0, 0, .62, .5, 1.7); x.stroke(); oval(-.36, -.42, .17, .12, "rgba(255,255,255,.9)");
    }
    x.restore();
  }
  function shell(g, X, Y, s, an, up) {       // a cowrie: mouth up, or its round back
    g.save(); g.translate(X, Y); g.rotate(an); g.scale(s, s); g.lineJoin = "round";
    g.beginPath(); g.moveTo(-.95, .02); g.bezierCurveTo(-.95, -.42, -.5, -.6, 0, -.68); g.bezierCurveTo(.6, -.76, 1, -.4, 1, 0); g.bezierCurveTo(1, .4, .6, .76, 0, .68); g.bezierCurveTo(-.5, .6, -.95, .46, -.95, .02);
    g.fillStyle = up ? "#FFFDF6" : "#D8B77E"; g.fill(); g.strokeStyle = "#7A5A34"; g.lineWidth = .07; g.stroke();
    if (up) {
      g.beginPath(); g.moveTo(-.86, .02); g.bezierCurveTo(-.4, -.2, .45, -.24, .9, -.06); g.bezierCurveTo(.5, .02, -.3, .1, -.86, .02); g.fillStyle = "#6B4423"; g.fill(); g.strokeStyle = "#B99A6A"; g.lineWidth = .05;
      for (var i = -4; i <= 4; i++) { var u = i * .16 + .04, v = .025 * Math.abs(i); g.beginPath(); g.moveTo(u, -.24); g.lineTo(u - .02, -.36 + v); g.moveTo(u, .14); g.lineTo(u + .02, .28 - v); g.stroke(); }
    } else { g.strokeStyle = "#F3E2BC"; g.lineWidth = .1; g.lineCap = "round"; g.beginPath(); g.ellipse(.05, -.02, .62, .4, 0, 3.6, 4.9); g.stroke(); }
    g.restore();
  }

  function drawBoard() {
    size(); var now = cv.width + "x" + cv.height + "/" + S.brd;
    if (art !== now) { art = now; paint(ctx, BW, BH, OX, S0, S.brd, true); root.style.setProperty("--ink2", STY[S.brd].ink); root.style.setProperty("--sub2", STY[S.brd].sub); }
    drawTop(); marks(); dieFace();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (BW) { art = ""; drawBoard(); if (!touched) goGame(); } });

  /* ═════════ pieces, shells, marks ═════════ */
  var G = null, busy = false, playing = false, slide = null, fall = { u: [0, 1, 0, 1], a: [.35, -.3, .2, -.4], o: 0 };      // slide = [player, piece, x, y] on its way; fall = how the shells lie now
  function spots(n, d) {                     // n things in one square: their places (shares of a square) and size
    if (n < 2) return { r: .22, p: [[0, 0]] };
    var cs = n < 5 ? 2 : n < 10 ? 3 : 4, rs = Math.ceil(n / cs), p = [];
    for (var i = 0; i < n; i++) { var row = Math.floor(i / cs), k = Math.min(cs, n - row * cs); p.push([(i % cs - (k - 1) / 2) * d / cs, (row - (rs - 1) / 2) * d / Math.max(2, rs)]); }
    return { r: Math.min(.155, d / cs * .37, d / Math.max(2, rs) * .37), p: p };
  }
  function lay() {                           // where every piece stands: [player, piece, x, y, r]
    var ps = G ? G.players : setup(), at = {}, out = [];
    ps.forEach(function (p, i) { p.pos.forEach(function (n, j) { if (slide && slide[0] === i && slide[1] === j) return; var c = cellOf(p.c, n), k = c[0] + "," + c[1]; (at[k] = at[k] || []).push([i, j]); }); });
    Object.keys(at).forEach(function (k) {
      var c = k.split(","), mid = k === "2,2", l = at[k], s = spots(l.length, mid ? .72 : .86);
      l.forEach(function (q, i) { out.push([q[0], q[1], cx(+c[0]) + s.p[i][0] * CC, cy(+c[1]) + (mid ? .2 + s.p[i][1] * .62 : s.p[i][1]) * CC, (mid ? Math.min(.1, s.r * .62) : s.r) * CC]); });
    });
    return out;
  }
  function setup() { var ps = []; kind8.forEach(function (k, c) { if (k) ps.push({ c: c, pos: [0, 0, 0, 0] }); }); return ps; }
  function drawTop() {
    var ps = G ? G.players : setup(), i, s, o; top.clearRect(0, 0, BW, BH);
    lay().sort(function (a, b) { return a[3] - b[3]; }).forEach(function (q) { piece(top, q[2], q[3], q[4], COLORS[ps[q[0]].c], S.pcs); });
    if (slide) piece(top, slide[2], slide[3], CC * .23, COLORS[ps[slide[0]].c], S.pcs);
    s = WIDE ? Math.min(MW * .15, MH * .07, 34) : TALL ? Math.min(MH * .15, MW * .082, 40) : Math.min(MH * .25, MW * .052, 24);
    o = WIDE ? [[-1.2, -1], [1.2, -1.1], [-1.1, 1.1], [1.25, 1]] : [[-3.15, 0], [-1.05, 0], [1.05, 0], [3.15, 0]];
    var X = WIDE || TALL ? MX + MW / 2 : MX + MW * .245, Y = WIDE ? MY + MH * .28 : MY + MH * (TALL ? .3 : .46);
    for (i = 0; i < 4; i++) shell(top, X + o[i][0] * s * 1.04, Y + o[i][1] * s * 1.2 - fall.o * s * (1 + (i % 2) * .6), s, fall.a[i], fall.u[i]);
  }
  function marks() {                         // under the pieces: small arrows along the way of the one who plays, the squares that can be reached, rings on the pieces that can move
    svg.innerHTML = ""; var T = STY[S.brd], going = G && G.started, p = going ? G.players[G.win !== null ? G.win : G.turn] : null, s = p ? p.c : Math.max(0, kind8.indexOf(1));
    if (!S.arr) for (var i = 1; i < END; i++) {
      var a = cellOf(s, i), b = cellOf(s, i + 1); if (i < 16 && i % 4 === 0) continue;
      var q = CC * .062, an = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      el("path", { d: "M" + -q + " 0H" + q + "M" + q * .25 + " " + -q * .62 + "L" + q + " 0L" + q * .25 + " " + q * .62, transform: "translate(" + cx(a[0]) + " " + cy(a[1]) + ") rotate(" + an + ")", fill: "none", stroke: T.ar, "stroke-width": Math.max(1, CC * .02), "stroke-linecap": "round", "stroke-linejoin": "round" });
    }
    if (!going || !G.th || busy || G.win !== null) return;
    var mineNow = canPick();
    G.th.o.forEach(function (j) { var t = target(p, j, G.th.v), c = cellOf(p.c, t); el("rect", { x: cx(c[0]) - CC * .46, y: cy(c[1]) - CC * .46, width: CC * .92, height: CC * .92, rx: CC * .05, fill: T.hi, stroke: T.ink, "stroke-opacity": .35, "stroke-width": 1.4 }); });
    if (mineNow) lay().forEach(function (z) { if (z[0] === G.turn && G.th.o.some(function (j) { return p.pos[j] === p.pos[z[1]]; })) el("circle", { "class": "vp-ring", cx: z[2], cy: z[3], r: z[4] * 1.3, fill: "none", stroke: T.ring, "stroke-width": Math.max(1.8, CC * .026) }); });
  }
  function dieFace() {                       // the button: four small shells, as they lie
    var b = $("vpdie"), c = $("acdie"), w = b.clientWidth || 70, g = c.getContext("2d"), n = Math.round(w * DPR); if (c.width !== n) c.width = c.height = n; g.setTransform(n / w, 0, 0, n / w, 0, 0); g.clearRect(0, 0, w, w);
    [[.3, .31, .5], [.7, .3, -.5], [.3, .7, -.4], [.7, .69, .6]].forEach(function (o, i) { shell(g, o[0] * w, o[1] * w, w * .185, o[2], fall.u[i]); });
  }
  function tween(ms, f) {                    // an animation that still ends when the page is hidden
    return new Promise(function (done) {
      var t0 = performance.now(), over = false; setTimeout(function () { if (!over) { over = true; f(1); done(); } }, ms + 300);
      (function step(now) { if (over) return; var u = Math.max(0, Math.min(1, (now - t0) / ms)); f(u); if (u < 1) requestAnimationFrame(step); else { over = true; done(); } })(t0);
    });
  }

  /* ═════════ the rules ═════════ */
  function rule(k) { return (G && G.r || {})[k] || 0; }
  function target(p, j, v) {                 // where piece j would stand after v squares; -1 = it cannot
    var a = p.pos[j], n = a + v, big = v === 4 || v === 8;
    if (a === END || a === 0 && rule("beg") && !big) return -1;
    if (a < 16 && n > 15 && !p.kills && !rule("kil")) return n % 16;      // nobody caught yet: round the outer ring again
    return n > END ? -1 : n;
  }
  function options(p, v) {                   // pieces that can move; several on one square count once
    var seen = {}, o = []; p.pos.forEach(function (a, j) { if (seen[a] || target(p, j, v) < 0) return; seen[a] = 1; o.push(j); }); return o;
  }
  function caught(p, t) {                    // whom a piece landing there would catch: [player, piece] …
    var c = cellOf(p.c, t), l = []; if (safe(c)) return l;
    G.players.forEach(function (q, i) { if (q !== p) q.pos.forEach(function (n, j) { var d = cellOf(q.c, n); if (d[0] === c[0] && d[1] === c[1]) l.push([i, j]); }); }); return l;
  }
  function best(p, v) {                      // the computer's choice
    var top_ = -1e9, pick = -1;
    function risk(n) {                       // how many rivals stand where one throw would catch a piece here
      var c = cellOf(p.c, n), r = 0; if (safe(c)) return 0;
      G.players.forEach(function (q) { if (q !== p) q.pos.forEach(function (a, j) { [1, 2, 3, 4, 8].forEach(function (w) { var t = target(q, j, w); if (t < 0) return; var d = cellOf(q.c, t); if (d[0] === c[0] && d[1] === c[1]) r += w === 2 ? 1.5 : w === 4 || w === 8 ? .5 : 1; }); }); }); return r;
    }
    options(p, v).forEach(function (j) {
      var a = p.pos[j], t = target(p, j, v), k = caught(p, t).length, s = t * .6 + k * 70 + (k && !p.kills ? 40 : 0) + (t === END ? 60 : 0) + (a < 16 && t > 15 ? 25 : 0) + (safe(cellOf(p.c, t)) ? 16 : 0) - (t < a ? 22 : 0) + (risk(a) - risk(t)) * (6 + a * .5) + Math.random() * 3;
      if (s > top_) { top_ = s; pick = j; }
    });
    return pick;
  }

  /* ═════════ the row at the foot of the screen: colours, shells, words ═════════ */
  var mode = "local", me = cid(), sayT = 0, autoT = 0;       // mode: local | host | guest
  var kind8 = [1, 0, 2, 0];                                   // this phone's game: what each colour is – 0 not playing, 1 a person, 2 the computer
  try { var sv = JSON.parse(mem("ac-kinds") || "null"); if (sv && sv.length === 4 && okKinds(sv)) kind8 = sv; } catch (e) { /* ok */ }
  var S = { brd: 0, pcs: 0, snd: 0, arr: 0, beg: 0, kil: 0, cap: 0, tri: 0, fast: 0, intro: 0 }, RULES = ["beg", "kil", "cap", "tri"];      // 0 = the way most people play, and the site's plain look
  try { var ss = JSON.parse(mem("ac-set") || "{}"); for (var sk in S) if (ss[sk] > 0 && ss[sk] < (sk === "brd" || sk === "pcs" ? 4 : 2)) S[sk] = ss[sk] | 0; } catch (e) { /* ok */ }
  var names = ["", "", "", ""], mine = clean(mem("vp-myname"));
  try { (JSON.parse(mem("ac-names") || "[]") || []).slice(0, 4).forEach(function (n, i) { names[i] = clean(n); }); } catch (e) { /* ok */ }
  function clean(n) { return String(n || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 14); }
  function rules() { var r = {}; RULES.forEach(function (k) { r[k] = S[k]; }); return r; }
  function who(p) { return p.n || (p.bot ? W.kinds[2] : W.colors[p.c]); }

  /* sounds: the shells use a real recording of a throw, the rest are made here; silent until the first touch (browsers want that) */
  var AC = null, noise = null, diceRaw = null, diceBuf = null, diceSrc = null;
  if (window.fetch && (window.AudioContext || window.webkitAudioContext)) window.addEventListener("load", function () { fetch(root.dataset.dice).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (a) { diceRaw = a; if (AC) decode(); }).catch(function () { /* the game goes on without it */ }); });
  function decode() { if (!diceRaw || diceBuf) return; var a = diceRaw; diceRaw = null; AC.decodeAudioData(a, function (b) { diceBuf = b; }, function () { /* no sound */ }); }
  function diceSound(from) {                   // once for each throw: the shake, then the dice on the table half a second in
    if (!diceBuf) return; if (diceSrc) try { diceSrc.stop(); } catch (e) { /* over */ }
    var g = AC.createGain(); g.gain.value = .8; diceSrc = AC.createBufferSource(); diceSrc.buffer = diceBuf; diceSrc.connect(g); g.connect(AC.destination); diceSrc.start(0, from);
  }
  function wake() {
    if (S.snd) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
      decode(); if (!noise) { noise = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    } catch (e) { AC = null; }
  }
  document.addEventListener("pointerdown", wake); document.addEventListener("keydown", wake);
  function tone(f0, f1, at, len, vol, type) { var t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + .02); }
  function hiss(f, at, len, vol, qf) { var t = AC.currentTime + at, b = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); b.buffer = noise; l.type = "bandpass"; l.frequency.value = f; l.Q.value = qf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); b.connect(l); l.connect(g); g.connect(AC.destination); b.start(t, Math.random() * .2, len + .02); }
  function snd(k, i) {
    if (S.snd || !AC || AC.state !== "running" || document.hidden) return;
    try {
      if (k === "dice") diceSound(S.fast ? .48 : 0);
      else if (k === "step") { tone(440 + i * 34, 300 + i * 24, 0, .07, .2, "triangle"); hiss(2200, 0, .02, .16, 2); }
      else if (k === "up") [523, 587, 659, 784, 880, 1047].forEach(function (f, n) { tone(f, f, n * .11, .26, .15, "triangle"); });
      else if (k === "down") { tone(620, 95, 0, 1, .16, "sawtooth"); hiss(5200, 0, .55, .16, .8); }
      else if (k === "win") [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, n) { tone(f, f, n * .14, .4, .17, "triangle"); });
      else if (k === "turn") { tone(880, 880, 0, .22, .16); tone(1175, 1175, .13, .34, .16); }
      else if (k === "no") tone(220, 160, 0, .22, .14, "triangle");
    } catch (e) { /* never in the way of the game */ }
  }

  function okKinds(k) { return k.filter(function (x) { return x; }).length > 1 && k.indexOf(1) > -1; }
  function newP(c, o) { var p = { c: c, pos: [0, 0, 0, 0], kills: 0 }; for (var k in o) p[k] = o[k]; return p; }
  function fresh(players) { return { players: players, turn: 0, win: null, started: false, seq: 0, last: "", run: 0, th: null, r: rules() }; }
  function nm(p) { return W.colors[p.c]; }
  function idle() { return busy ? wait(80).then(idle) : Promise.resolve(); }

  function tell(m, kind, ms) {                   // the row opens by one line; it closes by itself when ms is given
    clearTimeout(sayT); $("vpsay").className = kind || ""; if (m) $("vpsay").textContent = m; $("vpmore").classList.toggle("on", !!m);
    if (ms) sayT = setTimeout(function () { $("vpmore").classList.remove("on"); }, ms);
  }
  function note(a, b, c) {                   // the words on the mat: big, small
    var h = "<b" + (c === undefined ? "" : ' style="--c:' + COLORS[c] + '" class="t"') + ">" + esc(a) + "</b><span>" + esc(b || "") + "</span>"; if (noteBox.h !== h) { noteBox.h = h; noteBox.innerHTML = h; }
  }
  function pass() { G.turn = (G.turn + 1) % G.players.length; G.run = 0; }
  async function play(u) {                   // the same on every phone: the shells fall, and what may move is known
    busy = playing = true; introOff(); tell(""); G.th = null; render(); snd("dice");
    var p = G.players[G.turn], v = u[0] + u[1] + u[2] + u[3] || 8, big = v === 4 || v === 8, sp = (p.bot ? .7 : 1) * (S.fast ? .5 : 1), end = [.35, -.3, .2, -.4], msg = "";
    note(W.throwing, "");
    await tween(S.fast ? 260 : 560, function (t) {
      fall.o = Math.abs(Math.sin(t * Math.PI * (S.fast ? 1 : 2))) * (1 - t * .5) * .9;
      fall.u = t < 1 ? [0, 1, 2, 3].map(function (i) { return Math.floor(t * 12 + i * 1.7) % 2; }) : u.slice(); fall.a = end.map(function (a, i) { return a + (1 - t) * (9 + i * 2) * (i % 2 ? 1 : -1); }); drawTop(); dieFace();
    });
    fall.o = 0; G.u = u; G.run = big ? (G.run || 0) + 1 : 0;
    var dead = big && G.run >= 3 && !rule("tri"), o = dead ? [] : options(p, v); note(W.thr[v], dead ? W.third : o.length ? "" : W.stuck, p.c);
    await wait(S.fast ? 220 : 520);
    if (!o.length) { msg = dead ? W.third : fmt(W.nomove, nm(p), W.thr[v]); snd("no"); await wait(700 * sp); if (dead || !big) pass(); }
    else G.th = { u: u, v: v, x: big, o: o };
    G.last = msg; G.seq++; busy = playing = false; render();
  }
  async function move(j) {                   // one piece walks, square by square
    if (!G.th) return;
    busy = playing = true; var p = G.players[G.turn], v = G.th.v, a = p.pos[j], from0 = a, t = target(p, j, v), in_ = p.kills || rule("kil"), sp = (p.bot ? .75 : 1) * (S.fast ? .45 : 1), big = G.th.x, i, msg = "", from = lay().filter(function (q) { return q[0] === G.turn && q[1] === j; })[0] || [0, 0, cx(2), cy(2)];
    var at = [from[2], from[3]]; G.th = null; slide = [G.turn, j, at[0], at[1]]; render();
    for (i = 0; i < v; i++) {
      a = a === 15 && !in_ ? 0 : a + 1; var c = cellOf(p.c, a), to = [cx(c[0]), cy(c[1])]; snd("step", i);
      await tween(150 * sp, function (s) { slide[2] = at[0] + (to[0] - at[0]) * s; slide[3] = at[1] + (to[1] - at[1]) * s - Math.sin(s * Math.PI) * CC * .1; drawTop(); });
      at = to; await wait(35 * sp);
    }
    var hit = caught(p, t); p.pos[j] = t; slide = null;
    if (hit.length) {
      p.kills += hit.length; snd("down"); msg = fmt(W.hit, nm(p), nm(G.players[hit[0][0]])); note(W.hitbig, msg, p.c);
      await Promise.all(hit.slice(0, 1).map(function (q) { var z = G.players[q[0]], h = cellOf(z.c, 0); slide = [q[0], q[1], at[0], at[1]]; hit.slice(1).forEach(function (y) { G.players[y[0]].pos[y[1]] = 0; }); return tween(620 * sp, function (s) { slide[2] = at[0] + (cx(h[0]) - at[0]) * s; slide[3] = at[1] + (cy(h[1]) - at[1]) * s - Math.sin(s * Math.PI) * CC * .5; drawTop(); }).then(function () { z.pos[q[1]] = 0; slide = null; }); }));
    } else if (t === END) { snd("up"); msg = fmt(W.home, nm(p)); }
    else if (t < from0) msg = W.round;
    if (p.pos.every(function (n) { return n === END; })) { G.win = G.turn; msg = fmt(W.win, nm(p)); snd("win"); }
    else if (!(big || hit.length && !rule("cap"))) pass();
    G.last = msg; G.seq++; drawTop(); if (msg) await wait(450 * sp); busy = playing = false; render();
  }

  /* who is who: for two seconds as a game begins – every colour with its name, in the order of play */
  var introT = 0, introDone = null;
  function intro() {
    if (S.intro || !G) return Promise.resolve();
    $("vpintro").innerHTML = G.players.map(function (p) { return '<div class="vp-who">' + chip(p.c, { text: p.bot ? BOT : MAN }) + "<b>" + esc(who(p)) + "</b>" + (mode !== "local" && p.id === me ? "<small>" + W.you + "</small>" : "") + "</div>"; }).join("");
    $("vpintro").hidden = false;
    return new Promise(function (r) { introDone = r; introT = setTimeout(introOff, 2300); render(); });
  }
  function introOff() { clearTimeout(introT); $("vpintro").hidden = true; if (introDone) { var f = introDone; introDone = null; f(); if (!busy) render(); } }
  $("vpintro").onclick = introOff;

  function myTurn() {                        // is it this phone that plays now?
    if (busy || introDone || !G || !G.started || G.win !== null) return false;
    var p = G.players[G.turn]; if (mode === "local") return !p.bot;
    if (mode === "guest" && !linked) return false;
    return p.id === me || (mode === "host" && !!p.off);
  }
  function canRoll() { return G ? myTurn() && !G.th : mode === "local" && !busy && !introDone; }
  function canPick() { return !!(G && G.th) && G.th.o.length > 1 && myTurn(); }
  function roll() { var u = four(); if (mode === "host") hostSend({ t: "roll", u: u }); play(u).then(sync); }      // the phone that keeps the game throws …
  function go(j) { if (mode === "host") hostSend({ t: "mv", i: j }); move(j).then(sync); }                             // … and moves
  function sync() { if (mode === "host" && G) hostSend({ t: "state", g: G }); }
  function auto() {                          // a single possible move is made at once; the computer plays by itself; someone who has left gets 20 seconds, after that their turns pass quickly until they are back
    clearTimeout(autoT);
    if (!G || !G.started || G.win !== null || busy || introDone || mode === "guest") return;
    var p = G.players[G.turn], seq = G.seq, one = G.th && G.th.o.length === 1, t = one ? 260 : p.bot ? (G.th ? 420 : 620) : mode === "host" && p.off ? (p.missed ? 1800 : 20000) : 0;
    if (t) autoT = setTimeout(function () {
      if (busy || !G || G.seq !== seq || G.players[G.turn] !== p || !(one || p.bot || p.off)) return; if (p.off && !one) p.missed = 1;
      if (G.th) go(one ? G.th.o[0] : best(p, G.th.v)); else roll();
    }, t);
  }
  function ask(m) {                          // a guest's wish goes to the room's phone
    var seq = G.seq; send(m); busy = true; render(); setTimeout(function () { if (busy && G && G.seq === seq && !playing) { busy = false; render(); } }, 6000);
  }
  $("vpdie").onclick = function () {
    closePops();
    if (!canRoll()) return;
    var bx = box.getBoundingClientRect(); if (bx.top < navH() || bx.bottom > (SIDE ? window.innerHeight : $("vpdie").getBoundingClientRect().top)) goGame(true);
    if (!G) {
      var ps = []; kind8.forEach(function (k, c) { if (k) ps.push(newP(c, { bot: k === 2, n: names[c] })); });
      G = fresh(ps); G.started = true; while (G.players[G.turn].bot) G.turn++;
      intro().then(function () { if (G && G.started && !busy && mode === "local") roll(); }); return;
    }
    if (mode === "guest") ask({ t: "roll" }); else roll();
  };
  box.addEventListener("click", function (e) {           // choose a piece: the nearest of those that can move, or the square it would reach
    closePops(); if (!canPick()) return;
    var b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, p = G.players[G.turn], m = CC * .62, hit = -1;
    lay().forEach(function (q) { if (q[0] !== G.turn) return; var d = Math.hypot(q[2] - x, q[3] - y); if (d < m) G.th.o.forEach(function (j) { if (p.pos[j] === p.pos[q[1]]) { m = d; hit = j; } }); });
    if (hit < 0) G.th.o.forEach(function (j) { var c = cellOf(p.c, target(p, j, G.th.v)); if (Math.abs(cx(c[0]) - x) < CC / 2 && Math.abs(cy(c[1]) - y) < CC / 2) hit = j; });
    if (hit < 0) return;
    if (mode === "guest") ask({ t: "mv", i: hit }); else go(hit);
  });

  var MAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4.3"/><path d="M3.8 21c0-5 3.4-7.8 8.2-7.8s8.2 2.8 8.2 7.8z"/></svg>',
    BOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2h2v4h5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h5zM8 10.5a1.8 1.8 0 1 0 .01 0zM16 10.5a1.8 1.8 0 1 0 .01 0zM8 16v1.5h8V16z" fill-rule="evenodd"/></svg>';
  function chip(c, o) {
    return '<button type="button" class="vp-c' + (o.cls || "") + '" data-c="' + c + '" style="--c:' + COLORS[c] + '"' + (o.who ? "" : o.pressed === undefined ? " disabled" : ' aria-pressed="' + o.pressed + '"') + ' aria-label="' + esc(W.colors[c] + (o.label || "")) + '">' + (o.text || "") + "</button>";
  }
  function render() {
    var d = $("vpdie"), going = G && G.started, h = "", turn = going ? G.players[G.win !== null ? G.win : G.turn] : null, c = turn ? turn.c : mode !== "local" && G ? G.players[0].c : kind8.indexOf(1);
    if (!going && mode !== "local" && G) h = G.players.map(function (q) { return chip(q.c, { cls: q.id === me ? " me" : "", label: q.id === me ? " (" + W.you + ")" : "" }); }).join("");
    else if (!going) for (var i = 0; i < 4; i++) { var kd = kind8[i]; h += chip(i, { pressed: !!kd, cls: kd ? " set" : "", text: kd === 1 ? MAN : kd === 2 ? BOT : "+", label: " – " + W.kinds[kd] }); }
    else h = G.players.map(function (q, i) {            // in the game: how many pieces are home, whose turn it is
      var n = q.pos.filter(function (x) { return x === END; }).length;
      return chip(q.c, { cls: (q === turn ? " cur" : "") + (q.off ? " off" : "") + (mode !== "local" && q.id === me ? " me" : ""), who: 1, text: (G.win === i ? "★" : n + "/4") + (q.bot ? "<i>" + BOT + "</i>" : ""), label: (q.n ? " – " + q.n : "") + (q.bot ? " – " + W.kinds[2] : "") + " – " + n + "/4" + (mode !== "local" && q.id === me ? " (" + W.you + ")" : "") + (q.off ? " (" + W.off + ")" : "") });
    }).join("");
    if (h !== render.h) { $("vpcols").innerHTML = h; render.h = h; }
    d.style.setProperty("--c", COLORS[c]);
    var can = canRoll();
    d.disabled = !can; d.classList.toggle("ask", can); d.classList.toggle("idle", !can && !busy);
    if (going && mode !== "local" && turn.id === me && (can || canPick()) && render.rang !== G.turn + "/" + G.seq && !G.th) { render.rang = G.turn + "/" + G.seq; snd("turn"); }
    if (!going) note(W.throwit, mode === "local" ? "" : W.waiting);
    else if (!busy) {
      var own = mode === "local" ? !turn.bot : turn.id === me;
      if (G.win !== null) note(W.winbig, fmt(W.win, nm(turn)), turn.c);
      else if (G.th) note(W.thr[G.th.v], own && G.th.o.length > 1 ? W.choose : G.th.x ? W.more : "", turn.c);
      else note(mode !== "local" && own ? W.yours : fmt(W.turn, nm(turn)), G.last || (own ? W.throwit : mode === "host" && turn.off ? W.offroll : ""), turn.c);
    }
    $("vpnew").disabled = mode === "guest" || !going;
    if (!busy && G && G.u) { fall.u = G.u; dieFace(); }
    drawTop(); marks(); auto();
  }
  $("vpcols").onclick = function (e) {          // before the game: a person → the computer → not playing → …
    var b = e.target.closest(".vp-c"); if (!b || b.disabled) return;
    if (G && G.started) { var gp = G.players.filter(function (x) { return x.c === +b.dataset.c; })[0]; if (gp && !busy) tell(W.colors[gp.c] + (gp.n || gp.bot ? " – " + who(gp) : "") + " · " + fmt(W.homes, gp.pos.filter(function (x) { return x === END; }).length), "", 2600); return; }
    if (G || mode !== "local") return;
    var c = +b.dataset.c, k = kind8.slice(), n = 0;
    do { k[c] = (k[c] + 1) % 3; n++; } while (!okKinds(k) && n < 3);
    if (k[c] === kind8[c]) { tell(W.needtwo, "", 3000); return; }
    kind8 = k; mem("ac-kinds", JSON.stringify(k)); render(); tell(W.colors[c] + " – " + W.kinds[k[c]], "", 2600);
    var f = $("vpcols").querySelector('[data-c="' + c + '"]'); if (f) f.focus({ preventScroll: true });
  };
  function reset() {
    if (mode === "host") { G.players.forEach(function (p) { p.pos = [0, 0, 0, 0]; p.kills = 0; p.missed = 0; }); G.turn = 0; G.win = null; G.run = 0; G.th = null; G.last = ""; G.seq++; sync(); tell(""); render(); intro(); return; }
    mode = "local"; G = null; tell(W.hint, "", 9000); render();
  }
  $("vpnew").onclick = function () {
    if (busy) return; closePops();
    if (G && G.win !== null) { reset(); return; }
    tell(W.again); var y = document.createElement("button"); y.type = "button"; y.textContent = W.yes; y.onclick = function () { if (!busy) reset(); }; $("vpsay").appendChild(y);
    sayT = setTimeout(function () { $("vpmore").classList.remove("on"); }, 6000);
  };
  /* ═════════ the pop-ups: how to play (hover or tap), online room (tap) ═════════ */
  var pops = [["vphelpb", "vphelp"], ["vpnetb", "vpnet"], ["vpsetb", "vpset"]], hov = 0, pinned = "";
  function openPop(id) { pops.forEach(function (p) { var on = p[1] === id; $(p[1]).hidden = !on; $(p[0]).setAttribute("aria-expanded", on); }); }
  function closePops() { pinned = ""; openPop(""); }
  pops.forEach(function (p) {
    $(p[0]).onclick = function () { if (pinned === p[1]) closePops(); else { pinned = p[1]; openPop(p[1]); if (p[1] === "vpnet") netOpen(); if (p[1] === "vpset") setDraw(); } };
    $(p[1]).querySelector(".vp-x").onclick = function () { closePops(); $(p[0]).focus(); };
  });
  [$("vphelpb"), $("vphelp")].forEach(function (x) {
    x.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; clearTimeout(hov); if (!pinned) openPop("vphelp"); });
    x.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse" || pinned) return; hov = setTimeout(function () { if (!pinned) openPop(""); }, 260); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePops(); });
  document.addEventListener("pointerdown", function (e) { if (pinned && !e.target.closest(".vp-pop,.vp-tab")) closePops(); });
  /* settings: two rows of pictures (boards, pieces), then the choices */
  function look(k, n, f) {                   // a row of four small pictures
    var d = document.createElement("div"); d.className = "ac-look"; d.innerHTML = "<span>" + esc(n[0]) + "</span><div>" + [0, 1, 2, 3].map(function (i) { return '<button type="button" data-k="' + k + '" data-v="' + i + '" aria-pressed="' + (S[k] === i) + '"><canvas width="128" height="128"></canvas>' + esc(n[i + 1]) + "</button>"; }).join("") + "</div>";
    [].forEach.call(d.querySelectorAll("canvas"), function (c, i) { var g = c.getContext("2d"); g.scale(2, 2); f(g, i); }); return d;
  }
  function setDraw() {
    var g = mode === "local" ? null : G, h = "", o = $("vpopts");
    W.set.forEach(function (o) {
      var r = RULES.indexOf(o[0]) > -1, v = r && g ? (g.r || {})[o[0]] || 0 : S[o[0]], dis = r && mode === "guest";
      h += '<div class="vp-opt"><span id="vo-' + o[0] + '">' + esc(o[1]) + '</span><div role="group" aria-labelledby="vo-' + o[0] + '">' + [2, 3].map(function (i) { return '<button type="button" data-k="' + o[0] + '" data-v="' + (i - 2) + '" aria-pressed="' + (v === i - 2) + '"' + (dis ? " disabled" : "") + ">" + esc(o[i]) + "</button>"; }).join("") + "</div></div>";
    });
    o.innerHTML = h; o.insertBefore(look("pcs", W.pcs, function (x, i) { x.fillStyle = "#FCF5E3"; x.fillRect(0, 0, 64, 64); [[21, 23], [43, 23], [21, 45], [43, 45]].forEach(function (q, k) { piece(x, q[0], q[1], 8.5, COLORS[k], i); }); }), o.firstChild);
    o.insertBefore(look("brd", W.brd, function (x, i) { paint(x, 64, 64, 0, 64, i, false); }), o.firstChild);
    $("vprnote").hidden = mode !== "guest"; $("vpnames").hidden = mode !== "local"; if (mode !== "local") return;
    $("vpnamelist").innerHTML = kind8.map(function (k, c) { return k ? '<label class="vp-nm">' + chip(c, { text: k === 2 ? BOT : MAN }) + '<input type="text" maxlength="14" autocomplete="off" data-c="' + c + '" value="' + esc(names[c]) + '" placeholder="' + esc(k === 2 ? W.kinds[2] : W.colors[c]) + '" aria-label="' + esc(W.colors[c]) + '"></label>' : ""; }).join("");
  }
  $("vpopts").onclick = function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    var k = b.dataset.k; S[k] = +b.dataset.v; mem("ac-set", JSON.stringify(S)); if (k === "snd") { wake(); setTimeout(function () { snd("turn"); }, 60); }
    if (RULES.indexOf(k) > -1) { var g = room() || (mode === "local" ? G : null); if (G && mode === "local") G.r = rules(); if (L) L.r = rules(); if (g) g.r = rules(); if (mode === "host") idle().then(function () { hostSend({ t: "state", g: G }); }); }
    if (k === "brd" || k === "pcs" || k === "arr") drawBoard();
    var keep = $("vpset").scrollTop; setDraw(); $("vpset").scrollTop = keep; var f = $("vpopts").querySelector('[data-k="' + k + '"][data-v="' + S[k] + '"]'); if (f) f.focus({ preventScroll: true });
  };
  $("vpnamelist").addEventListener("input", function (e) {
    var c = +e.target.dataset.c; names[c] = clean(e.target.value); mem("ac-names", JSON.stringify(names));
    if (G && mode === "local") { G.players.forEach(function (p) { if (p.c === c) p.n = names[c]; }); if (!busy) render(); }
  });
  function showGame() { closePops(); $("vpmore").classList.remove("on"); render(); }

  /* ═════════ other phones: one panel – this phone's room (code, link, who has joined, start) and a box for someone else's code ═════════ */
  var host = null, L = null, conns = [], code = "";            // the room this phone keeps: its line, its waiting list, the phones in it
  var net = null, gpeer = null, linked = false, J = 0, heard = 0, until = 0;      // a room this phone has joined; J = a number that makes older tries harmless
  function say(m) { $("vpmsg").textContent = m || ""; }
  function peerLib() {
    return new Promise(function (ok, no) {
      if (window.Peer) return ok();
      var s = document.createElement("script"); s.src = root.dataset.peer; s.onload = ok; s.onerror = function () { s.remove(); no(); }; document.head.appendChild(s);
    });
  }
  function newCode() { var A = "ABCDEFGHJKMNPQRSTUVWXYZ", a = new Uint32Array(4); window.crypto.getRandomValues(a); return [].map.call(a, function (x) { return A[x % A.length]; }).join(""); }
  function roomLink() { return location.origin + location.pathname + "?room=" + code; }
  function room() { return mode === "host" ? G : L; }
  function send(m) { if (net && net.open) try { net.send(m); } catch (e) { /* gone */ } }
  function hostSend(m) { conns.forEach(function (c) { if (c.open) try { c.send(m); } catch (e) { /* gone */ } }); }
  function drop(p) { if (p) try { p.destroy(); } catch (e) { /* ok */ } }

  function panel() {                         // everything in the panel, from where things stand now
    var g = mode === "guest" ? G : room(), n = g ? g.players.length : 0, on = !!g && g.started;
    $("vproom").hidden = !g; $("vpjoinbox").hidden = mode !== "local"; $("vpleave").hidden = mode === "local";
    $("vpstart2").hidden = mode === "guest" || on; $("vpstart2").disabled = n < 2; $("vpnowait").hidden = mode === "guest" || on;
    if (!g) return;
    $("vpcodebig").textContent = code; $("vpwa").href = "https://wa.me/?text=" + encodeURIComponent(W.invite + " " + roomLink());
    $("vpcount").textContent = fmt(W.joined, n);
    var h = ""; for (var i = 0; i < 4; i++) { var q = g.players[i]; h += q ? '<span class="vp-one">' + chip(q.c, { cls: (q.id === me ? " me" : "") + (q.off ? " off" : ""), label: q.id === me ? " (" + W.you + ")" : "" }) + "<small>" + esc(q.n || "") + "</small></span>"  : '<span class="vp-free"></span>'; }
    $("vpwhoin").innerHTML = h;
  }
  function netOpen() {                       // the panel has been opened: there is a room at once, nothing to press first
    $("vpagain").hidden = true; panel();
    if (mode === "local" && !host && !gpeer) makeRoom();
  }
  function makeRoom() {
    say(W.connecting); $("vpagain").hidden = true; host = "soon";
    peerLib().then(function () { if (host === "soon") openRoom(0); }, noNet);
  }
  function noNet() { if (host && host !== "soon") drop(host); host = null; L = null; say(W.neterr); $("vpagain").hidden = false; panel(); }
  $("vpagain").onclick = makeRoom;
  function openRoom(tries) {
    code = newCode();
    var peer = host = new window.Peer(PFX_ID + code.toLowerCase()), up = false, t = setTimeout(function () { if (!up && host === peer) noNet(); }, 15000);
    peer.on("open", function () {
      if (host !== peer || up) return; up = true; clearTimeout(t);
      L = fresh([newP(Math.max(0, kind8.indexOf(1)), { id: me, n: mine })]); say(""); panel();
    });
    peer.on("error", function (e) {
      if (host !== peer) return;
      if (e.type === "unavailable-id" && !up && tries < 4) { clearTimeout(t); drop(peer); openRoom(tries + 1); return; }
      if (!up) { clearTimeout(t); noNet(); }
    });
    peer.on("disconnected", function () { if (host === peer) setTimeout(function () { try { if (host === peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) { /* ok */ } }, 1500); });
    peer.on("connection", function (c) {
      c.seen = Date.now(); conns.push(c);
      c.on("data", function (m) { c.seen = Date.now(); if (host === peer) fromGuest(c, m); });
      c.on("close", function () { conns = conns.filter(function (x) { return x !== c; }); if (host === peer) away(c); });
    });
  }
  function away(c) {                         // a phone has gone: before the start it leaves the list, after it the colour stays and waits
    if (!c.pid || conns.some(function (x) { return x !== c && x.pid === c.pid && x.open; })) return;
    idle().then(function () {
      var g = room(); if (!g) return;
      if (!g.started) g.players = g.players.filter(function (q) { return q.id !== c.pid; });
      else g.players.forEach(function (q) { if (q.id === c.pid && !q.off) { q.off = true; q.missed = 0; } });
      hostSend({ t: "state", g: g }); panel(); if (mode === "host") render();
    });
  }
  function back(c) {                         // it was only asleep
    var q = G && mode === "host" && G.players.filter(function (x) { return x.id === c.pid; })[0];
    if (q && q.off) { q.off = false; q.missed = 0; if (!busy) hostSend({ t: "state", g: G }); render(); panel(); }
  }
  function fromGuest(c, m) {
    if (!m || !room()) return;
    if (m.t === "join") {
      idle().then(function () {              // a move on the board is finished first
        var g = room(); if (!g) return;
        var id = String(m.id || "").slice(0, 12), old = g.players.filter(function (q) { return q.id === id; })[0];
        if (old) { old.off = false; old.missed = 0; old.n = clean(m.n); }
        else if (g.started) { c.send({ t: "err", k: "started" }); return; }
        else if (g.players.length >= 4) { c.send({ t: "err", k: "full" }); return; }
        else {
          var used = g.players.map(function (q) { return q.c; }), col = [2, 1, 3, 0].map(function (x) { return (used[0] + x) % 4; }).filter(function (x) { return used.indexOf(x) < 0; })[0];
          g.players.push(newP(col, { id: id, n: clean(m.n) })); g.players.sort(function (a, b) { return a.c - b.c; });
        }
        c.pid = id;
        if (mode === "local") { mode = "host"; G = L; tell(""); }      // the first one in: from now on this phone is the room's
        hostSend({ t: "state", g: G }); render(); panel();
        if (!G.started) { say(""); pinned = "vpnet"; openPop("vpnet"); }
      });
    } else if (m.t === "name") { room().players.forEach(function (q) { if (q.id === c.pid) q.n = clean(m.n); }); idle().then(function () { if (room()) hostSend({ t: "state", g: room() }); panel(); render(); });
    } else if (m.t === "bye") { c.close(); conns = conns.filter(function (x) { return x !== c; }); away(c); }
    else { back(c); if (m.t === "roll" || m.t === "mv") idle().then(function () { if (busy || mode !== "host" || !G.started || G.win !== null || G.players[G.turn].id !== c.pid) return; if (m.t === "roll" && !G.th) roll(); else if (m.t === "mv" && G.th && G.th.o.indexOf(m.i) > -1) go(m.i); }); }
  }
  $("vpstart2").onclick = function () {      // only the room's maker starts it, with whoever is in
    if (mode !== "host" || G.players.length < 2) { say(W.alone); return; }
    G.started = true; hostSend({ t: "state", g: G }); showGame(); panel(); intro();
  };

  $("vpjoin").onclick = function () {
    mine = clean($("vpmyname").value); mem("vp-myname", mine);
    var k = $("vpcode").value.trim().toUpperCase().replace(/[^A-Z]/g, "");
    if (k.length !== 4) { say(W.code); $("vpcode").focus(); return; }
    if (host && host !== "soon") drop(host); host = null; L = null; conns = []; panel();
    say(W.connecting); $("vpjoin").disabled = true; $("vpagain").hidden = true; until = 0;
    peerLib().then(function () { joinRoom(k); }, function () { $("vpjoin").disabled = false; say(W.neterr); });
  };
  $("vpmyname").value = mine;
  $("vpmyname").addEventListener("change", function () {
    mine = clean(this.value); this.value = mine; mem("vp-myname", mine);
    if (mode === "guest") send({ t: "name", n: mine });
    else if (room()) { room().players.forEach(function (p) { if (p.id === me) p.n = mine; }); if (mode === "host") idle().then(function () { hostSend({ t: "state", g: G }); }); panel(); }
  });
  $("vpcode").addEventListener("keydown", function (e) { if (e.key === "Enter") $("vpjoin").click(); });
  function joinRoom(k) {
    drop(gpeer);
    var my = ++J, peer = gpeer = new window.Peer(), c = null, chain = Promise.resolve();
    function fail(m, sure) {                 // could not get in – when the line broke in the middle of a game, keep trying for a while
      if (my !== J) return; clearTimeout(timer); J++; drop(peer); gpeer = null; net = null;
      if (!sure && Date.now() < until) { var j = J; setTimeout(function () { if (j === J) joinRoom(k); }, 2500); return; }
      leave(mode === "guest" ? W.hostleft : m);
    }
    function lost() { if (my !== J) return; linked = false; busy = playing ? busy : false; until = Date.now() + 90000; tell(W.relink); render(); fail("", false); }
    var timer = setTimeout(function () { fail(W.nolink); }, 20000);
    peer.on("error", function (e) { if (!linked) fail(e.type === "peer-unavailable" ? W.notfound : W.neterr); });
    peer.on("open", function () {
      if (my !== J || c) return;
      c = peer.connect(PFX_ID + k.toLowerCase(), { reliable: true });
      c.on("open", function () { if (my === J) { net = c; heard = Date.now(); c.send({ t: "join", id: me, n: mine }); } });
      c.on("data", function (m) {
        if (my !== J || !m) return; heard = Date.now();
        if (m.t === "err") { fail(W[m.k] || W.neterr, true); return; }
        if (m.t === "bye") { mode = "guest"; fail(W.hostleft, true); return; }
        if (m.t === "roll") chain = chain.then(function () { if (my === J && G) return play(m.u); });
        if (m.t === "mv") chain = chain.then(function () { if (my === J && G && G.th) return move(m.i); });
        if (m.t === "state") {
          clearTimeout(timer); var first = !linked; linked = true; c.lost = lost; $("vpjoin").disabled = false;
          chain = chain.then(function () { return first ? (mode === "guest" ? null : idle()) : null; }).then(function () {
            if (my !== J) return;
            var was = mode === "guest" && G && G.started && !until; until = 0; mode = "guest"; code = k; G = m.g; busy = false; say(G.started ? "" : W.waitstart);
            if (first) tell("");
            if (G.started && !was) { showGame(); if (!G.seq) intro(); }
            else { if (G.started && !G.last && G.seq && !G.th && G.players.every(function (p) { return !p.kills && p.pos.every(function (n) { return !n; }); }) && !G.run && !G.turn) { tell(""); intro(); } render(); }
            panel();
          });
        }
      });
      c.on("close", function () { if (linked) lost(); else fail(W.neterr); });
    });
  }
  function leave(m) {                        // back to this phone's own game
    if (mode === "host") hostSend({ t: "bye" }); if (mode === "guest") send({ t: "bye" });
    var h = host, g = gpeer; host = gpeer = net = null; L = null; conns = []; linked = false; J++; until = 0;
    setTimeout(function () { if (h && h !== "soon") drop(h); drop(g); }, 400);
    $("vpjoin").disabled = false; say(m || "");
    var was = mode !== "local"; mode = "local"; $("vpagain").hidden = !m;
    if (was) idle().then(function () { if (mode !== "local") return; G = null; render(); panel(); if (m) tell(m, "", 6000); });
    panel();
  }
  $("vpleave").onclick = function () { leave(""); closePops(); };
  setInterval(function () {                  // a small "still here" both ways: finds phones that went to sleep or lost the line without saying so
    var t = Date.now();
    if (mode === "host" || L) { hostSend({ t: "hb" }); conns.forEach(function (c) { if (c.pid && t - c.seen > 15000) { var q = room().players.filter(function (x) { return x.id === c.pid; })[0]; if (q && !q.off && (G && G.started || t - c.seen > 60000)) { c.silent = 1; awaySilent(c); } } }); }
    if (mode === "guest" && linked) { send({ t: "hb" }); if (t - heard > 20000 && net && net.lost) net.lost(); }
  }, 4000);
  function awaySilent(c) { if (G && G.started && mode === "host") { G.players.forEach(function (q) { if (q.id === c.pid) { q.off = true; q.missed = 0; } }); if (!busy) hostSend({ t: "state", g: G }); render(); panel(); } else { conns = conns.filter(function (x) { return x !== c; }); try { c.close(); } catch (e) { /* ok */ } away(c); } }
  document.addEventListener("visibilitychange", function () {      // back from WhatsApp or a locked phone
    if (document.hidden) return;
    if (host && host !== "soon" && host.disconnected && !host.destroyed) try { host.reconnect(); } catch (e) { /* ok */ }
    if (mode === "guest" && linked) { heard = Math.max(heard, Date.now() - 12000); send({ t: "hb" }); }
    if (!busy) render();
  });
  window.addEventListener("beforeunload", function (e) { if (mode === "host" && G && G.started && G.win === null) { e.preventDefault(); e.returnValue = ""; } });   // the room lives on this page
  $("vpcopy").onclick = function () {
    var b = this, t = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(roomLink()) : Promise.reject()).then(function () { b.textContent = W.copied; setTimeout(function () { b.textContent = t; }, 1600); }, function () { prompt("", roomLink()); });
  };

  if (/[?&]vptest=1/.test(location.search) && /^(localhost|127\.)/.test(location.hostname)) root.vpTest = { play: play, move: move, draw: drawBoard, best: best, options: options, target: target, set: function (g) { G = g; render(); }, get: function () { return G; } };   // only for our own checks on this computer

  /* ═════════ start ═════════ */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  drawBoard(); render(); tell(W.hint, "", 9000); goGame();
  window.addEventListener("load", function () { if (!touched) goGame(); setTimeout(function () { if (touched) return; if (window.innerHeight !== rh && !busy) { rh = window.innerHeight; rw = window.innerWidth; drawBoard(); } goGame(); }, 400); });
  var rz = 0, rw = window.innerWidth, rh = window.innerHeight;
  window.addEventListener("resize", function refit() {           // not for the few px of a phone's address bar hiding, and never while a piece moves
    clearTimeout(rz); rz = setTimeout(function () { if (window.innerWidth === rw && Math.abs(window.innerHeight - rh) < (touched ? 90 : 1)) return; if (busy) { refit(); return; } rw = window.innerWidth; rh = window.innerHeight; var top = box.getBoundingClientRect().top, at = !touched || Math.abs(top - navH() - 5) < 12; drawBoard(); if (at) goGame(); }, 200);
  });
  var q = /[?&]room=([A-Za-z]{4})/.exec(location.search);
  if (q) { pinned = "vpnet"; openPop("vpnet"); panel(); $("vpcode").value = q[1].toUpperCase(); $("vpjoin").click(); }
})();
