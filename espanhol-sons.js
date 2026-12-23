/* Botão "Analisar os sons" da janela "Treinar a fala": grava, manda para o worker e mostra o que saiu diferente. */
(function () {
'use strict';
var URL_MODELO = 'esp-sons-v1', TEM = !!(window.Worker && window.caches && window.MediaRecorder && navigator.mediaDevices && window.OfflineAudioContext && window.WebAssembly);
var w = null, baixado = null, gra = null, st = {frase: '', fase: '', pc: 0, r: null, msg: '', id: 0}, parar = null;
function $(s) { return document.querySelector(s); }
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
function confere() { if (!TEM) return; caches.open(URL_MODELO).then(function (c) { return c.keys(); }).then(function (k) { baixado = k.some(function (r) { return /model_q4f16\.onnx$/.test(r.url); }); desenha(); }).catch(function () {}); }
function trabalhador() {
  if (w) return w;
  w = new Worker('espanhol-sons-worker.js?v=3');
  w.onerror = function () { falhou('o navegador não conseguiu abrir o analisador'); };
  w.onmessage = function (e) {
    var d = e.data;
    if (d.tipo === 'semEspaco') return;
    if (d.id !== undefined && d.id !== st.id) return;
    if (d.tipo === 'baixando') { st.fase = 'baixando'; st.pc = d.pc; }
    else if (d.tipo === 'abrindo') { st.fase = 'abrindo'; baixado = true; }
    else if (d.tipo === 'ouvindo') st.fase = 'ouvindo';
    else if (d.tipo === 'mudo') { st.fase = ''; st.msg = 'Não ouvi a sua voz. Fale mais perto do microfone.'; }
    else if (d.tipo === 'resultado') { st.fase = ''; st.r = st.molde ? window.EspFonemas.recortar(d.r, st.molde.n) : d.r; if (window.EspApp) window.EspApp.aprendeSons(st.frase, st.r); }
    else if (d.tipo === 'falhou') return falhou(d.msg);
    desenha();
  };
  return w;
}
function falhou(msg) {
  st.fase = ''; st.msg = /baixar|fetch|network|importScripts/i.test(msg) ? 'Não consegui baixar o analisador. Confira a internet e tente de novo.' : /memory|alloc/i.test(msg) ? 'Este aparelho não tem memória para analisar os sons. Use "Falar e corrigir".' : 'Não consegui analisar neste aparelho. Use "Falar e corrigir".';
  if (w) { w.terminate(); w = null; }
  desenha();
}
function corpo() {
  var f = st.fase, h = '';
  if (f === 'gravando') return '<button class="bt cheio" data-s="parar">Parar e analisar</button><p class="sub" style="margin:8px 0 0">Gravando. ' + (st.molde ? 'Diga: <strong>' + esc(st.molde.dizer) + '</strong>' : 'Fale a frase inteira.') + '</p>';
  if (f) return '<p class="sub" role="status" style="margin:0">' + (f === 'baixando' ? 'Baixando o analisador: ' + st.pc + '%. Só desta vez.' : f === 'abrindo' ? 'Abrindo o analisador…' : 'Ouvindo os sons…') + '</p>' + (f === 'baixando' ? '<progress max="100" value="' + st.pc + '" style="width:100%"></progress>' : '');
  h = '<button class="bt" data-s="gravar">' + (st.r ? 'Analisar de novo' : 'Analisar os sons') + '</button>';
  if (st.molde) h += '<p class="sub" style="margin:8px 0 0">Para analisar, diga a frase: <strong>' + esc(st.molde.dizer) + '</strong></p>';
  if (st.msg) h += '<p class="sub" style="margin:8px 0 0">' + esc(st.msg) + '</p>';
  var r = st.r;
  if (r) {
    if (r.reconhecidos < 0.35) h += '<div class="res erro"><b>Não reconheci a frase</b><div>Fale a frase que está escrita, inteira, num lugar sem barulho.</div></div>';
    else h += '<div class="res ' + (r.erros.length ? 'neutro' : '') + '"><b>' + (r.erros.length ? 'Confira estes sons' : 'Nenhum som diferente') + '</b><p class="frasao tf" style="font-size:1.3rem">' +
      r.palavras.map(function (p) { return '<i class="' + (p.ok ? 'certo' : 'errado') + '">' + esc(p.p) + '</i>'; }).join(' ') + '</p>' +
      (r.erros.length ? '<ul class="dicas">' + r.erros.slice(0, 4).map(function (e) { return '<li><strong>' + esc(e.palavra) + '</strong> · ' + esc(e.dica) + '</li>'; }).join('') + '</ul>' : '') +
      r.erros.map(function (e) { return window.EspFonemas.tipo(e); }).filter(function (k, i, a) { return k && a.indexOf(k) === i; }).map(function (k) { return '<button class="bt fino" data-a="somD" data-v="' + k + '" style="margin:6px 6px 0 0">Treinar: ' + esc(window.EspFonemas.DIFICEIS[k].nome) + '</button>'; }).join('') +
      '<div class="sub">É um programa, e pode errar. Escute o modelo e compare.</div></div>';
  }
  if (!baixado && !st.msg && !r) h += '<p class="sub" style="margin:8px 0 0">Na primeira vez baixa cerca de 200 MB (melhor no Wi-Fi). A sua voz não sai do aparelho.</p>';
  if (baixado) h += '<p style="margin:8px 0 0"><button class="bt fino" data-s="apagar">Apagar o analisador deste aparelho</button></p>';
  return h;
}
function desenha() { var c = $('#sons'); if (c) c.innerHTML = corpo(); }
function amostras16k(blob) {
  var X = window.AudioContext || window.webkitAudioContext, cx = new X();
  return blob.arrayBuffer().then(function (a) { return cx.decodeAudioData(a); }).then(function (b) {
    var off = new OfflineAudioContext(1, Math.max(1, Math.ceil(b.duration * 16000)), 16000), s = off.createBufferSource();
    s.buffer = b; s.connect(off.destination); s.start();
    return off.startRendering();
  }).then(function (b) { cx.close(); return b.getChannelData(0); }, function (e) { cx.close(); throw e; });
}
function gravar() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  st.r = null; st.msg = '';
  var frase = st.molde ? st.molde.dizer : st.frase, id = ++st.id;
  navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: true, autoGainControl: true}}).then(function (fx) {
    if (id !== st.id) { fx.getTracks().forEach(function (t) { t.stop(); }); return; }
    var pedacos = [], r = new MediaRecorder(fx), fim = setTimeout(function () { if (r.state === 'recording') r.stop(); }, 12000);
    gra = r;
    r.ondataavailable = function (e) { if (e.data.size) pedacos.push(e.data); };
    r.onstop = function () {
      clearTimeout(fim); gra = null; fx.getTracks().forEach(function (t) { t.stop(); });
      if (id !== st.id) return;
      st.fase = baixado ? 'ouvindo' : 'abrindo'; desenha();
      amostras16k(new Blob(pedacos, {type: r.mimeType})).then(function (audio) { trabalhador().postMessage({id: id, frase: frase, audio: audio}, [audio.buffer]); }).catch(function () { falhou('audio'); });
    };
    r.start(); st.fase = 'gravando'; desenha();
  }).catch(function () { st.msg = 'Libere o microfone para este site no navegador.'; desenha(); });
}
function largar() { st.id++; st.fase = ''; st.r = null; st.msg = ''; if (gra && gra.state === 'recording') gra.stop(); }
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-s]'); if (!b) return;
  if (b.dataset.s === 'gravar') gravar();
  else if (b.dataset.s === 'parar') { if (gra) gra.stop(); }
  else if (b.dataset.s === 'apagar') { if (w) { w.terminate(); w = null; } caches.delete(URL_MODELO).then(function () { baixado = false; st.r = null; st.msg = 'Apagado. Se usar de novo, ele baixa outra vez.'; desenha(); }); }
});
window.SonsEsp = {
  estado: st,
  /** Espaço para o botão dentro da janela de treino. */
  caixa: function (frase) { if (!TEM) return ''; if (st.frase !== frase) { largar(); st.frase = frase; st.molde = window.EspFonemas.molde(frase); } setTimeout(desenha, 0); return '<div id="sons" style="margin-top:12px" aria-live="polite"></div>'; },
  largar: largar
};
confere();
})();
