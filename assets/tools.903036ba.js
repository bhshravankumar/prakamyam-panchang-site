/* jyo.js – birth star, chart, dasha and the 36 gunas, worked out on the visitor's own phone. Needs Astronomy Engine (MIT, Don Cross).
   Sidereal places with the Lahiri ayanamsa and the mean node, as in the panchangam pages. Checked against Swiss Ephemeris: site/check_jyo.py */
var Jyo = (function (A) {
  'use strict';
  var R = Math.PI / 180, m360 = function (x) { return ((x % 360) + 360) % 360; };
  var BODY = { sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn' };
  var KEYS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  var cy = function (t) { return t.tt / 36525; };
  function ayan(t) { var T = cy(t); return 23.8570924 + 1.3968879 * T + 0.0003076 * T * T; }      // Lahiri, mean
  function nut(t) { return A.e_tilt(t).dpsi / 3600; }
  function trop(body, t) {                                    // apparent longitude, equinox of date
    if (body === 'Moon') return A.EclipticGeoMoon(t).lon;
    if (body === 'Sun') return A.SunPosition(t).elon;
    return A.Ecliptic(A.GeoVector(body, t, true)).elon;
  }
  function lon(key, t) {
    if (key === 'rahu' || key === 'ketu') { var T = cy(t), n = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + T * T * T / 467441; return m360(n - ayan(t) + (key === 'ketu' ? 180 : 0)); }
    return m360(trop(BODY[key], t) - nut(t) - ayan(t));
  }
  function lagna(t, lat, lng) {
    var e = A.e_tilt(t).tobl * R, th = m360(A.SiderealTime(t) * 15 + lng) * R, f = lat * R;
    var a = Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(f) * Math.sin(e))) / R;
    return m360(a - nut(t) - ayan(t));
  }
  // ── local clock time of a place → the moment (old time zones and summer time come from the browser's own tables)
  function offset(ms, tz) {
    var p = {}, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    f.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = +x.value; });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  }
  function utc(y, m, d, h, mi, tz) {
    var w = Date.UTC(y, m - 1, d, h, mi), o = offset(w, tz), u = w - o, o2 = offset(u, tz);
    return o2 === o ? u : w - o2;
  }
  var part = function (L) { L = m360(L); var q = Math.floor(L / (10 / 3)); return { lon: L, rashi: Math.floor(L / 30), deg: L % 30, nak: Math.floor(q / 4), pada: q % 4 + 1, nav: q % 12 }; };
  function star(ms) { return part(lon('moon', A.MakeTime(new Date(ms)))); }

  function chart(ms, lat, lng, tz) {
    var t = A.MakeTime(new Date(ms)), t2 = A.MakeTime(new Date(ms + 3600e3)), g = {};
    KEYS.forEach(function (k) {
      var a = lon(k, t); g[k] = part(a);
      g[k].retro = k !== 'sun' && k !== 'moon' && k !== 'rahu' && k !== 'ketu' && ((lon(k, t2) - a + 540) % 360) - 180 < 0;
    });
    var obs = new A.Observer(lat, lng, 0), rise = null, set = null, off = offset(ms, tz);
    try {
      rise = A.SearchRiseSet(A.Body.Sun, obs, +1, new Date(ms), -1.5);       // the sunrise before the birth
      set = rise && A.SearchRiseSet(A.Body.Sun, obs, -1, rise.date, 1.5);
    } catch (e) { rise = null; }
    var day = new Date((rise ? rise.date.getTime() : ms) + off), d = m360(g.moon.lon - g.sun.lon), k = Math.floor(d / 6);
    return { g: g, lagna: part(lagna(t, lat, lng)), ay: ayan(t), wd: day.getUTCDay(), rise: rise && rise.date.getTime(), set: set && set.date.getTime(),
      tithi: Math.floor(d / 12), yoga: Math.floor(m360(g.moon.lon + g.sun.lon) / (360 / 27)), karana: k === 0 ? 10 : k >= 57 ? k - 50 : (k - 1) % 7 };
  }
  // when the moon leaves its nakshatra / rashi pieces on the birth day: the changes between two moments
  function changes(a, b, size) {
    var out = [], f = function (x) { return lon('moon', A.MakeTime(new Date(x))); }, p = Math.floor(f(a) / size), x = a;
    while (x < b) {
      var y = Math.min(b, x + 3600e3), q = Math.floor(f(y) / size);
      if (q !== p) { var l = x, h = y; while (h - l > 15e3) { var m = (l + h) / 2; if (Math.floor(f(m) / size) === p) l = m; else h = m; } out.push({ at: h, from: p, to: q }); p = q; }
      x = y;
    }
    return out;
  }
  // ── Vimshottari
  var DL = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'], DY = [7, 20, 6, 10, 7, 18, 16, 19, 17], YEAR = 365.25 * 864e5;
  function dasha(ms, moon) {
    var i = moon.nak % 9, done = (moon.lon % (40 / 3)) / (40 / 3), at = ms - done * DY[i] * YEAR, out = [];
    for (var n = 0; n < 9; n++) {
      var j = (i + n) % 9, s = at, sub = [];
      for (var k = 0; k < 9; k++) { var q = (j + k) % 9, len = DY[j] * DY[q] / 120 * YEAR; sub.push({ lord: DL[q], from: s, to: s + len }); s += len; }
      out.push({ lord: DL[j], from: at, to: s, sub: sub }); at = s;
    }
    return { list: out, left: (1 - done) * DY[i] };
  }
  // ── the 36 gunas (bride first, groom second)
  var VARNA = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];                                       // Shudra 0 … Brahmin 3
  var VASHYA = [[2, 1, 1, 0, 1], [1, 2, .5, 0, 1], [1, .5, 2, 1, 1], [0, 0, 1, 2, 0], [1, 0, 1, 0, 2]];
  var YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
  var YT = ['42232221013321', '24332222312320', '23421213312031', '33242111122202', '22124212210211', '22212402213321', '22111042222212', '12312224303221', '03312223412221', '11121120141121', '32220323214221', '33022322212432', '22301212222342', '10121121111224'];
  var GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0], GT = [[6, 6, 0], [5, 6, 0], [1, 0, 6]];
  var NADI = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2];
  var LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];                                         // Sun Moon Mars Mercury Jupiter Venus Saturn
  var MT = [[5, 5, 5, 4, 5, 0, 0], [5, 5, 4, 1, 4, .5, .5], [5, 4, 5, .5, 5, 3, .5], [4, 1, .5, 5, .5, 5, 4], [5, 4, 5, .5, 5, .5, 3], [0, .5, 3, 5, .5, 5, 5], [0, .5, .5, 4, 3, 5, 5]];
  function vclass(p) { var r = p.rashi, first = p.deg <= 15; return r === 8 ? (first ? 1 : 0) : r === 9 ? (first ? 0 : 2) : [0, 0, 1, 2, 3, 1, 1, 4, 0, 0, 1, 2][r]; }
  function match(b, g) {
    var tara = function (x, y) { var r = ((y - x + 27) % 27 + 1) % 9; return r === 3 || r === 5 || r === 7 ? 0 : 1.5; };
    var d = (g.rashi - b.rashi + 12) % 12 + 1, bad = [2, 12, 5, 9, 6, 8].indexOf(d) >= 0;
    var k = [VARNA[g.rashi] >= VARNA[b.rashi] ? 1 : 0, VASHYA[vclass(b)][vclass(g)], tara(b.nak, g.nak) + tara(g.nak, b.nak), +YT[YONI[b.nak]][YONI[g.nak]],
      MT[LORD[b.rashi]][LORD[g.rashi]], GT[GANA[b.nak]][GANA[g.nak]], bad ? 0 : 7, NADI[b.nak] === NADI[g.nak] ? 0 : 8];
    return { k: k, total: k.reduce(function (x, y) { return x + y; }, 0), dist: d, back: (b.rashi - g.rashi + 12) % 12 + 1,
      sameLord: LORD[b.rashi] === LORD[g.rashi], friends: MT[LORD[b.rashi]][LORD[g.rashi]] >= 4,
      of: [b, g].map(function (p) { return { varna: VARNA[p.rashi], vashya: vclass(p), yoni: YONI[p.nak], gana: GANA[p.nak], nadi: NADI[p.nak], lord: LORD[p.rashi] }; }) };
  }
  return { lon: lon, lagna: lagna, ayan: ayan, utc: utc, offset: offset, part: part, star: star, chart: chart, changes: changes, dasha: dasha, match: match, KEYS: KEYS, DL: DL, YT: YT, YONI: YONI };
})(typeof Astronomy !== 'undefined' ? Astronomy : require('./vendor/astronomy-2.1.19.min.js'));
if (typeof module !== 'undefined') module.exports = Jyo;

/* tools.js – the forms and results of the four tools (birth star, birth chart, matching, baby names). The sums are in jyo.js. */
(function () {
  'use strict';
  var F = document.getElementById('tool'), OUT = document.getElementById('tout'); if (!F) return;
  var W = JSON.parse(document.getElementById('tdata').textContent), S = W.s, KIND = F.dataset.tool, KEY = 'pk-birth';
  var $ = function (id) { return document.getElementById(id); }, all = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fill = function (s, v) { return s.replace('%', v); }, pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var MODE = 's', PLACE = {}, files = {}, IN = 'Asia/Kolkata';
  var get = function (u) { return files[u] || (files[u] = fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { delete files[u]; throw e; })); };
  var error = function (t) { var p = F.querySelector('.terr'); p.textContent = t || ''; p.hidden = !t; };

  // ═════ place: type a few letters, choose from the list
  var norm = function (s) { return s.normalize('NFKD').replace(/[\u0300-\u036f\u200c\u200d]/g, '').toLowerCase().trim(); };
  function lists() { return get(W.places).then(function (P) { return P.list || (P.list = P.rows.map(function (r) { var st = P.states[r[3]], i = { te: 1, en: 0, hi: 2 }[W.lang]; return { n: (W.lang === 'te' && r[1]) || (W.lang === 'hi' && r[2]) || r[0], s: st[i], lat: r[4], lng: r[5], tz: IN, k: [norm(r[0]), norm(r[1]), norm(r[2])] }; })); }); }
  function world() { return get(W.world).then(function (P) { return P.list || (P.list = P.rows.map(function (r) { return { n: r[0], s: (r[1] ? r[1] + ', ' : '') + P.countries[r[2]], lat: r[3], lng: r[4], tz: P.tz[r[5]], k: [norm(r[0])] }; })); }); }
  function place(p) {
    var inp = $(p + 'place'), ul = $(p + 'list'), cur = -1, hits = [], n = 0;
    if (!inp) return;
    var close = function () { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); cur = -1; };
    var choose = function (h) { PLACE[p] = h; inp.value = h.n + ', ' + h.s; close(); error(''); };
    var find = function (L, q, max) {
      var a = [], b = [], i, j, k;
      for (i = 0; i < L.length && a.length < max; i++) for (j = 0; j < L[i].k.length; j++) { k = L[i].k[j]; if (!k) continue; if (k.indexOf(q) === 0) { a.push(L[i]); break; } if (k.indexOf(' ' + q) > 0) { b.push(L[i]); break; } }
      return a.concat(b).slice(0, max);
    };
    inp.addEventListener('input', function () {
      delete PLACE[p];
      var q = norm(inp.value), me = ++n; if (q.length < 2) return close();
      lists().then(function (L) {
        var a = find(L, q, 7), show = function (h, done) {
          if (me !== n) return;
          hits = h; cur = -1; ul.innerHTML = h.map(function (x, i) { return '<li role="option" data-i="' + i + '"><b>' + esc(x.n) + '</b> <small>' + esc(x.s) + '</small></li>'; }).join('') || (done ? '<li class="no">' + esc(S.noplace) + '</li>' : '');
          ul.hidden = !ul.innerHTML; inp.setAttribute('aria-expanded', String(!ul.hidden));
        };
        show(a);
        if (/[a-z]/.test(q) && q.length > 2) world().then(function (Z) { show(a.concat(find(Z, q, a.length ? 4 : 8)), true); }, function () { show(a, true); }); else show(a, true);
      }, function () { error(S.err); });
    });
    inp.addEventListener('keydown', function (e) {
      if (ul.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; all('li', ul).forEach(function (l, i) { l.classList.toggle('on', i === cur); }); }
      else if (e.key === 'Enter' && hits.length) { e.preventDefault(); choose(hits[Math.max(cur, 0)]); }
      else if (e.key === 'Escape') close();
    });
    ul.addEventListener('pointerdown', function (e) { var l = e.target.closest('li[data-i]'); if (l) { e.preventDefault(); choose(hits[+l.dataset.i]); } });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!PLACE[p] && !ul.hidden && hits.length === 1) choose(hits[0]); close(); }, 150); });
  }
  ['a', 'b'].forEach(place);

  // ═════ reading the form
  function birth(p, noplace) {
    var d = $(p + 'date').value.split('-').map(Number), t = $(p + 'time').value.split(':').map(Number), unk = $(p + 'unk') && $(p + 'unk').checked, pl = PLACE[p];
    if (d.length !== 3 || !d[0]) throw S.needd;
    if (!unk && (t.length < 2 || isNaN(t[0]))) throw S.needt;
    if (!pl) { if (noplace && !$(p + 'place').value.trim()) pl = null; else throw S.needp; }
    return { y: d[0], m: d[1], d: d[2], h: unk ? null : t[0], i: unk ? 0 : t[1], p: pl, tz: pl ? pl.tz : IN, ms: Jyo.utc(d[0], d[1], d[2], unk ? 0 : t[0], unk ? 0 : t[1], pl ? pl.tz : IN) };
  }
  function byStar(p) {
    var n = $(p + 'nak').value, q = +$(p + 'pada').value;
    if (n === '') throw S.neednak;
    n = +n; if (!q && Math.floor(n * 4 / 9) !== Math.floor((n * 4 + 3) / 9)) throw S.needpada;
    var x = Jyo.part((n * 4 + (q || 2) - 0.5) * 10 / 3); x.known = !!q; return x;
  }
  function remember(p, b) { try { sessionStorage.setItem(KEY + p, JSON.stringify([$(p + 'date').value, $(p + 'time').value, b.p])); } catch (e) {} }
  function recall(p) {
    try { var v = JSON.parse(sessionStorage.getItem(KEY + p)); if (!v || !$(p + 'date')) return false; $(p + 'date').value = v[0]; $(p + 'time').value = v[1]; if (v[2]) { PLACE[p] = v[2]; $(p + 'place').value = v[2].n + ', ' + v[2].s; } return true; } catch (e) { return false; }
  }

  // ═════ showing
  function clock(ms, tz) { var d = new Date(ms + Jyo.offset(ms, tz)), h = d.getUTCHours(); return ((h + 11) % 12 + 1) + ':' + pad(d.getUTCMinutes()) + (h < 12 ? ' AM' : ' PM'); }
  function date(ms, tz) { var d = new Date(ms + (tz ? Jyo.offset(ms, tz) : 0)); return d.getUTCDate() + ' ' + W.mon[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  var link = function (u, t) { return '<a href="' + u + '">' + esc(t) + '</a>'; };
  var row = function (k, v, u) { return '<tr><th>' + esc(k) + '</th><td><b>' + v + '</b>' + (u ? "<small class='u'>" + esc(u) + '</small>' : '') + '</td></tr>'; };
  var tbl = function (r) { return "<table class='t'>" + r.join('') + '</table>'; };
  var sec = function (h, x, open) { return "<details class='sec'" + (open === false ? '' : ' open') + "><summary><span class='st'>" + esc(h) + "</span><span class='sk'></span></summary><div class='sb'>" + x + '</div></details>'; };
  var padaT = function (n) { return fill(S.padaN, n); };
  var tithi = function (t) { return t === 14 ? W.full : t === 29 ? W.new : W.pk[t < 15 ? 0 : 1] + ' ' + W.tithi[t % 15]; };
  var btns = function (text) {
    return "<div class='stb tb'><button type='button' class='btn' data-do='copy'>" + S.copy + '</button>' + (navigator.share ? "<button type='button' class='btn alt' data-do='share'>" + S.share + '</button>' : '') + "<button type='button' class='btn alt' data-do='print'>" + S.print + '</button></div><textarea hidden>' + esc(text) + '</textarea>';
  };
  OUT.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do]'), u = document.querySelector('link[rel=canonical]').href;
    if (b) {
      var t = OUT.querySelector('textarea').value + '\n\n' + u;
      if (b.dataset.do === 'print') window.print();
      else if (b.dataset.do === 'share') navigator.share({ text: t }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = S.copied; });
    }
    var c = e.target.closest('[data-c]'); if (c) style(c.dataset.c, true);
    var g = e.target.closest('[data-g]'); if (g) { all('[data-g]', OUT).forEach(function (x) { x.classList.toggle('on', x === g); }); paint(); }
    var l = e.target.closest('[data-l]'); if (l) { all('[data-l]', OUT).forEach(function (x) { x.classList.toggle('on', x === l); }); paint(); }
  });
  function show(h) { OUT.innerHTML = h; OUT.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); if (window.gtag) gtag('event', 'tool_used', { tool: KIND }); }

  // the changes within ten minutes either side: the family may not know the minute
  function nearBy(b, lag) {
    var out = [], M = 600e3;
    Jyo.changes(b.ms - M, b.ms + M, 10 / 3).forEach(function (c) { var x = Jyo.part((c.from + 0.5) * 10 / 3), y = Jyo.part((c.to + 0.5) * 10 / 3); out.push(W.nak[x.nak] + ' ' + padaT(x.pada) + ' → ' + W.nak[y.nak] + ' ' + padaT(y.pada) + ' (' + clock(c.at, b.tz) + ')'); });
    if (lag && b.p) {
      var f = function (d) { return Math.floor(Jyo.lagna(Astronomy.MakeTime(new Date(b.ms + d)), b.p.lat, b.p.lng) / 30); }, l0 = f(-M), l1 = f(M);
      if (l0 !== l1) { var lo = -M, hi = M; while (hi - lo > 2e4) { var m = (lo + hi) / 2; if (f(m) === l0) lo = m; else hi = m; } out.push(S.lagna + ': ' + W.rs[l0] + ' → ' + W.rs[l1] + ' (' + clock(b.ms + hi, b.tz) + ')'); }
    }
    return out.length ? "<p class='twarn'>" + esc(fill(S.near, out.join('; '))) + '</p>' : '';
  }
  var next = function (n) { return "<p class='gyb'>" + (KIND !== 'chart' ? link(W.u.chart, S.chart) : '') + link(W.u.names + '#' + n, S.names) + link(W.u.match, S.match) + '</p>'; };
  function starCard(x, sub) { return "<section class='top tr'><p class='yl'>" + esc(sub || S.you) + "</p><p class='dl'>" + esc(W.nak[x.nak]) + "</p><p class='yl'><b>" + (x.known === false ? '' : esc(padaT(x.pada)) + ' · ') + esc(W.ras[x.rashi]) + '</b></p></section>'; }
  function starRows(x) {
    return [row(S.nak, link(W.nurl[x.nak], W.nak[x.nak]) + (x.known === false ? '' : ' · ' + esc(padaT(x.pada)))), row(S.rashi, link(W.rurl[x.rashi], W.ras[x.rashi]), W.rlord[x.rashi]),
      x.known === false ? row(S.letters, esc(W.let[x.nak].join(', '))) : row(S.letter, esc(W.let[x.nak][x.pada - 1]))];
  }
  var G3 = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0], N3 = [0, 1, 2, 2, 1, 0];
  var kinds = function (n) { return [row(S.lord, esc(W.lord[n])), row(S.gana, esc(W.gana[G3[n]])), row(S.nadi, esc(W.nadi[N3[n % 6]])), row(S.yoni, esc(W.yoni[Jyo.YONI[n]]))]; };

  function doStar() {
    var b = birth('a', true); remember('a', b);
    if (b.h === null) {                                    // no time: what the moon did on that date
      var end = Jyo.utc(b.y, b.m, b.d, 24, 0, b.tz), c = Jyo.changes(b.ms, end, 10 / 3).filter(function (z) { var x = Jyo.part((z.from + 0.5) * 10 / 3), y = Jyo.part((z.to + 0.5) * 10 / 3); return x.nak !== y.nak || x.rashi !== y.rashi; });
      var x0 = Jyo.star(b.ms); x0.known = false;
      if (!c.length) return show(starCard(x0) + "<div class='paper'><p>" + esc(S.one) + '</p>' + tbl(starRows(x0).concat(kinds(x0.nak))) + '</div>' + next(x0.nak));
      var r = [row(fill(S.till, clock(c[0].at, b.tz)), link(W.nurl[x0.nak], W.nak[x0.nak]) + ' · ' + link(W.rurl[x0.rashi], W.ras[x0.rashi]))];
      c.forEach(function (z) { var y = Jyo.part((z.to + 0.5) * 10 / 3); r.push(row(fill(S.after, clock(z.at, b.tz)), link(W.nurl[y.nak], W.nak[y.nak]) + ' · ' + link(W.rurl[y.rashi], W.ras[y.rashi]))); });
      return show("<div class='paper'><p>" + esc(S.two) + '</p>' + tbl(r) + '</div>');
    }
    var x = Jyo.star(b.ms), pl = b.p || { lat: 17.385, lng: 78.4867 }, C = Jyo.chart(b.ms, pl.lat, pl.lng, b.tz), rows = starRows(x);
    if (b.p) rows.push(row(S.lagna, link(W.rurl[C.lagna.rashi], W.ras[C.lagna.rashi])));
    rows = rows.concat(kinds(x.nak));
    show(starCard(x) + "<div class='paper'>" + nearBy(b, true) + tbl(rows) + btns(S.nak + ': ' + W.nak[x.nak] + ' ' + padaT(x.pada) + '\n' + S.rashi + ': ' + W.ras[x.rashi] + (b.p ? '\n' + S.lagna + ': ' + W.ras[C.lagna.rashi] : '') + '\n' + S.letter + ': ' + W.let[x.nak][x.pada - 1]) + '</div>' + next(x.nak));
  }

  // ═════ the chart
  var POS = [11, 0, 1, 2, 10, null, null, 3, 9, null, null, 4, 8, 7, 6, 5], HP = [[150, 78], [75, 34], [34, 75], [75, 150], [34, 225], [75, 266], [150, 222], [225, 266], [266, 225], [225, 150], [266, 75], [225, 34]],
    NM = [[150, 128], [75, 12], [12, 75], [124, 150], [12, 225], [75, 290], [150, 172], [225, 290], [288, 225], [176, 150], [288, 75], [225, 12]];
  function draw(cells, lg, name, sub) {
    var s = '', i;
    POS.forEach(function (r, i) {
      if (r === null) { if (i === 5) s += "<div class='cc'>" + esc(name) + '<small>' + esc(sub) + '</small></div>'; return; }
      s += '<div' + (r === lg ? " class='lg'" : '') + '><small>' + esc(W.rs[r]) + '</small><b>' + (r === lg ? '<em>' + S.la + '</em> ' : '') + esc(cells[r].join(' ')) + '</b></div>';
    });
    var v = "<svg viewBox='0 0 300 300' role='img' aria-label='" + esc(name) + "'><rect x='1' y='1' width='298' height='298'/><path d='M1 1L299 299M299 1L1 299M150 1L299 150L150 299L1 150Z'/>";
    for (i = 0; i < 12; i++) {
      var ri = (lg + i) % 12, it = (i ? [] : [S.la]).concat(cells[ri]), side = [2, 4, 8, 10].indexOf(i) >= 0, two = it.length > 3, lines = [];
      if (two) for (var j = 0; j < it.length; j += 2) lines.push(it.slice(j, j + 2).join(' ')); else lines = it;
      v += "<text class='n' x='" + NM[i][0] + "' y='" + (NM[i][1] + 4) + "'>" + (ri + 1) + '</text>';
      lines.forEach(function (t, j) { v += "<text class='p" + (i === 0 && j === 0 && !two ? ' l' : '') + "' x='" + HP[i][0] + "' y='" + (HP[i][1] - 9.5 * (lines.length - 1) + 19 * j + 5) + "'" + (side && two ? " style='font-size:12px'" : '') + '>' + esc(t) + '</text>'; });
    }
    return "<div class='chart' data-k='s'>" + s + "</div><div class='chartn' data-k='n' hidden>" + v + '</svg></div>';
  }
  function style(v, keep) {
    all('[data-k]', OUT).forEach(function (e) { e.hidden = e.dataset.k !== v; }); all('[data-c]', OUT).forEach(function (b) { b.classList.toggle('on', b.dataset.c === v); });
    if (keep) try { localStorage.setItem('pk-chart', v); } catch (e) {}
  }
  function doChart() {
    var b = birth('a'); remember('a', b);
    var C = Jyo.chart(b.ms, b.p.lat, b.p.lng, b.tz), ra = [], na = [], i, m = C.g.moon, D = Jyo.dasha(b.ms, m), now = Date.now();
    for (i = 0; i < 12; i++) { ra.push([]); na.push([]); }
    Jyo.KEYS.forEach(function (k) { var g = C.g[k], t = W.pl[k][1] + (g.retro ? S.r : ''); ra[g.rashi].push(t); na[g.nav].push(t); });
    var deg = function (x) { var q = Math.floor(x.deg * 60); return Math.floor(q / 60) + '°' + pad(q % 60) + "'"; };
    var pr = [row(S.lagna, esc(W.rs[C.lagna.rashi]) + ' ' + deg(C.lagna), W.nak[C.lagna.nak] + ', ' + padaT(C.lagna.pada))].concat(Jyo.KEYS.map(function (k) { var g = C.g[k]; return row(W.pl[k][0], esc(W.rs[g.rashi]) + ' ' + deg(g), W.nak[g.nak] + ', ' + padaT(g.pada) + (g.retro ? ' · ' + S.retro : '')); }));
    var before = C.rise !== null && new Date(C.rise + Jyo.offset(C.rise, b.tz)).getUTCDate() !== b.d;
    var pc = [row(S.wd, esc(W.wd[C.wd]), before ? S.wdn : ''), row(S.tithi, esc(tithi(C.tithi))), row(S.nak, link(W.nurl[m.nak], W.nak[m.nak]) + ' · ' + esc(padaT(m.pada))), row(S.yoga, esc(W.yoga[C.yoga])), row(S.karana, esc(W.karana[C.karana]))];
    if (C.rise) pc.push(row(S.sunrise, clock(C.rise, b.tz))); if (C.set) pc.push(row(S.sunset, clock(C.set, b.tz)));
    var run = '', ds = D.list.map(function (d) {
      var on = now >= d.from && now < d.to, sub = d.sub.filter(function (s) { return s.to > b.ms; }).map(function (s) { var o = now >= s.from && now < s.to; if (o) run = W.pl[d.lord][0] + ' – ' + W.pl[s.lord][0]; return '<tr' + (o ? " class='on'" : '') + '><th>' + esc(W.pl[s.lord][0]) + '</th><td><b>' + date(Math.max(s.from, b.ms), b.tz) + ' – ' + date(s.to, b.tz) + '</b></td></tr>'; });
      return "<details class='da'" + (on ? ' open' : '') + '><summary><b>' + esc(W.pl[d.lord][0]) + '</b> <span>' + date(Math.max(d.from, b.ms), b.tz) + ' – ' + date(d.to, b.tz) + '</span>' + (on ? " <em class='good'>" + esc(S.now) + '</em>' : '') + "</summary><table class='t'>" + sub.join('') + '</table></details>';
    }).join('');
    var left = Math.round(D.left * 12), when = b.d + ' ' + W.mon[b.m - 1] + ' ' + b.y + ', ' + clock(b.ms, b.tz);
    var lt = fill(S.left, W.pl[D.list[0].lord][0]) + S.ymd.replace('#', Math.floor(left / 12)).replace('#', left % 12);
    show("<section class='top tr'><p class='yl'>" + esc(when) + ' · ' + esc(b.p.n + ', ' + b.p.s) + "</p><p class='dl'>" + esc(W.nak[m.nak]) + ', ' + esc(padaT(m.pada)) + "</p><p class='yl'><b>" + esc(W.ras[m.rashi]) + ' · ' + esc(W.rs[C.lagna.rashi]) + ' ' + esc(S.lagna) + '</b></p></section>' + nearBy(b, true) +
      "<div class='paper'><div class='csw'><button type='button' data-c='s'>" + S.south + "</button><button type='button' data-c='n'>" + S.north + "</button></div><div class='two'><div>" + draw(ra, C.lagna.rashi, S.rchart, b.d + ' ' + W.mon[b.m - 1] + ' ' + b.y) + '</div><div>' + draw(na, C.lagna.nav, S.nchart, 'D9') + '</div></div>' +
      btns(when + ', ' + b.p.n + '\n' + S.lagna + ': ' + W.ras[C.lagna.rashi] + '\n' + S.rashi + ': ' + W.ras[m.rashi] + '\n' + S.nak + ': ' + W.nak[m.nak] + ' ' + padaT(m.pada) + '\n' + Jyo.KEYS.map(function (k) { return W.pl[k][0] + ': ' + W.rs[C.g[k].rashi] + ' ' + deg(C.g[k]); }).join('\n')) + '</div>' +
      sec(S.planets, tbl(pr)) + sec(S.dasha, '<p>' + (run ? '<b>' + esc(fill(S.curr, run)) + '</b><br>' : '') + esc(lt) + '</p>' + ds + "<p class='note'>" + esc(S.note) + '</p>') + sec(S.bday, tbl(pc)) + next(m.nak));
    var v = W.lang === 'hi' ? 'n' : 's'; try { v = localStorage.getItem('pk-chart') || v; } catch (e) {} style(v);
  }

  // ═════ matching
  function doMatch() {
    var x = ['a', 'b'].map(function (p) { if (MODE === 's') return byStar(p); try { var b = birth(p, true); remember(p, b); return Jyo.star(b.ms); } catch (e) { throw typeof e === 'string' ? (p === 'a' ? S.bride : S.groom) + ': ' + e : e; } });
    var M = Jyo.match(x[0], x[1]), n = function (v) { return String(v).replace(/^0\.5$/, '½').replace('.5', '½'); }, A = M.of[0], Z = M.of[1];
    var ord = function (d) { return M.back === d ? d : d + '/' + M.back; };
    var val = [[W.varna[A.varna], W.varna[Z.varna]], [W.vashya[A.vashya], W.vashya[Z.vashya]], [W.nak[x[0].nak], W.nak[x[1].nak]], [W.yoni[A.yoni], W.yoni[Z.yoni]], [W.rlord[x[0].rashi], W.rlord[x[1].rashi]], [W.gana[A.gana], W.gana[Z.gana]], [W.rs[x[0].rashi], W.rs[x[1].rashi]], [W.nadi[A.nadi], W.nadi[Z.nadi]]];
    var rows = W.koota.map(function (k, i) { var v = M.k[i]; return '<tr><th>' + esc(k[0]) + "<small class='u'>" + esc(k[2]) + '</small></th><td>' + esc(val[i][0]) + ' – ' + esc(val[i][1]) + "</td><td class='sc" + (v === 0 ? ' z' : v === k[1] ? ' f' : '') + "'><b>" + n(v) + '</b>/' + k[1] + '</td></tr>'; });
    var who = function (p) { return W.nak[p.nak] + (p.known === false ? '' : ' ' + padaT(p.pada)) + ', ' + W.ras[p.rashi]; }, tone = M.total < 18 ? 'low' : 'ok', notes = '';
    if (!M.k[7]) { var ex = x[0].nak === x[1].nak ? x[0].known !== false && x[1].known !== false && x[0].pada !== x[1].pada : x[0].rashi === x[1].rashi; notes += '<p>' + esc(S.nd) + (ex ? ' <b>' + esc(S.ndx) + '</b>' : '') + '</p>'; }
    if (!M.k[6]) notes += '<p>' + esc(fill(S.bd, ord(M.dist))) + (M.sameLord || M.friends ? ' <b>' + esc(S.ndx) + '</b>' : '') + '</p>';
    show("<section class='top tr m-" + tone + "'><p class='yl'>" + esc(S.bride) + ': ' + esc(who(x[0])) + '<br>' + esc(S.groom) + ': ' + esc(who(x[1])) + "</p><p class='dl'>" + esc(fill(S.total, n(M.total))) + "</p><div class='gbar'><i style='width:" + (M.total / 36 * 100) + "%'></i><s></s></div><p class='yl'><b>" + esc(M.total < 18 ? S.low : M.total > 24 ? S.good : S.ok) + '</b></p></section>' +
      "<div class='paper'><table class='t mt'>" + "<tr><th></th><td><small>" + esc(S.bride) + ' – ' + esc(S.groom) + '</small></td><td></td></tr>' + rows.join('') + '</table>' + notes + "<p class='note'>" + esc(S.mnote) + '</p>' +
      btns(S.bride + ': ' + who(x[0]) + '\n' + S.groom + ': ' + who(x[1]) + '\n' + fill(S.total, n(M.total)) + '\n' + W.koota.map(function (k, i) { return k[0] + ': ' + n(M.k[i]) + '/' + k[1]; }).join('\n')) + '</div>');
  }

  // ═════ names
  var NM_ = null, CUR = null;
  function doNames() {
    var x, all4 = true; if (MODE === 's') { if ($('anak').value === '') throw S.neednak; x = { nak: +$('anak').value, pada: +$('apada').value || 0 }; } else { var b = birth('a', true); remember('a', b); x = Jyo.star(b.ms); x.w = nearBy(b, false); }
    CUR = x;
    return get(W.names).then(function (N) {
      NM_ = N;
      var L = W.let[x.nak];
      show("<section class='top tr'><p class='yl'>" + esc(W.nak[x.nak]) + (x.pada ? ' · ' + esc(padaT(x.pada)) : '') + "</p><p class='dl'>" + esc(x.pada ? L[x.pada - 1] : L.join(' · ')) + '</p></section>' + (x.w || '') +
        "<div class='paper'><div class='csw'><button type='button' data-g='boys' class='on'>" + S.boys + "</button><button type='button' data-g='girls'>" + S.girls + "</button></div><div class='lt'><button type='button' data-l='0'" + (x.pada ? '' : " class='on'") + '>' + S.all + '</button>' + L.map(function (l, i) { return "<button type='button' data-l='" + (i + 1) + "'" + (x.pada === i + 1 ? " class='on'" : '') + '>' + esc(l) + '</button>'; }).join('') + "</div><div id='nl'></div></div><p class='gyb'>" + link(W.nurl[x.nak], fill(S.about, W.nak[x.nak])) + '</p>');
      paint();
    });
  }
  function paint() {
    var g = OUT.querySelector('[data-g].on').dataset.g, l = +OUT.querySelector('[data-l].on').dataset.l;
    var a = NM_[CUR.nak][g].filter(function (n) { return !l || n[1] === l; });
    $('nl').innerHTML = a.length ? "<ul class='nms'>" + a.map(function (n) { return '<li><b>' + esc(n[0]) + '</b> <small>' + esc(n[2]) + '</small></li>'; }).join('') + '</ul>' : '<p>' + esc(S.nonames) + '</p>';
  }

  // ═════ start
  function mode(m) { MODE = m; all('[data-m]', F).forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); }); all('[data-f]', F).forEach(function (d) { d.hidden = d.dataset.f !== m; }); error(''); }
  all('[data-m]', F).forEach(function (b) { b.onclick = function () { mode(b.dataset.m); }; });
  if ($('aunk')) $('aunk').onchange = function () { $('atime').disabled = this.checked; };
  F.addEventListener('submit', function (e) {
    e.preventDefault(); error('');
    if (document.activeElement) document.activeElement.blur();
    try { var r = { star: doStar, chart: doChart, match: doMatch, names: doNames }[KIND](); if (r && r.catch) r.catch(function () { error(S.err); }); }
    catch (x) { if (typeof x === 'string') error(x); else { error(S.err); if (window.console) console.error(x); } }
  });
  var had = recall('a'); if (KIND === 'match') recall('b');
  var h = location.hash.slice(1); if (KIND === 'names' && /^\d+$/.test(h) && +h < 27) { $('anak').value = h; F.requestSubmit ? F.requestSubmit() : 0; }
  else if (KIND === 'chart' && had && PLACE.a && $('atime').value) try { doChart(); } catch (e) {}
})();

