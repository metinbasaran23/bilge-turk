// BİLGE TÜRK — tahta oyunları motoru.
// runGame tek başına çalışır (dışarıdan hiçbir şeye bağlı değil), böylece
// indirilen .html dosyasına da aynen gömülür ve Pardus tahtada internetsiz açılır.
export function runGame(root, g) {
  var css = '.btg{position:fixed;inset:0;z-index:50;background:#0f1d33;color:#fff;font:22px/1.3 system-ui,Arial,sans-serif;display:flex;flex-direction:column}'
    + '.btg *{box-sizing:border-box}.btg header{display:flex;align-items:center;gap:16px;padding:14px 24px;background:#c8102e}'
    + '.btg header h1{font-size:28px;margin:0;flex:1}.btg .sc{display:flex;gap:12px}.btg .tm{padding:6px 16px;border-radius:12px;background:rgba(255,255,255,.15);font-weight:800}'
    + '.btg .tm.on{background:#fff;color:#c8102e}.btg main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;gap:24px;text-align:center;overflow:auto}'
    + '.btg .q{font-size:clamp(26px,3.6vw,48px);font-weight:800;max-width:1100px}.btg .opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;width:min(1100px,100%)}'
    + '.btg button{font:inherit;border:0;border-radius:18px;padding:22px;cursor:pointer;min-height:84px;color:#fff;font-weight:700}'
    + '.btg .o0{background:#1f6feb}.btg .o1{background:#d29922}.btg .o2{background:#2ea043}.btg .o3{background:#8250df}'
    + '.btg .ok{outline:6px solid #3fb950}.btg .no{opacity:.35}.btg .nav{background:#fff;color:#0f1d33;padding:14px 28px;min-height:60px}'
    + '.btg .x{background:transparent;color:#fff;font-size:30px;min-height:0;padding:4px 12px}.btg .big{font-size:56px;font-weight:900}'
    + '.btg .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:min(1200px,100%)}.btg .card{background:#24395c;min-height:110px;font-size:22px}'
    + '.btg .card.sel{background:#d29922}.btg .card.done{background:#2ea043;opacity:.55;pointer-events:none}'
    + '.btg .letters{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.btg .lt{width:64px;height:76px;border-bottom:6px solid #fff;font-size:48px;font-weight:900;display:flex;align-items:center;justify-content:center}'
    + '.btg .ex{font-size:22px;color:#c9d6ea;max-width:900px}@media(max-width:700px){.btg .opts{grid-template-columns:1fr}.btg .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  var items = (g.items || []).slice();
  var i = 0, team = 0, score = [0, 0], answered = false;
  root.innerHTML = '';
  var st = document.createElement('style'); st.textContent = css; root.appendChild(st);
  var w = document.createElement('div'); w.className = 'btg'; root.appendChild(w);
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function head() {
    var teams = (g.type === 'quiz' || g.type === 'dy' || g.type === 'kelime')
      ? '<div class="sc"><span class="tm ' + (team === 0 ? 'on' : '') + '">A: ' + score[0] + '</span><span class="tm ' + (team === 1 ? 'on' : '') + '">B: ' + score[1] + '</span></div>' : '';
    return '<header><h1>' + e(g.title || 'Oyun') + '</h1>' + teams + '<button class="x" data-a="fs" title="Tam ekran">⛶</button><button class="x" data-a="close" title="Kapat">✕</button></header>';
  }
  function nextBtn() { return '<button class="nav" data-a="next">' + (i < items.length - 1 ? 'Sıradaki →' : 'Sonuç') + '</button>'; }
  function end() {
    var win = score[0] === score[1] ? 'Berabere!' : (score[0] > score[1] ? 'A takımı kazandı!' : 'B takımı kazandı!');
    w.innerHTML = head() + '<main><div class="big">' + (g.type === 'eslestir' ? 'Tebrikler!' : win) + '</div>'
      + (g.type === 'eslestir' ? '' : '<div class="q">A ' + score[0] + ' – ' + score[1] + ' B</div>') + '<button class="nav" data-a="again">Yeniden oyna</button></main>';
  }
  function draw() {
    answered = false;
    if (g.type === 'eslestir') return drawMatch();
    if (i >= items.length) return end();
    var it = items[i], body = '';
    var n = '<div class="ex">' + (i + 1) + ' / ' + items.length + ' · Sıra: ' + (team === 0 ? 'A' : 'B') + ' takımı</div>';
    if (g.type === 'quiz') {
      body = '<div class="q">' + e(it.q) + '</div><div class="opts">' + (it.a || []).map(function (o, k) { return '<button class="o' + k + '" data-o="' + k + '">' + 'ABCD'[k] + ') ' + e(o) + '</button>'; }).join('') + '</div>';
    } else if (g.type === 'dy') {
      body = '<div class="q">' + e(it.q) + '</div><div class="opts"><button class="o2" data-o="1">✔ Doğru</button><button class="o0" data-o="0">✘ Yanlış</button></div>';
    } else if (g.type === 'kelime') {
      var word = String(it.w || '').toLocaleUpperCase('tr');
      it._open = it._open || [];
      body = '<div class="q">' + e(it.h) + '</div><div class="letters">' + word.split('').map(function (c, k) { return '<span class="lt">' + (c === ' ' ? '&nbsp;' : (it._open.indexOf(k) > -1 ? e(c) : '')) + '</span>'; }).join('') + '</div>'
        + '<div class="sc"><button class="o3" data-a="harf">Harf aç (−1)</button><button class="o2" data-a="bildi">Bildi (+' + Math.max(1, word.replace(/ /g, '').length - it._open.length) + ')</button><button class="o0" data-a="pas">Pas</button></div>';
    }
    w.innerHTML = head() + '<main>' + n + body + '<div id="fb"></div></main>';
  }
  function drawMatch() {
    if (!w._cards) {
      var cards = [];
      items.forEach(function (it, k) { cards.push({ t: it.a, k: k }); cards.push({ t: it.b, k: k }); });
      cards.sort(function () { return Math.random() - 0.5; });
      w._cards = cards; w._sel = null; w._done = 0;
    }
    w.innerHTML = head() + '<main><div class="ex">Kavramı anlamıyla eşleştir</div><div class="grid">' + w._cards.map(function (c, k) {
      return '<button class="card ' + (c.d ? 'done' : '') + (w._sel === k ? ' sel' : '') + '" data-c="' + k + '">' + e(c.t) + '</button>';
    }).join('') + '</div></main>';
  }
  w.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'close') { root.innerHTML = ''; if (g.onClose) g.onClose(); return; }
    if (a === 'fs') { var el = document.documentElement; try { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(function () {}); } catch (x) {} return; }
    if (a === 'again') { i = 0; team = 0; score = [0, 0]; w._cards = null; items.forEach(function (it) { it._open = []; }); return draw(); }
    if (a === 'next') { i++; team = 1 - team; return draw(); }
    if (b.hasAttribute('data-c')) {
      var k = +b.getAttribute('data-c'), c = w._cards[k];
      if (w._sel == null) { w._sel = k; return drawMatch(); }
      var s = w._cards[w._sel];
      if (w._sel !== k && s.k === c.k) { s.d = c.d = true; w._done++; }
      w._sel = null;
      if (w._done === items.length) return end();
      return drawMatch();
    }
    var it = items[i]; if (!it) return;
    if (g.type === 'kelime') {
      var word = String(it.w || '').toLocaleUpperCase('tr'), closed = [];
      word.split('').forEach(function (ch, k) { if (ch !== ' ' && it._open.indexOf(k) < 0) closed.push(k); });
      if (a === 'harf' && closed.length > 1) { it._open.push(closed[Math.floor(Math.random() * closed.length)]); score[team] = Math.max(0, score[team] - 1); return draw(); }
      if (a === 'bildi') { score[team] += Math.max(1, closed.length); }
      it._open = word.split('').map(function (_, k) { return k; });
      draw();
      w.querySelector('main').insertAdjacentHTML('beforeend', nextBtn());
      w.querySelectorAll('[data-a=harf],[data-a=bildi],[data-a=pas]').forEach(function (x) { x.disabled = true; });
      return;
    }
    if (answered || !b.hasAttribute('data-o')) return;
    answered = true;
    var o = +b.getAttribute('data-o');
    var right = g.type === 'quiz' ? +it.c : (it.v ? 1 : 0);
    w.querySelectorAll('[data-o]').forEach(function (x) { var v = +x.getAttribute('data-o'); x.classList.add(v === right ? 'ok' : 'no'); });
    if (o === right) score[team] += 10;
    var fb = w.querySelector('#fb');
    fb.innerHTML = '<div class="q">' + (o === right ? '✔ Doğru!' : '✘ Yanlış') + '</div>' + (it.e ? '<div class="ex">' + e(it.e) + '</div>' : '') + nextBtn();
    w.querySelector('header').outerHTML = head();
  });
  draw();
}

// İndirilebilir, internetsiz çalışan tek dosya
export function gameFile(g) {
  const data = JSON.stringify({ title: g.title, type: g.type, items: g.items }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${String(g.title || 'Oyun').replace(/[<&]/g, '')} — BİLGE TÜRK</title></head><body style="margin:0">
<script>var runGame=${runGame.toString()};var g=${data};g.onClose=function(){document.body.innerHTML='<p style="font:20px system-ui;padding:24px">Oyun kapatıldı. Yeniden başlatmak için sayfayı yenileyin.</p>'};runGame(document.body,g);</script></body></html>`;
}
