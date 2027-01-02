/* The status picture (1080×1920), drawn on the visitor's own phone: the same drawing as site/status_img.py. (31 Dec 2026)
   PKSTATUS.draw(lang, spec, look, base) → a promise of a JPEG blob. Used by /…/status/ for any town, and by the NRI town pages. */
(function (W) {
  function pic(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i) }; i.onerror = function () { ok(null) }; i.src = src }) }
  W.PKSTATUS = {
    draw: async function (lang, s, L, gods, logoSrc) {
      var C = L.c, w = 1080, h = 1920, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w; cv.height = h;
      var hi = lang === 'hi', fam = hi ? "'Noto Sans Devanagari',system-ui,sans-serif" : 'system-ui,sans-serif';
      var B = function (z) { return (hi ? '700 ' : '400 ') + z + 'px ' + (hi ? '' : 'Ramabhadra,') + fam }, P = function (z) { return '400 ' + z + 'px ' + (hi ? '' : 'Mandali,') + fam };
      var all = JSON.stringify(s) + L[lang].good + L[lang].bad;
      if (!hi) await Promise.all([document.fonts.load(B(46), all), document.fonts.load(P(46), all)]).catch(function () {});
      var god = await pic(gods + s.god + '.webp'), logo = await pic(logoSrc);
      var len = function (f, t) { g.font = f; return g.measureText(t).width };
      var put = function (f, x, y, t, c, a, z) { g.font = f; g.fillStyle = c; g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillText(t, x, y + z * .32) };
      var box = function (x, y, x2, y2, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x2, y, x2, y2, r); g.arcTo(x2, y2, x, y2, r); g.arcTo(x, y2, x, y, r); g.arcTo(x, y, x2, y, r); g.closePath() };
      var rect = function (x, y, x2, y2, c) { g.fillStyle = c; g.fillRect(x, y, x2 - x, y2 - y) };
      var pal = L.pal[s.wd], HB = L.head, X0 = 40, X1 = w - 40, pw = 226, ph = 268, px = w - 266, py = 34;
      rect(0, 0, w, h, C.bg);
      var gr = g.createLinearGradient(0, 0, 0, HB); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]); rect(0, 0, w, HB, gr); rect(0, HB - 3, w, HB + 3, C.gold);
      var arch = function (x, y, a, b, c) { g.beginPath(); g.moveTo(x, y + b); g.lineTo(x, y + a / 2); g.arc(x + a / 2, y + a / 2, a / 2, Math.PI, 0); g.lineTo(x + a, y + b); g.closePath(); g.fillStyle = c; g.fill() };
      arch(px, py, pw, ph, C.arch); arch(px + 6, py + 6, pw - 12, ph - 12, C.cream2);
      if (god) { var k = Math.min((pw - 26) / god.width, (ph - 30) / god.height), a = god.width * k, b = god.height * k; g.drawImage(god, px + (pw - a) / 2, py + ph - 12 - b, a, b) }
      g.beginPath(); g.arc(86, 62, 32, 0, 7); g.fillStyle = C.cream; g.fill(); if (logo) g.drawImage(logo, 58, 34, 56, 56);
      var fits = function (S) {
        return s.secs.every(function (x) { return x[2].every(function (r) { return len(B(S), r[0]) + len(P(S), r[1]) <= X1 - X0 - 74 }) }) &&
          Math.max(len(P(S), s.l1), len(P(S), s.l2), len(P(S), s.brand + '  |  ' + s.city) + 78) <= px - 76 && len(B(S), s.fest) <= X1 - X0 - 60;
      };
      var S = L.max; while (S > L.min && !fits(S)) S--;
      var D = 64; while (len(B(D), s.date) > px - 80) D -= 2;
      put(P(S), 134, 62, s.brand + '  |  ' + s.city, C.cream, 'left', S); put(B(D), 56, 134, s.date, C.cream, 'left', D);
      put(P(S), 56, 206, s.l1, C.sand, 'left', S); put(P(S), 56, 270, s.l2, C.cream, 'left', S);
      var y = HB + 20, foot = h - 118;
      if (s.fest) { box(X0, y, X1, y + 62, 22); g.fillStyle = C.gold; g.fill(); put(B(S), w / 2, y + 31, s.fest, C.white, 'center', S); y += 72 }
      var n = 0; s.secs.forEach(function (x) { n += x[2].length });
      var R = Math.min(L.row, Math.floor((foot - 6 - y - 120 - 42) / n));
      s.secs.forEach(function (x) {
        var t = x[0], c = C[x[1]], rows = x[2], H = (t ? 60 : 0) + R * rows.length + 6, yy = y + 3;
        g.save(); box(X0, y, X1, y + H, 22); g.fillStyle = C.paper; g.fill(); g.clip();
        if (t) { rect(X0, y, X1, y + 60, c); yy = y + 60 }
        rows.forEach(function (r, i) { if (i % 2) rect(X0, yy + i * R, X1, yy + (i + 1) * R + (i === rows.length - 1 ? 6 : 0), C.band) });
        g.restore();
        if (t) put(B(S), w / 2, y + 30, t, C.white, 'center', S);
        rows.forEach(function (r, i) { var m = yy + i * R + R / 2 - 1; put(B(S), X0 + 26, m, r[0], c, 'left', S); put(P(S), X1 - 26, m, r[1], C.ink, 'right', S) });
        box(X0 + 1.5, y + 1.5, X1 - 1.5, y + H - 1.5, 21); g.strokeStyle = t ? c : C.rule; g.lineWidth = 3; g.stroke();
        y += H + 12;
      });
      box(X0, foot, X1, h - 30, 26); g.fillStyle = pal[0]; g.fill(); put(B(S), w / 2, foot + 43, 'www.prakamyam.com', C.cream, 'center', S);
      return new Promise(function (ok) { cv.toBlob(ok, 'image/jpeg', .9) });
    }
  };
})(window);
