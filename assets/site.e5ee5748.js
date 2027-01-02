/* The language box and the letter size box (A+) in the header – the main site and the NRI pages (30 Dec 2026).
   The language links are in the page itself (for search engines and for a browser without scripts); here they move into a small box. */
(function () {
  var D = document, R = D.documentElement, lg = R.lang, w = D.querySelector('.lsw'); if (!w) return;
  var K = 'pk-size', Z = [1, 1.12, 1.25, 1.4], DEF = 1.12;
  var T = { te: ['భాష', 'అక్షరాల సైజు', ['సాధారణ', 'పెద్ద', 'ఇంకా పెద్ద', 'చాలా పెద్ద'], 'అ'], hi: ['भाषा', 'अक्षरों का आकार', ['सामान्य', 'बड़ा', 'और बड़ा', 'सबसे बड़ा'], 'अ'], en: ['Language', 'Text size', ['Normal', 'Large', 'Larger', 'Largest'], 'A'] }[lg] || 0;
  if (!T) return;
  function cur() { var v = 0; try { v = +localStorage.getItem(K) } catch (e) {} return Z.indexOf(v) < 0 ? DEF : v }
  function fit() { R.classList.toggle('nw', innerWidth / now < 300) }
  function use(v) { R.style.setProperty('--z', v); fit(); boxes[1].p.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.v === v) }) }
  function el(h) { var t = D.createElement('template'); t.innerHTML = h; return t.content.firstChild }
  var bar = w.parentNode, links = [].slice.call(w.querySelectorAll('a')), now = cur();
  var lb = el('<button type="button" class="hb l ' + lg + '" aria-expanded="false" aria-label="' + T[0] + '"></button>'), lp = el('<div class="hpop" hidden></div>');
  links.sort(function (a, b) { var o = 'tehien'; return o.indexOf(a.hreflang) - o.indexOf(b.hreflang) }).forEach(function (a) { a.textContent = a.getAttribute('aria-label') || a.textContent; a.lang = a.hreflang; a.removeAttribute('aria-label'); lp.appendChild(a) });
  var zb = el('<button type="button" class="hb z" aria-expanded="false" aria-label="' + T[1] + '">A+</button>');
  var zp = el('<div class="hpop" hidden><p>' + T[1] + '</p><div class="hz">' + Z.map(function (v, i) { return '<button type="button" data-v="' + v + '"><b style="font-size:' + (17 + i * 4) + 'px">' + T[3] + '</b><small>' + T[2][i] + '</small></button>' }).join('') + '</div></div>');
  w.appendChild(lb); w.after(lp); bar.append(zb, zp);
  var boxes = [{ b: lb, p: lp }, { b: zb, p: zp }];
  function open(x) { boxes.forEach(function (o) { var on = o === x; o.p.hidden = !on; o.b.setAttribute('aria-expanded', on) }) }
  boxes.forEach(function (o) { o.b.onclick = function () { open(o.p.hidden ? o : null) } });
  D.addEventListener('click', function (e) { if (!e.target.closest('.hb,.hpop')) open(null) });
  D.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; boxes.forEach(function (o) { if (!o.p.hidden) { open(null); o.b.focus() } }) });
  zp.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    now = +b.dataset.v; try { localStorage.setItem(K, now) } catch (x) {} use(now);
    try { gtag('event', 'text_size', { size: now }) } catch (x) {}
  });
  use(now); addEventListener('resize', fit);
  addEventListener('pageshow', function (e) { if (e.persisted) { open(null); use(now = cur()) } });
})();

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

// a longer piece of text copied from the page carries the page's address with it (a word or a time does not; the sankalpam and typing boxes are left alone)
document.addEventListener('copy', function (e) {
  var s = window.getSelection(), t = String(s), n = s.rangeCount && s.getRangeAt(0).commonAncestorContainer, c = document.querySelector('link[rel=canonical]');
  if (!n || !c || !e.clipboardData || t.trim().length < 80) return;
  if (n.nodeType !== 1) n = n.parentNode;
  if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName) || n.closest('#sank,#vp,textarea,input')) return;
  var d = document.createElement('div'), by = ({ te: 'ప్రాకామ్యం', hi: 'प्राकाम्यम्' }[document.documentElement.lang.slice(0, 2)] || 'Prakamyam') + ': ';
  d.appendChild(s.getRangeAt(0).cloneContents());
  e.clipboardData.setData('text/plain', t.replace(/\s+$/, '') + '\n\n– ' + by + c.href);
  e.clipboardData.setData('text/html', d.innerHTML + '<p>– ' + by + '<a href="' + c.href + '">' + c.href + '</a></p>');
  e.preventDefault();
});
/* the visitor's town: kept on the phone when a town is chosen; used by the home page's towns and the small "today" box (30 Dec 2026) */
(function () {
  var D = document, lg = D.documentElement.lang, K = 'pk-town';
  function get() { try { return JSON.parse(localStorage.getItem(K)) || {} } catch (e) { return {} } }
  function put(s, n) { var o = get(); if (o.s !== s) o = { s: s, n: {} }; o.n[lg] = n; try { localStorage.setItem(K, JSON.stringify(o)) } catch (e) {} }
  var slug = function (h) { return (h.split(/[?#]/)[0].match(/([a-z0-9-]+)\/?$/) || [])[1] };
  // chosen in the town box or on the home page
  D.addEventListener('click', function (e) {
    var a = e.target.closest('#cities .list a,.rashis.towns a'); if (!a) return;
    var b = D.querySelector('#cities .list'), m = b && b.dataset.pat.split('{c}'), h = a.getAttribute('href'), s = a.closest('#cities') && m ? h.slice(m[0].length).split('/')[0] : slug(h);
    if (s) put(s, a.firstChild.textContent.trim());
  });
  // home: that town first
  var box = D.querySelector('.rashis.towns'), me = get();
  if (box && me.s) {
    var hit = [].filter.call(box.children, function (a) { return slug(a.getAttribute('href')) === me.s })[0], f = box.firstElementChild;
    if (!hit && me.n[lg]) { hit = f.cloneNode(); hit.href = f.getAttribute('href').replace(slug(f.getAttribute('href')), me.s); hit.textContent = me.n[lg]; box.lastElementChild.remove() }
    if (hit) { box.prepend(hit); hit.classList.add('me') }
  }
  // home, a phone set to another country's time: the way to the pages in local time
  var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) {}
  if (box && z && !/^(Asia\/(Kolkata|Calcutta)|UTC|Etc\/.*)$/.test(z)) {
    var tl = D.querySelector('.tiles'), x = { te: ['విదేశాల్లో ఉన్నారా? మీ ఊరి సమయంలో పంచాంగం →', '/nri/te/'], en: ['Outside India? Panchangam in your local time →', '/nri/'], hi: ['विदेश में हैं? अपने शहर के समय में पंचांग (English) →', '/nri/'] }[lg];
    if (tl && x) { var p = D.createElement('p'), a = D.createElement('a'); p.className = 'gyb abroad'; a.href = PFX + x[1]; a.textContent = x[0]; p.appendChild(a); tl.before(p) }
  }
  // the small box
  var M = D.querySelector('.mini'); if (!M) return;
  var sel = M.querySelector('select'), J = null;
  function show() {
    if (!J) return;
    var day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), d = J.d[day], v = d && d.v[sel.value]; if (!v) return;
    M.querySelector('.yl').textContent = d.l;
    M.querySelectorAll('.kv b,.kv span').forEach(function (e, i) { e.textContent = v[i] });
    M.querySelector('.go').href = J.c[sel.value];
  }
  if (me.s && sel.querySelector('option[value="' + me.s + '"]')) sel.value = me.s;
  fetch(M.dataset.src).then(function (r) { return r.json() }).then(function (j) { J = j; show() }).catch(function () { sel.hidden = true; });
  sel.onchange = function () { put(sel.value, sel.selectedOptions[0].textContent); show() };
})();

/* The foot of every page, main site and NRI (30 Dec 2026): the HERO Palaka card, and Google's own ad bar at the bottom of the screen.
   Everything is set in site/site.json (hero_palaka, adsense_client, ads_not_on); written here once, so it adds nothing to each page. */
(function () {
  var D = document, S = {"pfx": "", "hp": {"on": true, "site": "https://www.heropalaka.com/"}, "ad": "", "no": ["vaikunthapali", "ashta-chamma", "contact", "privacy"]}, lg = D.documentElement.lang, main = D.querySelector('main'), H = S.hp;
  var C = {
    te: ['మా ఇంటి నుంచి మీ పిల్లలకు', 'అ ఆ ఇ రాయడం ఆడుతూ నేర్పండి', 'అక్షరాలు, అంకెలు, రంగులు, పజిల్స్. 2\u2060–\u20606 ఏళ్ల పిల్లలకు. ఎప్పటికీ ఉచితం, ప్రకటనలు లేవు.', 'పిల్లలతో కలిసి ఆడండి →', 'te'],
    hi: ['हमारे घर से आपके बच्चों के लिए', 'खेल-खेल में अ आ इ लिखना सिखाएं', 'अक्षर, गिनती, रंग और पहेलियां। 2\u2060–\u20606 साल के बच्चों के लिए। हमेशा मुफ्त, कोई विज्ञापन नहीं।', 'बच्चे के साथ खेलें →', 'hi'],
    en: ['From our family to yours', 'Teach ABC, అ ఆ ఇ and 123 through play', 'Trace letters, count, colour and solve puzzles. Ages 2\u2060–\u20606. Free forever, no ads, no sign-up.', 'Play with your child →', 'en'],
    nri: ['From our family to yours', 'Learning games for children aged 2\u2060–\u20606', 'ABC, Telugu and Hindi letters, numbers, colours and puzzles. Free forever, no ads, no sign-up.', 'Play with your child →', 'en']
  }[location.pathname.indexOf('/nri') === S.pfx.length && lg === 'en' ? 'nri' : lg];
  if (H.on && C && main) {
    var img = S.pfx + '/assets/img/trace-' + C[4];
    main.insertAdjacentHTML('beforeend', '<a class="hpc" target="_blank" rel="noopener" href="' + H.site + '"><picture><source media="(prefers-reduced-motion:reduce)" srcset="' + img + '-still.svg"><img src="' + img + '.svg" alt="" width="104" height="104" loading="lazy"></picture><span><small>' + C[0] + '</small><b>' + C[1] + '</b><em>' + C[2] + '</em></span><i>' + C[3] + '</i></a>');
    main.querySelector('.hpc').addEventListener('click', function () { try { gtag('event', 'heropalaka_click', { page: location.pathname, lang: lg }) } catch (e) {} });
  }
  if (!S.ad || S.no.some(function (x) { return location.pathname.indexOf('/' + x + '/') >= 0 })) return;
  if (!D.querySelector('script[src*="adsbygoogle.js"]')) { var s = D.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + S.ad; D.head.appendChild(s) }
  // the "back to top" button stands above the ad bar
  function lift() {
    var h = 0;
    D.querySelectorAll('ins.adsbygoogle[data-anchor-status]').forEach(function (a) { var r = a.getBoundingClientRect(); if (getComputedStyle(a).position === 'fixed' && r.height && r.top > innerHeight / 3) h = Math.max(h, innerHeight - r.top) });
    D.documentElement.style.setProperty('--ab', Math.max(0, Math.round(h)) + 'px');
  }
  new MutationObserver(function () { lift(); setTimeout(lift, 600) }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-anchor-status', 'data-anchor-shown'] });
  addEventListener('resize', lift);
})();
