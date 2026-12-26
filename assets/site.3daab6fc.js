/* Prakamyam Panchangam – the town chooser, the date box, sharing, and "now" (India time). */
(function () {
  var $ = function (s) { return document.querySelector(s) }, $$ = function (s) { return document.querySelectorAll(s) };
  // the parts that are the same on every page are written once, here
  var LG = document.documentElement.lang, UI = {
    te: { ch: 'ఊరు ఎంచుకోండి', my: 'మీ ఊరు ఎంచుకోండి', x: 'మూసివేయి', q: 'ఊరి పేరు… (తెలుగు / English)', geo: 'నా దగ్గరి ఊరు', no: 'ఆ పేరుతో ఊరు లేదు', all: 'అన్ని ఊళ్ళ జాబితా →', allu: '/te/cities/',
      s: 'వెతకండి', sq: 'ఊరు, పండుగ, ముహూర్తం, రాశి…', sno: 'ఏమీ దొరకలేదు', sh: 'షేర్', cp: 'లింక్ కాపీ', done: 'కాపీ అయింది ✓' },
    en: { ch: 'Choose your town', my: 'Choose your town', x: 'Close', q: 'Town name… (English / తెలుగు)', geo: 'Near me', no: 'No town with that name', all: 'List of all towns →', allu: '/en/cities/',
      s: 'Search', sq: 'Town, festival, muhurtham, rashi…', sno: 'Nothing found', sh: 'Share', cp: 'Copy link', done: 'Copied ✓' },
    hi: { ch: 'अपना शहर चुनें', my: 'अपना शहर चुनें', x: 'बंद करें', q: 'शहर का नाम… (हिंदी / English)', geo: 'मेरे पास का शहर', no: 'इस नाम का शहर नहीं मिला', all: 'सभी शहरों की सूची →', allu: '/hi/panchang/', s: 'खोजें', sq: 'शहर या ज़िला…', sno: 'कुछ नहीं मिला', sh: 'शेयर', cp: 'लिंक कॉपी', done: 'कॉपी हो गया ✓' }
  }, U = UI[LG] || UI.en;
  function head(t) { return '<div class="dh"><b>' + t + '</b><button type="button" class="x" data-close aria-label="' + U.x + '">✕</button></div>' }
  if ($('#cities')) {
    var cd = $('#cities'); cd.setAttribute('aria-label', U.ch);
    cd.insertAdjacentHTML('afterbegin', head(U.my) + '<div class="dt"><input type="search" id="q" placeholder="' + U.q + '" autocomplete="off"><button type="button" class="geo" id="geo"><i class="ic i-pin"></i><span>' + U.geo + '</span></button></div>');
    $('.list').insertAdjacentHTML('beforeend', '<div class="more-t"></div><p class="none" hidden>' + U.no + '</p><p class="allt"><a href="' + PFX + U.allu + '">' + U.all + '</a></p>');
  }
  if ($('[data-open=search]')) document.body.insertAdjacentHTML('beforeend', '<dialog id="search" class="menu" aria-label="' + U.s + '">' + head(U.s) +
    '<div class="dt"><input type="search" id="sq" placeholder="' + U.sq + '" autocomplete="off" data-src="' + PFX + '/assets/search-' + LG + '.json"></div><ul class="sres"></ul><p class="none" hidden>' + U.sno + '</p></dialog>');
  $$('.share[data-t]').forEach(function (s) {
    var u = ($('link[rel=canonical]') || location).href, eu = encodeURIComponent(u), et = encodeURIComponent(s.dataset.t);
    var a = function (k, h, n) { return '<a class="s-' + k + '" href="' + h + '" target="_blank" rel="noopener"><i class="ic i-' + k + '"></i>' + n + '</a>' };
    s.insertAdjacentHTML('beforeend', '<button type="button" class="s-sh" hidden><i class="ic i-sh"></i>' + U.sh + '</button>' + a('wa', 'https://wa.me/?text=' + et + '%0A' + eu, 'WhatsApp') +
      a('fb', 'https://www.facebook.com/sharer/sharer.php?u=' + eu, 'Facebook') + a('tg', 'https://t.me/share/url?url=' + eu + '&amp;text=' + et, 'Telegram') +
      '<button type="button" class="s-cp"><i class="ic i-cp"></i><span>' + U.cp + '</span></button>');
    var h = s.querySelector('.s-sh'), c = s.querySelector('.s-cp'); h.dataset.url = c.dataset.url = u; h.dataset.text = s.dataset.t; c.dataset.done = U.done;
  });
  // pop-up panels: the town chooser and the "More" menu
  $$('[data-open]').forEach(function (b) {
    b.onclick = function () {
      var d = document.getElementById(b.dataset.open); if (!d) return;
      d.showModal ? d.showModal() : d.setAttribute('open', '');
      if (d.id === 'cities') { loadTowns(); setTimeout(function () { $('#q').focus() }, 50) }
    };
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close() });
    d.querySelectorAll('[data-close]').forEach(function (x) { x.onclick = function () { d.close() } });
  });
  // every town, grouped by state, comes from towns.json the first time the chooser opens
  var towns = null;
  function loadTowns(cb) {
    if (towns) { cb && cb(); return }
    var box = $('.more-t'), list = $('.list'); if (!box) return;
    fetch(PFX + (L.towns || '/assets/towns.json')).then(function (r) { return r.json() }).then(function (all) {
      towns = all; var pat = list.dataset.pat, fullOnly = list.dataset.full === '1', html = '', st = null, pop = {};
      $$('.pop a').forEach(function (a) { pop[a.getAttribute('href')] = 1 });
      all.forEach(function (t) {
        if (fullOnly && !t[7]) return;
        var href = pat.replace('{c}', t[0]);
        if (t[3] !== st) { html += (st ? '</div></section>' : '') + '<section><h4>' + (L.te ? t[4] : t[3]) + '</h4><div>'; st = t[3] }
        html += '<a href="' + href + '" data-n="' + (t[1] + ' ' + t[2]).toLowerCase() + '" data-ll="' + t[5] + ',' + t[6] + '">' + (L.te ? t[2] : t[1]) + '</a>';
      });
      box.innerHTML = html + (st ? '</div></section>' : ''); filter(); cb && cb();
    }).catch(function () {});
  }
  function filter() {
    var q = ($('#q') || {}).value; q = (q || '').trim().toLowerCase(); var any = 0;
    $$('.list section').forEach(function (s) {
      var n = 0; s.querySelectorAll('a').forEach(function (a) { var ok = !q || (a.dataset.n || a.textContent.toLowerCase()).indexOf(q) >= 0; a.hidden = !ok; n += ok }); s.hidden = !n; any += n
    });
    var p = $('.pop'); if (p && q) p.hidden = true; var no = $('.none'); if (no) no.hidden = !!any || !towns;
  }
  if ($('#q')) $('#q').oninput = filter;
  if ($('#geo')) $('#geo').onclick = function () {
    var b = this; if (!navigator.geolocation) return; b.querySelector('span').textContent = L.near;
    navigator.geolocation.getCurrentPosition(function (p) {
      loadTowns(function () {
        var best = null, bd = 1e9;
        $$('.more-t a').forEach(function (a) {
          var ll = a.dataset.ll.split(','), d = Math.pow(ll[0] - p.coords.latitude, 2) + Math.pow((ll[1] - p.coords.longitude) * Math.cos(p.coords.latitude * 0.0175), 2);
          if (d < bd) { bd = d; best = a }
        });
        if (best) location.href = best.href;
      });
    }, function () {});
  };
  // the date box: open that day's page
  $$('[data-go]').forEach(function (i) { i.onchange = function () { if (this.value) location.href = this.dataset.go + this.value + '/' } });
  // share: the phone's own menu where there is one, WhatsApp / Facebook / Telegram links, copy link
  $$('.s-sh').forEach(function (b) {
    if (!navigator.share) return; b.hidden = false;
    b.onclick = function () { navigator.share({ title: document.title, text: b.dataset.text, url: b.dataset.url }).catch(function () {}) };
  });
  $$('.s-cp').forEach(function (b) {
    b.onclick = function () {
      var done = function () { var s = b.querySelector('span'), o = s.textContent; s.textContent = b.dataset.done; setTimeout(function () { s.textContent = o }, 2000) };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.url).then(done, function () {}); else { var t = document.createElement('textarea'); t.value = b.dataset.url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done() } catch (e) {} t.remove() }
    };
  });
  // the day's video: the YouTube player loads only when tapped
  $$('.yt').forEach(function (y) {
    y.onclick = function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + y.dataset.id + '?autoplay=1&rel=0&modestbranding=1';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = y.querySelector('img').alt;
      y.innerHTML = ''; y.appendChild(f); y.onclick = null;
    };
  });
  // now: what is on, what is next – only on the page of today (India time)
  var nb = $('.now'); if (!nb) return;
  var DAY = nb.dataset.day, rise = +nb.dataset.rise, nxt = +nb.dataset.next, tl = $('.tline');
  function tick() {
    var n = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000);
    var today = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2), m = n.getHours() * 60 + n.getMinutes();
    var after = new Date(Date.parse(DAY + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
    if (today === after && m < rise) m += 1440; else if (today !== DAY) return;
    if (m >= nxt) return;
    var on = null, next = null;
    $$('.ev').forEach(function (e) {
      var a = +e.dataset.a, b = +e.dataset.b, k = e.classList; k.toggle('past', b <= m);
      var hit = m >= a && m < b; k.toggle('on', hit);
      if (hit && (!on || k.contains('bad'))) on = e;
      if (a > m && (!next || a < +next.dataset.a)) next = e;
    });
    $$('.tline .blk').forEach(function (e) { e.classList.toggle('on', m >= +e.dataset.a && m < +e.dataset.b) });
    var hh = n.getHours(), mm = ('0' + n.getMinutes()).slice(-2), now = (hh % 12 || 12) + ':' + mm + (L.te ? '' : (hh < 12 ? ' AM' : ' PM'));
    function left(x) { var d = x - m, h = Math.floor(d / 60); return (h ? h + ' ' + L.h + ' ' : '') + (d % 60) + ' ' + L.m }
    var t = L.now + ' ' + now + ' – '; nb.className = 'now';
    if (on) { var bad = on.classList.contains('bad'); nb.classList.add(bad ? 'bad' : 'good'); t += on.dataset.n + ' (' + (bad ? L.bad : L.good) + ', ' + L.ends + ' ' + left(+on.dataset.b) + ')' }
    else { nb.classList.add('calm'); t += L.calm }
    if (next) t += ' · ' + L.nxt + ': ' + next.dataset.n + ' ' + next.dataset.at;
    nb.querySelector('span').textContent = t; nb.hidden = false;
    if (tl) { var ln = tl.querySelector('.nowln'); ln.style.top = ((m - rise) * +tl.dataset.k) + 'px'; ln.querySelector('span').textContent = L.now + ' ' + now; ln.hidden = false }
  }
  tick(); setInterval(tick, 30000);
})();
(function () {
  var k = 'pk-chart';
  function set(v) {
    document.querySelectorAll('[data-ch]').forEach(function (e) { e.hidden = e.dataset.ch !== v });
    document.querySelectorAll('[data-cs]').forEach(function (b) { b.classList.toggle('on', b.dataset.cs === v) });
  }
  var v = document.documentElement.lang === 'hi' ? 'n' : 's'; try { v = localStorage.getItem(k) || v } catch (e) {}
  if (document.querySelector('[data-cs]')) set(v);
  document.querySelectorAll('[data-cs]').forEach(function (b) {
    b.onclick = function () { set(b.dataset.cs); try { localStorage.setItem(k, b.dataset.cs) } catch (e) {} };
  });
})();
(function () {
  // search: the site's list of towns, festivals, muhurthams … comes the first time the box opens
  var q = document.getElementById('sq'); if (!q) return;
  var box = document.querySelector('.sres'), none = document.querySelector('#search .none'), idx = null;
  document.querySelectorAll('[data-open=search]').forEach(function (b) {
    b.addEventListener('click', function () {
      setTimeout(function () { q.focus() }, 50);
      if (!idx) fetch(q.dataset.src).then(function (r) { return r.json() }).then(function (j) { idx = j; run() });
    });
  });
  function run() {
    if (!idx) return;
    var words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), out = [];
    if (!words.length) { box.innerHTML = ''; none.hidden = true; return }
    for (var i = 0; i < idx.length && out.length < 40; i++) {
      var e = idx[i], hay = (e[0] + ' ' + e[1]).toLowerCase(), ok = true;
      for (var w = 0; w < words.length; w++) if (hay.indexOf(words[w]) < 0) { ok = false; break }
      if (ok) out.push(e);
    }
    out.sort(function (a, b) { return (a[0].toLowerCase().indexOf(words[0]) === 0 ? 0 : 1) - (b[0].toLowerCase().indexOf(words[0]) === 0 ? 0 : 1) });
    box.innerHTML = out.map(function (e) { return '<li><a href="' + e[2] + '"><b></b><small></small></a></li>' }).join('');
    box.querySelectorAll('li').forEach(function (li, i) { li.querySelector('b').textContent = out[i][0]; li.querySelector('small').textContent = out[i][3] });
    none.hidden = out.length > 0;
  }
  q.addEventListener('input', run);
  q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var a = box.querySelector('a'); if (a) location.href = a.href } });
})();
(function () {
  var t = document.querySelector('.totop'); if (!t) return;
  var f = function () { t.hidden = window.scrollY < 700 };
  window.addEventListener('scroll', f, { passive: true }); f();
  t.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }) };
})();
document.querySelectorAll('select[data-nav]').forEach(function (s) { s.onchange = function () { if (s.value) location.href = s.value } });

/* in-page filter (ashtottaram list): type in Telugu or English, tiles that do not match hide */
(function () {
  var q = document.querySelector("input[data-filter]");
  if (!q) return;
  var items = document.querySelectorAll(q.getAttribute("data-filter"));
  var none = document.querySelector(".ashnone");
  function norm(s) { return s.toLowerCase().replace(/[\s్]+/g, "").replace(/ee/g, "i").replace(/oo/g, "u").replace(/aa/g, "a").replace(/\u0C40/g, "\u0C3F").replace(/\u0C42/g, "\u0C41"); }
  q.addEventListener("input", function () {
    var v = norm(q.value), shown = 0;
    items.forEach(function (a) {
      var ok = !v || norm(a.getAttribute("data-k") + a.textContent).indexOf(v) >= 0;
      a.hidden = !ok; if (ok) shown++;
    });
    if (none) none.hidden = shown > 0;
  });
})();

/* status pictures: after 6 PM (India time) show tomorrow's first; share the picture file where the phone allows it */
(function () {
  var box = document.querySelector(".sts");
  if (!box) return;
  var h = new Date(Date.now() + 330 * 60000).getUTCHours();
  var tm = box.querySelector("[data-day=tomorrow]");
  if (h >= 18 && tm) box.insertBefore(tm, box.firstChild);
  document.querySelectorAll("[data-share]").forEach(function (b) {
    if (!navigator.share || !window.File) return;
    b.hidden = false;
    b.addEventListener("click", function () {
      fetch(b.getAttribute("data-share")).then(function (r) { return r.blob(); }).then(function (bl) {
        var f = new File([bl], b.getAttribute("data-name"), { type: "image/jpeg" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] });
        return navigator.share({ url: location.href });
      }).catch(function () {});
    });
  });
})();
