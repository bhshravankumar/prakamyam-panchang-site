/* sankalpam page: puts together the day's sankalpam from the form. Everything stays on the phone. */
(function () {
  var box = document.getElementById("sank");
  if (!box) return;
  var $ = function (id) { return document.getElementById(id); };
  var D = null, KEY = "pk-sankalpam";
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var blank = "________";

  function istToday() {
    return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  function relRow(rel, name) {
    var row = document.createElement("div");
    row.className = "srow";
    var sel = "<select class='rel'>" + D.rels.map(function (r) {
      return "<option value='" + esc(r[0]) + "'" + (r[0] === rel ? " selected" : "") + ">" + esc(r[1]) + "</option>";
    }).join("") + "</select>";
    row.innerHTML = sel + "<input class='rname' type='text' autocomplete='off' placeholder='" + esc(box.getAttribute("data-ph-name")) + "' value='" + esc(name || "") + "'>" +
      "<button type='button' class='rx' aria-label='✕'>✕</button>";
    row.querySelector(".rx").onclick = function () { row.remove(); make(); };
    $("srels").appendChild(row);
  }

  function values() {
    var rels = [];
    document.querySelectorAll("#srels .srow").forEach(function (r) {
      var n = r.querySelector(".rname").value.trim();
      if (n) rels.push([r.querySelector(".rel").value, n]);
    });
    var chk = function (id) { return Array.prototype.map.call(document.querySelectorAll("#" + id + " input:checked"), function (c) { return c.value; }); };
    return { date: $("sdate").value, puja: $("spuja").value, dir: $("sdir").value, sex: $("ssex").value, place: $("splace").value.trim(),
             pre: chk("spre"), phalas: chk("sphala"),
             gotra: $("sgotra").value.trim(), name: $("sname").value.trim(), spouse: $("sspouse").value.trim(), rels: rels };
  }

  function make() {
    var v = values(), day = D.days[v.date];
    save({ puja: v.puja, dir: v.dir, sex: v.sex, gotra: v.gotra, name: v.name, spouse: v.spouse, rels: v.rels, place: v.place, pre: v.pre, phalas: v.phalas });
    if (!day) { $("sout").innerHTML = "<p class='note'>" + esc(box.getAttribute("data-nodate")) + "</p>"; return; }
    var p = D.pujas.filter(function (x) { return x[0] === v.puja; })[0] || D.pujas[0];
    var f = v.sex === "f", g = v.gotra || blank, n = v.name || blank;
    var who = f ? "శ్రీమతీ " + esc(g) + " గోత్రోత్పన్నాయాః " + esc(n) + " నామధేయాయాః"
                : "శ్రీమాన్ " + esc(g) + " గోత్రస్య " + esc(n) + " నామధేయస్య";
    if (v.spouse) who += f ? ", భర్తృ శ్రీ " + esc(v.spouse) + " సమేతాయాః" : ", ధర్మపత్నీ శ్రీమతీ " + esc(v.spouse) + " సమేతస్య";
    if (v.rels.length) who += ", " + v.rels.map(function (r) { return r[0] + " " + esc(r[1]); }).join(", ") + (f ? " సహితాయాః" : " సహితస్య");
    who += f ? ", మమ సకుటుంబాయాః" : ", మమ సకుటుంబస్య";
    var b = function (s) { return "<b>" + s + "</b>"; };
    var txt =
      "మమ ఉపాత్త సమస్త దురితక్షయ ద్వారా శ్రీ పరమేశ్వర ప్రీత్యర్థం, శుభే శోభనే ముహూర్తే, శ్రీ మహావిష్ణోరాజ్ఞయా ప్రవర్తమానస్య, " +
      "అద్య బ్రహ్మణః ద్వితీయ పరార్థే, శ్వేతవరాహ కల్పే, వైవస్వత మన్వంతరే, కలియుగే, ప్రథమ పాదే, జంబూద్వీపే, భరత వర్షే, భరత ఖండే, " +
      "మేరోః దక్షిణ దిగ్భాగే, శ్రీశైలస్య " + (v.dir ? b(esc(v.dir)) : blank) + " ప్రదేశే, " +
      "అస్మిన్ వర్తమాన వ్యావహారిక చాంద్రమానేన, " + day.map(b).join(", ") + ", " +
      "ఏవం గుణ విశేషణ విశిష్టాయాం శుభ తిథౌ, " + who + ", " +
      "క్షేమ స్థైర్య ధైర్య విజయ అభయ ఆయురారోగ్య ఐశ్వర్యాభివృద్ధ్యర్థం, ధర్మార్థ కామ మోక్ష చతుర్విధ ఫల పురుషార్థ సిద్ధ్యర్థం, " +
      D.phalas.filter(function (x) { return v.phalas.indexOf(x[0]) >= 0; }).map(function (x) { return b(x[3]) + ", "; }).join("") +
      "ఇష్టకామ్యార్థ సిద్ధ్యర్థం, " + p[3] + " ఉద్దిశ్య, " + p[4] + " ప్రీత్యర్థం, " +
      (function () {
        var pre = D.pre.filter(function (x) { return v.pre.indexOf(x[0]) >= 0 && !(x[0] === v.puja || (x[0] === "ganapati" && v.puja === "ganapati")); });
        return pre.length ? pre.map(function (x) { return b(x[3]); }).join(", ") + " చ కృత్వా, " : "";
      })() +
      "యావచ్ఛక్తి ధ్యానావాహనాది " + b(p[5]) + "॥";
    $("sout").innerHTML = "<p class='stext' id='stext'>" + txt + "</p>";
    $("sact").hidden = false;
  }

  function bearing(la, lo) {
    var r = Math.PI / 180, a1 = D.srisailam[0] * r, a2 = la * r, dl = (lo - D.srisailam[1]) * r;
    var y = Math.sin(dl) * Math.cos(a2), x = Math.cos(a1) * Math.sin(a2) - Math.sin(a1) * Math.cos(a2) * Math.cos(dl);
    return (Math.atan2(y, x) / r + 360) % 360;
  }
  function placeFor(t) {
    t = t.toLowerCase();
    return D.places.filter(function (p) { return p[0].toLowerCase() === t || p[1].toLowerCase() === t; })[0];
  }
  function onPlace() {
    var p = placeFor($("splace").value.trim()), m = $("sdirmsg");
    if (!p) { m.textContent = ""; return; }
    if (!p[4]) { $("sdir").value = ""; m.textContent = box.getAttribute("data-outside").replace("%s", p[0]); return; }
    // the four corner directions, as sankalpams usually say them (Hyderabad → వాయవ్య): N–E ఈశాన్య, E–S ఆగ్నేయ, S–W నైరృతి, W–N వాయవ్య
    var i = [1, 3, 5, 7][Math.floor(bearing(p[2], p[3]) / 90) % 4];
    $("sdir").value = D.dirs[i];
    m.textContent = box.getAttribute("data-dirmsg").replace("%s", p[0]).replace("%s", D.dirs_te[i]);
  }

  function init(data) {
    D = data;
    var s = load();
    $("spuja").innerHTML = D.pujas.map(function (p) { return "<option value='" + p[0] + "'>" + esc(box.getAttribute("data-lang") === "en" ? p[2] : p[1]) + "</option>"; }).join("");
    $("sdir").innerHTML = "<option value=''>" + esc(box.getAttribute("data-dir0")) + "</option>" + D.dirs.map(function (d) { return "<option>" + esc(d) + "</option>"; }).join("");
    D.places = D.places || []; D.pre = D.pre || []; D.phalas = D.phalas || [];
    $("splaces").innerHTML = D.places.map(function (p) { return "<option value='" + esc(p[0]) + "' label='" + esc(p[1]) + "'>"; }).join("");
    var cb = function (id, list, on) {
      $(id).innerHTML = list.map(function (x) {
        return "<label class='cb'><input type='checkbox' value='" + x[0] + "'" + (on(x) ? " checked" : "") + "> " + esc(box.getAttribute("data-lang") === "en" ? x[2] : x[1]) + "</label>";
      }).join("");
    };
    cb("spre", D.pre, function (x) { return s.pre ? s.pre.indexOf(x[0]) >= 0 : x[4]; });
    cb("sphala", D.phalas, function (x) { return (s.phalas || []).indexOf(x[0]) >= 0; });
    var t = istToday(), d = $("sdate");
    d.min = D.first; d.max = D.last; d.value = D.days[t] ? t : D.first;
    if (s.puja) $("spuja").value = s.puja;
    if (s.dir) $("sdir").value = s.dir;
    if (s.sex) $("ssex").value = s.sex;
    $("splace").value = s.place || "";
    $("sgotra").value = s.gotra || ""; $("sname").value = s.name || ""; $("sspouse").value = s.spouse || "";
    (s.rels || []).forEach(function (r) { relRow(r[0], r[1]); });
    $("splace").addEventListener("change", onPlace);
    $("splace").addEventListener("input", onPlace);
    $("sdir").addEventListener("change", function () { $("sdirmsg").textContent = ""; });
    box.addEventListener("input", make);
    box.addEventListener("change", make);
    $("sadd").onclick = function () { relRow(D.rels[0][0], ""); };
    $("scopy").onclick = function () {
      var tx = $("stext").innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(tx).then(function () { $("scopy").textContent = box.getAttribute("data-copied"); });
    };
    $("sprint").onclick = function () { window.print(); };
    if (navigator.share) {
      $("sshare").hidden = false;
      $("sshare").onclick = function () { navigator.share({ text: $("stext").innerText }).catch(function () {}); };
    }
    make();
  }

  fetch(box.getAttribute("data-src")).then(function (r) { return r.json(); }).then(init).catch(function () {
    $("sout").innerHTML = "<p class='note'>" + esc(box.getAttribute("data-err")) + "</p>";
  });
})();
