/* Vaikunthapali (Paramapada Sopanam) – the board, same-phone play and online rooms.
   Online rooms: phones talk to each other directly (WebRTC through PeerJS, loaded only when a room is used).
   The phone that opens the room keeps the game; the others send "roll" and everyone moves the same way. */
(function () {
  "use strict";
  var root = document.getElementById("vp");
  if (!root) return;
  var D = JSON.parse(document.getElementById("vpdata").textContent), W = D.s;
  var COLS = 11, ROWS = 12, LAST = 133, NS = "http://www.w3.org/2000/svg", PFX_ID = "prakamyam-vp-";
  var COLORS = ["#A3271B", "#2B5C8A", "#2C6E49", "#BD7D08", "#6B3E7A", "#37404A", "#D9488B", "#1593A3"];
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

  /* ═════════ board: a canvas (squares, pictures, ladders, snakes) under an svg (numbers, names, pieces) ═════════ */
  var svg = $("vpsvg"), cv = $("vpart"), ctx = cv.getContext("2d"), box = svg.parentNode;
  var BW = 0, BH = 0, CW = 0, CH = 0, TOP = 0, LOW = 0, U = 0, small = false;      // sizes in CSS px; a square is CW x CH; U = its shorter side; TOP / LOW = the Vaikuntham and patalam strips
  var pics = new Image(); pics.onload = function () { drawBoard(); }; pics.src = root.dataset.pics;
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
  function txt(s, a, p) { var e = el("text", a, p); e.textContent = s; return e; }
  function cell(c, r) { return [(c - .5) * CW, r < .5 ? BH - LOW * (r + .0) / 1 : BH - LOW - (r - .5) * CH]; }      // column, row (1-based, may be fractions)
  function xy(n) {
    if (n <= 0) return [CW * .5, BH - LOW / 2];
    if (n >= LAST) return [BW / 2, TOP / 2];
    var r = Math.floor((n - 1) / COLS), c = (n - 1) % COLS; if (r % 2) c = COLS - 1 - c; return cell(c + 1, r + 1);
  }
  function navH() { var n = document.querySelector(".nav"); return n && getComputedStyle(n).position === "sticky" ? n.offsetHeight : 0; }
  function side() { return window.matchMedia("(max-height:520px) and (orientation:landscape)").matches; }      // a phone held sideways: the row stands at the right of the board
  var art = "", spots = {};                   // what the canvas shows now; where each picture went – nothing slow is done twice for the same size
  var touched = false, SIDE = false;                       // until the first touch the page keeps itself at the game (fonts and the address bar move things)
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach(function (e) { window.addEventListener(e, function () { touched = true; }, { passive: true }); });
  function goGame(smooth) { var y = Math.max(0, box.getBoundingClientRect().top + window.pageYOffset - navH() - 5); window.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" }); }
  function size() {                          // the board takes all the room between the title and the row at the foot
    var dock = $("vpmore").parentNode; SIDE = side();
    var wide = document.documentElement.clientWidth - (SIDE ? dock.offsetWidth : 0), room = window.innerHeight - navH() - 6 - (SIDE ? 6 : dock.querySelector(".vp-row").offsetHeight + 2 + (parseFloat(getComputedStyle(dock).paddingBottom) || 0) + 6);      // the row as it really is on this screen
    var phone = !SIDE && wide < 600, k = ROWS + 1.35;
    /* where there is room, the line of words does not cover the board's foot either; on a small screen it shows over the site's tabs instead (class tight) */
    var tight = !SIDE && (room - 32) / k <= 30; root.classList.toggle("tight", tight); if (!tight && !SIDE) room -= 32;
    var h = Math.max(room, k * (SIDE ? 16.5 : 20)), w = phone ? Math.min(wide - 8, 560) : Math.min(wide - (SIDE ? 12 : 32), Math.max(h * (SIDE ? 1.9 : 1.75), Math.min(732, h * 1.2)));
    h = Math.min(h, w / COLS * 1.55 * k);
    BW = Math.round(w); BH = Math.round(h); CW = BW / COLS; CH = BH / k; TOP = CH * .75; LOW = CH * .6; U = Math.min(CW, CH); small = CW < 52;
    box.style.minHeight = 0; box.style.width = BW + "px"; box.style.height = BH + "px"; box.style.marginLeft = Math.round((wide - BW) / 2 - root.getBoundingClientRect().left) + "px";
    var d = Math.min(window.devicePixelRatio || 1, 2.5); var nw = Math.round(BW * d), nh = Math.round(BH * d);
    if (cv.width !== nw || cv.height !== nh) { cv.width = nw; cv.height = nh; art = ""; spots = {}; }
    ctx.setTransform(cv.width / BW, 0, 0, cv.height / BH, 0, 0); ctx.imageSmoothingQuality = "high";
    svg.setAttribute("viewBox", "0 0 " + BW + " " + BH); return d;
  }

  var TINT = ["#FBE4D6", "#E2EEF6", "#FCF1C6", "#E3F0D9", "#F0E4F1", "#FDF7E8"], TTOP = ["#F3B7C6", "#BFE0F0", "#F8EBA0", "#F6C39A", "#D3C0E4", "#C9E2AE"];
  function drawBoard() {
    var d = size(), n, p, r, c, i, has = pics.complete && pics.naturalWidth ? 1 : 0, now = cv.width + "x" + cv.height + "/" + has;
    if (art === now) { words(); drawTokens(); return; }
    art = now; ctx.clearRect(0, 0, BW, BH);
    for (n = 1; n < LAST; n++) {
      p = xy(n); r = Math.floor((n - 1) / COLS); c = Math.round(p[0] / CW - .5);
      ctx.fillStyle = r === ROWS - 1 ? TTOP[c % 6] : TINT[(c * 5 + r * 2) % 6]; ctx.fillRect(c * CW, p[1] - CH / 2, CW + .5, CH + .5);
    }
    strips(); lines("rgba(122,82,40,.55)", 1);
    D.snakes.forEach(function (s) { s.path = way(s); });
    D.ladders.forEach(function (l) { l.path = [xy(l.b), xy(l.t)]; });
    if (pics.complete && pics.naturalWidth) for (n = 1; n < LAST; n++) picture(n);
    D.ladders.forEach(ladder);
    D.snakes.slice().sort(function (x, y) { return y.w - x.w; }).forEach(function (s) { snake(s, d); });
    lines("rgba(90,56,24,.28)", .8);             // the rows stay visible across the snakes
    words();
    drawTokens();
  }
  function lines(col, w) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
    for (var i = 0; i <= COLS; i++) { ctx.moveTo(i * CW, TOP); ctx.lineTo(i * CW, BH - LOW); }
    for (i = 0; i <= ROWS; i++) { ctx.moveTo(0, TOP + i * CH); ctx.lineTo(BW, TOP + i * CH); }
    ctx.stroke();
  }
  function pic(i, x, y, s, flip) { if (i < 0 || !pics.naturalWidth) return; ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(pics, i % 8 * 96, (i >> 3) * 96, 96, 96, -s / 2, -s / 2, s, s); ctx.restore(); }
  function strips() {
    var g = ctx.createLinearGradient(0, 0, 0, TOP), i; g.addColorStop(0, "#F7D774"); g.addColorStop(1, "#EDB646"); ctx.fillStyle = g; ctx.fillRect(0, 0, BW, TOP);
    ctx.fillStyle = "#7A4A2A"; ctx.fillRect(0, BH - LOW, BW, LOW);
    for (i = 0; i < 4; i++) { pic(D.lo, BW * (.06 + i * .075), TOP / 2, TOP * .72); pic(D.lo, BW * (.94 - i * .075), TOP / 2, TOP * .72); }
    for (i = 8; i < COLS; i++) pic(D.el, (i + .5) * CW, BH - LOW / 2, LOW * .95);            // the elephants that carry the world
  }

  /* where a picture fits without being covered: the biggest size, then the place nearest the middle of its square */
  function gap(x, y) {
    var m = 1e9, i, j, P, a, b, t, dx, dy, w;
    for (i = 0; i < D.snakes.length; i++) { P = D.snakes[i].path; w = D.snakes[i].w * U * .5; for (j = 0; j < P.length; j += 7) m = Math.min(m, Math.hypot(P[j][0] - x, P[j][1] - y) - (j * D.snakes[i].st < U * .6 ? w * 1.9 : w)); }
    for (i = 0; i < D.ladders.length; i++) { a = D.ladders[i].path[0]; b = D.ladders[i].path[1]; dx = b[0] - a[0]; dy = b[1] - a[1]; t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) - U * .18); }
    return m;
  }
  function picture(n) {
    var k = D.pic[n]; if (k < 0) return;
    var p = xy(n), z, i, j, best = null, mx = Math.min(CW * .8, CH * .72);
    if (n in spots) best = spots[n]; else {
    for (z = 1; z > .5 && !best; z -= .12) {
      var s = mx * z, fx = (CW - s) / 2 - 1, fy = (CH - s) / 2 - 1, bd = 1e9;
      for (i = -3; i <= 3; i++) for (j = -2; j <= 2; j++) {
        var x = p[0] + fx * i / 3, y = p[1] + fy * j / 2, far = Math.abs(x - p[0]) + Math.abs(y - p[1]) * 1.2;
        if (far < bd && gap(x, y) > s * .4) { bd = far; best = [x, y, s]; }
      }
    }
    }
    spots[n] = best; if (best) pic(k, best[0], best[1], best[2], n % 2);
  }

  function mixhex(a, b) { var f = function (h, i) { return parseInt(h.substr(i, 2), 16); }; return "rgb(" + [1, 3, 5].map(function (i) { return Math.round((f(a, i) + f(b, i) * 2) / 3); }) + ")"; }
  /* a hand-made bamboo ladder: two slightly bowed poles with their joints, round rungs a little out of true, tied on with rope; wider at the foot */
  function ladder(l) {
    var a = l.path[0], b = l.path[1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, seed = l.b * 7.13, i, k, dpr = window.devicePixelRatio || 1;
    function rnd() { seed = (seed * 16807 + 11.7) % 2147.483647; return seed / 2147.483647; }
    rnd(); rnd();
    /* no two alike: fresh, golden, old grey and dark bamboo; some wide, some narrow, some bent */
    var WOOD = [["#F0C276", "#BD7B34", "#69390F"], ["#DCCB86", "#9C8B3E", "#4E471A"], ["#D8BE9C", "#97775A", "#4A3626"], ["#DE9C62", "#9C5526", "#4C230C"]][l.b % 4 === l.t % 4 ? (l.b >> 2) % 4 : l.b % 4], LITE = ["#F8D893", mixhex(WOOD[0], WOOD[1]), WOOD[2]]; LITE[0] = WOOD[0];
    var fat = .82 + rnd() * .42, o = U * (.1 + rnd() * .26), T = Math.max(2.4, U * .08 * (.85 + fat * .18)), HW = U * .165 * fat, gapR = U * (.4 + rnd() * .16), bd = (rnd() - .5) * U * .26, bow = [bd + (rnd() - .5) * U * .05, bd + (rnd() - .5) * U * .05], hl = (.5 * uy - .62 * ux) < 0 ? -1 : 1;
    L += o * 2; ctx.save(); ctx.translate(a[0] - ux * o, a[1] - uy * o); ctx.rotate(Math.atan2(uy, ux));
    function Y(x, s) { return s * HW * (1.12 - .26 * x / L) + bow[s < 0 ? 0 : 1] * Math.sin(Math.PI * x / L); }
    function tube(x0, y0, x1, y1, t0, t1, C) {      // a round stick: lit from the upper left, dark underneath
      var an = Math.atan2(y1 - y0, x1 - x0), n = Math.hypot(x1 - x0, y1 - y0); ctx.save(); ctx.translate(x0, y0); ctx.rotate(an);
      var lit = Math.abs(an) > .8 ? (uy * .62 + ux * .5 > 0 ? 1 : -1) * (an > 0 ? 1 : -1) : hl, g = ctx.createLinearGradient(0, lit * t0 / 2, 0, -lit * t0 / 2); g.addColorStop(0, C[1]); g.addColorStop(.28, C[0]); g.addColorStop(.6, C[1]); g.addColorStop(1, C[2]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -t0 / 2); ctx.lineTo(n, -t1 / 2); ctx.lineTo(n, t1 / 2); ctx.lineTo(0, t0 / 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(58,32,10,.75)"; ctx.lineWidth = Math.max(.5, T * .12); ctx.stroke(); ctx.restore();
    }
    var n = Math.max(3, Math.round(L / gapR)), R = [];
    for (i = 0; i < n; i++) R.push([L * (i + .62) / (n + .24), (rnd() - .5) * U * .06]);
    ctx.strokeStyle = "rgba(0,0,0,.01)"; ctx.shadowColor = "rgba(40,20,5,.5)"; ctx.shadowBlur = U * .09 * dpr; ctx.shadowOffsetX = U * .03 * dpr; ctx.shadowOffsetY = U * .07 * dpr;      // one soft shadow under it all
    ctx.fillStyle = "#6b441c"; R.forEach(function (r) { ctx.fillRect(r[0] - T * .35, Y(r[0], -1), T * .7, Y(r[0], 1) - Y(r[0], -1)); });
    [-1, 1].forEach(function (s) { ctx.beginPath(); for (k = 0; k <= 20; k++) ctx.lineTo(L * k / 20, Y(L * k / 20, s) - T * .4); for (k = 20; k >= 0; k--) ctx.lineTo(L * k / 20, Y(L * k / 20, s) + T * .4); ctx.fill(); });
    ctx.shadowColor = "transparent";
    R.forEach(function (r) { var e = U * .055; tube(r[0] - r[1], Y(r[0], -1) - e, r[0] + r[1], Y(r[0], 1) + e, T * .92, T * .84, [WOOD[1], LITE[1], WOOD[2]].map(function (c, z) { return z ? WOOD[z] : LITE[0]; })); });
    [-1, 1].forEach(function (s) {
      var x = 0, seg = U * (.5 + rnd() * .15), J = [0];
      while (x + seg * 1.35 < L) { x += seg * (.85 + rnd() * .3); J.push(x); } J.push(L);
      for (k = 0; k < J.length - 1; k++) tube(J[k], Y(J[k], s), J[k + 1], Y(J[k + 1], s), T * (1.16 - .2 * J[k] / L), T * (1.14 - .2 * J[k + 1] / L), k % 2 ? WOOD : LITE);
      ctx.lineCap = "round";
      for (k = 1; k < J.length - 1; k++) {         // the joints of the bamboo
        var y = Y(J[k], s), h = T * .66; ctx.strokeStyle = "#6E4519"; ctx.lineWidth = Math.max(.8, T * .2); ctx.beginPath(); ctx.moveTo(J[k], y - h); ctx.lineTo(J[k], y + h); ctx.stroke();
        ctx.strokeStyle = "rgba(255,240,190,.85)"; ctx.lineWidth = Math.max(.5, T * .13); ctx.beginPath(); ctx.moveTo(J[k] + T * .24, y - h * .8); ctx.lineTo(J[k] + T * .24, y + h * .8); ctx.stroke();
      }
      tube(-T * .02, Y(0, s), T * .22, Y(0, s), T * 1.1, T * 1.1, ["#8A5E2A", "#6B441C", "#4A2C10"]); 
      R.forEach(function (r) {                     // the rope round each rung
        var x = r[0] + s * r[1], y = Y(r[0], s), h = T * .68, m;
        ctx.lineCap = "butt"; ctx.fillStyle = "#5A3A16"; ctx.fillRect(x - T * .62, y - h, T * 1.24, h * 2);
        for (m = -1; m <= 1; m++) { ctx.strokeStyle = m ? "#D9BE86" : "#F1DDAE"; ctx.lineWidth = T * .27; ctx.beginPath(); ctx.moveTo(x + m * T * .37 - T * .08, y - h * .96); ctx.lineTo(x + m * T * .37 + T * .08, y + h * .96); ctx.stroke(); }
      });
    });
    ctx.restore();
  }

  /* ── snakes ── */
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
  function way(s) {                          // the body's line: a smooth curve through its way points, with a live, uneven wave on it
    var K = s.p.map(function (q) { return cell(q[0], q[1]); }), out = [], i, k, t;
    K[0] = [K[0][0], K[0][1] - CH * .12];
    for (i = 0; i < K.length - 1; i++) {
      var a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], e = K[Math.min(K.length - 1, i + 2)];
      for (k = 0; k < 40; k++) { t = k / 40; out.push([0, 1].map(function (x) { return .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + e[x]) * t * t * t); })); }
    }
    out.push(K[K.length - 1]);
    var P = resample(out, U * .03), N = P.length, L = N * U * .03, wv = Math.max(1, Math.round(L / (U * 2.1))), A = Math.min(U * .2, L * .07), R = [];
    for (i = 0; i < N; i++) {
      var u = i / (N - 1), q = P[Math.max(0, i - 3)], z = P[Math.min(N - 1, i + 3)], l = Math.hypot(z[0] - q[0], z[1] - q[1]) || 1, m = A * Math.sin(u * wv * 2 * Math.PI) * Math.min(1, u * 5) * (1 - .35 * u) * Math.min(1, (1 - u) * 6) * (s.h % 2 ? 1 : -1);
      R.push([P[i][0] - (z[1] - q[1]) / l * m, P[i][1] + (z[0] - q[0]) / l * m]);
    }
    s.st = U * .03; return resample(R, s.st);
  }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function blob(s, v, per, sx, sv) { var f = (s / per) % 1 - .5; return Math.hypot(f * per / sx, v / sv); }           // a row of soft ovals down the back
  /* skins: s = distance from the head in body widths, v = across the back, -1 … 1. Each gives the scale colour there. */
  var SKIN = {
    python: { h: [96, 66, 30], f: function (s, v) { var c = mix([196, 152, 84], [142, 98, 46], Math.abs(v)), b = blob(s, v, 1.15, .42, .62), e = blob(s + .575, Math.abs(v) - .95, 1.15, .3, .34); c = mix(c, [58, 34, 18], 1 - sm(.82, 1, b)); c = mix(c, [122, 74, 34], 1 - sm(.4, .62, b)); return mix(c, [48, 28, 16], 1 - sm(.8, 1, e)); } },
    king: { h: [52, 78, 88], hood: 1, f: function (s, v) { var c = mix([92, 134, 148], [52, 84, 100], Math.abs(v)), f = (s / .95 + Math.abs(v) * .22) % 1; return mix(c, [214, 222, 206], (1 - sm(.1, .2, Math.abs(f - .5))) * .8); } },
    cobra: { h: [84, 54, 28], hood: 1, f: function (s, v) { var c = mix([146, 100, 54], [88, 56, 28], Math.abs(v)), f = (s / 1.1) % 1; return mix(c, [54, 32, 18], (1 - sm(.16, .26, Math.abs(f - .5))) * .75); } },
    redcobra: { h: [128, 34, 26], hood: 1, f: function (s, v) { var c = mix([188, 62, 44], [116, 28, 22], Math.abs(v)), f = (s / .9) % 1; return mix(c, [62, 18, 16], (1 - sm(.12, .22, Math.abs(f - .5))) * .7); } },
    giraffe: { h: [176, 104, 34], f: function (s, v) { var c = mix([236, 190, 106], [206, 146, 64], Math.abs(v)), b = Math.min(blob(s, v - .1, 1, .4, .5), blob(s + .5, v - .72, 1, .34, .36), blob(s + .45, v + .74, 1, .34, .36)); return mix(c, [142, 70, 24], 1 - sm(.78, .96, b)); } },
    rust: { h: [150, 62, 28], f: function (s, v) { var c = mix([214, 116, 58], [166, 74, 34], Math.abs(v)), b = blob(s, v, .9, .34, .6); c = mix(c, [70, 26, 14], 1 - sm(.84, 1, b)); return mix(c, [178, 46, 26], 1 - sm(.6, .78, b)); } },
    gold: { h: [176, 124, 30], f: function (s, v) { var c = mix([240, 200, 92], [198, 142, 42], Math.abs(v)), b = blob(s, Math.abs(v) - .42, .7, .2, .28); return mix(c, [104, 62, 16], 1 - sm(.7, 1, b)); } },
    leopard: { h: [170, 130, 62], f: function (s, v) { var c = mix([232, 208, 146], [190, 152, 84], Math.abs(v)), b = blob(s, v, .85, .3, .46), r = sm(.55, .7, b) * (1 - sm(.92, 1.08, b)); c = mix(c, [176, 112, 50], 1 - sm(.55, .7, b)); return mix(c, [56, 34, 18], r); } },
    green: { h: [54, 98, 40], f: function (s, v) { var c = mix([112, 158, 70], [62, 108, 44], Math.abs(v)), b = Math.abs(((s / .8) % 1) - .5) * 1.5 + Math.abs(v) * .8; return mix(c, [226, 206, 96], (1 - sm(.1, .2, Math.abs(b - .62))) * .75); } },
    vine: { h: [62, 120, 40], f: function (s, v) { var c = mix([138, 190, 76], [72, 132, 48], Math.abs(v)); return mix(c, [226, 236, 160], (1 - sm(.06, .14, Math.abs(Math.abs(v) - .62))) * .7); } },
    coral: { h: [40, 30, 34], f: function (s, v) { var f = (s / 2.1) % 1, c = f < .42 ? [196, 48, 36] : f < .5 ? [244, 212, 98] : f < .92 ? [40, 34, 44] : [244, 212, 98]; return mix(c, [20, 12, 12], Math.abs(v) * .25); } },
    teal: { h: [30, 108, 106], f: function (s, v) { var c = mix([90, 184, 172], [34, 118, 118], Math.abs(v)), b = Math.min(blob(s, v - .3, .9, .24, .34), blob(s + .45, v + .4, .9, .24, .34)); return mix(c, [14, 56, 66], 1 - sm(.75, 1, b)); } },
    wheat: { h: [150, 98, 40], hood: 1, f: function (s, v) { return mix([206, 156, 80], [146, 98, 44], Math.abs(v)); } }
  };
  function snake(sn, d) {
    var K = SKIN[sn.k], P = sn.path, N = P.length, st = sn.st, W = sn.w * U, L = N * st, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, i, m = W * 1.8;
    function wd(s) {                         // half the body's width at a distance s from the head: slim neck, full middle, long fine tail; cobras spread a hood
      var u = s / L, w = (.56 + .44 * sm(.02, .24, u)) * (1 - .94 * Math.pow(sm(.5, 1, u), 1.15));
      if (K.hood) w += .95 * sm(.25 * W, 1.05 * W, s) * (1 - sm(1.25 * W, 2.7 * W, s));
      return W / 2 * w;
    }
    var key = BW + "x" + BH + "x" + d;                // the body is the slow part: painted once for each size of the board
    if (sn.key === key) { stamp(); head(sn, K, W, wd); return; }
    P.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    x0 = Math.floor(x0 - m); y0 = Math.floor(y0 - m);
    var w = Math.ceil((x1 + m - x0) * d), h = Math.ceil((y1 + m - y0) * d), c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"), im = g.createImageData(w, h), B = im.data, fine = Math.max(1, Math.ceil(st * d / .55));
    var rows = Math.max(5, Math.min(13, Math.round(W * d / 4.2))), sc = W / rows * 1.15;          // scales across the back; never finer than the screen can show
    for (i = N - 2; i >= 0; i--) {           // every little step along the body, every little step across it: colour, scale, round shading
      var a = P[Math.max(0, i - 2)], b = P[Math.min(N - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      for (var k = 0; k < fine; k++) {
        var t = k / fine, px = P[i][0] + (P[i + 1][0] - P[i][0]) * t, py = P[i][1] + (P[i + 1][1] - P[i][1]) * t, s = (i + t) * st, hw = wd(s), ac = Math.max(2, Math.ceil(hw * d / .5));
        for (var j = -ac; j <= ac; j++) {
          var v = j / ac, X = Math.round((px + nx * hw * v - x0) * d), Y = Math.round((py + ny * hw * v - y0) * d); if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          var o = (Y * w + X) * 4, col = K.f(s / W, v), z = Math.sqrt(Math.max(0, 1 - v * v)), th = Math.asin(v) / 1.5708 * rows / 2 * hw / W * 2, sa = s / sc / 2;
          var e1 = ((sa + th * .5) % 1 + 1) % 1, e2 = ((sa - th * .5) % 1 + 1) % 1, ed = Math.min(e1, 1 - e1, e2, 1 - e2), sh = .76 + .3 * sm(0, .28, ed);
          var li = .5 + .62 * Math.max(0, -nx * v * .45 - ny * v * .62 + z * .64), sp = Math.pow(Math.max(0, -nx * v * .32 - ny * v * .5 + z * .8), 18) * 46 * sh, al = 255 * Math.min(1, (1 - Math.abs(v)) * hw * d + .45);
          if (al < B[o + 3] && al < 200) continue;
          B[o] = col[0] * li * sh + sp; B[o + 1] = col[1] * li * sh + sp; B[o + 2] = col[2] * li * sh + sp; B[o + 3] = Math.max(al, B[o + 3]);
        }
      }
    }
    g.putImageData(im, 0, 0);
    sn.key = key; sn.img = [c, x0, y0, w / d, h / d]; stamp();
    function stamp() { ctx.save(); ctx.shadowColor = "rgba(30,14,4,.55)"; ctx.shadowBlur = U * .1 * d; ctx.shadowOffsetX = U * .03 * d; ctx.shadowOffsetY = U * .06 * d; ctx.drawImage.apply(ctx, sn.img); ctx.restore(); }
    head(sn, K, W, wd);
  }
  function head(sn, K, W, wd) {
    var P = sn.path, H = P[0], k = Math.min(P.length - 1, Math.round(W * .6 / sn.st)), an = Math.atan2(H[1] - P[k][1], H[0] - P[k][0]), z = Math.max(W * .62, U * .11), c = K.h, rgb = function (f) { return "rgb(" + c.map(function (x) { return Math.min(255, Math.round(x * f)); }) + ")"; };
    ctx.save(); ctx.translate(H[0], H[1]); ctx.rotate(an); ctx.scale(z, z); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (K.hood) {                            // the mark on a cobra's hood
      ctx.strokeStyle = "rgba(250,236,190,.9)"; ctx.lineWidth = .17; ctx.beginPath(); ctx.arc(-1.95, -.62, .3, 0, 7); ctx.moveTo(-1.65, .62); ctx.arc(-1.95, .62, .3, 0, 7); ctx.moveTo(-2.2, -.45); ctx.quadraticCurveTo(-2.75, 0, -2.2, .45); ctx.stroke();
    }
    ctx.strokeStyle = "#B3202A"; ctx.lineWidth = .1; ctx.beginPath(); ctx.moveTo(1.2, 0); ctx.quadraticCurveTo(1.5, .12, 1.75, 0); ctx.lineTo(2.1, -.2); ctx.moveTo(1.75, 0); ctx.lineTo(2.1, .2); ctx.stroke();
    var g = ctx.createRadialGradient(.2, -.25, .1, 0, 0, 1.5); g.addColorStop(0, rgb(1.5)); g.addColorStop(.6, rgb(1.05)); g.addColorStop(1, rgb(.55));
    ctx.beginPath(); ctx.moveTo(-1.05, -.5); ctx.bezierCurveTo(-.75, -.95, -.1, -.98, .35, -.72); ctx.bezierCurveTo(.8, -.52, 1.28, -.42, 1.3, 0); ctx.bezierCurveTo(1.28, .42, .8, .52, .35, .72); ctx.bezierCurveTo(-.1, .98, -.75, .95, -1.05, .5); ctx.closePath();
    ctx.shadowColor = "rgba(30,14,4,.5)"; ctx.shadowBlur = 3; ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = "transparent"; ctx.strokeStyle = rgb(.4); ctx.lineWidth = .06; ctx.stroke();
    ctx.strokeStyle = rgb(.6); ctx.lineWidth = .05; ctx.beginPath(); ctx.moveTo(.75, 0); ctx.lineTo(.1, 0); ctx.lineTo(-.3, -.4); ctx.moveTo(.1, 0); ctx.lineTo(-.3, .4); ctx.moveTo(.75, 0); ctx.lineTo(.62, -.36); ctx.moveTo(.75, 0); ctx.lineTo(.62, .36); ctx.stroke();
    [-1, 1].forEach(function (y) {
      ctx.fillStyle = "#F4C84A"; ctx.beginPath(); ctx.ellipse(.3, .5 * y, .21, .17, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#20130a"; ctx.lineWidth = .06; ctx.stroke();
      ctx.fillStyle = "#140b05"; ctx.beginPath(); ctx.arc(.34, .5 * y, .105, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(.38, .5 * y - .05, .04, 0, 7); ctx.fill();
      ctx.fillStyle = rgb(.3); ctx.beginPath(); ctx.arc(1.05, .16 * y, .05, 0, 7); ctx.fill();
    });
    ctx.restore();
  }

  /* numbers and names, above everything */
  function words() {
    svg.innerHTML = "";
    var g = el("g", { "class": "vp-num", "font-size": Math.max(7, Math.min(13, U * .25)) }), t = el("g", {}), lab = el("g", { "class": "vp-lab" }), used = [], nums = [], f = small ? Math.max(8.6, Math.min(11, CW * .275)) : Math.max(11.5, Math.min(15, CH * .32)), n, p, all = CW > 56 && CH > 34;
    for (n = 1; n < LAST; n++) {
      p = xy(n); var r = Math.floor((n - 1) / COLS);
      if (r === ROWS - 1) { var c = Math.round(p[0] / CW - .5); txt(D.top[c], { x: p[0], y: p[1] + CH * .34, "font-size": Math.min(CH * .56, CW * .62), "text-anchor": "middle", fill: "#5B1D10", "class": "vp-big" }, t); }
      var ns = Math.max(7, Math.min(13, U * .25)); txt(n, { x: p[0] - CW / 2 + 2, y: p[1] - CH / 2 + ns * .92 }, g);
      nums.push([p[0] - CW / 2 + 1, p[1] - CH / 2, p[0] - CW / 2 + 3 + ns * .6 * String(n).length, p[1] - CH / 2 + ns * .95]);
    }
    txt(D.n[LAST], { x: BW / 2, y: TOP * .72, "font-size": TOP * .62, "text-anchor": "middle", fill: "#7A1E12", "class": "vp-big" }, t);
    txt(D.n[0], { x: BW * .6, y: BH - LOW * .26, "font-size": LOW * .62, "text-anchor": "middle", fill: "#FBE9C6", "class": "vp-big" }, t);
    function put(n, s, cls, z) {             // a name at the foot of its square; pushed up or down a little if another name is there
      var p = xy(n), e = txt(s, { x: p[0], y: 0, "font-size": z, "text-anchor": "middle", "class": cls }, lab), w, x, k, y, b, ok;
      try { w = e.getComputedTextLength(); } catch (er) { w = s.length * z * .6; }
      var mx = cls === "o" ? CW - 4 : CW * 1.75; if (w > mx) { z *= Math.max(.8, mx / w); e.setAttribute("font-size", z); w = e.getComputedTextLength(); if (w > mx && cls === "o") { e.remove(); return; } }
      x = Math.max(w / 2 + 2, Math.min(BW - w / 2 - 2, p[0]));
      var tr = cls === "o" ? [.44] : [.44, .36, .28, .2, .1, .5, -.08, .62, -.3];
      var hit = function (b, list) { return list.some(function (q) { return !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]); }); };
      for (var pass = 0; pass < (cls === "o" ? 1 : 2) && !ok; pass++) for (k = 0; k < tr.length; k++) { y = p[1] + CH * tr[k]; b = [x - w / 2, y - z * .8, x + w / 2, y + z * .2]; ok = !hit(b, used) && (pass || cls === "o" || !hit(b, nums)); if (ok) break; }
      if (!ok) { if (cls === "o") { e.remove(); return; } y = p[1] + CH * .44; b = [x - w / 2, y - z, x + w / 2, y]; }
      used.push(b); e.setAttribute("x", x); e.setAttribute("y", y);
    }
    D.snakes.forEach(function (s) { put(s.h, small ? s.q || s.a : s.a + (s.q && CW > 70 ? " · " + s.q : ""), "s", f); });
    D.ladders.forEach(function (l) { put(l.b, small ? l.q : l.a, "l", f); });
    D.ladders.forEach(function (l) { put(l.t, l.c, "t", f * .95); });
    if (all) for (n = 1; n < LAST; n++) if (D.n[n] && !SNAKE[n] && !LADDER[n] && !D.ladders.some(function (l) { return l.t === n; }) && n < 122) put(n, D.n[n], "o", f * .9);
    el("g", { id: "vptok" });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (BW) { drawBoard(); if (!touched) goGame(); } });

  /* ═════════ tokens ═════════ */
  var G = null, busy = false, playing = false, slideAt = null;   // slideAt = [player, x, y] while a token rides a snake/ladder
  function drawTokens() {
    var g = $("vptok"); if (!g) return; g.innerHTML = ""; if (!G) return;
    var grp = {}, R = U * .27;
    G.players.forEach(function (p, i) { if (!(slideAt && slideAt[0] === i)) (grp[p.pos] = grp[p.pos] || []).push(i); });
    function one(i, x, y, r) {
      el("ellipse", { cx: x + r * .1, cy: y + r * .8, rx: r * .95, ry: r * .4, fill: "#000", opacity: .3 }, g);
      el("circle", { cx: x, cy: y, r: r, fill: COLORS[G.players[i].c], stroke: "#fff", "stroke-width": Math.max(1.4, r * .2) }, g);
      el("ellipse", { cx: x - r * .3, cy: y - r * .35, rx: r * .38, ry: r * .24, fill: "#fff", opacity: .5 }, g);
      if (i === G.turn && G.win === null) el("circle", { "class": "vp-ring", cx: x, cy: y, r: r * 1.3, fill: "none", stroke: "#2E1C0E", "stroke-width": Math.max(1.2, r * .13) }, g);
    }
    Object.keys(grp).forEach(function (pos) {
      var p = xy(+pos), list = grp[pos];
      list.forEach(function (i, k) {
        if (+pos === 0) one(i, (k + .6) * LOW * .95, p[1], LOW * .33);
        else if (+pos === LAST) one(i, p[0] + BW * .2 + k * TOP, p[1], TOP * .36);
        else {                               // several in one square: neat rows, none over another, all inside the square
          var n = list.length, cs = n < 2 ? 1 : n < 5 ? 2 : n < 7 || CW < CH * 1.3 ? 3 : 4, rs = Math.ceil(n / cs), row = Math.floor(k / cs), inRow = Math.min(cs, n - row * cs), w = CW * .94 / cs, h = CH * .92 / rs;
          one(i, p[0] + (k % cs - (inRow - 1) / 2) * w, p[1] + (row - (rs - 1) / 2) * h, n < 2 ? R : Math.min(R, w * .4, h * .4));
        }
      });
    });
    if (slideAt) one(slideAt[0], slideAt[1], slideAt[2], R);
  }
  function ride(i, path, ms) {             // move a token along a snake's body or up a ladder
    return new Promise(function (done) {
      var t0 = performance.now(), d = [0], k, over = false; setTimeout(function () { if (!over) { over = true; slideAt = null; done(); } }, ms + 400);
      for (k = 1; k < path.length; k++) d.push(d[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
      var tot = d[d.length - 1];
      (function f(now) {
        if (over) return;
        var u = Math.min(1, (now - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, s = e * tot, j = 0;
        while (j < d.length - 2 && d[j + 1] < s) j++;
        var q = (s - d[j]) / ((d[j + 1] - d[j]) || 1), x = path[j][0] + (path[j + 1][0] - path[j][0]) * q, y = path[j][1] + (path[j + 1][1] - path[j][1]) * q;
        slideAt = [i, x, y]; drawTokens();
        if (u < 1) requestAnimationFrame(f); else { over = true; slideAt = null; done(); }
      })(t0);
    });
  }

  /* ═════════ the row at the foot of the screen: colours, dice, words ═════════ */
  var mode = "local", me = cid(), sayT = 0, autoT = 0;       // mode: local | host | guest
  var kind8 = [1, 2, 0, 0, 0, 0, 0, 0];                       // this phone's game: what each colour is – 0 not playing, 1 a person, 2 the computer
  try { var sv = JSON.parse(mem("vp-kinds") || "null"); if (sv && sv.length === 8 && okKinds(sv)) kind8 = sv; } catch (e) { /* ok */ }
  var S = { snd: 0, six: 0, tri: 0, beg: 0, over: 0, fast: 0, intro: 0 }, RULES = ["six", "tri", "beg", "over"];      // 0 = the way most people play
  try { var ss = JSON.parse(mem("vp-set") || "{}"); for (var sk in S) if (ss[sk] === 1) S[sk] = 1; } catch (e) { /* ok */ }
  var names = ["", "", "", "", "", "", "", ""], mine = clean(mem("vp-myname"));
  try { (JSON.parse(mem("vp-names8") || "[]") || []).slice(0, 8).forEach(function (n, i) { names[i] = clean(n); }); } catch (e) { /* ok */ }
  function clean(n) { return String(n || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 14); }
  function rules() { var r = {}; RULES.forEach(function (k) { r[k] = S[k]; }); return r; }
  function who(p) { return p.n || (p.bot ? W.kinds[2] : W.colors[p.c]); }

  /* sounds: the dice is a real recording, the rest are made here; silent until the first touch (browsers want that) */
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
  function fresh(players) { return { players: players, turn: 0, win: null, started: false, seq: 0, last: "", run: 0, r: rules() }; }
  function nm(p) { return W.colors[p.c]; }
  function idle() { return busy ? wait(80).then(idle) : Promise.resolve(); }

  function tell(m, kind, ms) {                   // the row opens by one line; it closes by itself when ms is given
    clearTimeout(sayT); $("vpsay").className = kind || ""; if (m) $("vpsay").textContent = m; $("vpmore").classList.toggle("on", !!m);
    if (ms) sayT = setTimeout(function () { $("vpmore").classList.remove("on"); }, ms);
  }
  function dieFace(n) {
    var pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [];
    [].forEach.call($("vpdie").children, function (s, i) { s.className = pips.indexOf(i) > -1 ? "v" : ""; });
    $("vpdie").setAttribute("aria-label", n ? W.die + " (" + n + ")" : W.die);
  }
  async function play(r) {                     // the same on every phone: move, snake / ladder, next turn – by the rules the game carries (G.r)
    busy = playing = true; introOff(); tell(""); render(); snd("dice");
    var R = G.r || {}, p = G.players[G.turn], d = $("vpdie"), sp = (p.bot ? .62 : 1) * (S.fast ? .45 : 1), k; d.classList.add("roll");
    for (k = S.fast ? 6 : 0; k < 9; k++) { dieFace(1 + (r + k) % 6); await wait(62); }       // it tumbles while it is shaken and shows its number as it lands
    d.classList.remove("roll"); dieFace(r); await wait(S.fast ? 160 : 430);
    G.run = r === 6 ? (G.run || 0) + 1 : 0;
    var msg = "", kind = "", L_ = 0, dead = r === 6 && !R.six && R.tri && G.run >= 3, left = LAST - p.pos, go = r, l, s;
    async function steps(n, dir) { for (var j = 0; j < n; j++) { p.pos += dir; snd("step", j); drawTokens(); render(); await wait(170 * sp); } }
    if (dead) { msg = W.third; snd("no"); go = 0; }
    else if (R.beg && p.pos === 0) { if (r === 6) go = 1; else { msg = fmt(W.need6, nm(p), r); snd("no"); go = 0; } }
    else if (r > left && !R.over) { msg = fmt(W.exact, nm(p), r, left); snd("no"); go = 0; }
    if (go > left) { await steps(left, 1); await wait(160 * sp); await steps(go - left, -1); msg = fmt(W.bounce, nm(p), r, p.pos); }
    else await steps(go, 1);
    if (go) {
      l = LADDER[p.pos]; s = SNAKE[p.pos];
      while (l || s) {                         // if one ever ends where another begins
        L_ = 1;
        if (l) { msg = fmt(W.ladder, l.a, l.b, l.t, l.c); kind = "up"; tell(msg, kind); await wait(300 * sp); snd("up"); await ride(G.turn, l.path, 800 * (S.fast ? .6 : 1)); p.pos = l.t; }
        else { msg = fmt(W.snake, s.a + (s.q ? " (" + s.q + ")" : ""), s.h, s.t, s.b); kind = "down"; tell(msg, kind); await wait(300 * sp); snd("down"); await ride(G.turn, s.path, 1100 * (S.fast ? .6 : 1)); p.pos = s.t; }
        l = LADDER[p.pos]; s = SNAKE[p.pos];
        if (l || s) { render(); await wait(700); }
      }
    }
    var again = r === 6 && !R.six && !dead;
    if (p.pos === LAST) { G.win = G.turn; msg = fmt(W.win, nm(p)); kind = "win"; snd("win"); }
    else if (again) msg = (msg ? msg + " · " : fmt(W.rolled, nm(p), 6) + " – ") + W.six;
    if (msg) { render(); tell(msg, kind, kind === "win" ? 0 : 4200); await wait(L_ ? 900 * sp : 350); }
    if (G.win === null && !again) { G.turn = (G.turn + 1) % G.players.length; G.run = 0; }
    G.last = msg; G.seq++; busy = playing = false; render();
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

  function canRoll() {                       // may this phone's dice be pressed now?
    if (busy || introDone) return false;
    if (!G) return mode === "local";
    if (!G.started || G.win !== null) return false;
    var p = G.players[G.turn];
    if (mode === "local") return !p.bot;
    if (mode === "guest" && !linked) return false;
    return p.id === me || (mode === "host" && !!p.off);
  }
  function roll() {                          // the phone that keeps the game throws the dice (its own turn, the computer's, or someone who is away)
    var r = rnd6();
    if (mode === "host") hostSend({ t: "roll", r: r, seq: G.seq });
    play(r).then(function () { if (mode === "host") hostSend({ t: "state", g: G }); });
  }
  function auto() {                          // the computer plays by itself; someone who has left gets 20 seconds, after that their turns pass quickly until they are back
    clearTimeout(autoT);
    if (!G || !G.started || G.win !== null || busy || introDone || mode === "guest") return;
    var p = G.players[G.turn], seq = G.seq, t = p.bot ? 650 : mode === "host" && p.off ? (p.missed ? 2500 : 20000) : 0;
    if (t) autoT = setTimeout(function () { if (busy || !G || G.seq !== seq || G.players[G.turn] !== p || !(p.bot || p.off)) return; if (p.off) p.missed = 1; roll(); }, t);
  }
  $("vpdie").onclick = function () {
    closePops();
    if (!canRoll()) return;
    var bx = box.getBoundingClientRect();
    if (bx.top < navH() || bx.bottom > (SIDE ? window.innerHeight : $("vpdie").getBoundingClientRect().top)) goGame(true);   // bring the board back when the page was scrolled
    if (!G) {                                // the first roll starts the game on this phone; a person goes first
      var ps = []; kind8.forEach(function (k, c) { if (k) ps.push({ c: c, pos: 0, bot: k === 2, n: names[c] }); });
      G = fresh(ps); G.started = true; while (G.players[G.turn].bot) G.turn++;
      intro().then(function () { if (G && G.started && !busy && mode === "local") roll(); }); return;
    }
    if (mode === "guest") {
      var seq = G.seq; send({ t: "roll" }); busy = true; render();
      setTimeout(function () { if (busy && G && G.seq === seq && !playing) { busy = false; render(); } }, 6000);   // no answer – let them press again
      return;
    }
    roll();
  };

  var MAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4.3"/><path d="M3.8 21c0-5 3.4-7.8 8.2-7.8s8.2 2.8 8.2 7.8z"/></svg>',
    BOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2h2v4h5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h5zM8 10.5a1.8 1.8 0 1 0 .01 0zM16 10.5a1.8 1.8 0 1 0 .01 0zM8 16v1.5h8V16z" fill-rule="evenodd"/></svg>';
  function chip(c, o) {
    return '<button type="button" class="vp-c' + (o.cls || "") + '" data-c="' + c + '" style="--c:' + COLORS[c] + '"' + (o.who ? "" : o.pressed === undefined ? " disabled" : ' aria-pressed="' + o.pressed + '"') + ' aria-label="' + esc(W.colors[c] + (o.label || "")) + '">' + (o.text || "") + "</button>";
  }
  function render() {
    var d = $("vpdie"), going = G && G.started, h = "", c = going ? G.players[G.win !== null ? G.win : G.turn].c : mode !== "local" && G ? G.players[0].c : kind8.indexOf(1);
    if (!going && mode !== "local" && G) h = G.players.map(function (q) { return chip(q.c, { cls: q.id === me ? " me" : "", label: q.id === me ? " (" + W.you + ")" : "" }); }).join("");   // waiting in an online room
    else if (!going) for (var i = 0; i < 8; i++) { var kd = kind8[i]; h += chip(i, { pressed: !!kd, cls: kd ? " set" : "", text: kd === 1 ? MAN : kd === 2 ? BOT : "+", label: " – " + W.kinds[kd] }); }
    else h = G.players.map(function (q, i) {            // in the game: where each colour stands, whose turn it is
      var cur = i === (G.win !== null ? G.win : G.turn);
      return chip(q.c, { cls: (cur ? " cur" : "") + (q.pos > 99 ? " n3" : "") + (q.off ? " off" : "") + (mode !== "local" && q.id === me ? " me" : ""), who: 1, text: (G.win === i ? "★" : q.pos || "") + (q.bot ? "<i>" + BOT + "</i>" : ""), label: (q.n ? " – " + q.n : "") + (q.bot ? " – " + W.kinds[2] : "") + (q.pos ? " – " + q.pos : "") + (mode !== "local" && q.id === me ? " (" + W.you + ")" : "") + (q.off ? " (" + W.off + ")" : "") });
    }).join("");
    if (h !== render.h) { $("vpcols").innerHTML = h; render.h = h; }
    d.style.setProperty("--c", COLORS[c]);
    var can = canRoll();
    d.disabled = !can; d.classList.toggle("ask", can); d.classList.toggle("idle", !can && !busy);
    if (going && can && mode !== "local" && G.players[G.turn].id === me && render.rang !== G.seq) { render.rang = G.seq; snd("turn"); }
    if (going && !busy && G.win === null && mode !== "local") { var p = G.players[G.turn]; if (render.told !== G.seq && !$("vpmore").classList.contains("on")) { render.told = G.seq; tell(p.id === me ? fmt(W.yours, nm(p)) : mode === "host" && p.off ? fmt(W.offroll, nm(p)) : fmt(W.wait, nm(p)), "", 5000); } }
    $("vpnew").disabled = mode === "guest" || !going;
    drawTokens(); auto();
  }
  $("vpcols").onclick = function (e) {          // before the game: a person → the computer → not playing → …
    var b = e.target.closest(".vp-c"); if (!b || b.disabled) return;
    if (G && G.started) { var gp = G.players.filter(function (x) { return x.c === +b.dataset.c; })[0]; if (gp && !busy) tell(W.colors[gp.c] + (gp.n || gp.bot ? " – " + who(gp) : "") + " · " + (gp.pos || D.n[0]), "", 2600); return; }
    if (G || mode !== "local") return;
    var c = +b.dataset.c, k = kind8.slice(), n = 0;
    do { k[c] = (k[c] + 1) % 3; n++; } while (!okKinds(k) && n < 3);
    if (k[c] === kind8[c]) { tell(W.needtwo, "", 3000); return; }
    kind8 = k; mem("vp-kinds", JSON.stringify(k)); render(); tell(W.colors[c] + " – " + W.kinds[k[c]], "", 2600);
    var f = $("vpcols").querySelector('[data-c="' + c + '"]'); if (f) f.focus({ preventScroll: true });
  };
  function reset() {
    if (mode === "host") { G.players.forEach(function (p) { p.pos = 0; }); G.turn = 0; G.win = null; G.run = 0; G.players.forEach(function (p) { p.missed = 0; }); G.last = ""; G.seq++; hostSend({ t: "state", g: G }); tell(""); dieFace(0); render(); intro(); return; }
    mode = "local"; G = null; dieFace(5); tell(W.hint, "", 9000); render();
  }
  $("vpnew").onclick = function () {
    if (busy) return; closePops();
    if (G && G.win !== null) { reset(); return; }
    tell(W.again); var y = document.createElement("button"); y.type = "button"; y.textContent = W.yes; y.onclick = function () { if (!busy) reset(); }; $("vpsay").appendChild(y);
    sayT = setTimeout(function () { $("vpmore").classList.remove("on"); }, 6000);
  };
  svg.addEventListener("click", function (e) {           // tap a square: what it means
    if (busy) return; closePops();
    var b = svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, c = Math.max(0, Math.min(COLS - 1, Math.floor(x / CW))), r = Math.floor((BH - LOW - y) / CH), n = r * COLS + (r % 2 ? COLS - c : c + 1), m, k = "";
    if (y < TOP) { tell(W.top_, "win", 4200); return; }
    if (r < 0) { tell(W.low, "", 4200); return; }
    m = D.n[n] ? fmt(W.sq, n, D.n[n]) : String(n);
    D.snakes.forEach(function (s) { if (s.h === n || (s.t && s.t === n)) { m = fmt(W.sqsnake, s.a + (s.q ? " – " + s.q : ""), s.h, D.n[s.t], s.t); k = "down"; } });
    D.ladders.forEach(function (l) { if (l.b === n || l.t === n) { m = fmt(W.sqladder, l.a, l.b, l.c, l.t); k = "up"; } });
    tell(m, k, 4200);
  });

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
  /* settings */
  function setDraw() {
    var g = mode === "local" ? null : G, h = "";
    W.set.forEach(function (o) {
      var rule = RULES.indexOf(o[0]) > -1, v = rule && g ? (g.r || {})[o[0]] || 0 : S[o[0]], dis = rule && mode === "guest" || o[0] === "tri" && (g ? (g.r || {}).six : S.six);
      h += '<div class="vp-opt"><span id="vo-' + o[0] + '">' + esc(o[1]) + '</span><div role="group" aria-labelledby="vo-' + o[0] + '">' + [2, 3].map(function (i) { return '<button type="button" data-k="' + o[0] + '" data-v="' + (i - 2) + '" aria-pressed="' + (v === i - 2) + '"' + (dis ? " disabled" : "") + ">" + esc(o[i]) + "</button>"; }).join("") + "</div></div>";
    });
    $("vpopts").innerHTML = h; $("vprnote").hidden = mode !== "guest";
    $("vpnames").hidden = mode !== "local"; if (mode !== "local") return;
    $("vpnamelist").innerHTML = kind8.map(function (k, c) { return k ? '<label class="vp-nm">' + chip(c, { text: k === 2 ? BOT : MAN }) + '<input type="text" maxlength="14" autocomplete="off" data-c="' + c + '" value="' + esc(names[c]) + '" placeholder="' + esc(k === 2 ? W.kinds[2] : W.colors[c]) + '" aria-label="' + esc(W.colors[c]) + '"></label>' : ""; }).join("");
  }
  $("vpopts").onclick = function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    var k = b.dataset.k; S[k] = +b.dataset.v; mem("vp-set", JSON.stringify(S)); if (k === "snd") { wake(); setTimeout(function () { snd("turn"); }, 60); }
    if (RULES.indexOf(k) > -1) { var g = room() || (mode === "local" ? G : null); if (G && mode === "local") G.r = rules(); if (L) L.r = rules(); if (g) g.r = rules(); if (mode === "host") idle().then(function () { hostSend({ t: "state", g: G }); }); }
    setDraw(); var f = $("vpopts").querySelector('[data-k="' + k + '"][data-v="' + S[k] + '"]'); if (f) f.focus({ preventScroll: true });
  };
  $("vpnamelist").addEventListener("input", function (e) {
    var c = +e.target.dataset.c; names[c] = clean(e.target.value); mem("vp-names8", JSON.stringify(names));
    if (G && mode === "local") { G.players.forEach(function (p) { if (p.c === c) p.n = names[c]; }); if (!busy) render(); }
  });
  function showGame() { closePops(); $("vpmore").classList.remove("on"); if (!G.seq) dieFace(0); render(); }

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
    var h = ""; for (var i = 0; i < 8; i++) { var q = g.players[i]; h += q ? '<span class="vp-one">' + chip(q.c, { cls: (q.id === me ? " me" : "") + (q.off ? " off" : ""), label: q.id === me ? " (" + W.you + ")" : "" }) + "<small>" + esc(q.n || "") + "</small></span>"  : '<span class="vp-free"></span>'; }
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
      L = fresh([{ c: Math.max(0, kind8.indexOf(1)), pos: 0, id: me, n: mine }]); say(""); panel();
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
        else if (g.players.length >= 8) { c.send({ t: "err", k: "full" }); return; }
        else {
          var used = g.players.map(function (q) { return q.c; }), col = [0, 1, 2, 3, 4, 5, 6, 7].filter(function (x) { return used.indexOf(x) < 0; })[0];
          g.players.push({ c: col, pos: 0, id: id, n: clean(m.n) });
        }
        c.pid = id;
        if (mode === "local") { mode = "host"; G = L; dieFace(0); tell(""); }      // the first one in: from now on this phone is the room's
        hostSend({ t: "state", g: G }); render(); panel();
        if (!G.started) { say(""); pinned = "vpnet"; openPop("vpnet"); }
      });
    } else if (m.t === "name") { room().players.forEach(function (q) { if (q.id === c.pid) q.n = clean(m.n); }); idle().then(function () { if (room()) hostSend({ t: "state", g: room() }); panel(); render(); });
    } else if (m.t === "bye") { c.close(); conns = conns.filter(function (x) { return x !== c; }); away(c); }
    else { back(c); if (m.t === "roll" && mode === "host" && G.started && !busy && G.win === null && G.players[G.turn].id === c.pid) roll(); }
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
        if (m.t === "roll") chain = chain.then(function () { if (my === J && G) return play(m.r); });
        if (m.t === "state") {
          clearTimeout(timer); var first = !linked; linked = true; c.lost = lost; $("vpjoin").disabled = false;
          chain = chain.then(function () { return first ? (mode === "guest" ? null : idle()) : null; }).then(function () {
            if (my !== J) return;
            var was = mode === "guest" && G && G.started && !until; until = 0; mode = "guest"; code = k; G = m.g; busy = false; say(G.started ? "" : W.waitstart);
            if (first) tell("");
            if (G.started && !was) { showGame(); if (!G.seq) intro(); }
            else { if (G.started && !G.last && G.seq && G.players.every(function (p) { return !p.pos; }) && !G.run && !G.turn) { dieFace(0); tell(""); intro(); } render(); }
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
    if (was) idle().then(function () { if (mode !== "local") return; G = null; dieFace(5); render(); panel(); if (m) tell(m, "", 6000); });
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

  if (/[?&]vptest=1/.test(location.search) && /^(localhost|127\.)/.test(location.hostname)) root.vpTest = { play: play, draw: drawBoard, set: function (g) { G = g; render(); }, get: function () { return G; } };   // only for our own checks on this computer

  /* ═════════ start ═════════ */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  drawBoard(); dieFace(5); render(); tell(W.hint, "", 9000); goGame();
  window.addEventListener("load", function () { if (!touched) goGame(); setTimeout(function () { if (touched) return; if (window.innerHeight !== rh && !busy) { rh = window.innerHeight; rw = window.innerWidth; drawBoard(); } goGame(); }, 400); });
  var rz = 0, rw = window.innerWidth, rh = window.innerHeight;
  window.addEventListener("resize", function refit() {           // not for the few px of a phone's address bar hiding, and never while a piece moves
    clearTimeout(rz); rz = setTimeout(function () { if (window.innerWidth === rw && Math.abs(window.innerHeight - rh) < (touched ? 90 : 1)) return; if (busy) { refit(); return; } rw = window.innerWidth; rh = window.innerHeight; var top = box.getBoundingClientRect().top, at = !touched || Math.abs(top - navH() - 5) < 12; drawBoard(); if (at) goGame(); }, 200);
  });
  var q = /[?&]room=([A-Za-z]{4})/.exec(location.search);
  if (q) { pinned = "vpnet"; openPop("vpnet"); panel(); $("vpcode").value = q[1].toUpperCase(); $("vpjoin").click(); }
})();
