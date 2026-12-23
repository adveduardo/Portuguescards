/* Os sons de uma frase em espanhol da América Latina e a comparação com o que o modelo ouviu.
 * Sem tela e sem rede: serve ao site (dentro do worker) e ao teste no node. */
(function (raiz) {
'use strict';
var F = {};
var VOGAL = 'aeiouáéíóúü';
// Como um brasileiro lê cada som, para escrever o aviso sem alfabeto fonético.
F.NOMES = {a: 'A', e: 'E', 'ɛ': 'É', i: 'I', o: 'O', 'ɔ': 'Ó', u: 'U', b: 'B', 'β': 'B suave', v: 'V', d: 'D', 'ð': 'D suave', 'dʒ': 'DJ', 'tʃ': 'TCH', 'ɡ': 'G', 'ɣ': 'G suave',
  k: 'K', p: 'P', t: 'T', m: 'M', n: 'N', 'ɲ': 'NH', 'ŋ': 'N de "banco"', f: 'F', s: 'S', z: 'Z', 'ʃ': 'CH', 'ʒ': 'J', x: 'RR arranhado', h: 'H soprado', 'χ': 'R da garganta', 'ʁ': 'R da garganta',
  l: 'L', 'ʎ': 'LH', 'ʝ': 'I forte', j: 'I', w: 'U', 'ɾ': 'R fraco', r: 'R vibrado', 'θ': 'TH', 'ə': 'vogal apagada', 'ɐ': 'A fechado', 'ɪ': 'I aberto', 'ʊ': 'U aberto', 'ɨ': 'I fechado', 'ɹ': 'R do inglês', 'ʉ': 'U fechado', 'ʌ': 'A', 'ɑ': 'A'};

/** Frase → lista de sons {p: som esperado, ok: variações de nativo, w: nº da palavra, g: letras, opc: pode sumir}. */
F.sons = function (frase) {
  var palavras = String(frase || '').toLowerCase().normalize('NFC').replace(/[^a-zñáéíóúü' ]+/g, ' ').split(/\s+/).filter(Boolean), l = [], antes = '';
  palavras.forEach(function (pal, w) {
    var t = pal.replace(/'/g, ''), i = 0, mudo = -1;   // posição do U que não soa (que, gui)
    function mais(p, g, ok, opc) { l.push({p: p, ok: [p].concat(ok || []), w: w, g: g, opc: !!opc}); }
    function v(c) { return c !== undefined && c !== '' && VOGAL.indexOf(c) >= 0; }
    if (t === 'y') { mais('i', 'y', ['j', 'ʝ']); antes = 'i'; return; }
    while (i < t.length) {
      var c = t[i], n = t[i + 1] || '', a = i ? t[i - 1] : antes, frente = 'eiéí'.indexOf(n) >= 0 && n !== '';
      var pausa = !l.length, nasal = /[mn]/.test(a);
      if ('aá'.indexOf(c) >= 0) mais('a', c, ['ɐ', 'ʌ', 'ɑ']);
      else if ('eé'.indexOf(c) >= 0) mais('e', c, ['ɛ', 'ə']);
      else if ('oó'.indexOf(c) >= 0) mais('o', c, ['ɔ']);
      else if (c === 'í') mais('i', c, ['ɪ']);
      else if (c === 'ú') mais('u', c, ['ʊ']);
      else if (c === 'i') { if (v(n) || (v(t[i - 1]) && i - 1 !== mudo)) mais('j', c, ['i', 'ɪ', 'ʝ']); else mais('i', c, ['ɪ', 'j']); }
      else if (c === 'u' || c === 'ü') { if (v(n) || v(t[i - 1])) mais('w', c, ['u', 'ʊ']); else mais('u', c, ['ʊ', 'w']); }
      else if (c === 'b' || c === 'v') mais(pausa || nasal ? 'b' : 'β', c, [pausa || nasal ? 'β' : 'b', 'v']);   // em espanhol, B e V são o mesmo som
      else if (c === 'd') mais(pausa || nasal || a === 'l' ? 'd' : 'ð', c, ['d', 'ð'], i === t.length - 1);
      else if (c === 'g') { if (frente) mais('x', c, ['h', 'χ']); else { mais(pausa || nasal ? 'ɡ' : 'ɣ', c, ['ɡ', 'ɣ']); if (n === 'u' && 'eiéí'.indexOf(t[i + 2] || ' ') >= 0) mudo = ++i; } }
      else if (c === 'c') { if (n === 'h') { mais('tʃ', 'ch', ['ʃ']); i++; } else if (frente) mais('s', c, ['θ', 'z']); else mais('k', c); }
      else if (c === 'q') { mais('k', 'qu'); if (n === 'u') mudo = ++i; }
      else if (c === 'h') { if (i === 0 && /^h(ie|ue)/.test(t)) { if (n === 'i') { mais('ʝ', 'hi', ['j', 'dʒ']); i++; } } }   // H é mudo
      else if (c === 'j') mais('x', c, ['h', 'χ']);
      else if (c === 'l') { if (n === 'l') { mais('ʝ', 'll', ['j', 'ʎ', 'dʒ', 'ʒ', 'ʃ']); i++; } else mais('l', c, ['ʎ']); }
      else if (c === 'ñ') mais('ɲ', c, ['nʲ']);
      else if (c === 'n') mais('n', c, /^[bvpm]/.test(n || (palavras[w + 1] || '')) ? ['m'] : /^[cgkqj]/.test(n || (palavras[w + 1] || '')) ? ['ŋ', 'ɲ'] : ['ŋ']);
      else if (c === 'r') {
        if (n === 'r') { mais('r', 'rr', ['rː']); i++; }
        else if (!i || /[lns]/.test(t[i - 1])) mais('r', c, ['rː']);
        else mais('ɾ', c, ['r']);
      }
      else if (c === 's' || c === 'z') mais('s', c, /[bdgmnlv]/.test(n || (palavras[w + 1] || '')[0] || '') ? ['z', 'θ'] : ['θ'], i === t.length - 1);
      else if (c === 'x') { if (/^(mex|méx|oax|tex)/.test(t) && i < 4) mais('x', c, ['h', 'χ']); else { if (i) mais('k', c, ['ɡ', 'ɣ'], true); mais('s', c); } }
      else if (c === 'y') { if (v(n)) mais('ʝ', c, ['j', 'dʒ', 'ʒ', 'ʃ']); else mais('j', c, ['i', 'ɪ']); }
      else if (c === 'w') mais('w', c, ['u', 'ɡ']);
      else if (c === 'k') mais('k', c); else if ('fmpt'.indexOf(c) >= 0) mais(c, c);
      i++;
    }
    antes = t[t.length - 1] || antes;
  });
  // duas iguais seguidas ("el lobo", "a Ana") costumam sair como uma só
  l.forEach(function (s, i) { if (i && l[i - 1].p === s.p && l[i - 1].w !== s.w) s.opc = true; });
  return {palavras: palavras, sons: l};
};

/** Junta as entradas do vocabulário que são o mesmo som (longo, tônico). */
F.grupos = function (vocab) {
  var g = {};
  Object.keys(vocab).forEach(function (t) { if (t[0] === '<') return; var base = t.replace(/[ːˑˈˌ0-9.]+/g, ''); if (base) (g[base] = g[base] || []).push(vocab[t]); });
  return g;
};

function softmax(logits, T, V) {
  var P = new Float32Array(T * V);
  for (var t = 0; t < T; t++) {
    var m = -Infinity, s = 0, v;
    for (v = 0; v < V; v++) if (logits[t * V + v] > m) m = logits[t * V + v];
    for (v = 0; v < V; v++) s += (P[t * V + v] = Math.exp(logits[t * V + v] - m));
    for (v = 0; v < V; v++) P[t * V + v] /= s;
  }
  return P;
}

/** O que o modelo ouviu, sem saber a frase (maior probabilidade a cada instante). */
F.ouvido = function (P, T, V, ids, branco) {
  var l = [], ant = -1;
  for (var t = 0; t < T; t++) {
    var best = 0; for (var v = 1; v < V; v++) if (P[t * V + v] > P[t * V + best]) best = v;
    if (best !== ant && best !== branco && ids[best]) l.push({som: ids[best], t: t, p: P[t * V + best]});
    ant = best;
  }
  return l;
};

// Programação dinâmica: casa os sons esperados com os ouvidos, na ordem.
function casar(esp, ouv) {
  var n = esp.length, m = ouv.length, D = [], i, j;
  for (i = 0; i <= n; i++) { D[i] = new Float32Array(m + 1); }
  function custo(e, o) { return e.ok.indexOf(o.som) >= 0 ? 0 : (VOG(e.p) === VOG(o.som) ? 1 : 1.6); }
  function VOG(s) { return 'aeiouɛɔɪʊɐə'.indexOf(s[0]) >= 0; }
  for (i = 1; i <= n; i++) D[i][0] = D[i - 1][0] + (esp[i - 1].opc ? 0.1 : 1);
  for (j = 1; j <= m; j++) D[0][j] = j;
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j - 1] + custo(esp[i - 1], ouv[j - 1]), D[i - 1][j] + (esp[i - 1].opc ? 0.1 : 1), D[i][j - 1] + 1);
  var par = new Array(n), extra = []; i = n; j = m;
  while (i > 0 || j > 0) {
    if (i && j && Math.abs(D[i][j] - (D[i - 1][j - 1] + custo(esp[i - 1], ouv[j - 1]))) < 1e-4) { par[i - 1] = j - 1; i--; j--; }
    else if (i && Math.abs(D[i][j] - (D[i - 1][j] + (esp[i - 1].opc ? 0.1 : 1))) < 1e-4) { par[i - 1] = -1; i--; }
    else { extra.push({antes: i, o: j - 1}); j--; }
  }
  return {par: par, extra: extra.reverse()};
}

// Os erros que um brasileiro costuma cometer: esperado>ouvido → aviso.
function dica(esperado, ouvido, s, fim, comeco) {
  var par = esperado + '>' + ouvido, V = F.NOMES;
  if (/^o>(u|ʊ)$/.test(par)) return 'O "o" saiu como U. Em espanhol o O continua O, até no fim.';
  if (/^e>(i|ɪ)$/.test(par)) return 'O "e" saiu como I. Em espanhol o E continua E.';
  if (/>dʒ$/.test(par) && /[dð]/.test(esperado)) return 'O D saiu como DJ. Encoste a língua nos dentes: "di", sem chiado.';
  if (/^t>tʃ$/.test(par)) return 'O T saiu como TCH. Em espanhol "ti" é seco, sem chiado.';
  if (esperado === 'r' && /^(h|x|χ|ʁ|ɾ)$/.test(ouvido)) return 'O R forte é vibrado com a ponta da língua, não sai da garganta.';
  if (esperado === 'ɾ' && /^(h|x|χ|ʁ|r)$/.test(ouvido)) return 'Esse R é fraco, um toque só, como em "caro".';
  if (esperado === 's' && ouvido === 'z') return 'O "' + s.g + '" saiu como Z. Em espanhol é sempre som de S.';
  if (/^l>(w|u|ʊ)$/.test(par)) return 'O L no fim saiu como U. Levante a ponta da língua.';
  if (esperado === 'x' && /^(ʒ|ʃ|dʒ)$/.test(ouvido)) return 'O "' + s.g + '" é o nosso RR soprado, não o J do português.';
  if (/^(n|m)>ɲ$/.test(par)) return 'O N virou NH.';
  return 'No "' + s.g + '" o esperado era ' + (V[esperado] || esperado) + ' e saiu ' + (V[ouvido] || 'outro som') + '.';
}

/**
 * logits (T×V) do modelo + frase → {nota, palavras: [{p, ok, sons:[...]}], erros: [{palavra, dica, certeza}]}.
 * Só acusa quando o modelo ouviu outro som com clareza e quase nada do esperado.
 */
F.avaliar = function (logits, T, V, vocab, frase, opc) {
  opc = opc || {};
  var limCerteza = opc.certeza || 0.6, limEsperado = opc.esperado || 0.08;
  var alvo = F.sons(frase), grupos = F.grupos(vocab), ids = [], branco = vocab['<pad>'];
  Object.keys(grupos).forEach(function (s) { grupos[s].forEach(function (i) { ids[i] = s; }); });
  var P = softmax(logits, T, V), ouv = F.ouvido(P, T, V, ids, branco), c = casar(alvo.sons, ouv), erros = [], certos = 0, contam = 0;
  function massa(t, nomes) { var s = 0; nomes.forEach(function (n) { (grupos[n] || []).forEach(function (i) { s += P[t * V + i]; }); }); return s; }
  alvo.sons.forEach(function (s, k) {
    var j = c.par[k], o = j >= 0 ? ouv[j] : null;
    s.ouviu = o ? o.som : '';
    if (o && s.ok.indexOf(o.som) >= 0) { s.r = 'ok'; certos++; contam++; return; }
    // janela entre os vizinhos: o som esperado apareceu ali, mesmo sem ganhar?
    var a = 0, b = T - 1, i;
    for (i = k - 1; i >= 0; i--) if (c.par[i] >= 0) { a = ouv[c.par[i]].t + 1; break; }
    for (i = k + 1; i < alvo.sons.length; i++) if (c.par[i] >= 0) { b = ouv[c.par[i]].t - 1; break; }
    var max = 0; for (i = Math.max(0, Math.min(a, o ? o.t : a)); i <= Math.min(T - 1, Math.max(b, o ? o.t : b)); i++) max = Math.max(max, massa(i, s.ok));
    if (max >= limEsperado) { s.r = 'ok'; certos++; contam++; return; }
    if (!o) { if (s.opc) { s.r = 'ok'; return; } s.r = 'sumiu'; contam++; return; }
    contam++;
    if (o.p < limCerteza) { s.r = 'duvida'; certos += 0.6; return; }
    s.r = 'erro';
    erros.push({k: k, certeza: o.p, dica: dica(s.p, o.som, s)});
  });
  alvo.sons.forEach(function (s, k) {
    var ant = alvo.sons[k - 1], prox = alvo.sons[k + 1];
    if (s.r !== 'sumiu' || (ant && ant.r === 'sumiu' && ant.w === s.w)) return;
    if (!prox || prox.r !== 'sumiu' || prox.w !== s.w) { certos += 0.8; return; }
    var letras = '', i = k; while (alvo.sons[i] && alvo.sons[i].r === 'sumiu' && alvo.sons[i].w === s.w) letras += alvo.sons[i++].g;
    erros.push({k: k, certeza: 0.5, dica: 'Não ouvi o trecho "' + letras + '".'});
  });
  // vogal a mais antes de S ("escuela" é certo; "esport" por "sport" não existe em espanhol) e no fim de palavra
  c.extra.forEach(function (x) {
    var o = ouv[x.o], ant = alvo.sons[x.antes - 1], prox = alvo.sons[x.antes];
    if (o.p >= 0.8 && /^(i|ɪ)$/.test(o.som) && ant && (!prox || prox.w !== ant.w) && /^(p|b|β|t|d|ð|k|ɡ|ɣ|f|m)$/.test(ant.p))
      erros.push({k: x.antes - 1, certeza: o.p, dica: 'Sobrou um I depois do "' + ant.g + '". Termine a consoante sem vogal.'});
  });
  var palavras = alvo.palavras.map(function (p, w) { var ss = alvo.sons.filter(function (s) { return s.w === w; }); return {p: p, ok: !erros.some(function (e) { return alvo.sons[e.k].w === w; }), sons: ss}; });
  return {
    nota: contam ? Math.round(100 * certos / contam) : 0,
    reconhecidos: alvo.sons.length ? alvo.sons.filter(function (s) { return s.ouviu && s.ok.indexOf(s.ouviu) >= 0; }).length / alvo.sons.length : 0,
    palavras: palavras,
    erros: erros.sort(function (x, y) { return y.certeza - x.certeza; }).map(function (e) { return {w: alvo.sons[e.k].w, palavra: alvo.palavras[alvo.sons[e.k].w], g: alvo.sons[e.k].g, esperado: alvo.sons[e.k].p, ouviu: alvo.sons[e.k].ouviu, dica: e.dica, certeza: e.certeza}; }),
    ouvido: ouv.map(function (o) { return o.som; }).join(' ')
  };
};

/** Tira o silêncio das pontas e põe o áudio (16 kHz) na escala que o modelo espera. */
F.preparar = function (x) {
  var n = x.length, m = 0, v = 0, i, pico = 0;
  for (i = 0; i < n; i++) pico = Math.max(pico, Math.abs(x[i]));
  var lim = pico * 0.02, a = 0, b = n - 1;
  while (a < n && Math.abs(x[a]) < lim) a++;
  while (b > a && Math.abs(x[b]) < lim) b--;
  a = Math.max(0, a - 3200); b = Math.min(n, b + 3200);
  var y = new Float32Array(b - a);
  for (i = a; i < b; i++) m += x[i]; m /= (y.length || 1);
  for (i = a; i < b; i++) v += (x[i] - m) * (x[i] - m); v = Math.sqrt(v / (y.length || 1) + 1e-7);
  for (i = a; i < b; i++) y[i - a] = (x[i] - m) / v;
  return {x: y, pico: pico, segundos: y.length / 16000};
};

// ---------- meus sons difíceis: o que mais erro e palavras para treinar ----------
F.DIFICEIS = {
  o: {nome: 'O que vira U', dica: 'O "o" continua O, até no fim: "perro", não "pérru".', ex: [['gato', 'gato'], ['libro', 'livro'], ['todo', 'tudo'], ['cinco', 'cinco'], ['vaso', 'copo']]},
  e: {nome: 'E que vira I', dica: 'O "e" continua E, até no fim: "leche", não "létchi".', ex: [['leche', 'leite'], ['noche', 'noite'], ['grande', 'grande'], ['siete', 'sete'], ['verde', 'verde']]},
  rr: {nome: 'R forte (rr)', dica: 'Vibre a ponta da língua atrás dos dentes de cima. Não sai da garganta.', ex: [['perro', 'cachorro'], ['carro', 'carro'], ['rosa', 'rosa'], ['río', 'rio'], ['correr', 'correr']]},
  r: {nome: 'R fraco', dica: 'Um toque só da língua, como em "caro".', ex: [['pero', 'mas'], ['caro', 'caro'], ['para', 'para'], ['cara', 'rosto'], ['puerta', 'porta']]},
  d: {nome: 'D sem chiado', dica: 'Antes de "i" e "e", o D não vira DJ.', ex: [['día', 'dia'], ['pedir', 'pedir'], ['tarde', 'tarde'], ['donde', 'onde'], ['medio', 'meio']]},
  t: {nome: 'T sem chiado', dica: 'O "ti" é seco, sem TCH.', ex: [['tío', 'tio'], ['tienda', 'loja'], ['latino', 'latino'], ['noticia', 'notícia'], ['partido', 'partido']]},
  s: {nome: 'S que vira Z', dica: 'Entre vogais o S continua S: "casa" é "cássa".', ex: [['casa', 'casa'], ['mesa', 'mesa'], ['cabeza', 'cabeça'], ['rosa', 'rosa'], ['música', 'música']]},
  l: {nome: 'L no fim', dica: 'Termine com a ponta da língua no céu da boca: não vira U.', ex: [['sol', 'sol'], ['papel', 'papel'], ['azul', 'azul'], ['alto', 'alto'], ['abril', 'abril']]},
  j: {nome: 'J e G (rr soprado)', dica: '"j", e "g" antes de e/i, soam como o nosso RR soprado.', ex: [['jamón', 'presunto'], ['gente', 'gente'], ['ojo', 'olho'], ['julio', 'julho'], ['mujer', 'mulher']]},
  ll: {nome: 'LL e Y', dica: '"ll" e "y" soam como um I forte, não como LH.', ex: [['calle', 'rua'], ['llave', 'chave'], ['yo', 'eu'], ['pollo', 'frango'], ['ayer', 'ontem']]},
  'ñ': {nome: 'Ñ', dica: 'Como o nosso NH, com a língua no céu da boca.', ex: [['niño', 'menino'], ['año', 'ano'], ['mañana', 'amanhã'], ['España', 'Espanha'], ['sueño', 'sono']]}
};
/** De qual som difícil é este erro? '' quando não é nenhum da lista. */
F.tipo = function (e) {
  var x = e.esperado, o = e.ouviu;
  if (x === 'o' && /^(u|ʊ|ʉ)$/.test(o)) return 'o';
  if (x === 'e' && /^(i|ɪ|ɨ)$/.test(o)) return 'e';
  if (x === 'r') return 'rr';
  if (x === 'ɾ') return 'r';
  if ((x === 'd' || x === 'ð') && o === 'dʒ') return 'd';
  if (x === 't' && o === 'tʃ') return 't';
  if (x === 's' && o === 'z') return 's';
  if (x === 'l' && /^(w|u|ʊ)$/.test(o)) return 'l';
  if (x === 'x') return 'j';
  if (x === 'ʝ') return 'll';
  if (x === 'ɲ') return 'ñ';
  return '';
};
/** A frase tem o som? (o lugar onde o brasileiro costuma errar) */
F.tem = function (texto, chave) {
  var d = F.sons(texto), l = d.sons;
  return l.some(function (s, i) {
    var a = l[i - 1], n = l[i + 1], fim = !n || n.w !== s.w;
    if (chave === 'o' || chave === 'e') return s.p === chave && fim;
    if (chave === 'rr') return s.p === 'r';
    if (chave === 'r') return s.p === 'ɾ';
    if (chave === 'd') return (s.p === 'd' || s.p === 'ð') && n && /^(i|e|j)$/.test(n.p);
    if (chave === 't') return s.p === 't' && n && /^(i|j)$/.test(n.p);
    if (chave === 's') return s.p === 's' && a && n && a.w === s.w && !fim && /^[aeiou]$/.test(a.p) && /^[aeiou]$/.test(n.p);
    if (chave === 'l') return s.p === 'l' && (fim || !/^[aeioujw]$/.test(n.p));
    return s.p === {j: 'x', ll: 'ʝ', 'ñ': 'ɲ'}[chave];
  });
};
/** Guarda o resultado de uma análise: quantas vezes errei cada som e quantas seguidas acertei. */
F.anotar = function (b, frase, r, agora) {
  if (!r || r.reconhecidos < 0.35) return [];
  var errou = {}; r.erros.forEach(function (e) { var k = F.tipo(e); if (k) errou[k] = 1; });
  b.sons = b.sons || {};
  Object.keys(F.DIFICEIS).forEach(function (k) {
    var x = b.sons[k];
    if (errou[k]) { x = b.sons[k] = x || {n: 0, seg: 0, t: 0}; x.n++; x.seg = 0; x.t = agora || Date.now(); }
    else if (x && F.tem(frase, k)) { x.seg++; x.t = agora || Date.now(); }
  });
  return Object.keys(errou);
};
F.melhorou = function (x) { return !!x && x.seg >= 3; };
/** Os que mais erro primeiro; os que já melhoraram por último. */
F.meus = function (b) {
  var s = b.sons || {};
  return Object.keys(s).filter(function (k) { return F.DIFICEIS[k] && s[k].n; }).sort(function (x, y) { return F.melhorou(s[x]) - F.melhorou(s[y]) || s[y].n - s[x].n; });
};
/** Até n itens para treinar: primeiro do meu banco, depois exemplos prontos (que não entram no banco). */
F.treino = function (b, chave, n) {
  var l = [], visto = {};
  function poe(es, pt, meu) { var k = String(es || '').toLowerCase().replace(/^(el|la|los|las|un|una) /, '').replace(/[¿?¡!.,]/g, '').trim(); if (l.length < n && k && !visto[k] && F.tem(es, chave)) { visto[k] = 1; l.push({es: es, pt: pt || '', meu: meu}); } }
  var ps = Object.keys(b.palavras).map(function (i) { return b.palavras[i]; }).filter(function (p) { return !p.lg; }).sort(function (x, y) { return (y.em1 || 0) - (x.em1 || 0); });
  var max = n; n = Math.max(1, max - 2);   // sobra lugar para alguma frase ou exemplo
  ps.forEach(function (p) { if (!p.fz) poe(p.es, p.pt, true); });
  n = max;
  ps.forEach(function (p) { if (p.fz) poe(p.es, p.pt, true); (p.fr || []).forEach(function (f) { if (String(f.e).length <= 70) poe(f.e, f.pt, true); }); });
  F.DIFICEIS[chave].ex.forEach(function (x) { poe(x[0], x[1], false); });
  return l;
};
// Palavra solta o modelo entende mal (até de nativo): ela vai dentro de uma frase curta e só ela é cobrada.
F.molde = function (texto) {
  var t = String(texto || '').replace(/[¿?¡!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(), n = F.sons(t).palavras.length;
  return n && n <= 2 ? {dizer: 'Digo ' + t + ' otra vez.', n: n} : null;
};
F.recortar = function (r, n) {
  var erros = r.erros.filter(function (e) { return e.w >= 1 && e.w <= n; }), palavras = r.palavras.slice(1, 1 + n);
  return {nota: r.nota, reconhecidos: r.reconhecidos, palavras: palavras, erros: erros, ouvido: r.ouvido};
};
raiz.EspFonemas = F; if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof self !== 'undefined' ? self : this);
