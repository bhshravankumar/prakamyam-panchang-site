/* the moon's sidereal (Lahiri) longitude for a moment – Meeus ch. 47, main terms (good to a few arc-minutes) */
var PKMoon = (function () {
  var R = Math.PI / 180;
  var T_ = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],
    [2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],
    [0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],
    [2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],
    [2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],
    [3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537]];
  function lon(jd) {                       // jd in UT
    var T = (jd + 69 / 86400 - 2451545) / 36525;
    var Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T,
        Mp = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T, A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.290 * T,
        E = 1 - 0.002516 * T - 0.0000074 * T * T, s = 0;
    for (var i = 0; i < T_.length; i++) {
      var t = T_[i], e = Math.abs(t[1]) === 1 ? E : Math.abs(t[1]) === 2 ? E * E : 1;
      s += t[4] * e * Math.sin((t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * R);
    }
    s += 3958 * Math.sin(A1 * R) + 1962 * Math.sin((Lp - F) * R) + 318 * Math.sin(A2 * R);
    var om = 125.04452 - 1934.136261 * T, Ls = 280.4665 + 36000.7698 * T;
    var nut = -17.2 / 3600 * Math.sin(om * R) - 1.32 / 3600 * Math.sin(2 * Ls * R);     // nutation in longitude
    return ((Lp + s / 1e6 + nut - ayan(jd)) % 360 + 360) % 360;
  }
  function ayan(jd) { return AY0 + AY1 * (jd - 2451545) / 365.25 }
  var AY0 = 23.85, AY1 = 0.0139627;
  function jdIST(y, m, d, hh, mm) {        // a date and time in India
    if (m <= 2) { y -= 1; m += 12 }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + (hh * 60 + mm - 330) / 1440;
  }
  return { lon: lon, jdIST: jdIST, setAyan: function (a0, a1) { AY0 = a0; AY1 = a1 } };
})();
if (typeof module !== 'undefined') module.exports = PKMoon;

/* Prākāmyam – personal muhurtham finder. Everything runs on the visitor's phone; the muhurtham list comes from /assets/muh-data.json. */
(function () {
  var root = document.getElementById('finder'); if (!root || root.dataset.hi) return;
  var te = document.documentElement.lang === 'te', L = te ? 0 : 1, D = null;
  var $ = function (s, r) { return (r || root).querySelector(s) };
  var T = function (a, b) { return te ? a : b };
  // ghata chakra by janma rashi: masa index, tithi group (1..5 inside the paksha), weekday (Sun=0), nakshatra index
  var GHATA = [[7, [1, 6, 11], 0, 9], [8, [5, 10, 15], 6, 12], [3, [2, 7, 12], 1, 14], [9, [2, 7, 12], 3, 16], [2, [3, 8, 13], 6, 18], [5, [5, 10, 15], 6, 21],
    [10, [4, 9, 14], 4, 23], [6, [1, 6, 11], 5, 26], [4, [3, 8, 13], 5, 1], [1, [4, 9, 14], 2, 3], [0, [3, 8, 13], 4, 5], [11, [5, 10, 15], 5, 8]];
  var NAK_RASHI = function (n) { var a = Math.floor(n * 4 / 9), b = Math.floor((n * 4 + 3) / 9); return a === b ? [a] : [a, b] };

  function fillPerson(box) {
    var nk = $('.nk', box), rs = $('.rs', box);
    nk.innerHTML = '<option value="">' + T('నక్షత్రం ఎంచుకోండి', 'Choose nakshatra') + '</option>' + D.nak.map(function (n, i) { return '<option value="' + i + '">' + n[L] + '</option>' }).join('');
    nk.onchange = function () {
      var r = nk.value === '' ? [] : NAK_RASHI(+nk.value);
      rs.innerHTML = r.map(function (i) { return '<option value="' + i + '">' + D.rashi[i][L] + '</option>' }).join('');
      rs.disabled = r.length < 2;
    };
    $('.bd', box).onclick = function () {
      var d = $('.dob', box).value, t = $('.tob', box).value || '12:00';
      if (!d) { $('.msg', box).textContent = T('పుట్టిన తేదీ ఇవ్వండి', 'Enter the date of birth'); return }
      var p = d.split('-').map(Number), h = t.split(':').map(Number);
      var lon = PKMoon.lon(PKMoon.jdIST(p[0], p[1], p[2], h[0], h[1]));
      var n = Math.floor(lon / (360 / 27)), r = Math.floor(lon / 30), pada = Math.floor((lon % (360 / 27)) / (360 / 108)) + 1;
      nk.value = n; nk.onchange(); rs.value = r;
      var edge = Math.min(lon % (360 / 27), 360 / 27 - lon % (360 / 27)) < 0.25;
      $('.msg', box).textContent = T('చంద్రుడు: ', 'Moon: ') + D.rashi[r][L] + ' · ' + D.nak[n][L] + T(' ' + pada + 'వ పాదం', ' pada ' + pada) +
        (edge ? T(' – నక్షత్రం మారే సమయానికి దగ్గర; జాతకంతో సరిచూసుకోండి.', ' – close to a nakshatra change; check with the horoscope.') : '');
    };
  }

  function person(box) {
    var n = $('.nk', box).value, r = $('.rs', box).value;
    return n === '' || r === '' ? null : { n: +n, r: +r, name: $('.who', box).textContent };
  }

  function check(m, p) {                                     // one muhurtham for one person: [ok, list of [good?, text]]
    var out = [], bad = false;
    var tara = ((m.nak - p.n + 27) % 27) % 9 + 1;
    var tn = D.tara[tara - 1][L];
    if ([2, 4, 6, 8, 9].indexOf(tara) >= 0) out.push([1, T('తారాబలం (' + tn + ')', 'Tarabalam (' + tn + ')')]);
    else if (tara === 1) out.push([0, T('జన్మ తార – కొంత ప్రతికూలం', 'Janma tara – somewhat weak')]);
    else { bad = true; out.push([-1, T('తారాబలం లేదు (' + tn + ')', 'No tarabalam (' + tn + ')')]) }
    var h = (m.moon - p.r + 12) % 12 + 1, shukla = m.tithi <= 15;
    if ([1, 3, 6, 7, 10, 11].indexOf(h) >= 0 || (shukla && [2, 5, 9].indexOf(h) >= 0)) out.push([1, T('చంద్రబలం', 'Chandrabalam')]);
    else { bad = true; out.push([-1, T('చంద్రబలం లేదు (' + h + 'వ స్థానం)', 'No chandrabalam (' + h + 'th from rashi)')]) }
    if ((m.lagna - p.r + 12) % 12 === 7) { bad = true; out.push([-1, T('అష్టమ లగ్నం', 'Lagna is 8th from rashi')]) }
    var g = GHATA[p.r], gt = ((m.tithi - 1) % 15) + 1, gh = [];
    if (m.masa === g[0]) gh.push(T('ఘాత మాసం', 'ghata month'));
    if (g[1].indexOf(gt) >= 0) gh.push(T('ఘాత తిథి', 'ghata tithi'));
    if (m.wd === g[2]) gh.push(T('ఘాత వారం', 'ghata weekday'));
    if (m.nak === g[3]) gh.push(T('ఘాత నక్షత్రం', 'ghata nakshatra'));
    if (gh.length) out.push([0, gh.join(', ')]);
    return [!bad, out];
  }

  function run() {
    var kind = +$('#fk').value, ps = [person($('#p1')), person($('#p2'))].filter(Boolean);
    var res = $('#fres');
    if (!ps.length) { res.innerHTML = '<p class="note">' + T('కనీసం ఒక్కరి నక్షత్రం, రాశి ఇవ్వండి.', 'Give the nakshatra and rashi of at least one person.') + '</p>'; return }
    var good = [], fair = [], no = 0;
    D.rows.forEach(function (r) {
      if (r[2] !== kind) return;
      var m = { day: r[0], min: r[1], lagna: r[3], nak: r[4], moon: r[5], tithi: r[6], wd: r[7], masa: r[8] }, ok = true, notes = [];
      ps.forEach(function (p) { var c = check(m, p); ok = ok && c[0]; c[1].forEach(function (x) { notes.push([x[0], (ps.length > 1 ? p.name + ': ' : '') + x[1]]) }) });
      if (!ok) { no++; return }
      (notes.some(function (x) { return x[0] === 0 }) ? fair : good).push([m, notes]);
    });
    var base = new Date(D.base + 'T00:00:00');
    function row(x) {
      var m = x[0], d = new Date(base.getTime() + m.day * 864e5), mm = m.min % 1440, hh = Math.floor(mm / 60), mi = mm % 60;
      var part = te ? (hh < 3 ? 'రాత్రి' : hh < 6 ? 'తెల్లవారుజాము' : hh < 12 ? 'ఉదయం' : hh < 16 ? 'మధ్యాహ్నం' : hh < 19 ? 'సాయంత్రం' : 'రాత్రి') : (hh < 12 ? 'AM' : 'PM');
      var clock = ((hh % 12) || 12) + ':' + (mi < 10 ? '0' : '') + mi, when = te ? part + ' ' + clock : clock + ' ' + part;
      var dl = d.getDate() + ' ' + D.month[d.getMonth()][L] + ' ' + d.getFullYear() + ', ' + D.wd[m.wd][L];
      return '<li><div><b>' + dl + '</b><span>' + when + (m.min >= 1440 ? T(' (మర్నాడు)', ' (next morning)') : '') + ' · ' + D.rashi[m.lagna][L] + T(' లగ్నం', ' lagna') +
        ' · ' + D.nak[m.nak][L] + '</span></div><p>' + x[1].map(function (n) { return '<em class="' + (n[0] > 0 ? 'gd' : n[0] < 0 ? 'bd' : 'md') + '">' + n[1] + '</em>' }).join(' ') + '</p></li>';
    }
    res.innerHTML = '<h3 class="good">' + T('అన్నీ అనుకూలమైనవి', 'All checks good') + ' (' + good.length + ')</h3><ul class="fl2">' + (good.map(row).join('') || '<li>' + T('లేవు', 'None') + '</li>') + '</ul>' +
      '<details class="fair"><summary>' + T('పరవాలేదు – చిన్న లోపాలతో', 'Acceptable – with small faults') + ' (' + fair.length + ')</summary><ul class="fl2">' + (fair.map(row).join('') || '<li>' + T('లేవు', 'None') + '</li>') + '</ul></details>' +
      '<p class="note">' + T('తారాబలం లేదా చంద్రబలం లేని, లేదా అష్టమ లగ్నమైన ' + no + ' ముహూర్తాలను వదిలేశాం.', no + ' muhurthams without tarabalam or chandrabalam, or with the 8th lagna, were left out.') + '</p>';
    res.scrollIntoView({ behavior: 'smooth' });
  }

  fetch(root.dataset.src).then(function (r) { return r.json() }).then(function (j) {
    D = j;
    $('#fk').innerHTML = D.kinds.map(function (k, i) { return '<option value="' + i + '">' + k[L] + '</option>' }).join('');
    var pre = new URLSearchParams(location.search).get('k'); if (pre && D.kinds.some(function (k) { return k[2] === pre })) $('#fk').value = D.kinds.findIndex(function (k) { return k[2] === pre });
    var names = function () { var v = D.kinds[+$('#fk').value][2] === 'vivaha'; $('#p1 .who').textContent = v ? T('వధువు', 'Bride') : T('వ్యక్తి 1', 'Person 1'); $('#p2 .who').textContent = v ? T('వరుడు', 'Groom') : T('వ్యక్తి 2 (ఉంటే)', 'Person 2 (optional)') };
    $('#fk').onchange = names; names();
    fillPerson($('#p1')); fillPerson($('#p2'));
    $('#fgo').onclick = run;
    root.classList.add('ready');
  });
})();
