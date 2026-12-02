/* silabas.js – base comum da alfabetização (ES5, funciona nos iPads antigos).
   • Silabas.carregar(cb): abre o banco de palavras com sílabas (dados/alfa-montar-silabas.json) e devolve a lista.
   • Silabas.familiaDe('CHA') → 'CH'; Silabas.familias(palavra) → ['C','LH'...]; Silabas.tipos(palavra) → ['simples'] etc.
   • Famílias já estudadas pela turma (as mesmas em todas as atividades): Silabas.estudadas(), Silabas.gravarEstudadas(lista),
     Silabas.soEstudadas(palavra) → true quando todas as sílabas da palavra são de famílias já estudadas (vogais sempre valem).
   • Silabas.FAMILIAS (ordem sugerida para o ano) e Silabas.TIPOS (rótulos). */
(function(){
  'use strict';
  var S = {};
  S.FAMILIAS = ['P', 'B', 'T', 'D', 'M', 'N', 'L', 'F', 'V', 'C', 'G', 'R', 'S', 'J', 'Z', 'X', 'H', 'QU', 'GU', 'CH', 'LH', 'NH'];
  S.TIPOS = [
    ['simples', 'Só sílabas simples (BO-LA, PA-TO)'],
    ['chlhnh', 'CH, LH, NH (CHU-VA, FI-LHO, NI-NHO)'],
    ['qugu', 'QU e GU (QUEI-JO, GUI-TAR-RA)'],
    ['rrss', 'RR e SS (CAR-RO, PÁS-SA-RO)'],
    ['encontro', 'Encontros BR, CR, PL… (PRA-TO, BLU-SA)'],
    ['final', 'R, L, S ou Z no fim da sílaba (MAR, SOL, LÁ-PIS)'],
    ['nasal', 'Sílabas nasais: M, N, Ã (CAN-TO, POM-BO, MÃO)'],
    ['ditongo', 'Ditongos: AI, EI, OU, ÃO (PEI-XE, CHA-PÉU)']];
  var ACENTOS = {'Á': 'A', 'À': 'A', 'Â': 'A', 'Ã': 'A', 'É': 'E', 'Ê': 'E', 'Í': 'I', 'Ó': 'O', 'Ô': 'O', 'Õ': 'O', 'Ú': 'U', 'Ü': 'U', 'Ç': 'C'};
  S.semAcento = function(t){ t = String(t || '').toUpperCase(); var r = ''; for (var i = 0; i < t.length; i++) r += ACENTOS[t.charAt(i)] || t.charAt(i); return r; };
  S.familiaDe = function(sil){
    var b = S.semAcento(sil);
    var m = /^(CH|LH|NH|QU)/.exec(b); if (m) return m[1];
    if (/^GU[EI]/.test(b)) return 'GU';
    m = /^[BCDFGHJKLMNPRSTVWXZ]/.exec(b); return m ? m[0] : null;
  };
  S.familias = function(p){ var f = [], i, x; for (i = 0; i < p.partes.length; i++){ x = S.familiaDe(p.partes[i]); if (x && f.indexOf(x) < 0) f.push(x); } return f; };
  S.tipos = function(p){
    var t = [], pal = S.semAcento(p.palavra), i, s, b;
    function add(k){ if (t.indexOf(k) < 0) t.push(k); }
    for (i = 0; i < p.partes.length; i++){
      s = String(p.partes[i]).toUpperCase(); b = S.semAcento(s);
      if (/^[BCDFGHJLMNPRSTVXZ]?[AEIOU]$/.test(b)) continue;
      if (/^(CH|LH|NH)/.test(b)) add('chlhnh');
      if (/^(QU|GU[EI])/.test(b)) add('qugu');
      if (/^[BCDFGPTV][RL]/.test(b)) add('encontro');
      if (/[AEIOU][RLSZX]$/.test(b)) add('final');
      if (/[AEIOU][MN]$/.test(b) || /[ÃÕ]/.test(s)) add('nasal');
      if (/[AEIOU][AEIOU]/.test(b.replace(/QU/g, 'Q').replace(/GU/g, 'G'))) add('ditongo');
    }
    if (/RR|SS/.test(pal)) add('rrss');
    if (!t.length) t.push('simples');
    return t;
  };
  S.estudadas = function(){ try { var l = JSON.parse(localStorage.getItem('alfa_familias_estudadas') || 'null'); return l instanceof Array ? l : []; } catch (e) { return []; } };
  S.gravarEstudadas = function(l){ try { localStorage.setItem('alfa_familias_estudadas', JSON.stringify(l)); } catch (e) {} };
  S.soEstudadas = function(p, lista){
    lista = lista || S.estudadas(); var f = S.familias(p);
    for (var i = 0; i < f.length; i++) if (lista.indexOf(f[i]) < 0) return false;
    return true;
  };
  S.filtrar = function(l, op){   // op: {familia, tipo, estudadas: true}
    op = op || {}; var est = op.estudadas ? S.estudadas() : null;
    return l.filter(function(p){
      if (op.familia && S.familias(p).indexOf(op.familia) < 0) return false;
      if (op.tipo && S.tipos(p).indexOf(op.tipo) < 0) return false;
      if (est && !S.soEstudadas(p, est)) return false;
      return true;
    });
  };
  var banco = null;
  S.carregar = function(cb){
    if (banco) return cb(banco);
    var x = new XMLHttpRequest(); x.open('GET', 'dados/alfa-montar-silabas.json', true);
    x.onreadystatechange = function(){ if (x.readyState !== 4) return; try { banco = JSON.parse(x.responseText).palavras || []; } catch (e) { banco = []; } cb(banco); };
    x.send();
  };
  window.Silabas = S;
})();
