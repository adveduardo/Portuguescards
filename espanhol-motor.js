/* espanhol-motor.js — a parte que "pensa" dos Cartões de espanhol (espanhol-cartoes.html).
   Não mexe na tela: por isso dá para testar sozinha (testes/espanhol.js).
   • Banco de palavras: lê o JSON do ChatGPT (mesmo com texto em volta, aspas tortas ou cortado no meio),
     não repete palavra, completa o que faltava e soma nos grupos.
   • Revisão espaçada: FSRS-6, o mesmo algoritmo do Anki, só com "errei" e "acertei".
   • Pronúncia escrita para brasileiro ler, no espanhol da América Latina.
   • Pedido pronto para o ChatGPT, com as palavras que mais erro e o que já foi conversado.
   • Conversas: cada código colado vira uma conversa no banco (palavras, correções, o que aprendi) e as palavras
     já chegam classificadas (grupo › gaveta). Daí saem os mapas mentais e as associações. */
(function (raiz) {
'use strict';
var M = {META: 1000}, DIA = 864e5;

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
  if ((a.lg || '') !== (b.lg || '')) return false;   // "no" do inglês não é o "no" do espanhol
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
  sub: ['subgrupo', 'subcategoria', 'gaveta', 'subtema', 'subcategory', 'sub'],
  cl: ['classe', 'clase', 'classegramatical', 'cl'],
  errei: ['errei', 'errou', 'erro', 'error', 'erros'],
  // conversa
  t: ['titulo', 'title', 'nome', 't'], as: ['assunto', 'asunto', 'topic', 'as'], r: ['resumo', 'resumen', 'summary', 'r'],
  dlg: ['dialogo', 'dialogue', 'mensagens', 'falas', 'dlg'], apr: ['aprendi', 'aprendido', 'aprendizados', 'oqueaprendi', 'gramatica', 'notas', 'apr'],
  cor: ['corrigi', 'correcoes', 'correcciones', 'corrections', 'cor'], px: ['proxima', 'proximaconversa', 'proximoassunto', 'next', 'px'],
  quem: ['quem', 'quien', 'who', 'speaker', 'papel', 'role', 'q'], tipo: ['tipo', 'type', 'k'], x: ['texto', 'text', 'regra', 'explicacao', 'x'], ex: ['exemplo', 'ejemplo', 'example', 'ex'],
  disse: ['disse', 'dije', 'errado', 'wrong', 'd'], certo: ['certo', 'correto', 'correcto', 'correct', 'c'], porque: ['porque', 'motivo', 'explicacao', 'explicacion', 'why', 'p']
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
  var o = {e: txt(f.e, 240) || txt(pega(f, 'es'), 240), p: txt(f.p, 240) || txt(pega(f, 'pt'), 240)}; if (/^m[a-z0-9]+$/.test(f.s || '')) o.s = f.s; return o;   // s: chave do áudio e da cena do filme
}
/** Arruma um item qualquer no formato do banco; null se faltar a palavra ou a tradução. */
/** Outras línguas que um filme ou um print podem trazer. Sem marca = espanhol. */
M.LINGUAS = {es: {nome: 'espanhol', voz: '', rev: 'spanish'}, en: {nome: 'inglês', voz: 'en-US', rev: 'english'}, fr: {nome: 'francês', voz: 'fr-FR', rev: 'french'}, it: {nome: 'italiano', voz: 'it-IT', rev: 'italian'}, de: {nome: 'alemão', voz: 'de-DE', rev: 'german'}};
M.item = function (o) {
  if (!o || typeof o !== 'object') return null;
  if (Array.isArray(o)) o = {es: o[0], pt: o[1], pronuncia: o[2], emoji: o[3], categoria: o[4]};
  var es = txt(pega(o, 'es'), 200).replace(/[.;,]+$/, ''), pt = txt(pega(o, 'pt'), 240).replace(/[.;,]+$/, '');
  if (!es || (!pt && !o.falta)) return null;
  var fam = pega(o, 'fam'), fr = pega(o, 'fr'), img = txt(pega(o, 'img'), 500), err = pega(o, 'errei');
  if (typeof fam === 'string') fam = fam.split(/[,;]/);
  if (typeof fr === 'string') fr = [fr];
  var g = (txt(pega(o, 'cat'), 60) || txt(pega(o, 'tipo'), 40)).toLowerCase().split(/\s*[›>]\s*/), sub = txt(pega(o, 'sub'), 40).toLowerCase() || g[1] || '';   // "comida › café da manhã"
  if (!g[0]) { g[0] = sub; sub = ''; }
  return {
    es: es, pt: pt, lg: /^(en|fr|it|de)$/.test(o.lg) ? o.lg : '',
    pr: txt(pega(o, 'pr'), 120).replace(/^[\[\/(]\s*|\s*[\]\/)]$/g, ''),
    em: txt(pega(o, 'em'), 16), img: /^https:\/\/\S+$/i.test(img) ? img : '',
    cat: g[0].slice(0, 40), sub: M.limpo(sub) === M.limpo(g[0]) ? '' : sub, cl: txt(pega(o, 'cl'), 20).toLowerCase(), dica: txt(pega(o, 'dica'), 240),
    fam: (Array.isArray(fam) ? fam : []).map(function (x) { return txt(typeof x === 'object' && x ? pega(x, 'es') : x, 60); }).filter(Boolean).slice(0, 6),
    fr: (Array.isArray(fr) ? fr : []).map(frase).filter(function (f) { return f.e; }).slice(0, 4),
    fz: o.fz ? 1 : 0, errei: err === true || /^(true|sim|si|1)$/i.test(txt(err)) || (typeof err === 'string' && err.trim().length > 4)
  };
};
function lista(v) { return Array.isArray(v) ? v : v ? [v] : []; }
/** Lê a parte "conversa" do código: título, resumo, diálogo, o que aprendi, o que errei. null se não houver. */
M.conversa = function (d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  var c = d.conversa || d.conversacion || d.conversation || (pega(d, 'dlg') && !d.palavras ? d : null) || ((d.titulo || d.resumo) && d.palavras ? d : null); if (!c || typeof c !== 'object') return null;
  var o = {t: txt(pega(c, 't'), 80), as: txt(pega(c, 'as'), 60), em: txt(pega(c, 'em'), 16), r: txt(pega(c, 'r'), 600), px: txt(pega(c, 'px'), 120)};
  o.dlg = lista(pega(c, 'dlg')).map(function (x) {
    if (typeof x === 'string') { var m = /^\s*([^:]{1,20}):\s*(.+)$/.exec(x); x = m ? {quem: m[1], es: m[2]} : {es: x}; }
    return x && typeof x === 'object' ? {q: /^(yo|eu|alun|alumn|user|usu|tu$|tú|voc|estud)/i.test(txt(pega(x, 'quem'))) ? 'eu' : 'p', e: txt(pega(x, 'es'), 400) || txt(pega(x, 'x'), 400), p: txt(pega(x, 'pt'), 400)} : {e: ''};
  }).filter(function (x) { return x.e; }).slice(0, 80);
  o.apr = lista(pega(c, 'apr')).map(function (x) { return typeof x === 'string' ? {k: '', x: txt(x, 300), e: ''} : x && typeof x === 'object' ? {k: txt(pega(x, 'tipo'), 30).toLowerCase(), x: txt(pega(x, 'x'), 300) || txt(pega(x, 'es'), 300), e: txt(pega(x, 'ex'), 240)} : {x: ''}; }).filter(function (x) { return x.x; }).slice(0, 20);
  o.cor = lista(pega(c, 'cor')).map(function (x) { if (typeof x === 'string') { var m = x.split(/\s*(?:→|->|=>)\s*/); return {d: txt(m[0], 200), c: txt(m[1], 200), p: ''}; } return x && typeof x === 'object' ? {d: txt(pega(x, 'disse'), 200), c: txt(pega(x, 'certo'), 200), p: txt(pega(x, 'porque'), 240)} : {c: ''}; }).filter(function (x) { return x.c; }).slice(0, 20);
  return o.t || o.r || o.dlg.length || o.apr.length || o.cor.length ? o : null;
};
function blocos(t) {   // cada {…} ou […] de fora, mesmo com conversa em volta ou mais de um bloco
  var out = [], n = 0, a = -1, dentro = false, i, c;
  for (i = 0; i < t.length; i++) { c = t[i];
    if (dentro) { if (c === '\\') i++; else if (c === '"') dentro = false; continue; }
    if (n && c === '"') dentro = true; else if (c === '{' || c === '[') { if (!n++) a = i; } else if ((c === '}' || c === ']') && n && !--n) out.push(t.slice(a, i + 1)); }
  return out;
}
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
  if (M.conversa(d)) return [];
  for (var k in d) if (Array.isArray(d[k])) return d[k];
  return [];
}
/** Lê o que foi colado. Devolve {lista, cortado} ou {erro}. */
M.ler = function (bruto) {
  var t = String(bruto || '').replace(/^\uFEFF/, '').trim(); if (!t) return {erro: 'Não havia nada para colar.'};
  var reto = function (x) { return x.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'"); }, a = t.search(/[\[{]/), achei = [], cv = null, modelo = false, i, q;
  var junta = function (d) { if (JSON.stringify(d) === JSON.stringify(JSON.parse(EXEMPLO))) { modelo = true; return; } achei = achei.concat(listaDe(d)); var c = M.conversa(d); if (c && (!cv || c.dlg.length > cv.dlg.length)) cv = c; };
  var tenta = function (x) { try { junta(JSON.parse(x)); return true; } catch (e) { try { junta(JSON.parse(reto(x).replace(/,\s*([}\]])/g, '$1'))); return true; } catch (e2) { return false; } } };
  if (a >= 0) { q = blocos(t.slice(a)); if (!q.length || !tenta(q[0])) q = blocos(reto(t.slice(a))); else q[0] = ''; for (i = 0; i < q.length; i++) if (q[i]) tenta(q[i]); }
  if (achei.length || cv) return {lista: achei, cortado: false, conversa: cv};
  if (modelo || /QUANDO EU ESCREVER "GERAR CARTÕES"/.test(t)) return {erro: 'Este é o pedido. Cole no ChatGPT, converse e traga o código que ele gerar no fim.'};
  if (a >= 0) { var u = reto(t.slice(a)), s = soltos(u), k = u.search(/"conversa"\s*:\s*\{/); if (k >= 0) { q = blocos(u.slice(u.indexOf('{', k)))[0]; if (q) try { cv = M.conversa({conversa: JSON.parse(q)}); } catch (e) { /* veio cortada */ } } if (s.length || cv) return {lista: s, cortado: true, conversa: cv}; }
  // sem JSON: aceita linhas "palabra | [pronúncia] | tradução | grupo › gaveta | frase" ou "palabra = tradução"
  var linhas = t.split(/\n+/).map(function (x) { return x.replace(/^[\s•*\-–\d.)]+(?=\S)/, '').trim(); }), out = [];
  linhas.forEach(function (x) {
    var p = x.split(/\s*\|\s*/).filter(Boolean);
    if (p.length >= 3) { var g = p[4] || /[›>]/.test(p[3] || '') ? p[3] : '', f = g ? p[4] : p[3]; out.push({es: p[0], pronuncia: p[1], pt: p[2], categoria: g, frases: f ? [f] : []}); }
    else { p = x.split(/\s+(?:=|—|–|-|:)\s+|\t+/); if (p.length === 2 && p[0].length < 60 && p[1].length < 80) out.push({es: p[0], pt: p[1]}); }
  });
  if (out.length) return {lista: out, cortado: false, conversa: null};
  return {erro: a >= 0 ? 'O texto dos cartões veio quebrado. Peça ao ChatGPT: "gerar cartões de novo, só o bloco de código".' : 'Não achei cartões nesse texto. Copie o bloco de código que o ChatGPT gerou.'};
};

// ---------- banco ----------
M.novo = function () { return {v: 2, palavras: {}, cartas: {}, dias: {}, conv: {}, aj: {porDia: 10, lado: 'mix', voz: 'es-MX', foto: 1, auto: 1}, copia: 0}; };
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
/** Gavetas (subgrupos) de um grupo: comida → café da manhã, bebidas, restaurante. */
M.gavetas = function (b, cat) { var g = {}; Object.keys(b.palavras).forEach(function (id) { var p = b.palavras[id]; if (p.sub && (!cat || p.cat === cat)) g[p.sub] = (g[p.sub] || 0) + 1; }); return Object.keys(g).sort(function (x, y) { return g[y] - g[x]; }); };
/** Junta palavras em cachos para o mapa: por = 'cat' (grupo) ou 'sub' (gaveta). O maior vem primeiro; "outras", por último. */
M.cachos = function (b, ids, por) {
  var g = {}; ids.forEach(function (id) { var p = b.palavras[id]; if (!p) return; var n = p[por] || (por === 'sub' ? 'outras' : 'sem grupo'); (g[n] = g[n] || {nome: n, em: '', ids: []}).ids.push(id); if (!g[n].em && p.em) g[n].em = p.em; });
  return Object.keys(g).map(function (k) { return g[k]; }).sort(function (x, y) { return /^(outras|sem grupo)$/.test(x.nome) - /^(outras|sem grupo)$/.test(y.nome) || y.ids.length - x.ids.length || x.nome.localeCompare(y.nome, 'pt'); });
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
    if (q.sub) q.sub = M.grupo(q.sub, M.gavetas(b, q.cat));
    if (id) {
      p = b.palavras[id]; antes = JSON.stringify([p.pr, p.em, p.img, p.cat, p.sub, p.dica, p.fam, p.fr, p.pt]);
      if (!M.artigo(p.es) && M.artigo(q.es) && M.semArtigo(p.es) === M.semArtigo(q.es)) p.es = q.es;   // "manzana" vira "la manzana"
      ['pr', 'em', 'img', 'dica', 'cl'].forEach(function (c) { if (!p[c] && q[c]) p[c] = q[c]; });
      if ((!p.cat || p.cat === 'sem grupo') && q.cat) p.cat = q.cat;
      if (!p.sub && q.sub && p.cat === q.cat) p.sub = q.sub;
      if (!p.pt) p.pt = q.pt; else if (q.pt && !p.fz && !mesmoSentido(p.pt, q.pt) && M.sentidos(p.pt).length < 3) p.pt = p.pt + '; ' + q.pt;
      p.fam = soma(p.fam || [], q.fam, M.solta, 6); p.fr = soma(p.fr || [], q.fr, function (f) { return M.solta(f.e); }, 4);
      p.vezes = (p.vezes || 1) + 1; r.repetidas.push(id);
      if (JSON.stringify([p.pr, p.em, p.img, p.cat, p.sub, p.dica, p.fam, p.fr, p.pt]) !== antes) r.completadas++;
    } else {
      id = M.semArtigo(q.es); while (b.palavras[id]) id += '~';
      p = b.palavras[id] = {es: q.es, pt: q.pt, pr: q.pr, em: q.em, img: q.img, cat: q.cat || 'sem grupo', sub: q.sub, cl: q.cl, dica: q.dica, fam: q.fam, fr: q.fr, em1: agora, vezes: 1}; if (q.fz) p.fz = 1; if (q.lg) p.lg = q.lg;
      (porSolta[k] = porSolta[k] || []).push(id); r.novas.push(id); r.grupos[p.cat] = (r.grupos[p.cat] || 0) + 1;
    }
    if (q.errei) { p.falou = (p.falou || 0) + 1; r.reforco++; if (b.cartas[id]) b.cartas[id].due = Math.min(b.cartas[id].due, agora); }   // errei na conversa: volta já
  });
  return r;
};
// ---------- conversas: cada código colado fica guardado e ligado às palavras que trouxe ----------
/** Impressão digital de um texto: o mesmo código colado duas vezes não entra de novo. */
M.marca = function (t) { var a = 0xdeadbeef, b = 0x41c6ce57, i, c; for (i = 0; i < t.length; i++) { c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
function unicos(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
M.conversas = function (b) { return Object.keys(b.conv || {}).map(function (id) { return Object.assign({id: id}, b.conv[id]); }).sort(function (x, y) { return y.q - x.q; }); };
M.juntaDlg = function (a, b) { return soma(a || [], b || [], function (x) { return x.q + M.solta(x.e); }, 400); };
/** Recebe o que M.ler devolveu: soma as palavras e guarda a conversa. "mais cartões" da mesma conversa cai na mesma. */
M.receber = function (b, r, agora) {
  agora = agora || Date.now(); b.conv = b.conv || {};
  var m = M.marca(JSON.stringify([r.lista.map(function (o) { var q = M.item(o); return q ? [q.es, q.pt] : 0; }), r.conversa || 0])), ja = Object.keys(b.conv).filter(function (i) { return (b.conv[i].m || []).indexOf(m) >= 0; })[0];
  if (ja) return {ja: true, id: ja, novas: [], repetidas: [], completadas: 0, ignoradas: 0, reforco: 0, grupos: {}, dlg: []};
  var s = M.somar(b, r.lista, agora), ids = unicos(s.novas.concat(s.repetidas)), cv = r.conversa || {}, id = '', c, g, d = new Date(agora), dm = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
  if (!ids.length && !r.conversa) return s;
  g = M.cachos(b, ids, 'cat')[0] || {nome: 'sem grupo', em: ''};
  if (cv.t) id = Object.keys(b.conv).filter(function (i) { return M.solta(b.conv[i].t) === M.solta(cv.t) && Math.abs(agora - b.conv[i].q) < 1.5 * DIA; })[0] || '';
  s.junta = !!id;
  if (!id) { id = 'c' + m; b.conv[id] = {q: agora, t: cv.t || (g.nome === 'sem grupo' ? 'Cartões' : g.nome.charAt(0).toUpperCase() + g.nome.slice(1)) + ' de ' + dm, em: cv.em || g.em || '💬', as: '', r: '', px: '', pal: [], apr: [], cor: [], m: [], n: 0}; }
  c = b.conv[id]; c.m.push(m); c.pal = unicos(c.pal.concat(ids)); ['as', 'r', 'px'].forEach(function (k) { if (cv[k]) c[k] = cv[k]; });
  c.apr = soma(c.apr, cv.apr || [], function (x) { return M.solta(x.x); }, 40); c.cor = soma(c.cor, cv.cor || [], function (x) { return M.solta(x.d) + '>' + M.solta(x.c); }, 40);
  s.id = id; s.dlg = cv.dlg || []; return s;
};
/** O que uma palavra puxa: família, a mesma frase, a mesma conversa, a mesma gaveta. */
M.ligadas = function (b, id, n) {
  var p = b.palavras[id], nota = {}, por = {}; if (!p) return [];
  var soma1 = function (i, v, m) { if (i === id || !b.palavras[i]) return; if (!nota[i] || v > (por[i] || {v: 0}).v) por[i] = {v: v, m: m}; nota[i] = (nota[i] || 0) + v; };
  var fr = ' ' + (p.fr || []).map(function (f) { return M.semAcento(f.e.toLowerCase()).replace(/[^a-zñ ]/g, ' '); }).join(' ') + ' ', fam = (p.fam || []).map(M.solta);
  Object.keys(b.palavras).forEach(function (i) { var q = b.palavras[i], k = M.solta(q.es); if (fam.indexOf(k) >= 0) soma1(i, 5, 'família'); if (k.length > 2 && fr.indexOf(' ' + k + ' ') >= 0) soma1(i, 4, 'na mesma frase'); if (q.cat === p.cat && p.sub && q.sub === p.sub) soma1(i, 2, p.sub); });
  Object.keys(b.conv || {}).forEach(function (c) { var l = b.conv[c].pal; if (l.indexOf(id) >= 0) l.forEach(function (i) { soma1(i, 1.5, 'na mesma conversa'); }); });
  return Object.keys(nota).sort(function (x, y) { return nota[y] - nota[x]; }).slice(0, n || 4).map(function (i) { return {id: i, por: por[i].m}; });
};
/** Caderno: tudo o que foi aprendido e corrigido, do mais novo para o mais velho, sem repetir. */
M.caderno = function (b) {
  var a = [], c = []; M.conversas(b).forEach(function (v) { (v.apr || []).forEach(function (x) { if (!a.some(function (y) { return M.solta(y.x) === M.solta(x.x); })) a.push(Object.assign({cv: v.id}, x)); }); (v.cor || []).forEach(function (x) { if (!c.some(function (y) { return M.solta(y.c) === M.solta(x.c); })) c.push(Object.assign({cv: v.id}, x)); }); });
  return {apr: a, cor: c};
};
/** Junta a cópia de outro aparelho sem perder nada: vale a carta estudada por último. */
M.juntar = function (b, c) {
  if (!c || typeof c !== 'object' || !c.palavras) return null;
  var ids = {}, novas = 0;
  Object.keys(c.palavras).forEach(function (idc) {
    var p = c.palavras[idc], r = M.somar(b, [p && !p.pt ? Object.assign({falta: 1}, p) : p], p && p.em1), id = r.novas[0] || r.repetidas[0]; if (!id) return; ids[idc] = id; novas += r.novas.length;
    if (r.repetidas.length) b.palavras[id].vezes = Math.max(b.palavras[id].vezes - 1, (p && p.vezes) || 1);
    if (p && p.minha && !b.palavras[id].minha) b.palavras[id].minha = p.minha; if (p && p.falou) b.palavras[id].falou = Math.max(b.palavras[id].falou || 0, p.falou);
    if (p && p.foto !== undefined && b.palavras[id].foto === undefined) b.palavras[id].foto = p.foto;
  });
  Object.keys(c.cartas || {}).forEach(function (idc) { var id = ids[idc], x = c.cartas[idc]; if (!id || !x || typeof x.due !== 'number') return; if (!b.cartas[id] || (x.last || 0) > (b.cartas[id].last || 0)) b.cartas[id] = x; });
  Object.keys(c.dias || {}).forEach(function (d) { var x = c.dias[d], y = b.dias[d] || [0, 0, 0]; if (Array.isArray(x)) b.dias[d] = [0, 1, 2].map(function (i) { return Math.max(+x[i] || 0, y[i] || 0); }); });
  Object.keys(c.sons || {}).forEach(function (k) { var x = c.sons[k], y = (b.sons = b.sons || {})[k]; if (x && typeof x.n === 'number' && (!y || (x.t || 0) > (y.t || 0))) b.sons[k] = {n: x.n, seg: +x.seg || 0, t: +x.t || 0}; });
  var nc = 0; b.conv = b.conv || {};
  Object.keys(c.conv || {}).forEach(function (i) { var x = c.conv[i], y = b.conv[i]; if (!x || !x.t || !Array.isArray(x.pal)) return; var pal = x.pal.map(function (k) { return ids[k]; }).filter(Boolean); if (y) { y.pal = unicos(y.pal.concat(pal)); y.m = unicos((y.m || []).concat(x.m || [])); } else { b.conv[i] = Object.assign({}, x, {pal: pal, apr: x.apr || [], cor: x.cor || [], m: x.m || []}); nc++; } });
  return {novas: novas, conversas: nc};
};
/** O que o modo escuta toca: a frase de cada palavra quando houver, senão a palavra. Sem repetir. */
M.listaEscuta = function (b, filtro) {
  var ids = filtro === 'erros' ? M.maisErradas(b, 40) : Object.keys(b.palavras);
  if (filtro === 'novas') ids = ids.slice().sort(function (x, y) { return (b.palavras[y].em1 || 0) - (b.palavras[x].em1 || 0); }).slice(0, 20);
  var l = [], visto = {};
  function poe(es, pt, s, lg) { var k = M.solta(es || ''); if (k && !visto[k]) { visto[k] = 1; l.push({es: es, pt: pt || '', s: s || '', lg: lg || ''}); } }
  ids.forEach(function (id) {
    var p = b.palavras[id], f = (p.fr || []).filter(function (x) { return x.s; })[0] || (p.fr || [])[0];
    if (filtro === 'frases') { if (p.fz) poe(p.es, p.pt, f && M.solta(f.e) === M.solta(p.es) ? f.s : '', p.lg); (p.fr || []).forEach(function (x) { poe(x.e, x.pt, x.s, p.lg); }); return; }
    if (f) poe(f.e, f.pt || (M.solta(f.e) === M.solta(p.es) ? p.pt : ''), f.s, p.lg); else poe(p.es, p.pt, '', p.lg);
  });
  return l;
};
/** Palavras que mais erro: nos cartões, nos treinos e nas conversas com o ChatGPT. */
M.nota = function (b, id) { var p = b.palavras[id], c = b.cartas[id] || {}; return (c.lap || 0) * 2 + (c.er || 0) + (p.falou || 0) * 2 + (p.tr || 0) - Math.min(2, (c.seg || 0) * 0.5); };
M.maisErradas = function (b, n) {
  return Object.keys(b.palavras).map(function (id) { return [id, M.nota(b, id)]; }).filter(function (x) { return x[1] > 0; })
    .sort(function (x, y) { return y[1] - x[1]; }).slice(0, n || 15).map(function (x) { return x[0]; });
};

// ---------- revisão espaçada: FSRS-6 (a mesma conta do Anki), com "errei" = 1 e "acertei" = 3 ----------
var W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
var MIN = 60000;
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
  Object.keys(b.palavras).forEach(function (id) { var c = b.cartas[id]; if (!b.palavras[id].pt) return; if (!c) nov.push(id); else if (c.st === 2) { if (c.due <= fim) rev.push(id); } else if (c.due <= agora) ja.push(id); else if (c.due <= fim) dep.push(id); });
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

/** Corrige a fala palavra por palavra: verde (certo), amarelo (quase) e vermelho (errado), com a dica do som que saiu diferente. */
M.corrigirFala = function (ouvidos, es) {
  var limpa = function (x) { return M.limpo(x).replace(/[,;:()\/\-]/g, ' ').split(/\s+/).filter(Boolean); }, alvo = limpa(es), melhor = null;
  var igual = function (a, b) { var x = M.semAcento(a), y = M.semAcento(b); return x === y ? 1 : 1 - distancia(x, y) / Math.max(x.length, y.length, 1); };
  ouvidos.forEach(function (o) {
    var h = limpa(String(o || '')), n = alvo.length, m = h.length, D = [], i, j; for (i = 0; i <= n; i++) { D[i] = []; for (j = 0; j <= m; j++) D[i][j] = !i || !j ? 0 : Math.max(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1] + igual(alvo[i - 1], h[j - 1])); }
    var par = []; i = n; j = m; while (i && j) { var g = igual(alvo[i - 1], h[j - 1]); if (Math.abs(D[i][j] - D[i - 1][j - 1] - g) < 1e-9 && g >= 0.34) { par[--i] = h[--j]; } else if (D[i][j] === D[i - 1][j]) i--; else j--; }
    var ps = alvo.map(function (p, k) { var q = par[k], v = q ? igual(p, q) : 0; return {p: p, ouvi: q || '', r: v >= 0.999 ? 'certo' : v >= 0.6 ? 'quase' : 'errado', v: v}; }), nota = ps.reduce(function (a, x) { return a + x.v * x.p.length; }, 0) / Math.max(1, alvo.join('').length);
    if (!melhor || nota > melhor.v) melhor = {v: nota, ouvi: String(o), palavras: ps};
  });
  if (!melhor) return {nota: 0, ouvi: '', palavras: [], dicas: [], r: 'errado'};
  var d = []; melhor.palavras.forEach(function (x) { if (x.r !== 'certo') M.dicasSom(x.p, x.ouvi).forEach(function (y) { if (d.indexOf(y) < 0) d.push(y); }); });
  return {nota: Math.round(melhor.v * 100), ouvi: melhor.ouvi, palavras: melhor.palavras, dicas: d.slice(0, 3), r: melhor.v >= 0.999 ? 'certo' : melhor.v >= 0.7 ? 'quase' : 'errado'};
};
var SONS = [[/^r|rr|(?:n|l|s)r/, /^r|rr/, 'RR e R no começo: encoste a ponta da língua atrás dos dentes de cima e vibre.'], [/j|g(?=[eiéí])/, /j|g(?=[eiéí])/, 'J (e G antes de E, I): é o som do RR de "carro", raspando na garganta.'], [/ll|y(?=[aeoáéó])/, /ll|y/, 'LL e Y: som de I, como em "maiô". Nunca LH.'],
  [/z|c(?=[eiéí])/, /z|c/, 'Z e C antes de E, I: som de S. O Z do português não existe em espanhol.'], [/[aeiouáéíóú]s(?=[aeiouáéíóú])/, /s/, 'S entre vogais é sempre SS: "casa" soa "cassa".'], [/ñ/, /ñ/, 'Ñ: igual ao NH.'], [/[td][iíy]/, /[td]i/, 'T e D secos antes de I: "tío" não vira "tchio".'],
  [/[aeoáéó]n$/, /n$/, 'N no fim: encoste a língua no céu da boca, sem falar pelo nariz.'], [/l$/, /l$/, 'L no fim: a língua sobe. "Mal" não soa "mau".'], [/o$|os$/, /os?$/, 'O no fim continua O, não vira U.'], [/e$|es$/, /es?$/, 'E no fim continua E, não vira I.'], [/ch/, /ch/, 'CH: som de TCH, como em "tchau".'], [/r/, /r/, 'R no meio: uma batida só da língua, como em "caro".'], [/v/, /v/, 'V soa quase como B.']];
/** Que som da palavra saiu diferente? Olha primeiro o que mudou entre a palavra certa e a ouvida. */
M.dicasSom = function (certa, ouvida) {
  var a = certa.toLowerCase(), b = (ouvida || '').toLowerCase(), i = 0, f = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (f < a.length - i && f < b.length - i && a[a.length - 1 - f] === b[b.length - 1 - f]) f++;
  var de = Math.max(0, i - 1), ate = a.length - f + 1, out = []; SONS.forEach(function (x) { var m = x[0].exec(a); if (m && (!b || (m.index < ate && m.index + m[0].length > de))) out.push(x[2]); }); return out.slice(0, 2);
};
/** Contorno da voz: altura (em semitons, em volta da nota média) e força, de 20 em 20 ms, sem o silêncio das pontas. */
M.contorno = function (x, taxa) {
  var pas = Math.max(1, Math.floor(taxa / 8000)), tx = taxa / pas, y = [], i, k, s; for (i = 0; i + pas <= x.length; i += pas) { s = 0; for (k = 0; k < pas; k++) s += x[i + k]; y.push(s / pas); }
  var jan = Math.round(tx * 0.04), pulo = Math.round(tx * 0.02), lo = Math.floor(tx / 420), hi = Math.ceil(tx / 70), q = [];
  for (i = 0; i + jan + hi < y.length; i += pulo) { var e = 0, mel = 0, lag = 0, rs = []; for (k = 0; k < jan; k++) e += y[i + k] * y[i + k];
    if (e / jan > 1e-6) { for (var l = lo; l <= hi; l++) { var c = 0, e2 = 0; for (k = 0; k < jan; k++) { c += y[i + k] * y[i + k + l]; e2 += y[i + k + l] * y[i + k + l]; } rs[l] = c / Math.sqrt(e * e2 + 1e-12); if (rs[l] > mel) mel = rs[l]; } for (l = lo; l <= hi; l++) if (rs[l] > mel * 0.92 && rs[l] >= (rs[l - 1] || 0) && rs[l] >= (rs[l + 1] || 0)) { lag = l; break; } }   // o primeiro pico forte: não cai uma oitava
    q.push({f: Math.sqrt(e / jan), h: mel > 0.5 && lag ? 12 * Math.log(tx / lag / 100) / Math.LN2 : null}); }
  var mx = q.reduce(function (a, b) { return Math.max(a, b.f); }, 0), corte = mx * 0.12, a = 0, z = q.length; while (a < z && q[a].f < corte) a++; while (z > a && q[z - 1].f < corte) z--; q = q.slice(a, z);
  var hs = q.filter(function (o) { return o.h !== null && o.f >= corte; }).map(function (o) { return o.h; }).sort(function (m, n) { return m - n; }), med = hs[hs.length >> 1] || 0, ult = 0;
  return {seg: q.length * 0.02, voz: hs.length / Math.max(1, q.length), alt: q.map(function (o) { if (o.h !== null && o.f >= corte && Math.abs(o.h - med) < 14) ult = o.h - med; return ult; }), forca: q.map(function (o) { return o.f / (mx || 1); })};
};
function estica(l, n) { var o = [], i; for (i = 0; i < n; i++) { var p = i * (l.length - 1) / (n - 1), a = Math.floor(p), b = Math.min(l.length - 1, a + 1); o.push(l[a] + (l[b] - l[a]) * (p - a)); } return o; }
function caminho(a, b) { var n = a.length, D = [], i, j, faixa = Math.ceil(n * 0.2); for (i = 0; i < n; i++) { D[i] = []; for (j = 0; j < n; j++) { if (Math.abs(i - j) > faixa) { D[i][j] = 1e9; continue; } var c = Math.abs(a[i] - b[j]); D[i][j] = c + (i || j ? Math.min(i ? D[i - 1][j] : 1e9, j ? D[i][j - 1] : 1e9, i && j ? D[i - 1][j - 1] : 1e9) : 0); } } return D[n - 1][n - 1] / n; }
/** Compara a minha gravação com a do filme: melodia (sobe e desce da voz) e ritmo (tempo e força). De 0 a 100. */
M.compararVoz = function (modelo, minha) {
  if (!modelo || !minha || modelo.alt.length < 8 || minha.alt.length < 8 || minha.voz < 0.15) return null;
  var n = 60, a = estica(modelo.alt, n), b = estica(minha.alt, n), fa = estica(modelo.forca, n), fb = estica(minha.forca, n), tempo = Math.min(modelo.seg, minha.seg) / Math.max(modelo.seg, minha.seg);
  return {melodia: Math.round(100 * entre(1 - caminho(a, b) / 4.5, 0, 1)), ritmo: Math.round(100 * entre(tempo * (1 - Math.max(0, caminho(fa, fb) - 0.04) / 0.45), 0, 1)), a: a, b: b, vezes: minha.seg / modelo.seg};
};

// ---------- legenda de filme ----------
function tempoLeg(x) { var p = x.replace(',', '.').split(':'), s = 0; p.forEach(function (n) { s = s * 60 + parseFloat(n); }); return s; }
/** Lê .srt, .vtt ou .ass e devolve frases inteiras: junta os pedaços que a legenda corta no meio. */
M.legenda = function (bruto) {
  var t = String(bruto || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), l = [], m, re = /(\d{1,2}:)?(\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:)?(\d{1,2}:\d{2}[.,]\d{1,3})[^\n]*\n([\s\S]*?)(?=\n\s*\n|\n\d+\s*\n(?:\d{1,2}:)?\d{1,2}:\d{2}[.,]|$)/g;
  var limpa = function (x) { return x.replace(/<[^>]+>|\{[^}]*\}/g, '').replace(/\\[Nnh]/g, ' ').replace(/\[[^\]]*\]|\([^)]*\)|♪[^♪]*♪?|♪/g, ' ').replace(/^[A-ZÁÉÍÓÚÑ ]{2,20}:\s/gm, '').replace(/\s+/g, ' ').trim(); };
  while ((m = re.exec(t))) l.push({i: tempoLeg((m[1] || '') + m[2]), f: tempoLeg((m[3] || '') + m[4]), t: limpa(m[5].replace(/\n\s*[-–]\s*/g, ' – ').replace(/^\s*[-–]\s*/, ''))});
  if (!l.length) t.split('\n').forEach(function (x) { var d = /^Dialogue:\s*[^,]*,([^,]+),([^,]+),(?:[^,]*,){6}(.*)$/.exec(x); if (d) l.push({i: tempoLeg(d[1]), f: tempoLeg(d[2]), t: limpa(d[3])}); });
  l = l.filter(function (x) { return x.t && x.f > x.i && /[a-záéíóúñ]/i.test(x.t); }).sort(function (a, b) { return a.i - b.i; });
  var out = []; l.forEach(function (x) { var u = out[out.length - 1]; if (u && !/[.!?…»"]$/.test(u.t) && x.i - u.f < 0.7 && u.t.length + x.t.length < 130 && x.f - u.i < 12 && !/^–/.test(x.t)) { u.t += ' ' + x.t; u.f = x.f; } else if (!u || u.t !== x.t || x.i - u.f > 0.2) out.push({i: x.i, f: x.f, t: x.t}); else u.f = x.f; });
  return out;
};
/** Casa a legenda em português com a em espanhol pelo tempo. */
M.casarLegendas = function (es, pt) {
  var j = 0; return es.map(function (x) { while (j && pt[j] && pt[j].f > x.i) j--; while (j < pt.length && pt[j].f <= x.i) j++; var ts = [], k; for (k = j; k < pt.length && pt[k].i < x.f; k++) { var c = Math.min(x.f, pt[k].f) - Math.max(x.i, pt[k].i); if (c > 0.4 * Math.min(x.f - x.i, pt[k].f - pt[k].i)) ts.push(pt[k].t); } return {i: x.i, f: x.f, t: x.t, p: ts.join(' ')}; });
};
/** Guarda uma frase do filme: a frase inteira (palavra vazia) ou uma palavra dela, com a frase de contexto. */
M.somarFilme = function (b, o, agora) {
  var f = {e: o.frase, p: o.trad || '', s: o.som}, x = o.palavra ? {es: o.palavra, pt: '', falta: 1, fr: [f], categoria: o.cat || 'filmes', subgrupo: o.filme} : {es: o.frase, pt: o.trad || '', falta: 1, fz: 1, fr: [f], emoji: '🎬', categoria: o.cat || 'filmes', subgrupo: o.filme};
  if (o.palavra) { var id = Object.keys(b.palavras).filter(function (i) { return M.solta(b.palavras[i].es) === M.solta(o.palavra) && (b.palavras[i].lg || '') === (o.lg || ''); })[0]; if (id) x.pt = b.palavras[id].pt; }
  if (o.lg) x.lg = o.lg;
  var r = M.somar(b, [x], agora), i = r.novas[0] || r.repetidas[0]; if (i) { var p = b.palavras[i]; if (r.novas.length) p.sub = o.filme; (p.fr || []).forEach(function (y) { if (M.solta(y.e) === M.solta(f.e)) { y.s = y.s || f.s; y.p = y.p || f.p; } }); } return {id: i, nova: !!r.novas.length, falta: !!i && !b.palavras[i].pt};
};

// ---------- pedido para o ChatGPT ----------
M.LATINO = {'el coche': ['el carro', 'o carro'], 'el móvil': ['el celular', 'o celular'], 'el camarero': ['el mesero', 'o garçom'], 'el billete': ['el boleto', 'a passagem; o bilhete'],
  'conducir': ['manejar', 'dirigir (carro)'], 'el piso': ['el departamento', 'o apartamento'], 'las gafas': ['los lentes', 'os óculos'], 'vosotros': null, 'coger': null, 'vale': null};
var EXEMPLO = '{"conversa":{"titulo":"Pedir um café da manhã","assunto":"comida","emoji":"☕","resumo":"Pedi café e pão em uma cafeteria e aprendi a agradecer.","dialogo":[{"quem":"profe","es":"Buenos días. ¿Qué desea desayunar?","pt":"Bom dia. O que deseja no café da manhã?"},{"quem":"yo","es":"Quiero un café con leche, por favor.","pt":"Quero um café com leite, por favor."}],"aprendi":[{"tipo":"expressão","texto":"¿Me trae…? é o jeito educado de pedir que tragam algo.","exemplo":"¿Me trae la cuenta, por favor?"}],"corrigi":[{"disse":"Yo quiero uno café","certo":"Quiero un café","porque":"antes de substantivo masculino é un"}],"proxima":"no mercado"},"palavras":[{"es":"el desayuno","pt":"o café da manhã","pronuncia":"el de-ssa-IÚ-no","emoji":"🍳","imagem":"","categoria":"comida","subgrupo":"café da manhã","classe":"substantivo","dica":"Desayuno: DESfaz o AYUNO, o jejum da noite.","familia":["desayunar","el pan"],"errei":true,"frases":[{"es":"El desayuno está listo.","pt":"O café da manhã está pronto."},{"es":"Tomo el desayuno a las siete.","pt":"Tomo o café da manhã às sete."}]}]}';
function gruposTxt(b) { return M.grupos(b).filter(function (x) { return x.nome !== 'sem grupo'; }).slice(0, 30).map(function (g) { var s = M.gavetas(b, g.nome).slice(0, 8); return g.nome + (s.length ? ' (' + s.join(', ') + ')' : ''); }).join('; '); }
function formato(b, so) {
  var g = gruposTxt(b), d = JSON.parse(EXEMPLO);
  return [so ? JSON.stringify({palavras: d.palavras}) : EXEMPLO, '', 'Regras dos cartões:',
    '- Espanhol da América Latina. Substantivo sempre com artigo (el, la, los, las); verbo no infinitivo.',
    '- Classifique cada palavra. "categoria": o grupo grande, curto e em português (saudações, comida, viagem, casa, verbos). "subgrupo": a gaveta dentro dele (em comida: café da manhã, bebidas, restaurante; em saudações: chegar, despedir-se, agradecer). "classe": substantivo, verbo, adjetivo ou expressão.' + (g ? ' Meus grupos e gavetas, para usar sempre que servirem: ' + g + '. Só crie outro se nenhum servir.' : ''),
    '- "pronuncia": do jeito que um brasileiro leria, com as sílabas separadas por hífen e a sílaba forte em MAIÚSCULAS. Use rr para o som do j espanhol, rrr para o r vibrado, i para ll e y, tch para ch.',
    '- "emoji": um emoji que mostre a palavra. "imagem": só um endereço https de imagem que exista de verdade; se não tiver certeza, deixe "".',
    '- "dica": uma associação curta em português (um som parecido mais uma cena engraçada) para eu lembrar.',
    '- "familia": até 3 palavras em espanhol ligadas a ela, de preferência das que eu já tenho. "frases": 2 frases curtas do dia a dia, com tradução.']
    .concat(so ? [] : ['Regras da conversa:', '- "titulo": curto, em português. "resumo": 1 ou 2 frases em português. "dialogo": as falas principais da nossa conversa, na ordem, até 16; "quem" é "profe" ou "yo", e as minhas falas já vão corrigidas.', '- "aprendi": até 5 coisas novas (gramática, expressão, cultura ou pronúncia), explicadas em português em uma frase, com exemplo em espanhol. "corrigi": o que eu disse errado, o certo e o porquê. "proxima": um bom assunto para continuar.']).join('\n');
}
function corta(ids, b, max) { var s = '', i; for (i = 0; i < ids.length; i++) { var x = b.palavras[ids[i]].es; if (s.length + x.length > max) return s + ' e outras'; s += (s ? ', ' : '') + x; } return s; }
M.pedido = function (b, o) {
  var so = {}; Object.keys(b.palavras).forEach(function (id) { if (!b.palavras[id].lg) so[id] = b.palavras[id]; }); b = Object.assign({}, b, {palavras: so});   // a conversa é em espanhol
  o = o || {}; var cont0 = o.continua && b.conv && b.conv[o.continua], erradas = M.maisErradas(b, 15), tenho = Object.keys(b.palavras).sort(function (x, y) { return (b.palavras[y].em1 || 0) - (b.palavras[x].em1 || 0); }), l = [];
  l.push('Você é meu professor particular de espanhol da América Latina. Sou brasileiro, nível ' + (o.nivel || 'iniciante') + '. Quero conversar, corrigir minha pronúncia e juntar vocabulário até chegar a 1.000 palavras.', '');
  l.push('COMO É A AULA');
  l.push('1. Conversa aberta. ' + (cont0 ? 'Hoje quero continuar a conversa "' + cont0.t + '"' + (o.assunto ? ', falando de: ' + txt(o.assunto, 600) : '') + '.' : o.assunto ? 'O assunto de hoje é: ' + txt(o.assunto, 600) + '.' : 'Pergunte sobre o que eu quero falar; se eu não souber, dê três opções do dia a dia.') + ' Eu posso mandar um texto, uma foto ou uma palavra para começar. Se for foto, descreva em espanhol simples o que aparece e me pergunte sobre ela. Se for texto, comente em espanhol simples e me pergunte sobre ele.' + (o.foto ? ' Vou mandar uma foto na próxima mensagem: espere por ela.' : ''));
  l.push('2. Fale comigo em espanhol, com frases curtas e uma pergunta por vez, e espere a minha resposta. Siga o rumo que a conversa tomar e suba o nível aos poucos. Se eu travar, ajude em português.');
  l.push('3. Escute a minha pronúncia. Quando eu falar por voz, mostre a transcrição do que você ouviu e, embaixo, a forma certa. Se um som sair errado, pare, explique em português em uma frase, diga a palavra devagar e peça para eu repetir. Só siga quando melhorar.');
  l.push('   Preste atenção no que brasileiro mais erra: r do começo e rr (vibrados); j e g antes de e/i (som do rr de "carro"); ll e y (som de i); b e v (os dois com som de b); z e c antes de e/i (som de s); t e d secos antes de i; pan e bien sem falar pelo nariz; e e o no fim da palavra sem virar i e u.');
  l.push('4. Use só palavras da América Latina: ustedes (nunca vosotros), carro, celular, computadora, jugo, papa, departamento. Se mudar muito de um país para outro, avise em uma linha.');
  l.push('5. A cada palavra nova, diga em voz alta duas vezes (normal e devagar), conte em que grupo ela entra (saudação, comida › café da manhã, viagem › hotel) e escreva em uma linha: palavra | [pronúncia escrita para brasileiro] | tradução | grupo › gaveta | frase curta.');
  l.push('6. Ligue o novo ao que eu já sei: use de propósito palavras e assuntos das conversas passadas, para eu associar.');
  l.push('7. Vá anotando, sem me interromper: as palavras novas, as que eu perguntei e as que eu errei na fala ou no sentido.', '');
  var cvs = M.conversas(b), cont = o.continua && cvs.filter(function (c) { return c.id === o.continua; })[0], cad = M.caderno(b), rec = (cont ? [cont] : []).concat(cvs.filter(function (c) { return c !== cont; })).slice(0, 4);
  if (rec.length) {
    l.push('O QUE JÁ CONVERSAMOS (continue daqui, sem recomeçar do zero)'); rec.forEach(function (c) { var pl = c.pal.filter(function (i) { return b.palavras[i]; }); l.push('- ' + c.t + (c.r ? ': ' + c.r : '') + (pl.length ? ' Palavras: ' + corta(pl, b, 160) + '.' : '')); });
    if (cad.cor.length) l.push('- Erros meus para vigiar: ' + cad.cor.slice(0, 6).map(function (x) { return (x.d ? '"' + x.d + '" → ' : '') + '"' + x.c + '"'; }).join('; ') + '.');
    if (cad.apr.length) l.push('- Já me explicou: ' + cad.apr.slice(0, 6).map(function (x) { return x.x; }).join(' | ').slice(0, 700)); l.push('');
  }
  if (erradas.length) l.push('PALAVRAS QUE EU MAIS ERRO (ponha de propósito na conversa e me faça falar cada uma): ' + corta(erradas, b, 500), '');
  l.push('QUANDO EU ESCREVER "GERAR CARTÕES"', 'Responda só com um bloco de código JSON, sem nada antes nem depois, neste formato:', formato(b));
  l.push('- Comece pelas que eu errei ("errei": true) e depois ponha as novas ("errei": false). No máximo 15 por vez; se sobrar, eu escrevo "mais cartões" e você manda as outras com o mesmo "titulo" e "dialogo": [].');
  if (tenho.length) l.push('- Já tenho estas; só repita se eu errar de novo: ' + corta(tenho, b, 1500) + '.');
  l.push('', o.foto ? 'Quando a foto chegar, comece a conversa.' : 'Pode começar a conversa agora.');
  return l.join('\n');
};
M.faltaAlgo = function (b) { return Object.keys(b.palavras).filter(function (id) { var p = b.palavras[id]; if (p.lg) return false; return !p.pt || p.fz ? !p.pt : !(p.fr && p.fr.length) || !p.em || !(p.dica || p.minha) || !p.cat || p.cat === 'sem grupo'; }); };
M.pedidoCompletar = function (b, n) {
  var ids = M.faltaAlgo(b).sort(function (x, y) { return !!b.palavras[x].pt - !!b.palavras[y].pt; }).slice(0, n || 20);
  return ['Complete estes cartões de espanhol da América Latina. Sou brasileiro e estou aprendendo.', '', 'Palavras (espanhol = português):', ids.map(function (id) { var p = b.palavras[id], f = (p.fr || [])[0]; return '- ' + p.es + (p.pt ? ' = ' + p.pt : ' = (traduza' + (f && f.e !== p.es ? '; da frase: "' + f.e + '"' : '') + ')'); }).join('\n'), '',
    'Responda só com um bloco de código JSON, sem nada antes nem depois, com todas as palavras da lista, escritas do mesmo jeito, neste formato:', formato(b, true), '- Em todas, ponha "errei": false.'].join('\n');
};

raiz.EspMotor = M; if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : this);
