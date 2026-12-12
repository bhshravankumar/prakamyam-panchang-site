/* Vaikunthapali (Paramapada Sopanam) – the board, same-phone play and online rooms.
   Online rooms: phones talk to each other directly (WebRTC through PeerJS, loaded only when a room is used).
   The phone that opens the room keeps the game; the others send "roll" and everyone moves the same way. */
(function () {
  "use strict";
  var root = document.getElementById("vp");
  if (!root) return;
  var D = JSON.parse(document.getElementById("vpdata").textContent), W = D.s;
  var COLS = 12, ROWS = 11, LAST = 132, NS = "http://www.w3.org/2000/svg", PFX_ID = "prakamyam-vp-";
  var COLORS = ["#A3271B", "#2B5C8A", "#2C6E49", "#C98A12", "#6B3E7A", "#1F7A7A"];
  var SNAKE = {}, LADDER = {};
  D.snakes.forEach(function (s) { SNAKE[s.h] = s; });
  D.ladders.forEach(function (l) { LADDER[l.b] = l; });

  function $(id) { return document.getElementById(id); }
  function fmt(s) { var a = [].slice.call(arguments, 1), i = 0; return s.replace(/%[sd]/g, function () { return a[i++]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function mem(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd6() { var a = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(a); return 1 + a[0] % 6; }
  function cid() { var c = mem("vp-cid"); if (!c) { c = Math.random().toString(36).slice(2, 10); mem("vp-cid", c); } return c; }

  /* ═════════ board ═════════ */
  var svg = $("vpsvg");
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
  function txt(s, a, p) { var e = el("text", a, p); e.textContent = s; return e; }
  function xy(n) { var r = Math.floor((n - 1) / COLS), c = (n - 1) % COLS; if (r % 2) c = COLS - 1 - c; return [c * 10 + 5, (ROWS - 1 - r) * 10 + 5]; }
  function f2(v) { return v.toFixed(2); }
  function poly(p) { return "M" + p.map(function (q) { return f2(q[0]) + " " + f2(q[1]); }).join("L") + "Z"; }

  var SKIN = {
    cobra: { base: "#3d3329", dark: "#17110b", belly: "#dcc590", ven: "#a68a55", pat: "bands", pc: "#7d6a4c", hood: 1 },
    naga: { base: "#9c7436", dark: "#4f3612", belly: "#efdcaa", ven: "#bf9c5c", pat: "bands", pc: "#6e4c1a", hood: 1 },
    krait: { base: "#26282d", dark: "#0b0c0e", belly: "#e8e3d0", ven: "#b0aa94", pat: "bands", pc: "#e4dec8" },
    ochre: { base: "#b5893a", dark: "#5e4312", belly: "#f1e2b8", ven: "#c8a96a", pat: "diamond", pc: "#7a5520" },
    olive: { base: "#6b7a35", dark: "#353e16", belly: "#e4dcae", ven: "#aba36c", pat: "blotch", pc: "#47521f" },
    viper: { base: "#a88d64", dark: "#574228", belly: "#eee2c8", ven: "#c4ae86", pat: "chain", pc: "#5a3b1e" },
    rust: { base: "#93492d", dark: "#461d10", belly: "#ebcba3", ven: "#bf9266", pat: "blotch", pc: "#5c2614" },
    green: { base: "#4f7a3a", dark: "#25401a", belly: "#dfe4ad", ven: "#a3ab68", pat: "none", pc: "#355a24" }
  };

  function drawBoard() {
    svg.innerHTML = "";
    var defs = el("defs", {});
    defs.innerHTML = '<filter id="vpsh" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".5"/></filter>' +
      '<pattern id="vpsc" width="1.1" height=".9" patternUnits="userSpaceOnUse"><path d="M0 .9A.55 .55 0 0 1 1.1 .9M-.55 .45A.55 .55 0 0 1 .55 .45M.55 .45A.55 .55 0 0 1 1.65 .45" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".07"/></pattern>';
    var g = el("g", {});
    for (var n = 1; n <= LAST; n++) {
      var p = xy(n), r = Math.floor((n - 1) / COLS), c = Math.round((p[0] - 5) / 10), top = r === ROWS - 1;
      el("rect", { x: p[0] - 5, y: p[1] - 5, width: 10, height: 10, fill: n === LAST ? "#F2D58E" : top ? "#F3E4C0" : (r + c) % 2 ? "#F7EDD4" : "#FCF5E3" }, g);
      txt(n, { x: p[0] - 4.2, y: p[1] - 2.6, "font-size": 2, fill: "#8C7253" }, g);
      if (top) txt(D.top[c], { x: p[0], y: p[1] + 1.9, "font-size": 5, "text-anchor": "middle", fill: "#7A2E1A", "class": "vp-big" }, g);
    }
    for (var i = 0; i <= COLS; i++) el("path", { d: "M" + i * 10 + " 0V110", stroke: "#E8D6AE", "stroke-width": .22 }, g);
    for (i = 0; i <= ROWS; i++) el("path", { d: "M0 " + i * 10 + "H120", stroke: "#E8D6AE", "stroke-width": .22 }, g);
    el("path", { d: "M0 10H120", stroke: "#C9A46A", "stroke-width": .3 }, g);
    D.ladders.forEach(ladder);
    D.snakes.forEach(snake);
    var lab = el("g", { "class": "vp-lab", stroke: "#FCF5E3", "stroke-width": .55, "stroke-linejoin": "round", "paint-order": "stroke" });
    function label(n, s, col) { var p = xy(n); txt(s, { x: p[0], y: p[1] + 4, "font-size": 1.75, "text-anchor": "middle", fill: col }, lab); }
    label(1, W.start, "#6E4F2E"); label(LAST, W.goal, "#7A2E1A");
    D.ladders.forEach(function (l) { label(l.b, l.a, "#2C6E49"); label(l.t, l.c, "#4c6b57"); });
    D.snakes.forEach(function (s) { label(s.h, s.a, "#A3271B"); label(s.t, s.b, "#8C7253"); });
    el("g", { id: "vptok" });
    fitLabels();
  }
  function fitLabels() {                     // shrink a long word to fit its square (after the font is ready)
    [].forEach.call(svg.querySelectorAll(".vp-lab text"), function (t) {
      t.setAttribute("font-size", 1.75);
      try { var w = t.getComputedTextLength(); if (w > 9) t.setAttribute("font-size", (1.75 * 9 / w).toFixed(2)); } catch (e) { /* hidden */ }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLabels);

  function ladder(l) {
    var a = xy(l.b), b = xy(l.t), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy * 1.75, py = ux * 1.75;
    var A = [a[0] - ux * 2.6, a[1] - uy * 2.6], B = [b[0] + ux * 2.2, b[1] + uy * 2.2], LL = L + 4.8;
    l.path = [a, b];
    var sh = el("g", { transform: "translate(.45 .7)", opacity: .28, filter: "url(#vpsh)" }), g = el("g", {});
    for (var d = 2; d < LL - 1; d += 2.5) {
      var cx = A[0] + ux * d, cy = A[1] + uy * d;
      el("line", { x1: cx + px, y1: cy + py, x2: cx - px, y2: cy - py, stroke: "#000", "stroke-width": .75 }, sh);
      el("line", { x1: cx + px, y1: cy + py, x2: cx - px, y2: cy - py, stroke: "#7a5631", "stroke-width": .62, "stroke-linecap": "round" }, g);
    }
    [1, -1].forEach(function (s) {
      el("line", { x1: A[0] + px * s, y1: A[1] + py * s, x2: B[0] + px * s, y2: B[1] + py * s, stroke: "#000", "stroke-width": .95 }, sh);
      el("line", { x1: A[0] + px * s, y1: A[1] + py * s, x2: B[0] + px * s, y2: B[1] + py * s, stroke: "#5a3d22", "stroke-width": .85, "stroke-linecap": "round" }, g);
      el("line", { x1: A[0] + px * s - .15, y1: A[1] + py * s - .15, x2: B[0] + px * s - .15, y2: B[1] + py * s - .15, stroke: "#b48a5c", "stroke-width": .22, "stroke-linecap": "round" }, g);
    });
  }

  function curve(H, T, sg) {                // one gentle S-curve from the head to the tail
    var dx = T[0] - H[0], dy = T[1] - H[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, a = Math.min(6.5, .16 * L) * sg;
    var c1 = [H[0] + dx * .3 + nx * a, H[1] + dy * .3 + ny * a], c2 = [H[0] + dx * .7 - nx * a, H[1] + dy * .7 - ny * a], out = [], i, t, u;
    for (i = 0; i <= 120; i++) {
      t = i / 120; u = 1 - t;
      out.push([u * u * u * H[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * T[0], u * u * u * H[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * T[1]]);
    }
    return resample(out, .35);
  }
  function resample(P, step) {
    var d = [0], i, j = 0, out = [];
    for (i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    var tot = d[d.length - 1], n = Math.ceil(tot / step);
    for (var k = 0; k <= n; k++) {
      var s = tot * k / n;
      while (j < d.length - 2 && d[j + 1] < s) j++;
      var f = (s - d[j]) / ((d[j + 1] - d[j]) || 1);
      out.push([P[j][0] + (P[j + 1][0] - P[j][0]) * f, P[j][1] + (P[j + 1][1] - P[j][1]) * f]);
    }
    return out;
  }

  function snake(sn, id) {
    var K = SKIN[sn.k], H = xy(sn.h), T = xy(sn.t), P = curve(H, T, sn.g), M = P.length, N = [], Wd = [], i;
    var L = Math.hypot(T[0] - H[0], T[1] - H[1]), Wm = 2.45 + Math.min(.6, L / 110);
    sn.path = P;
    for (i = 0; i < M; i++) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(M - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, u = i / (M - 1);
      N.push([-ty / l, tx / l]);
      Wd.push(Math.max(.05, Wm * (.7 + .3 * Math.min(1, u / .08)) * (u < .4 ? 1 : Math.pow((1 - u) / .6, .9))));
    }
    function strip(lo, hi, from, to) {
      from = from || 0; to = to === undefined ? M - 1 : to;
      var A = [], B = [];
      for (var k = from; k <= to; k++) { var p = P[k], q = N[k], w = Wd[k] / 2; A.push([p[0] + q[0] * w * lo, p[1] + q[1] * w * lo]); B.push([p[0] + q[0] * w * hi, p[1] + q[1] * w * hi]); }
      return poly(A.concat(B.reverse()));
    }
    var body = strip(-1, 1), s = el("g", {});
    el("path", { d: body, fill: "#000", opacity: .3, transform: "translate(.55 .8)", filter: "url(#vpsh)" }, s);
    var cp = el("clipPath", { id: "vpc" + id }, s); el("path", { d: body }, cp);
    var c = el("g", { "clip-path": "url(#vpc" + id + ")" }, s);
    el("path", { d: body, fill: K.base }, c);
    for (i = 4; i < M - 3; i += 6) {
      var p = P[i], q = N[i], w = Wd[i] / 2, ang = Math.atan2(q[0], -q[1]) * 180 / Math.PI, cx = p[0] - q[0] * w * .3, cy = p[1] - q[1] * w * .3;
      if (K.pat === "bands") el("path", { d: strip(-1.1, .45, i, Math.min(M - 1, i + 2)), fill: K.pc }, c);
      else if (K.pat === "blotch") el("ellipse", { cx: cx, cy: cy, rx: w * .5, ry: w * .36, fill: K.pc, opacity: .8, transform: "rotate(" + ang + " " + cx + " " + cy + ")" }, c);
      else if (K.pat === "diamond") el("path", { d: "M" + (-w * .65) + " 0L0 " + (-w * .5) + "L" + w * .65 + " 0L0 " + w * .5 + "Z", fill: K.pc, opacity: .75, transform: "translate(" + cx + " " + cy + ") rotate(" + ang + ")" }, c);
      else if (K.pat === "chain") el("ellipse", { cx: cx, cy: cy, rx: w * .55, ry: w * .4, fill: K.pc, stroke: "#f1e6cf", "stroke-width": .2, transform: "rotate(" + ang + " " + cx + " " + cy + ")" }, c);
    }
    el("path", { d: strip(.42, 1.05), fill: K.belly }, c);
    for (i = 2; i < M; i += 2) { p = P[i]; q = N[i]; w = Wd[i] / 2; el("line", { x1: p[0] + q[0] * w * .42, y1: p[1] + q[1] * w * .42, x2: p[0] + q[0] * w * 1.05, y2: p[1] + q[1] * w * 1.05, stroke: K.ven, "stroke-width": .1 }, c); }
    el("path", { d: strip(.36, .46), fill: K.dark, opacity: .4 }, c);
    el("path", { d: body, fill: "url(#vpsc)" }, c);
    el("path", { d: strip(-.6, -.12), fill: "#fff", opacity: .16 }, c);
    el("path", { d: strip(-1.05, -.7), fill: "#000", opacity: .28 }, c);
    el("path", { d: body, fill: "none", stroke: K.dark, "stroke-width": .18 }, s);
    var a4 = P[Math.min(M - 1, 5)], ang2 = Math.atan2(H[1] - a4[1], H[0] - a4[0]) * 180 / Math.PI, hs = Wm / 3.2;
    var hg = el("g", { transform: "translate(" + H[0] + " " + H[1] + ") rotate(" + ang2 + ") scale(" + hs + ")" }, s);
    if (K.hood) {
      var hood = "M.8 0C.5 -2.2 -1.5 -4.1 -3.9 -3.6C-5.5 -3.1 -6.1 -1.5 -6.1 0C-6.1 1.5 -5.5 3.1 -3.9 3.6C-1.5 4.1 .5 2.2 .8 0Z";
      el("path", { d: hood, fill: "#000", opacity: .3, transform: "translate(.45 .6)", filter: "url(#vpsh)" }, hg);
      el("path", { d: hood, fill: K.base, stroke: K.dark, "stroke-width": .2 }, hg);
      el("path", { d: "M0 0C-.3 -1.6 -1.7 -3 -3.5 -2.6C-4.7 -2.2 -5.1 -1.1 -5.1 0C-5.1 1.1 -4.7 2.2 -3.5 2.6C-1.7 3 -.3 1.6 0 0Z", fill: K.belly, opacity: .28 }, hg);
      el("path", { d: "M-3 -2a.8 .8 0 1 0 .01 0M-3 2a.8 .8 0 1 0 .01 0M-2.2 -1.4Q-1.5 0 -2.2 1.4", fill: "none", stroke: K.dark, "stroke-width": .3 }, hg);
    }
    el("path", { d: "M2.8 0H4.1M4.1 0L4.8 -.45M4.1 0L4.8 .45", stroke: "#b3141c", "stroke-width": .18, "stroke-linecap": "round", fill: "none" }, hg);
    el("path", { d: "M-1.6 -1.15C-.4 -1.95 1.6 -1.85 2.6 -.65Q3.05 0 2.6 .65C1.6 1.85 -.4 1.95 -1.6 1.15Z", fill: K.base, stroke: K.dark, "stroke-width": .2 }, hg);
    el("path", { d: "M-1 -.8C0 -1.35 1.5 -1.2 2.2 -.35Q1 -.15 -1 -.8Z", fill: "#fff", opacity: .18 }, hg);
    [-1, 1].forEach(function (sd) {
      el("ellipse", { cx: 1.2, cy: sd * .95, rx: .4, ry: .35, fill: "#d8b23a", stroke: "#000", "stroke-width": .08 }, hg);
      el("ellipse", { cx: 1.24, cy: sd * .95, rx: .1, ry: .29, fill: "#000" }, hg);
      el("circle", { cx: 2.5, cy: sd * .3, r: .07, fill: "#000" }, hg);
    });
  }

  /* ═════════ tokens ═════════ */
  var G = null, busy = false, slideAt = null;   // slideAt = [player, x, y] while a token rides a snake/ladder
  function drawTokens() {
    var g = $("vptok"); if (!g || !G) return; g.innerHTML = "";
    var grp = {}, off = [[-2.6, -2], [2.6, -2], [-2.6, 2], [2.6, 2], [0, -2.4], [0, 2.4]];
    G.players.forEach(function (p, i) { if (p.pos > 0 && !(slideAt && slideAt[0] === i)) (grp[p.pos] = grp[p.pos] || []).push(i); });
    function one(i, x, y, r) {
      el("ellipse", { cx: x + .25, cy: y + r * .75, rx: r * .9, ry: r * .4, fill: "#000", opacity: .28 }, g);
      el("circle", { cx: x, cy: y, r: r, fill: COLORS[G.players[i].c], stroke: "#fff", "stroke-width": .5 }, g);
      el("ellipse", { cx: x - r * .3, cy: y - r * .35, rx: r * .38, ry: r * .24, fill: "#fff", opacity: .45 }, g);
      if (i === G.turn && G.win === null) el("circle", { cx: x, cy: y, r: r + .7, fill: "none", stroke: "#7A2E1A", "stroke-width": .3 }, g);
    }
    Object.keys(grp).forEach(function (pos) {
      var p = xy(+pos), list = grp[pos];
      list.forEach(function (i, k) { var o = list.length > 1 ? off[k] : [0, 0]; one(i, p[0] + o[0], p[1] + o[1], list.length > 1 ? 1.75 : 2.4); });
    });
    if (slideAt) one(slideAt[0], slideAt[1], slideAt[2], 2.4);
  }
  function ride(i, path, ms) {             // move a token along a snake's body or up a ladder
    return new Promise(function (done) {
      var t0 = performance.now(), d = [0], k;
      for (k = 1; k < path.length; k++) d.push(d[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
      var tot = d[d.length - 1];
      (function f(now) {
        var u = Math.min(1, (now - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, s = e * tot, j = 0;
        while (j < d.length - 2 && d[j + 1] < s) j++;
        var q = (s - d[j]) / ((d[j + 1] - d[j]) || 1), x = path[j][0] + (path[j + 1][0] - path[j][0]) * q, y = path[j][1] + (path[j + 1][1] - path[j][1]) * q;
        slideAt = [i, x, y]; drawTokens(); follow(x, y);
        if (u < 1) requestAnimationFrame(f); else { slideAt = null; done(); }
      })(t0);
    });
  }

  /* ═════════ zoom (pinch, wheel, buttons) ═════════ */
  var Z = 1, CX = 60, CY = 55;
  function view(cx, cy, z) {
    Z = Math.min(3.5, Math.max(1, z)); var w = 120 / Z, h = 110 / Z;
    var vx = Math.min(120 - w, Math.max(0, cx - w / 2)), vy = Math.min(110 - h, Math.max(0, cy - h / 2));
    CX = vx + w / 2; CY = vy + h / 2; svg.setAttribute("viewBox", [vx, vy, w, h].map(f2).join(" "));
    svg.style.touchAction = Z > 1.01 ? "none" : "pan-y"; $("vpzo").disabled = Z <= 1.01;
  }
  function follow(x, y) { if (Z > 1.01) view(x, y, Z); }
  var ptr = {};
  svg.addEventListener("pointerdown", function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } });
  svg.addEventListener("pointermove", function (e) {
    var prev = ptr[e.pointerId]; if (!prev) return;
    var cur = [e.clientX, e.clientY], ids = Object.keys(ptr), k = (120 / Z) / svg.clientWidth; ptr[e.pointerId] = cur;
    if (ids.length === 1 && Z > 1.01) view(CX - (cur[0] - prev[0]) * k, CY - (cur[1] - prev[1]) * k, Z);
    else if (ids.length === 2) {
      var o = ptr[ids[0] == e.pointerId ? ids[1] : ids[0]], d0 = Math.hypot(prev[0] - o[0], prev[1] - o[1]), d1 = Math.hypot(cur[0] - o[0], cur[1] - o[1]);
      if (d0 > 0) view(CX, CY, Z * d1 / d0);
    }
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { svg.addEventListener(t, function (e) { delete ptr[e.pointerId]; }); });
  svg.addEventListener("wheel", function (e) { if (Z <= 1.01 && e.deltaY > 0) return; e.preventDefault(); view(CX, CY, Z * Math.exp(-e.deltaY * .0015)); }, { passive: false });
  function curXY() { var p = G && G.players[G.turn]; return p && p.pos > 0 ? xy(p.pos) : [CX, CY]; }
  $("vpzi").onclick = function () { var c = curXY(); view(c[0], c[1], Z * 1.6); };
  $("vpzo").onclick = function () { view(CX, CY, Z / 1.6); };

  /* ═════════ the game ═════════ */
  var mode = "local", me = cid(), net = null;           // mode: local | host | guest
  function fresh(players) { return { players: players, turn: 0, win: null, started: false, seq: 0, last: "" }; }

  function dieFace(n) {
    var pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
    [].forEach.call($("vpdie").children, function (s, i) { s.className = pips.indexOf(i) > -1 ? "v" : ""; });
  }
  async function play(r) {                     // the same on every phone: move, snake / ladder, next turn
    busy = true; render();
    var d = $("vpdie"); d.classList.add("roll");
    for (var k = 0; k < 6; k++) { dieFace(1 + k % 6); await wait(65); }
    d.classList.remove("roll"); dieFace(r);
    var p = G.players[G.turn], msg;
    if (p.pos + r > LAST) msg = fmt(W.exact, p.name, r, LAST - p.pos);
    else {
      for (k = 0; k < r; k++) { p.pos++; drawTokens(); var q = xy(p.pos); follow(q[0], q[1]); await wait(150); }
      msg = fmt(W.rolled, p.name, r);
      var l = LADDER[p.pos], s = SNAKE[p.pos];
      if (l) { await wait(160); await ride(G.turn, l.path, 650); p.pos = l.t; msg = fmt(W.ladder, l.a, l.b, l.t, l.c); }
      else if (s) { await wait(160); await ride(G.turn, s.path, 950); p.pos = s.t; msg = fmt(W.snake, s.a, s.h, s.t, s.b); }
    }
    if (p.pos === LAST) { G.win = G.turn; msg = fmt(W.win, p.name); }
    else if (r === 6) msg += " – " + W.six;
    else G.turn = (G.turn + 1) % G.players.length;
    G.last = msg; G.seq++; busy = false; render();
    var c = curXY(); follow(c[0], c[1]);
  }

  function mine(i) { return mode === "local" || G.players[i].id === me; }
  function canRoll() {
    if (!G || !G.started || busy || G.win !== null) return false;
    if (mode === "local") return true;
    var p = G.players[G.turn];
    return p.id === me || (mode === "host" && p.off);
  }
  $("vproll").onclick = function () {
    if (!canRoll()) return;
    if (mode === "guest") {
      var seq = G.seq; net.send({ t: "roll" }); busy = true; render();
      setTimeout(function () { if (busy && G.seq === seq) { busy = false; render(); } }, 6000);   // no answer – let them press again
      return;
    }
    var r = rnd6();
    if (mode === "host") hostSend({ t: "roll", r: r, seq: G.seq });
    play(r).then(function () { if (mode === "host") hostSend({ t: "state", g: G }); });
  };

  function render() {
    if (!G) return;
    var p = G.players[G.turn], who = $("vpwho"), say = $("vpsay");
    $("vpdot").style.background = COLORS[(G.win !== null ? G.players[G.win] : p).c];
    if (G.win !== null) { who.textContent = fmt(W.win, G.players[G.win].name); }
    else who.textContent = fmt(W.turn, p.name + (mode !== "local" && p.id === me ? " (" + W.you + ")" : ""));
    say.textContent = G.win !== null || mode === "local" || busy ? "" : (mode === "host" && p.off) ? fmt(W.offroll, p.name) : p.id !== me ? fmt(W.wait, p.name) : "";
    $("vplast").textContent = G.last || "";
    $("vproll").disabled = !canRoll();
    $("vproll").hidden = G.win !== null;
    $("vpnew").hidden = mode === "guest";
    $("vpplayers").innerHTML = G.players.map(function (q, i) {
      return '<span class="vp-p' + (i === G.turn && G.win === null ? " cur" : "") + (q.off ? " off" : "") + '"><i class="dot" style="background:' + COLORS[q.c] + '"></i>' +
        esc(q.name) + (mode !== "local" && q.id === me ? " <em>(" + W.you + ")</em>" : "") + ' <em>' + (q.off ? W.off : q.pos ? q.pos : W.out) + (G.win === i ? " ★" : "") + "</em></span>";
    }).join("");
    drawTokens();
  }
  function showGame() {
    $("vpsetup").hidden = true; $("vpgame").hidden = false;
    view(60, 55, 1); render();
    if (window.matchMedia("(max-width:600px)").matches) $("vpgame").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("vpnew").onclick = function () {
    if (mode === "host") {
      G.players.forEach(function (p) { p.pos = 0; });
      G.turn = 0; G.win = null; G.last = ""; G.seq++; hostSend({ t: "state", g: G }); render(); return;
    }
    $("vpgame").hidden = true; $("vpsetup").hidden = false;
  };

  /* ═════════ setup: same phone ═════════ */
  var count = +(mem("vp-n") || 2), names = [];
  try { names = JSON.parse(mem("vp-names") || "[]"); } catch (e) { names = []; }
  function setupLocal() {
    $("vpcount").innerHTML = [2, 3, 4, 5, 6].map(function (n) { return '<button type="button" aria-pressed="' + (n === count) + '">' + n + "</button>"; }).join("");
    var h = "";
    for (var i = 0; i < count; i++) h += '<label><i class="dot" style="background:' + COLORS[i] + '"></i><input type="text" maxlength="14" value="' + esc(names[i] || W.names[i]) + '"></label>';
    $("vpnames").innerHTML = h;
  }
  $("vpcount").onclick = function (e) { if (e.target.tagName === "BUTTON") { saveNames(); count = +e.target.textContent; mem("vp-n", count); setupLocal(); } };
  function saveNames() { [].forEach.call($("vpnames").querySelectorAll("input"), function (x, i) { names[i] = x.value.trim(); }); mem("vp-names", JSON.stringify(names)); }
  $("vpstart").onclick = function () {
    saveNames(); mode = "local";
    var ps = [];
    for (var i = 0; i < count; i++) ps.push({ name: names[i] || W.names[i], c: i, pos: 0 });
    G = fresh(ps); G.started = true; showGame();
  };
  [].forEach.call(root.querySelectorAll(".vp-seg button"), function (b) {
    b.onclick = function () {
      [].forEach.call(root.querySelectorAll(".vp-seg button"), function (x) { x.setAttribute("aria-pressed", x === b); });
      $("vplocal").hidden = b.dataset.m !== "local"; $("vponline").hidden = b.dataset.m === "local";
    };
  });

  /* ═════════ online rooms ═════════ */
  var conns = [], code = "";
  function say(m) { $("vpmsg").textContent = m || ""; }
  function peerLib() {
    return new Promise(function (ok, no) {
      if (window.Peer) return ok();
      var s = document.createElement("script"); s.src = root.dataset.peer; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  function myName() { var n = $("vpme").value.trim(); if (!n) { say(W.name); $("vpme").focus(); return ""; } mem("vp-me", n); return n; }
  function newCode() { var A = "ABCDEFGHJKMNPQRSTUVWXYZ", a = new Uint32Array(4); window.crypto.getRandomValues(a); return [].map.call(a, function (x) { return A[x % A.length]; }).join(""); }
  function roomLink() { return location.origin + location.pathname + "?room=" + code; }
  function lobby() {
    $("vproom").hidden = false; $("vpstart2").hidden = mode !== "host";
    $("vpcodebig").textContent = code;
    var t = encodeURIComponent(W.invite + " " + roomLink());
    $("vpwa").href = "https://wa.me/?text=" + t;
    $("vpwhoin").innerHTML = G ? G.players.map(function (q) {
      return '<span class="vp-p"><i class="dot" style="background:' + COLORS[q.c] + '"></i>' + esc(q.name) + (q.id === me ? " <em>(" + W.you + ")</em>" : "") + "</span>";
    }).join("") : "";
    say(mode === "guest" ? W.waitstart : "");
  }
  function hostSend(m) { conns.forEach(function (c) { if (c.open) try { c.send(m); } catch (e) { /* gone */ } }); }

  $("vphost").onclick = function () {
    var n = myName(); if (!n) return;
    say(W.connecting); $("vphost").disabled = $("vpjoin").disabled = true;
    peerLib().then(function () { openRoom(n, 0); }, function () { say(W.neterr); $("vphost").disabled = $("vpjoin").disabled = false; });
  };
  function openRoom(n, tries) {
    code = newCode();
    var peer = new window.Peer(PFX_ID + code.toLowerCase());
    peer.on("open", function () {
      mode = "host"; net = peer;
      G = fresh([{ name: n, c: 0, pos: 0, id: me }]);
      $("vpchoose").hidden = true; lobby();
    });
    peer.on("error", function (e) {
      if (e.type === "unavailable-id" && tries < 4) { peer.destroy(); openRoom(n, tries + 1); return; }
      if (mode !== "host") { say(W.neterr); $("vphost").disabled = $("vpjoin").disabled = false; }
    });
    peer.on("disconnected", function () { try { peer.reconnect(); } catch (e) { /* ok */ } });
    peer.on("connection", function (c) {
      conns.push(c);
      c.on("data", function (m) { fromGuest(c, m); });
      c.on("close", function () {
        conns = conns.filter(function (x) { return x !== c; });
        if (!G || !c.pid) return;
        if (!G.started) G.players = G.players.filter(function (q) { return q.id !== c.pid; });
        else G.players.forEach(function (q) { if (q.id === c.pid) q.off = true; });
        hostSend({ t: "state", g: G }); G.started ? render() : lobby();
      });
    });
  }
  function fromGuest(c, m) {
    if (!m || !G) return;
    if (m.t === "join") {
      var name = String(m.name || "").slice(0, 14) || "?", id = String(m.id || "").slice(0, 12), old = G.players.filter(function (q) { return q.id === id; })[0];
      if (old) { old.off = false; old.name = name; }
      else if (G.started) { c.send({ t: "err", k: "started" }); return; }
      else if (G.players.length >= 6) { c.send({ t: "err", k: "full" }); return; }
      else {
        var used = G.players.map(function (q) { return q.c; }), col = [0, 1, 2, 3, 4, 5].filter(function (x) { return used.indexOf(x) < 0; })[0];
        G.players.push({ name: name, c: col, pos: 0, id: id });
      }
      c.pid = id;
      hostSend({ t: "state", g: G }); G.started ? render() : lobby();
    } else if (m.t === "roll" && G.started && !busy && G.win === null && G.players[G.turn].id === c.pid) {
      var r = rnd6();
      hostSend({ t: "roll", r: r, seq: G.seq });
      play(r).then(function () { hostSend({ t: "state", g: G }); });
    }
  }
  $("vpstart2").onclick = function () {
    if (G.players.length < 2) { say(W.needtwo); return; }
    G.started = true; hostSend({ t: "state", g: G }); showGame();
  };

  $("vpjoin").onclick = function () {
    var n = myName(); if (!n) return;
    var k = $("vpcode").value.trim().toUpperCase().replace(/[^A-Z]/g, "");
    if (k.length !== 4) { say(W.code); $("vpcode").focus(); return; }
    say(W.connecting); $("vphost").disabled = $("vpjoin").disabled = true;
    peerLib().then(function () { joinRoom(n, k); }, function () { say(W.neterr); $("vphost").disabled = $("vpjoin").disabled = false; });
  };
  function joinRoom(n, k) {
    var peer = new window.Peer(), done = false, chain = Promise.resolve();
    function fail(m) { if (done) return; done = true; say(m); $("vphost").disabled = $("vpjoin").disabled = false; try { peer.destroy(); } catch (e) { /* ok */ } }
    var timer = setTimeout(function () { fail(W.notfound); }, 12000);
    peer.on("error", function (e) { fail(e.type === "peer-unavailable" ? W.notfound : W.neterr); });
    peer.on("open", function () {
      var c = peer.connect(PFX_ID + k.toLowerCase(), { reliable: true });
      c.on("open", function () {
        clearTimeout(timer); done = true; mode = "guest"; code = k; net = c;
        c.send({ t: "join", name: n, id: me });
      });
      c.on("data", function (m) {
        if (!m) return;
        if (m.t === "err") { mode = "local"; fail(W[m.k] || W.neterr); return; }
        if (m.t === "roll") chain = chain.then(function () { return play(m.r); });
        if (m.t === "state") chain = chain.then(function () {
          var was = G && G.started; G = m.g; busy = false;
          if (G.started) { if (!was || $("vpgame").hidden) showGame(); else render(); }
          else { $("vpchoose").hidden = true; lobby(); }
        });
      });
      c.on("close", function () {
        if (mode !== "guest") return;
        $("vplast").textContent = W.hostleft; say(W.hostleft); $("vproll").disabled = true; mode = "local";
      });
    });
  }
  $("vpcopy").onclick = function () {
    var b = this, t = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(roomLink()) : Promise.reject()).then(function () { b.textContent = W.copied; setTimeout(function () { b.textContent = t; }, 1600); }, function () { prompt("", roomLink()); });
  };

  /* ═════════ start ═════════ */
  $("vpme").value = mem("vp-me") || "";
  setupLocal(); drawBoard();
  var q = /[?&]room=([A-Za-z]{4})/.exec(location.search);
  if (q) { root.querySelector('.vp-seg [data-m="online"]').click(); $("vpcode").value = q[1].toUpperCase(); (mem("vp-me") ? $("vpjoin") : $("vpme")).focus(); }
})();
