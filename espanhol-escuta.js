/* Modo escuta: toca a frase, dá um tempo para repetir e diz a tradução, sem precisar olhar para a tela. */
(function () {
'use strict';
var PAUSAS = {curta: 0.8, media: 1.3, longa: 2};
var st = {l: [], i: 0, tocando: false, passo: '', vez: 0}, audio = null, trava = null;
function A() { return window.EspApp; }
function $(s) { return document.querySelector(s); }
function opc() { var a = A().B.aj; a.escuta = a.escuta || {}; var o = a.escuta; return {o: o.o || 'tudo', sentido: o.sentido || 'es', pausa: o.pausa || 'media', mistura: o.mistura === undefined ? 1 : o.mistura, vozpt: o.vozpt === undefined ? 1 : o.vozpt}; }
function monta() {
  var o = opc(), l = window.EspMotor.listaEscuta(A().B, o.o);
  if (o.mistura) for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; }
  st.l = l; st.i = 0;
}
// ---- som: cada fala devolve o tempo que levou, para a pausa acompanhar o tamanho da frase ----
function calar() { if (window.speechSynthesis) speechSynthesis.cancel(); if (audio) { audio.onended = audio.onerror = null; audio.pause(); } if (st.solta) { st.solta(); st.solta = null; } }
function promessa(limite, comecar) {
  return new Promise(function (ok) {
    var t0 = Date.now(), feito = false, fim = function () { if (feito) return; feito = true; clearTimeout(t); st.solta = null; ok(Date.now() - t0); };
    var t = setTimeout(fim, limite);   // alguns aparelhos não avisam que a fala acabou
    st.solta = fim; comecar(fim);
  });
}
function voz(texto, v, lang, vel) {
  if (!window.speechSynthesis) return pausa(600);
  return promessa(3000 + texto.length * 140, function (fim) {
    var u = new SpeechSynthesisUtterance(texto); if (v) u.voice = v; u.lang = v ? v.lang : lang; u.rate = vel; u.onend = u.onerror = fim; st.u = u; speechSynthesis.speak(u);
  });
}
function vozPt() { var v = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter(function (x) { return /^pt/i.test(x.lang); }); return v.filter(function (x) { return /BR/.test(x.lang); })[0] || v[0] || null; }
function falaEs(it, vez) {
  var sint = function () { var lg = it.lg && window.EspMotor.LINGUAS[it.lg]; var v = lg ? speechSynthesis.getVoices().filter(function (x) { return x.lang.indexOf(it.lg) === 0; })[0] : A().voz(); return voz(it.es, v, lg ? lg.voz : 'es-MX', 0.88); };
  if (!it.s) return sint();
  return A().midia(it.s).then(function (m) {   // frase de filme ou gravada: toca o som de verdade
    if (vez !== st.vez) return 0;
    if (!m || !m.som) return sint();
    return promessa(20000, function (fim) { audio = audio || new Audio(); audio.onended = audio.onerror = fim; audio.src = m.som; var p = audio.play(); if (p) p.catch(fim); });
  });
}
function falaPt(it) {
  if (!it.pt) return Promise.resolve(0);
  return opc().vozpt ? voz(it.pt, vozPt(), 'pt-BR', 1) : pausa(1200 + it.pt.length * 40);   // voz desligada: só o tempo de ler na tela
}
function pausa(ms) { return promessa(ms, function () {}); }
// ---- a sequência ----
function toca() {
  var vez = ++st.vez; calar(); st.tocando = true; segura();
  var it = st.l[st.i]; if (!it) return parar();
  var o = opc(), fator = PAUSAS[o.pausa], espera = function (d) { return pausa(Math.max(1500, d * fator + 600)); };
  var vivo = function (f) { return function (x) { if (vez !== st.vez) throw 0; return f(x); }; };
  var passo = function (nome) { st.passo = nome; desenha(); };
  var p = Promise.resolve();
  if (o.sentido === 'pt' && it.pt) {
    p = p.then(vivo(function () { passo('pt'); return falaPt(it); })).then(vivo(function () { passo('vez'); return espera(it.es.length * 75); }))
      .then(vivo(function () { passo('es'); return falaEs(it, vez); })).then(vivo(function (d) { passo('repete'); return espera(d); }));
  } else {
    p = p.then(vivo(function () { passo('es'); return falaEs(it, vez); })).then(vivo(function (d) { passo('repete'); return espera(d); }))
      .then(vivo(function () { passo('pt'); return falaPt(it); })).then(vivo(function () { return pausa(500); }))
      .then(vivo(function () { passo('es'); return falaEs(it, vez); })).then(vivo(function () { return pausa(900); }));
  }
  p.then(vivo(function () { if (st.i + 1 < st.l.length) { st.i++; toca(); } else { st.tocando = false; st.passo = 'fim'; soltaTela(); desenha(); } })).catch(function (e) { if (e) parar(); });
}
function parar() { st.vez++; st.tocando = false; st.passo = ''; calar(); soltaTela(); desenha(); }
function segura() { if (trava || !navigator.wakeLock) return; navigator.wakeLock.request('screen').then(function (w) { if (!st.tocando) return w.release(); trava = w; w.addEventListener('release', function () { trava = null; }); }).catch(function () {}); }
function soltaTela() { if (trava) { trava.release().catch(function () {}); trava = null; } }
function anda(d) { if (!st.l.length) return; st.i = (st.i + d + st.l.length) % st.l.length; if (st.tocando) toca(); else { st.passo = ''; desenha(); } }
// ---- tela ----
var ROTULO = {es: 'Escute', repete: 'Sua vez: repita', pt: 'Tradução', vez: 'Sua vez: diga em espanhol', fim: 'Acabou a lista'};
function escolha(nome, rotulo, atual, itens) { return '<label class="campo">' + rotulo + '<select data-esc="' + nome + '">' + itens.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(atual) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; }
function desenha() {
  var c = $('#escuta'); if (!c) return;
  var a = A(), o = opc(), it = st.l[st.i], esconde = o.sentido === 'pt' && it && it.pt && (st.passo === 'pt' || st.passo === 'vez');
  var meio = it ? '<p class="sub" style="margin:0">' + (st.i + 1) + ' de ' + st.l.length + '</p><p class="frasao esc-es">' + (esconde ? '· · ·' : a.esc(it.es)) + '</p><p class="esc-pt">' + a.esc(it.pt || '') + '</p>'
    : '<p class="sub">' + (o.o === 'erros' ? 'Ainda não há palavras com erro. Escolha outra lista.' : o.o === 'frases' ? 'Ainda não há frases no banco. Escolha "Tudo" ou adicione frases.' : 'O banco está vazio. Cole o código do ChatGPT em Adicionar.') + '</p>';
  var botoes = '<div class="esc-bt"><button class="bt" data-esc="ant" aria-label="Anterior"' + (it ? '' : ' disabled') + '>←</button><button class="bt cheio" data-esc="toca"' + (it ? '' : ' disabled') + '>' + (st.tocando ? a.ic('parar') + ' Pausar' : a.ic('som') + ' Ouvir') + '</button><button class="bt" data-esc="seg" aria-label="Próxima"' + (it ? '' : ' disabled') + '>→</button></div>';
  $('#esc-meio').innerHTML = '<p class="esc-passo" role="status">' + (ROTULO[st.passo] || '&nbsp;') + '</p>' + meio;
  $('#esc-botoes').innerHTML = botoes;
}
function abre() {
  var a = A(), o = opc(); st.vez++; st.tocando = false; st.passo = ''; monta();
  a.abreDlg('<h2 style="margin-top:4px">Modo escuta</h2><div id="escuta"><div id="esc-meio"></div><div id="esc-botoes"></div><div class="esc-op">' +
    escolha('o', 'O que ouvir', o.o, [['tudo', 'Tudo do meu banco'], ['frases', 'Só frases'], ['erros', 'As que mais erro'], ['novas', 'As 20 mais novas']]) +
    escolha('sentido', 'Ordem', o.sentido, [['es', 'Espanhol, depois tradução'], ['pt', 'Português, eu digo em espanhol']]) +
    escolha('vozpt', 'Voz em português', o.vozpt, [[1, 'Ligada'], [0, 'Desligada (só na tela)']]) +
    escolha('pausa', 'Tempo para eu falar', o.pausa, [['curta', 'Curto'], ['media', 'Médio'], ['longa', 'Longo']]) +
    escolha('mistura', 'Sequência', o.mistura, [[1, 'Misturada'], [0, 'Na ordem']]) +
    '</div><p class="sub" style="margin:8px 0 0">A tela fica acesa enquanto toca. Se o senhor bloquear o aparelho, o som pausa.</p></div>');
  desenha();
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('button[data-esc]'); if (!b || b.disabled) return;
  if (b.dataset.esc === 'toca') { if (st.tocando) parar(); else { if (st.passo === 'fim') st.i = 0; toca(); } } else anda(b.dataset.esc === 'seg' ? 1 : -1);
});
document.addEventListener('change', function (e) {
  var k = e.target.dataset && e.target.dataset.esc; if (!k) return;
  var a = A(); opc(); a.B.aj.escuta[k] = k === 'mistura' || k === 'vozpt' ? +e.target.value : e.target.value; a.salvar();
  var seguia = st.tocando; parar(); if (k === 'o' || k === 'mistura') monta(); desenha(); if (seguia) toca();
});
document.addEventListener('visibilitychange', function () { if (document.hidden && st.tocando) parar(); });
window.EscutaEsp = {estado: st, abre: abre, parar: function () { st.vez++; st.tocando = false; st.passo = ''; calar(); soltaTela(); }};
})();
