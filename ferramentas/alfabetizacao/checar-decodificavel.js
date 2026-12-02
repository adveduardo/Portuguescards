// Conferidor de dados/leitura-decodificavel.json
// Uso: node checar-decodificavel.js [--gravar] [--banco]
//   Divide cada palavra em sílabas (heurística abaixo), classifica com as MESMAS regras de silabas.js
//   (Silabas.familias / Silabas.tipos) e verifica se a palavra é decodificável na etapa da frase.
//   --gravar : grava em cada frase/página o campo "s" (texto com as sílabas separadas por hífen).
//   --banco  : compara a divisão silábica com as 630 palavras do banco (diagnóstico da heurística).
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var RAIZ = path.join(__dirname, '..', '..');
var ARQ = path.join(RAIZ, 'dados/leitura-decodificavel.json');
var ctx = {window: {}, localStorage: {getItem: function(){ return null; }, setItem: function(){}}};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(RAIZ, 'silabas.js'), 'utf8'), ctx);
var S = ctx.window.Silabas;

var VOG = 'AEIOUÁÉÍÓÚÂÊÔÃÕÀ';
function eV(c){ return !!c && VOG.indexOf(c) >= 0; }
function eC(c){ return !!c && /[BCDFGHJLMNPQRSTVXZÇ]/.test(c); }
var EXCECOES = {   // palavras em que a heurística erra (hiatos antes de R/Z/M/N/L no fim etc.; AO é ditongo)
  'AO': ['AO'], 'AOS': ['AOS'], 'RAIZ': ['RA', 'IZ'], 'SAIR': ['SA', 'IR'], 'CAIU': ['CA', 'IU'], 'SAIU': ['SA', 'IU'], 'RUIM': ['RU', 'IM'], 'JUIZ': ['JU', 'IZ'],
  'CAIR': ['CA', 'IR'], 'TRAIR': ['TRA', 'IR'], 'CONSTRUIR': ['CONS', 'TRU', 'IR'], 'SAINDO': ['SA', 'IN', 'DO'],
  'RAINHA': ['RA', 'I', 'NHA'], 'MOINHO': ['MO', 'I', 'NHO'], 'TAINHA': ['TA', 'I', 'NHA']
};
function silabar(w){
  if (EXCECOES[w]) return EXCECOES[w].slice();
  var r = [], i = 0, n = w.length, erro = null;
  while (i < n){
    var ini = i, d2 = w.substr(i, 2);
    // ataque
    if (/^(CH|LH|NH)$/.test(d2) && eV(w.charAt(i + 2))) i += 2;
    else if (/^(QU|GU)$/.test(d2) && eV(w.charAt(i + 2))) i += 2;
    else if (/[BCDFGKPTV]/.test(w.charAt(i)) && /[RL]/.test(w.charAt(i + 1)) && eV(w.charAt(i + 2))) i += 2;
    else if (eC(w.charAt(i)) && eV(w.charAt(i + 1))) i += 1;
    else if (eC(w.charAt(i))) { erro = 'consoante sem vogal em ' + w; i += 1; continue; }
    // núcleo
    if (!eV(w.charAt(i))) { erro = 'sem vogal em ' + w; break; }
    var v = w.charAt(i); i++;
    var p = w.charAt(i);
    if ((v === 'Ã' || v === 'Õ') && (p === 'O' || p === 'E')) i++;
    else if ((p === 'I' || p === 'U') && p !== v){
      var q1 = w.charAt(i + 1), q2 = w.charAt(i + 2);
      // hiato: AI-NDA, RU-IM, SA-IR, RA-IZ, CAMPA-I-NHA (mas BAIR-RO é ditongo)
      var hiato = (q1 + q2 === 'NH') || (/[MNRLZ]/.test(q1) && !eV(q2) && q1 + q2 !== 'RR');
      if (!hiato) i++;
    }
    // coda
    while (i < n && eC(w.charAt(i))){
      var a = w.charAt(i), b = w.charAt(i + 1), c = w.charAt(i + 2);
      if (/^(CH|LH|NH)$/.test(a + b) && eV(c)) break;
      if (/[BCDFGKPTV]/.test(a) && /[RL]/.test(b) && eV(c)) break;
      if (eV(b)) break;
      i++;
    }
    r.push(w.substring(ini, i));
  }
  // ditongo crescente átono no fim, depois da sílaba tônica acentuada (FA-MÍ-LIA, RÁ-DIO, SÍ-TIO), como no banco
  if (r.length >= 3 && /[ÁÉÍÓÚÂÊÔ]/.test(r.slice(0, -2).join('') + r[r.length - 3])){
    var pen = r[r.length - 2], ult = r[r.length - 1];
    if (/[^AEIOU][IU]$/.test(pen) && /^[AEO]S?$/.test(ult) && /[ÁÉÍÓÚÂÊÔ]/.test(r[r.length - 3])) { r.splice(r.length - 2, 2, pen + ult); }
  }
  if (erro) r.erro = erro;
  return r;
}

var dados = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
var LIVRES = ['É', 'E', 'O', 'A', 'OS', 'AS'];
var erros = [], avisos = [];
var etapas = dados.etapas, fam = [], tip = ['simples'], permitido = {};
etapas.forEach(function(e){
  (e.familias || []).forEach(function(f){ if (fam.indexOf(f) < 0) fam.push(f); });
  (e.tipos || []).forEach(function(t){ if (tip.indexOf(t) < 0) tip.push(t); });
  permitido[e.id] = {fam: fam.slice(), tip: tip.slice()};
});
var nomes = dados.nomes || [];
function conferir(texto, idEtapa, onde){
  var perm = permitido[idEtapa];
  if (!perm) { erros.push(onde + ': etapa desconhecida ' + idEtapa); return texto; }
  if (/[a-zà-ú]/.test(texto)) erros.push(onde + ': use só maiúsculas: ' + texto);
  if (/[^A-ZÁÉÍÓÚÂÊÔÃÕÀÇ .,!?;:…]/.test(texto)) erros.push(onde + ': caractere não permitido em "' + texto + '"');
  var probs = [];
  var s = texto.replace(/[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ]+/g, function(w){
    var partes = silabar(w);
    if (partes.erro) probs.push(w + ' (' + partes.erro + ')');
    if (LIVRES.indexOf(w) >= 0) return w;
    var p = {palavra: w, partes: partes};
    var f = S.familias(p), t = S.tipos(p), ruins = [];
    f.forEach(function(x){ if (perm.fam.indexOf(x) < 0) ruins.push('família ' + x); });
    t.forEach(function(x){ if (perm.tip.indexOf(x) < 0) ruins.push('tipo ' + x); });
    partes.forEach(function(sl){   // sílaba que nenhuma regra classifica (ex.: coda "NS")
      var b = S.semAcento(sl);
      if (!/^(CH|LH|NH|QU|GU|[BCDFGPTV][RL]|[BCDFGHJLMNPRSTVXZ])?[AEIOU]{1,2}[RLSZXMN]?$/.test(b)) ruins.push('sílaba estranha ' + sl);
    });
    if (/[KWY]/.test(w)) ruins.push('letra K/W/Y');
    if (ruins.length) probs.push(w + ' [' + partes.join('-') + ']: ' + ruins.join(', '));
    return partes.join('-');
  });
  if (probs.length) erros.push(onde + ' (etapa ' + idEtapa + '): "' + texto + '" → ' + probs.join('; '));
  return s;
}
var vistas = {};
etapas.forEach(function(e){
  var fr = e.frases || [];
  if (fr.length < 8 || fr.length > 12) erros.push('etapa ' + e.id + ': ' + fr.length + ' frases (esperado 8 a 12)');
  fr.forEach(function(f, k){
    if (vistas[f.t]) erros.push('frase repetida: ' + f.t); vistas[f.t] = 1;
    f.s = conferir(f.t, e.id, 'etapa ' + e.id + ' frase ' + (k + 1));
  });
});
(dados.livrinhos || []).forEach(function(l){
  var np = l.paginas.length;
  if (np < 5 || np > 6) erros.push('livrinho ' + l.titulo + ': ' + np + ' páginas');
  l.ts = conferir(l.titulo, l.etapa, 'título do livrinho ' + l.titulo);
  l.paginas.forEach(function(p, k){
    if (!p.emoji) erros.push('livrinho ' + l.titulo + ' p.' + (k + 1) + ': sem emoji');
    var nf = (p.t.match(/[.!?…]+/g) || []).length;
    if (nf < 1 || nf > 2) avisos.push('livrinho ' + l.titulo + ' p.' + (k + 1) + ': ' + nf + ' frases');
    p.s = conferir(p.t, l.etapa, 'livrinho "' + l.titulo + '" p.' + (k + 1));
  });
});
// nomes próprios precisam aparecer em algum texto
var tudo = JSON.stringify(dados);
nomes.forEach(function(nm){ if (!new RegExp('(^|[^A-ZÁÉÍÓÚÂÊÔÃÕÀÇ])' + nm + '($|[^A-ZÁÉÍÓÚÂÊÔÃÕÀÇ])').test(tudo)) avisos.push('nome sem uso: ' + nm); });

if (process.argv.indexOf('--banco') >= 0){
  var banco = JSON.parse(fs.readFileSync(path.join(RAIZ, 'dados/alfa-montar-silabas.json'), 'utf8')).palavras, dif = 0;
  banco.forEach(function(p){ var m = silabar(p.palavra).join('-'), o = p.partes.join('-'); if (m !== o) { dif++; console.log('banco: ' + p.palavra + ' banco=' + o + ' heurística=' + m); } });
  console.log('banco: ' + dif + ' divergências em ' + banco.length);
}
avisos.forEach(function(a){ console.log('AVISO ' + a); });
erros.forEach(function(a){ console.log('ERRO ' + a); });
var nf = 0; etapas.forEach(function(e){ nf += e.frases.length; });
console.log(etapas.length + ' etapas, ' + nf + ' frases, ' + (dados.livrinhos || []).length + ' livrinhos; ' + erros.length + ' erro(s).');
if (process.argv.indexOf('--gravar') >= 0 && !erros.length){
  var J = JSON.stringify, out = '{\n "titulo": ' + J(dados.titulo) + ',\n "explica": ' + J(dados.explica) + ',\n "nomes": ' + J(dados.nomes) + ',\n "etapas": [\n';
  out += etapas.map(function(e){
    return '  {"id": ' + J(e.id) + ', "nome": ' + J(e.nome) + ', "familias": ' + J(e.familias) + ', "tipos": ' + J(e.tipos) + ', "frases": [\n' +
      e.frases.map(function(f){ return '   {"t": ' + J(f.t) + ', "s": ' + J(f.s) + '}'; }).join(',\n') + ']}';
  }).join(',\n') + '],\n "livrinhos": [\n';
  out += dados.livrinhos.map(function(l){
    return '  {"titulo": ' + J(l.titulo) + ', "ts": ' + J(l.ts) + ', "etapa": ' + J(l.etapa) + ', "publico": ' + J(l.publico) + ', "capa": ' + J(l.capa) + ', "paginas": [\n' +
      l.paginas.map(function(p){ return '   {"t": ' + J(p.t) + ', "s": ' + J(p.s) + ', "emoji": ' + J(p.emoji) + '}'; }).join(',\n') + ']}';
  }).join(',\n') + ']\n}\n';
  JSON.parse(out); fs.writeFileSync(ARQ, out);
  console.log('gravado com as sílabas.');
}
process.exit(erros.length ? 1 : 0);
