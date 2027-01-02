(function(){
var D=document,$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))};
var now=$('.now')[0],secs=$('.day'),tabs=$('.tabs button'),rows=$('.wk tr[data-d]');
function show(d){var hit=secs.some(function(s){return s.dataset.d===d});if(!hit)return;
 secs.forEach(function(s){s.hidden=s.dataset.d!==d});tabs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.go===d)})}
function today(tz){try{return new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(e){return ''}}
if(now){var tz=now.dataset.tz,te=now.dataset.l==='te',seen='';
 var tick=function(){var t=today(tz);if(t&&t!==seen){seen=t;show(t);rows.forEach(function(r){r.className=r.dataset.d===t?'on':''})}
  var n=Date.now()/1000,sec=secs.filter(function(s){return s.dataset.d===t})[0],bad='',till='';
  if(sec)$('.bad tr,.big',sec).forEach(function(r){var x=$('time',r);x.forEach(function(m){if(!bad&&n>=+m.dataset.s&&n<+m.dataset.e){bad=($('th,small',r)[0]||{}).textContent;till=+m.dataset.e}})});
  var f=function(s){return new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'}).format(new Date(s))};
  now.hidden=!t;now.className='now'+(bad?' bad':'');var c=f(Date.now());
  now.textContent=bad?(te?'ఇప్పుడు '+c+' – '+bad+' నడుస్తోంది, '+f(till*1000)+' వరకు':'Now '+c+' – '+bad+' is on until '+f(till*1000)):(te?'ఇప్పుడు అక్కడ సమయం '+c:'Local time now: '+c)};
 tick();setInterval(tick,30000)}
tabs.forEach(function(b){b.onclick=function(){show(b.dataset.go)}});
// the way back to the main site: a house before the language box (owner, 31 Dec 2026)
var lw=$('.lsw')[0];if(lw){var hm=D.createElement('a'),lt=D.documentElement.lang;hm.className='hb hme';hm.href='/'+lt+'/';hm.setAttribute('aria-label',lt==='te'?'ప్రాకామ్యం హోమ్':'Prākāmyam home');hm.title=hm.getAttribute('aria-label');
 hm.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5"/></svg>';lw.before(hm)}
// the Ekadashi pages: past fasts pale, the next one marked, and the file for the phone's calendar (31 Dec 2026)
var EK=D.getElementById('eka');
if(EK){EK=JSON.parse(EK.textContent);var td=new Date(),iso=new Date(td-td.getTimezoneOffset()*6e4).toISOString().slice(0,10),hit=0;
 $('.ek tr[data-x]').forEach(function(r){if(r.dataset.x<iso)r.className='past';else if(!hit){hit=1;r.className='nx'}});
 $('[data-ics]').forEach(function(b){b.onclick=function(){var v=b.dataset.ics==='v',o=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//prakamyam.com//Ekadashi//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Ekadashi – '+EK.t],
  z=function(u){return new Date(u*1000).toISOString().replace(/[-:]|\.\d+/g,'')},st=z(Date.now()/1000),nx=function(d){return new Date(Date.parse(d+'T00:00:00Z')+864e5).toISOString().slice(0,10).replace(/-/g,'')};
  EK.r.forEach(function(x){var d=x[v?1:4],a=x[v?2:5],e=x[v?3:6];if(d<iso)return;var id=d+'-'+(v?'v':'s')+'-'+EK.t.replace(/\W/g,'')+'@prakamyam.com';
   o.push('BEGIN:VEVENT','UID:fast-'+id,'DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+d.replace(/-/g,''),'DTEND;VALUE=DATE:'+nx(d),'SUMMARY:Ekadashi fast – '+x[0],'URL:'+location.href.split('#')[0],'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Ekadashi tomorrow','TRIGGER:-PT12H','END:VALARM','END:VEVENT');
   o.push('BEGIN:VEVENT','UID:parana-'+id,'DTSTAMP:'+st,'DTSTART:'+z(a),'DTEND:'+z(e||a+3600),'SUMMARY:Break Ekadashi fast'+(e?'':' (any time after this)'),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Break the Ekadashi fast','TRIGGER:PT0M','END:VALARM','END:VEVENT')});
  o.push('END:VCALENDAR','');var u=URL.createObjectURL(new Blob([o.join('\r\n')],{type:'text/calendar'})),l=D.createElement('a');l.href=u;l.download='ekadashi-'+location.pathname.split('/')[3]+(v?'-iskcon':'-hindu')+'.ics';D.body.appendChild(l);l.click();l.remove();
  try{gtag('event','ekadashi_calendar',{town:EK.t,kind:v?'vaishnava':'smarta'})}catch(x){}}})}
// the day's picture for WhatsApp status, drawn here from the page's own tables (31 Dec 2026)
if(secs.length&&window.fetch&&HTMLCanvasElement.prototype.toBlob){var teP=D.documentElement.lang==='te',pb=D.createElement('p');pb.className='stp';
 pb.innerHTML='<button type="button" class="go">'+(teP?'📷 వాట్సాప్ స్టేటస్ చిత్రం':'📷 Image for WhatsApp status')+'</button><span></span>';secs[secs.length-1].after(pb);
 var pbtn=$('button',pb)[0],LOOK=null;
 pbtn.onclick=function(){var sec=secs.filter(function(s){return !s.hidden})[0];if(!sec)return;pbtn.disabled=true;
  Promise.all([LOOK||fetch('/assets/status_look.json').then(function(r){return r.json()}),window.PKSTATUS||new Promise(function(ok,no){var s=D.createElement('script');s.src='/assets/statuspic.6d369bec.js';s.onload=ok;s.onerror=no;D.head.appendChild(s)})]).then(function(x){LOOK=x[0];
   var L=LOOK[teP?'te':'en'],dt=sec.dataset.d.split('-'),wd=new Date(Date.UTC(+dt[0],dt[1]-1,+dt[2])).getUTCDay(),T=function(e){return e.textContent.replace(/\s+/g,' ').trim()};
   var cells=function(tr){var td=$('td',tr)[0].cloneNode(true),out=[''];td.childNodes.forEach(function(n){if(n.nodeName==='BR')out.push('');else out[out.length-1]+=n.textContent});return out.map(function(v){return v.replace(/\s+/g,' ').trim()})};
   var tb=$('table',sec),top=$('tr',tb[0]).slice(0,5).map(function(r){return[T($('th',r)[0]),cells(r)[0]]}),sm=$('.sm div',sec).slice(0,2).map(function(d){return[T($('small',d)[0]),T($('b',d)[0])]});
   top.splice(4,0,sm[0],sm[1]);
   var rows=function(c){var o=[];$('table.'+c+' tr',sec).forEach(function(r){var k=T($('th',r)[0]);cells(r).forEach(function(v){if(/\d/.test(v))o.push([k,v])})});return o};
   var dl=T($('.dl',sec)[0]),yl=T($('.yl',sec)[0]).split(' · '),w=dl.split(', ')[0];
   var s={wd:wd,god:LOOK.pal[wd][2],brand:L.brand,city:(D.body.dataset.town||T($('h1')[0]).replace(/ (పంచాంగం|Panchangam).*$/,'')),date:dl.replace(w+', ',''),l1:w+', '+yl[2],l2:yl[1]+', '+yl[0].replace(' Samvatsaram',''),fest:'',secs:[['','brand',top],[L.good,'green',rows('good')],[L.bad,'red',rows('bad')]]};
   window.PKLAST=s;return window.PKSTATUS.draw(teP?'te':'en',s,LOOK,'/assets/gods/','/assets/img/icon-180.png').then(function(b){
    var u=URL.createObjectURL(b),nm='prakamyam-'+location.pathname.split('/').filter(Boolean).pop()+'-'+sec.dataset.d+'.jpg',box=$('span',pb)[0];
    box.innerHTML='<img alt=""><a class="go">'+(teP?'⬇ డౌన్‌లోడ్':'⬇ Download')+'</a>';$('img',box)[0].src=u;var a=$('a',box)[0];a.href=u;a.download=nm;
    var f=new File([b],nm,{type:'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]})){var h=D.createElement('button');h.type='button';h.className='go';h.textContent=teP?'📤 షేర్':'📤 Share';h.onclick=function(){navigator.share({files:[f]}).catch(function(){})};box.appendChild(h)}
    try{gtag('event','status_download',{town:nm,lang:'nri'})}catch(e){}})}).catch(function(){}).then(function(){pbtn.disabled=false})}}
$('.find').forEach(function(box){var te=box.dataset.l==='te',cc=box.dataset.cc,T=null;
 box.innerHTML='<input type="search" autocomplete="off" aria-label="'+(te?'ఊరు వెతకండి':'Find your town')+'" placeholder="'+(te?'మీ ఊరి పేరు టైప్ చేయండి (Dallas, London…)':'Type your town – Dallas, London, Sydney…')+'"><button type="button">📍 '+(te?'నా దగ్గరి ఊరు చూపించు':'Use my location')+'</button><ul></ul>';
 var inp=$('input',box)[0],ul=$('ul',box)[0],btn=$('button',box)[0];
 function load(f){if(T)return f();fetch('/nri/assets/towns.json').then(function(r){return r.json()}).then(function(j){T=j;f()})}
 var norm=function(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')};
 function put(list){ul.textContent='';list.forEach(function(t){var li=D.createElement('li'),a=D.createElement('a'),s=D.createElement('small');a.href=(te&&t[6]?'/nri/te/':'/nri/')+t[0]+'/';a.textContent=(te&&t[5]?t[5]+' ':'')+(te&&t[5]?'('+t[1]+')':t[1])+' ';s.textContent=t[2];a.appendChild(s);li.appendChild(a);ul.appendChild(li)});
  if(!list.length){var li=D.createElement('li');li.textContent=te?'ఆ పేరుతో ఊరు దొరకలేదు. దగ్గరలోని పెద్ద ఊరు చూడండి.':'No town found with that name. Try the nearest bigger town.';ul.appendChild(li)}}
 inp.oninput=function(){var q=norm(inp.value.trim());if(q.length<2){ul.textContent='';return}load(function(){var a=[],b=[];for(var i=0;i<T.length&&a.length<12;i++){if(cc&&T[i][0].slice(0,3)!==cc+'/')continue;var n=norm(T[i][1]);if(n.indexOf(q)===0||T[i][5].indexOf(q)===0)a.push(T[i]);else if(b.length<12&&norm(T[i][1]+' '+T[i][2]).indexOf(q)>0)b.push(T[i])}put(a.concat(b).slice(0,12))})};
 btn.onclick=function(){if(!navigator.geolocation)return;navigator.geolocation.getCurrentPosition(function(p){load(function(){var la=p.coords.latitude,lo=p.coords.longitude,k=Math.cos(la*Math.PI/180);
  put(T.map(function(t){var x=((t[4]-lo+540)%360-180)*k,y=t[3]-la;return[x*x+y*y,t]}).sort(function(a,b){return a[0]-b[0]}).slice(0,6).map(function(x){return x[1]}))})})}});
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
