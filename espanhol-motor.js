/* espanhol-motor.js — a parte que "pensa" dos Cartões de espanhol (espanhol-cartoes.html).
   Não mexe na tela: por isso dá para testar sozinha (testes/espanhol.js).
   • Banco de palavras: lê o JSON do ChatGPT (mesmo com texto em volta, aspas tortas ou cortado no meio),
     não repete palavra, completa o que faltava e soma nos grupos.
   • Revisão espaçada: FSRS-6, o mesmo algoritmo do Anki, só com "errei" e "acertei".
   • Pronúncia escrita para brasileiro ler, no espanhol da América Latina.
   • Pedido pronto para o ChatGPT, com as palavras que mais erro. */
(function (raiz) {
'use strict';
var M = {META: 1000};

// ---------- texto ----------
M.semAcento = function (s) {   // tira acento e trema, mas guarda o ñ: "año" (ano) não é "ano"
  return String(s || '').replace(/ñ/g, '\u0001').replace(/Ñ/g, '\u0002').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ').replace(/\u0002/g, 'Ñ');
};
M.limpo = function (s) { return String(s || '').normalize('NFC').toLowerCase().replace(/[¡!¿?."“”«»…]/g, ' ').replace(/\s+/g, ' ').trim(); };
var ARTIGO = /^(el\/la|la\/el|los\/las|el|la|los|las|un|una|unos|unas)\s+(?=\S)/;
M.semArtigo = function (s) { return M.limpo(s).replace(ARTIGO, ''); };
M.artigo = function (s) { var m = ARTIGO.exec(M.limpo(s)); return m ? m[1] : ''; };
M.genero = function (s) { var a = M.artigo(s); return /^(el|los|un|unos)$/.test(a) ? 'm' : /^(la|las|una|unas)$/.test(a) ? 'f' : ''; };
M.solta = function (s) { return M.semAcento(M.semArtigo(s)); };
M.sentidos = function (pt) {
  return M.limpo(String(pt || '').replace(/\(([^)]*)\)/g, ' ')).split(/\s*[;,\/|]\s*|\s+ou\s+/).map(function (x) {
    return M.semAcento(x.replace(/^(o|a|os|as|um|uma|uns|umas)\s+(?=\S)/, '')).trim(); }).filter(Boolean);
};
function mesmoSentido(a, b) { var A = M.sentidos(a), B = M.sentidos(b); return A.some(function (x) { return B.indexOf(x) >= 0; }); }

/** É a mesma palavra? "la cuenta" = "cuenta"; mas "el papa" ≠ "la papa" e "papá" ≠ "papa" (a não ser que a tradução seja igual). */
M.mesma = function (a, b) {
  if (M.solta(a.es) !== M.solta(b.es)) return false;
  var ga = M.genero(a.es), gb = M.genero(b.es);
  if (M.semArtigo(a.es) === M.semArtigo(b.es)) return !(ga && gb && ga !== gb) || mesmoSentido(a.pt, b.pt);
  return mesmoSentido(a.pt, b.pt);
};

// ---------- ler o que veio do ChatGPT ----------
var CAMPOS = {
  es: ['es', 'espanol', 'espanhol', 'palabra', 'palavra', 'word', 'front', 'frente'],
  pt: ['pt', 'portugues', 'traducao', 'traduccion', 'translation', 'back', 'verso', 'significado'],
  pr: ['pronuncia', 'pronunciacion', 'pronunciation', 'pron', 'som', 'pr'],
  em: ['emoji', 'figura', 'icone', 'em'],
  img: ['imagem', 'imagen', 'image', 'foto', 'img'],
  cat: ['categoria', 'grupo', 'tema', 'category', 'cat'],
  dica: ['dica', 'associacao', 'mnemonico', 'truque', 'asociacion'],
  fam: ['familia', 'relacionadas', 'parecidas', 'fam'],
  fr: ['frases', 'exemplos', 'ejemplos', 'examples', 'fr'],
  errei: ['errei', 'erro', 'error', 'erros']
};
function pega(o, campo) {
  var nomes = CAMPOS[campo], k, i, n;
  for (k in o) { n = M.semAcento(k).toLowerCase().replace(/ñ/g, 'n').replace(/[^a-z]/g, ''); for (i = 0; i < nomes.length; i++) if (n === nomes[i]) return o[k]; }
  return undefined;
}
function txt(v, max) { return (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/\s+/g, ' ').trim().slice(0, max || 200) : ''; }
function frase(f) {
  if (typeof f === 'string') { var p = f.split(/\s+(?:=|—|–|\|)\s+/); return {e: txt(p[0], 240), p: txt(p[1], 240)}; }
  if (Array.isArray(f)) return {e: txt(f[0], 240), p: txt(f[1], 240)};
  if (!f || typeof f !== 'object') return {e: '', p: ''};
  return {e: txt(f.e, 240) || txt(pega(f, 'es'), 240), p: txt(f.p, 240) || txt(pega(f, 'pt'), 240)};
}
/** Arruma um item qualquer no formato do banco; null se faltar a palavra ou a tradução. */
M.item = function (o) {
  if (!o || typeof o !== 'object') return null;
  if (Array.isArray(o)) o = {es: o[0], pt: o[1], pronuncia: o[2], emoji: o[3], categoria: o[4]};
  var es = txt(pega(o, 'es'), 90).replace(/[.;,]+$/, ''), pt = txt(pega(o, 'pt'), 140).replace(/[.;,]+$/, '');
  if (!es || !pt) return null;
  var fam = pega(o, 'fam'), fr = pega(o, 'fr'), img = txt(pega(o, 'img'), 500), err = pega(o, 'errei');
  if (typeof fam === 'string') fam = fam.split(/[,;]/);
  if (typeof fr === 'string') fr = [fr];
  return {
    es: es, pt: pt,
    pr: txt(pega(o, 'pr'), 120).replace(/^[\[\/(]\s*|\s*[\]\/)]$/g, ''),
    em: txt(pega(o, 'em'), 16), img: /^https:\/\/\S+$/i.test(img) ? img : '',
    cat: txt(pega(o, 'cat'), 40).toLowerCase(), dica: txt(pega(o, 'dica'), 240),
    fam: (Array.isArray(fam) ? fam : []).map(function (x) { return txt(typeof x === 'object' && x ? pega(x, 'es') : x, 60); }).filter(Boolean).slice(0, 6),
    fr: (Array.isArray(fr) ? fr : []).map(frase).filter(function (f) { return f.e; }).slice(0, 4),
    errei: err === true || /^(true|sim|si|1)$/i.test(txt(err)) || (typeof err === 'string' && err.trim().length > 4)
  };
};
function soltos(t) {   // JSON cortado no meio: aproveita cada {…} inteiro que tenha palavra
  var out = [], pilha = [], dentro = false, i, c;
  for (i = 0; i < t.length; i++) { c = t[i];
    if (dentro) { if (c === '\\') i++; else if (c === '"') dentro = false; continue; }
    if (c === '"') dentro = true; else if (c === '{') pilha.push(i);
    else if (c === '}' && pilha.length) { var a = pilha.pop(); try { var o = JSON.parse(t.slice(a, i + 1).replace(/,\s*([}\]])/g, '$1')); if (o && pega(o, 'es') && pega(o, 'pt') && (pega(o, 'fr') !== undefined || pega(o, 'cat') !== undefined || pega(o, 'pr') !== undefined)) out.push(o); } catch (e) { /* pedaço quebrado */ } } }
  return out;
}
function listaDe(d) {
  if (Array.isArray(d)) return d;
  if (!d || typeof d !== 'object') return [];
  if (pega(d, 'es') && pega(d, 'pt')) return [d];
  var p = d.palavras || d.palabras || d.cartoes || d.cartas || d.cards || d.words;
  if (Array.isArray(p)) return p;
  if (p && typeof p === 'object') return Object.keys(p).map(function (k) { return p[k]; });
  for (var k in d) if (Array.isArray(d[k])) return d[k];
  return [];
}
/** Lê o que foi colado. Devolve {lista, cortado} ou {erro}. */
M.ler = function (bruto) {
  var t = String(bruto || '').replace(/^\uFEFF/, '').trim(); if (!t) return {erro: 'Não havia nada para colar.'};
  var a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')), corte = a >= 0 && b > a ? t.slice(a, b + 1) : '';
  var tentativas = corte ? [corte, corte.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/,\s*([}\]])/g, '$1')] : [];
  for (var i = 0; i < tentativas.length; i++) { try { var l = listaDe(JSON.parse(tentativas[i])); if (l.length) return {lista: l, cortado: false}; } catch (e) { /* tenta o próximo jeito */ } }
  if (a >= 0) { var s = soltos(t.slice(a).replace(/[“”„]/g, '"')); if (s.length) return {lista: s, cortado: true}; }
  // sem JSON: aceita linhas "palabra | [pronúncia] | tradução | frase" ou "palabra = tradução"
  var linhas = t.split(/\n+/).map(function (x) { return x.replace(/^[\s•*\-–\d.)]+(?=\S)/, '').trim(); }), out = [];
  linhas.forEach(function (x) {
    var p = x.split(/\s*\|\s*/).filter(Boolean);
    if (p.length >= 3) out.push({es: p[0], pronuncia: p[1], pt: p[2], frases: p[3] ? [p[3]] : []});
    else { p = x.split(/\s+(?:=|—|–|-|:)\s+|\t+/); if (p.length === 2 && p[0].length < 60 && p[1].length < 80) out.push({es: p[0], pt: p[1]}); }
  });
  if (out.length) return {lista: out, cortado: false};
  return {erro: a >= 0 ? 'O texto dos cartões veio quebrado. Peça ao ChatGPT: "gerar cartões de novo, só o bloco de código".' : 'Não achei cartões nesse texto. Copie o bloco de código que o ChatGPT gerou.'};
};

// ---------- banco ----------
M.novo = function () { return {v: 1, palavras: {}, cartas: {}, dias: {}, aj: {porDia: 10, lado: 'mix', voz: 'es-MX', foto: 1}, copia: 0}; };
function raizGrupo(g) { return M.semAcento(M.limpo(g)).replace(/[^a-zñ0-9 ]/g, '').replace(/\s+/g, ' ').trim().split(' ').map(function (p) { return p.length > 3 ? p.replace(/(oes|aes)$/, 'ao').replace(/s$/, '') : p; }).join(' '); }
/** "Comidas" e "comida" caem no mesmo grupo. */
M.grupo = function (nome, existentes) {
  var n = M.limpo(nome) || 'sem grupo', r = raizGrupo(n);
  for (var i = 0; i < existentes.length; i++) if (raizGrupo(existentes[i]) === r) return existentes[i];
  return n;
};
M.grupos = function (b) {
  var g = {};
  Object.keys(b.palavras).forEach(function (id) { var p = b.palavras[id], n = p.cat || 'sem grupo', c = b.cartas[id]; g[n] = g[n] || {nome: n, total: 0, sei: 0, indo: 0, em: ''};
    g[n].total++; if (c && c.st === 2) g[n].sei++; else if (c) g[n].indo++; if (!g[n].em && p.em) g[n].em = p.em; });
  return Object.keys(g).map(function (k) { return g[k]; }).sort(function (x, y) { return y.total - x.total || x.nome.localeCompare(y.nome, 'pt'); });
};
function dia(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
M.dia = dia;
function soma(velhas, novas, igual, max) { var out = velhas.slice(); novas.forEach(function (n) { if (!out.some(function (o) { return igual(o) === igual(n); })) out.push(n); }); return out.length > max ? out.slice(0, 2).concat(out.slice(2 - max)) : out; }

/** Soma uma lista no banco: palavra nova entra, repetida não duplica (só completa o que faltava). */
M.somar = function (b, lista, agora) {
  agora = agora || Date.now();
  var r = {novas: [], repetidas: [], completadas: 0, ignoradas: 0, reforco: 0, grupos: {}}, porSolta = {}, nomes = M.grupos(b).map(function (g) { return g.nome; });
  Object.keys(b.palavras).forEach(function (id) { var k = M.solta(b.palavras[id].es); (porSolta[k] = porSolta[k] || []).push(id); });
  lista.forEach(function (o) {
    var q = M.item(o); if (!q) { r.ignoradas++; return; }
    var k = M.solta(q.es), id = (porSolta[k] || []).filter(function (i) { return M.mesma(b.palavras[i], q); })[0], p, antes;
    if (q.cat) { q.cat = M.grupo(q.cat, nomes); if (nomes.indexOf(q.cat) < 0) nomes.push(q.cat); }
    if (id) {
      p = b.palavras[id]; antes = JSON.stringify([p.pr, p.em, p.img, p.cat, p.dica, p.fam, p.fr, p.pt]);
      if (!M.artigo(p.es) && M.artigo(q.es) && M.semArtigo(p.es) === M.semArtigo(q.es)) p.es = q.es;   // "manzana" vira "la manzana"
      ['pr', 'em', 'img', 'dica'].forEach(function (c) { if (!p[c] && q[c]) p[c] = q[c]; });
      if ((!p.cat || p.cat === 'sem grupo') && q.cat) p.cat = q.cat;
      if (!mesmoSentido(p.pt, q.pt) && M.sentidos(p.pt).length < 3) p.pt = p.pt + '; ' + q.pt;
      p.fam = soma(p.fam || [], q.fam, M.solta, 6); p.fr = soma(p.fr || [], q.fr, function (f) { return M.solta(f.e); }, 4);
      p.vezes = (p.vezes || 1) + 1; r.repetidas.push(id);
      if (JSON.stringify([p.pr, p.em, p.img, p.cat, p.dica, p.fam, p.fr, p.pt]) !== antes) r.completadas++;
    } else {
      id = M.semArtigo(q.es); while (b.palavras[id]) id += '~';
      p = b.palavras[id] = {es: q.es, pt: q.pt, pr: q.pr, em: q.em, img: q.img, cat: q.cat || 'sem grupo', dica: q.dica, fam: q.fam, fr: q.fr, em1: agora, vezes: 1};
      (porSolta[k] = porSolta[k] || []).push(id); r.novas.push(id); r.grupos[p.cat] = (r.grupos[p.cat] || 0) + 1;
    }
    if (q.errei) { p.falou = (p.falou || 0) + 1; r.reforco++; if (b.cartas[id]) b.cartas[id].due = Math.min(b.cartas[id].due, agora); }   // errei na conversa: volta já
  });
  return r;
};
/** Junta a cópia de outro aparelho sem perder nada: vale a carta estudada por último. */
M.juntar = function (b, c) {
  if (!c || typeof c !== 'object' || !c.palavras) return null;
  var ids = {}, novas = 0;
  Object.keys(c.palavras).forEach(function (idc) {
    var p = c.palavras[idc], r = M.somar(b, [p], p && p.em1), id = r.novas[0] || r.repetidas[0]; if (!id) return; ids[idc] = id; novas += r.novas.length;
    if (r.repetidas.length) b.palavras[id].vezes = Math.max(b.palavras[id].vezes - 1, (p && p.vezes) || 1);
    if (p && p.minha && !b.palavras[id].minha) b.palavras[id].minha = p.minha; if (p && p.falou) b.palavras[id].falou = Math.max(b.palavras[id].falou || 0, p.falou);
    if (p && p.foto !== undefined && b.palavras[id].foto === undefined) b.palavras[id].foto = p.foto;
  });
  Object.keys(c.cartas || {}).forEach(function (idc) { var id = ids[idc], x = c.cartas[idc]; if (!id || !x || typeof x.due !== 'number') return; if (!b.cartas[id] || (x.last || 0) > (b.cartas[id].last || 0)) b.cartas[id] = x; });
  Object.keys(c.dias || {}).forEach(function (d) { var x = c.dias[d], y = b.dias[d] || [0, 0, 0]; if (Array.isArray(x)) b.dias[d] = [0, 1, 2].map(function (i) { return Math.max(+x[i] || 0, y[i] || 0); }); });
  return {novas: novas};
};
/** Palavras que mais erro: nos cartões, nos treinos e nas conversas com o ChatGPT. */
M.nota = function (b, id) { var p = b.palavras[id], c = b.cartas[id] || {}; return (c.lap || 0) * 2 + (c.er || 0) + (p.falou || 0) * 2 + (p.tr || 0) - Math.min(2, (c.seg || 0) * 0.5); };
M.maisErradas = function (b, n) {
  return Object.keys(b.palavras).map(function (id) { return [id, M.nota(b, id)]; }).filter(function (x) { return x[1] > 0; })
    .sort(function (x, y) { return y[1] - x[1]; }).slice(0, n || 15).map(function (x) { return x[0]; });
};

// ---------- revisão espaçada: FSRS-6 (a mesma conta do Anki), com "errei" = 1 e "acertei" = 3 ----------
var W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
var MIN = 60000, DIA = 864e5;
function r8(x) { return Math.round(x * 1e8) / 1e8; }
function entre(x, a, b) { return Math.min(Math.max(x, a), b); }
var DEC = -W[20], FAT = r8(Math.exp(Math.log(0.9) / DEC) - 1);
function difIni(g) { return r8(W[4] - Math.exp((g - 1) * W[5]) + 1); }
function estado(c, t, g) {
  if (!c || !c.s) return {d: entre(difIni(g), 1, 10), s: Math.max(W[g - 1], 0.1)};
  var d = c.d, s = c.s, r = r8(Math.pow(1 + FAT * t / s, DEC)), ns;
  if (t === 0) { var k = Math.pow(s, -W[19]) * Math.exp(W[17] * (g - 3 + W[18])); ns = r8(entre(s * (g >= 2 ? Math.max(k, 1) : k), 0.001, 36500)); }
  else if (g === 1) { var f = r8(entre(W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]), 0.001, 36500)); ns = entre(r8(s / Math.exp(W[17] * W[18])), 0.001, f); }
  else ns = r8(entre(s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1)), 0.001, 36500));
  var nd = d + r8(-W[6] * (g - 3) * (10 - d) / 9);
  return {d: entre(r8(W[7] * difIni(4) + (1 - W[7]) * nd), 1, 10), s: ns};
}
function meioDia(ms) { var x = new Date(ms); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); }
/** st: 0 nova, 1 aprendendo, 2 aprendida (revisão), 3 reaprendendo. semente: espalha um pouco as datas para não juntar tudo no mesmo dia. */
M.responder = function (c, acertou, agora, semente) {
  var g = acertou ? 3 : 1, t = c && c.last ? Math.max(0, Math.round((meioDia(agora) - meioDia(c.last)) / DIA)) : 0, e = estado(c, t, g), st = c ? c.st : 0;
  var n = {d: e.d, s: e.s, last: agora, reps: (c ? c.reps : 0) + 1, lap: c ? c.lap : 0, er: (c && c.er || 0) + (acertou ? 0 : 1), seg: acertou ? (c && c.seg || 0) + 1 : 0, passo: 0, iv: 0};
  if (!acertou) { n.st = st === 2 || st === 3 ? 3 : 1; if (st === 2) n.lap++; n.due = agora + (n.st === 3 ? 10 : 1) * MIN; }
  else if (st < 2 && !(c && c.passo >= 1)) { n.st = 1; n.passo = 1; n.due = agora + 10 * MIN; }   // nova: precisa acertar duas vezes no mesmo dia
  else { n.st = 2; n.iv = Math.min(36500, Math.max(1, Math.round(e.s))); if (semente && n.iv > 2) { var h = 0, i, z = semente + n.reps; for (i = 0; i < z.length; i++) h = (h * 31 + z.charCodeAt(i)) % 997; n.iv = Math.max(2, n.iv + Math.round((h / 996 - 0.5) * 2 * Math.min(4, Math.max(1, n.iv * 0.07)))); } n.due = agora + n.iv * DIA; }
  return n;
};
M.quando = function (c, agora) { if (c.st !== 2) { var m = Math.round((c.due - agora) / MIN); return m <= 1 ? 'volta já' : 'volta em ' + m + ' min'; } return c.iv === 1 ? 'volta amanhã' : c.iv < 30 ? 'volta em ' + c.iv + ' dias' : c.iv < 60 ? 'volta em 1 mês' : c.iv < 365 ? 'volta em ' + Math.round(c.iv / 30) + ' meses' : 'volta em mais de 1 ano'; };
/** Fila de hoje: primeiro as que estão no meio do caminho, depois revisão com novas intercaladas; as erradas na conversa vêm antes. */
M.fila = function (b, agora) {
  var fim = new Date(agora); fim.setHours(23, 59, 59, 999); fim = fim.getTime();
  var ja = [], rev = [], nov = [], dep = [], h = b.dias[dia(agora)] || [0, 0, 0];
  Object.keys(b.palavras).forEach(function (id) { var c = b.cartas[id]; if (!c) nov.push(id); else if (c.st === 2) { if (c.due <= fim) rev.push(id); } else if (c.due <= agora) ja.push(id); else if (c.due <= fim) dep.push(id); });
  var pd = function (x, y) { return b.cartas[x].due - b.cartas[y].due; }; ja.sort(pd); rev.sort(pd); dep.sort(pd);
  nov.sort(function (x, y) { var X = b.palavras[x], Y = b.palavras[y]; return (Y.falou || 0) - (X.falou || 0) || (X.em1 || 0) - (Y.em1 || 0); });
  var vagas = Math.max(0, (b.aj.porDia || 10) - (h[0] || 0)), nh = nov.slice(0, vagas), mis = [], i = 0, j = 0;
  while (i < rev.length || j < nh.length) { if (j < nh.length && (i >= rev.length || (i + j) % 3 === 2)) mis.push(nh[j++]); else mis.push(rev[i++]); }
  return {agora: ja, fila: mis, depois: dep, rever: rev.length + ja.length + dep.length, novas: nh.length, guardadas: nov.length - nh.length, proxima: ja[0] || mis[0] || dep[0] || ''};
};
M.resumo = function (b, agora) {
  var ids = Object.keys(b.palavras), sei = ids.filter(function (id) { return b.cartas[id] && b.cartas[id].st === 2; }).length, h = b.dias[dia(agora)] || [0, 0, 0], seg = 0, d = agora;
  if (!b.dias[dia(d)]) d -= DIA; while (b.dias[dia(d)]) { seg++; d -= DIA; }
  return {total: ids.length, sei: sei, indo: ids.filter(function (id) { return b.cartas[id] && b.cartas[id].st !== 2; }).length, hoje: h, seguidos: seg};
};

// ---------- pronúncia escrita para brasileiro, espanhol da América Latina ----------
var MUDOS = ' el la los las un una unos unas de del a al en y e o u por con sin me te se lo le les nos su sus mi mis tu tus que si '.split(' ');
var FORTE = 'aáeéoóíú', TONICA = {a: 'Á', e: 'Ê', i: 'Í', o: 'Ô', u: 'Ú', 'á': 'Á', 'é': 'Ê', 'í': 'Í', 'ó': 'Ô', 'ú': 'Ú', y: 'I', 'ü': 'Ú'};
function pedacos(p) {   // letras → sons: ch, ll, rr, qu, gu(e,i) contam como um só
  var u = [], i = 0, v = 'aáeéiíoóuúü';
  while (i < p.length) { var c = p[i], d = p.substr(i, 2);
    if (d === 'ch' || d === 'll' || d === 'rr') { u.push({c: d}); i += 2; }
    else if (d === 'qu' && 'eéií'.indexOf(p[i + 2] || '-') >= 0) { u.push({c: 'qu'}); i += 2; }
    else if (d === 'gu' && 'eéií'.indexOf(p[i + 2] || '-') >= 0) { u.push({c: 'gu'}); i += 2; }
    else if (v.indexOf(c) >= 0 || (c === 'y' && (i === p.length - 1 || v.indexOf(p[i + 1]) < 0))) { u.push({v: c}); i++; }
    else { u.push({c: c}); i++; } }
  return u;
}
M.silabas = function (palavra) {
  var u = pedacos(palavra), nuc = [], i, k;
  for (i = 0; i < u.length; i++) if (u[i].v) { var ult = nuc[nuc.length - 1], ant = ult && ult.fim === i - 1 ? u[i - 1].v : '';
    var junto = ant && !(FORTE.indexOf(ant) >= 0 && FORTE.indexOf(u[i].v) >= 0) && ult.fim - ult.ini < 2; if (junto) ult.fim = i; else nuc.push({ini: i, fim: i}); }
  if (!nuc.length) return {s: [u], t: 0};
  var cortes = [0], par = /^(p|b|t|d|c|g|f|k)$/;
  for (k = 1; k < nuc.length; k++) { var a = nuc[k - 1].fim + 1, z = nuc[k].ini, q = z - a, junta = q >= 2 && par.test(u[z - 2].c) && (u[z - 1].c === 'r' || (u[z - 1].c === 'l' && !/^[td]$/.test(u[z - 2].c)));
    cortes.push(q <= 0 ? z : q === 1 ? z - 1 : junta ? z - 2 : z - 1); }
  var s = cortes.map(function (x, n) { return u.slice(x, n + 1 < cortes.length ? cortes[n + 1] : u.length); }), t = -1;
  s.forEach(function (x, n) { if (x.some(function (y) { return y.v && 'áéíóú'.indexOf(y.v) >= 0; })) t = n; });
  if (t < 0) t = s.length === 1 ? 0 : /[aeiouáéíóúü]$|[aeiou][ns]$/.test(palavra) ? s.length - 2 : s.length - 1;
  return {s: s, t: t};
};
var EXC = {'méxico': 'MÊ-rri-co', 'mexicano': 'me-rri-CÁ-no', 'mexicana': 'me-rri-CÁ-na', 'texas': 'TÊ-rras', 'oaxaca': 'ua-RRÁ-ca', y: 'i'};
function falaPalavra(p) {
  if (EXC[p]) return EXC[p]; if (!/^[a-záéíóúüñ]+$/.test(p)) return p;
  p = p.replace(/sc(?=[eéií])/g, 'c').replace(/xc(?=[eéií])/g, 'cc').replace(/([aeiouáéíóú])x(?=[aeiouáéíóú])/g, '$1cs');   // piscina, excelente, examen
  var x = M.silabas(p), muda = MUDOS.indexOf(p) >= 0;
  return x.s.map(function (sil, n) {
    var tonica = n === x.t && !muda, out = '', nucleo = sil.filter(function (y) { return y.v; }), forte = null;
    if (tonica) forte = nucleo.filter(function (y) { return 'áéíóú'.indexOf(y.v) >= 0; })[0] || nucleo.filter(function (y) { return 'aeo'.indexOf(y.v) >= 0; })[0] || nucleo[nucleo.length - 1];
    sil.forEach(function (y, i) {
      if (y.v) { out += y === forte ? TONICA[y.v] : y.v === 'y' ? 'i' : M.semAcento(y.v); return; }
      var pr = sil[i + 1] || (x.s[n + 1] || [])[0] || {}, pv = pr.v || '', ei = 'eéií'.indexOf(pv || '-') >= 0, ini = n === 0 && i === 0, an = x.s[n - 1], posVogal = i === 0 && an && an[an.length - 1].v, c = y.c;
      out += c === 'ch' ? 'tch' : c === 'll' || c === 'y' ? 'i' : c === 'ñ' ? 'nh' : c === 'j' || (c === 'g' && ei) ? 'rr' : c === 'qu' ? 'k' : c === 'h' ? ''
        : c === 'rr' ? 'rrr' : c === 'r' ? (ini || (i === 0 && an && /^(n|l|s)$/.test(an[an.length - 1].c || '')) ? 'rrr' : 'r')
        : c === 's' || c === 'z' || (c === 'c' && ei) ? (posVogal && pv ? 'ss' : c === 'c' && an && i === 0 && an[an.length - 1].c === 's' ? '' : 's')
        : c === 'c' ? (pv || /^[lr]$/.test(pr.c || '') ? 'c' : 'k') : c === 'v' ? 'b' : c === 'w' ? 'u' : c === 'x' ? (ini ? 's' : posVogal || i > 0 && pv ? 'ks' : 's') : c;
    });
    return tonica ? out.toUpperCase() : out;
  }).filter(Boolean).join('-');
}
M.pronunciar = function (es) { return M.limpo(es).replace(/[,;:()\/]/g, ' ').split(/\s+/).filter(Boolean).map(falaPalavra).join(' '); };

// ---------- frase com lacuna e conferência da fala ----------
/** Acha a palavra dentro de uma frase do cartão (aceita plural); null se nenhuma frase servir. */
M.lacunas = function (p) {
  var alvo = M.solta(p.es), out = []; if (!alvo || alvo.length < 2) return out;
  (p.fr || []).forEach(function (f) {
    if (!f.e) return; var s = M.semAcento(f.e.normalize('NFC').toLowerCase()), re = new RegExp('(^|[^a-zñ0-9])(' + alvo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(e?s)?(?=$|[^a-zñ0-9])'), m = re.exec(s); if (!m) return;
    var a = m.index + m[1].length, z = a + m[2].length + (m[3] || '').length, e = f.e.normalize('NFC'); out.push({antes: e.slice(0, a), palavra: e.slice(a, z), depois: e.slice(z), pt: f.p, frase: e});
  });
  return out;
};
function distancia(a, b) { var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; } return d[a.length][b.length]; }
/** Compara o que o navegador ouviu com a palavra certa: 'certo', 'quase' ou 'errado'. */
M.conferirFala = function (ouvidos, es) {
  var alvo = M.solta(es), melhor = {r: 'errado', ouvi: String(ouvidos[0] || '')}, nota = 0;
  ouvidos.forEach(function (o) { var x = M.solta(o), n = 1 - distancia(x, alvo) / Math.max(x.length, alvo.length, 1); if ((' ' + x + ' ').indexOf(' ' + alvo + ' ') >= 0) n = 1; if (n > nota) { nota = n; melhor.ouvi = String(o); } });
  melhor.r = nota >= 0.999 ? 'certo' : nota >= 0.6 ? 'quase' : 'errado'; return melhor;
};

// ---------- pedido para o ChatGPT ----------
M.LATINO = {'el coche': ['el carro', 'o carro'], 'el móvil': ['el celular', 'o celular'], 'el camarero': ['el mesero', 'o garçom'], 'el billete': ['el boleto', 'a passagem; o bilhete'],
  'conducir': ['manejar', 'dirigir (carro)'], 'el piso': ['el departamento', 'o apartamento'], 'las gafas': ['los lentes', 'os óculos'], 'vosotros': null, 'coger': null, 'vale': null};
function formato(b) {
  var g = M.grupos(b).map(function (x) { return x.nome; }).filter(function (x) { return x !== 'sem grupo'; }).slice(0, 30);
  return ['{"palavras":[{"es":"la manzana","pt":"a maçã","pronuncia":"la man-SSÁ-na","emoji":"🍎","imagem":"","categoria":"comida","dica":"Imagine uma MANSÃO cheia de maçãs.","familia":["el manzano","la fruta"],"errei":true,"frases":[{"es":"Quiero una manzana roja.","pt":"Quero uma maçã vermelha."},{"es":"La manzana está muy rica.","pt":"A maçã está muito gostosa."}]}]}',
    '', 'Regras dos cartões:',
    '- Espanhol da América Latina. Substantivo sempre com artigo (el, la, los, las); verbo no infinitivo.',
    '- "pronuncia": do jeito que um brasileiro leria, com as sílabas separadas por hífen e a sílaba forte em MAIÚSCULAS. Use rr para o som do j espanhol, rrr para o r vibrado, i para ll e y, tch para ch.',
    '- "emoji": um emoji que mostre a palavra. "imagem": só um endereço https de imagem que exista de verdade; se não tiver certeza, deixe "".',
    '- "dica": uma associação curta em português (um som parecido mais uma cena engraçada) para eu lembrar.',
    '- "familia": até 3 palavras em espanhol ligadas a ela. "frases": 2 frases curtas do dia a dia, com tradução.',
    '- "categoria": ' + (g.length ? 'use um destes grupos quando servir: ' + g.join(', ') + '. Só crie outro se nenhum servir.' : 'um grupo curto em português, como comida, casa, verbos, viagem.')].join('\n');
}
function corta(ids, b, max) { var s = '', i; for (i = 0; i < ids.length; i++) { var x = b.palavras[ids[i]].es; if (s.length + x.length > max) return s + ' e outras'; s += (s ? ', ' : '') + x; } return s; }
M.pedido = function (b, o) {
  o = o || {}; var erradas = M.maisErradas(b, 15), tenho = Object.keys(b.palavras).sort(function (x, y) { return (b.palavras[y].em1 || 0) - (b.palavras[x].em1 || 0); }), l = [];
  l.push('Você é meu professor particular de espanhol da América Latina. Sou brasileiro, nível ' + (o.nivel || 'iniciante') + '. Quero conversar, corrigir minha pronúncia e juntar vocabulário até chegar a 1.000 palavras.', '');
  l.push('COMO É A AULA');
  l.push('1. Conversa aberta. ' + (o.assunto ? 'O assunto de hoje é: ' + txt(o.assunto, 600) + '.' : 'Pergunte sobre o que eu quero falar; se eu não souber, dê três opções do dia a dia.') + ' Eu posso mandar um texto, uma foto ou uma palavra para começar. Se for foto, descreva em espanhol simples o que aparece e me pergunte sobre ela. Se for texto, comente em espanhol simples e me pergunte sobre ele.' + (o.foto ? ' Vou mandar uma foto na próxima mensagem: espere por ela.' : ''));
  l.push('2. Fale comigo em espanhol, com frases curtas e uma pergunta por vez, e espere a minha resposta. Siga o rumo que a conversa tomar e suba o nível aos poucos. Se eu travar, ajude em português.');
  l.push('3. Escute a minha pronúncia. Quando eu falar por voz, mostre a transcrição do que você ouviu e, embaixo, a forma certa. Se um som sair errado, pare, explique em português em uma frase, diga a palavra devagar e peça para eu repetir. Só siga quando melhorar.');
  l.push('   Preste atenção no que brasileiro mais erra: r do começo e rr (vibrados); j e g antes de e/i (som do rr de "carro"); ll e y (som de i); b e v (os dois com som de b); z e c antes de e/i (som de s); t e d secos antes de i; pan e bien sem falar pelo nariz; e e o no fim da palavra sem virar i e u.');
  l.push('4. Use só palavras da América Latina: ustedes (nunca vosotros), carro, celular, computadora, jugo, papa, departamento. Se mudar muito de um país para outro, avise em uma linha.');
  l.push('5. A cada palavra nova, diga em voz alta duas vezes (normal e devagar) e escreva em uma linha: palavra | [pronúncia escrita para brasileiro] | tradução | frase curta.');
  l.push('6. Vá anotando, sem me interromper: as palavras novas, as que eu perguntei e as que eu errei na fala ou no sentido.', '');
  if (erradas.length) l.push('PALAVRAS QUE EU MAIS ERRO (ponha de propósito na conversa e me faça falar cada uma): ' + corta(erradas, b, 500), '');
  l.push('QUANDO EU ESCREVER "GERAR CARTÕES"', 'Responda só com um bloco de código JSON, sem nada antes nem depois, neste formato:', formato(b));
  l.push('- Comece pelas que eu errei ("errei": true) e depois ponha as novas ("errei": false). No máximo 20 por vez; se sobrar, eu escrevo "mais cartões".');
  if (tenho.length) l.push('- Já tenho estas; só repita se eu errar de novo: ' + corta(tenho, b, 1500) + '.');
  l.push('', o.foto ? 'Quando a foto chegar, comece a conversa.' : 'Pode começar a conversa agora.');
  return l.join('\n');
};
M.faltaAlgo = function (b) { return Object.keys(b.palavras).filter(function (id) { var p = b.palavras[id]; return !(p.fr && p.fr.length) || !p.em || !(p.dica || p.minha); }); };
M.pedidoCompletar = function (b, n) {
  var ids = M.faltaAlgo(b).slice(0, n || 20);
  return ['Complete estes cartões de espanhol da América Latina. Sou brasileiro e estou aprendendo.', '', 'Palavras (espanhol = português):', ids.map(function (id) { return '- ' + b.palavras[id].es + ' = ' + b.palavras[id].pt; }).join('\n'), '',
    'Responda só com um bloco de código JSON, sem nada antes nem depois, com todas as palavras da lista, escritas do mesmo jeito, neste formato:', formato(b), '- Em todas, ponha "errei": false.'].join('\n');
};

raiz.EspMotor = M; if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : this);
