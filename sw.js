/* sw.js — "Usar o painel sem internet" (ativado só pela página sem-internet.html).
   Estratégia: REDE PRIMEIRO. Com internet, tudo vem do site, como sempre (a versão mais nova, e o botão
   Atualizar do painel continua funcionando); cada resposta boa também é guardada no cache.
   Sem internet, a página vem do cache. Nunca guarda arquivos de outros sites nem arquivos grandes (.docx, .zip…). */
'use strict';
var VERSAO = 'painel-offline-v1';
var PREFIXO = 'painel-offline-';
var GRANDES = /\.(docx?|zip|rar|7z|pdf|pptx?|xlsx?|odt|ods|odp|mp4|m4v|webm|mov|avi|mkv|iso|exe|dmg|apk)$/i;
var LIMITE = 5 * 1024 * 1024;   // respostas maiores que 5 MB não entram no cache

self.addEventListener('install', function(){ self.skipWaiting(); });

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ if (k.indexOf(PREFIXO) === 0 && k !== VERSAO) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

// a mesma página com ?v=… ou ?arquivo=… é o mesmo arquivo no servidor: guarda pelo endereço sem a parte depois do ?
function chave(url){
  var u = new URL(url);
  var p = u.origin + u.pathname;
  if (p.charAt(p.length - 1) === '/') p += 'index.html';
  return p;
}
function serve(req){
  if (req.method !== 'GET') return false;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return false;   // nunca de outros sites
  if (GRANDES.test(u.pathname)) return false;
  if (req.headers.get('range')) return false;            // pedaços de áudio e vídeo
  if (/\/sw\.js$/.test(u.pathname)) return false;
  return true;
}
function guardavel(resp){
  if (!resp || !resp.ok || resp.status !== 200 || resp.type !== 'basic') return false;
  var tam = +(resp.headers.get('content-length') || 0);
  return !(tam && tam > LIMITE);
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (!serve(req)) return;   // o navegador busca normalmente
  e.respondWith(fetch(req).then(function(resp){
    if (guardavel(resp)){
      var copia = resp.clone();
      e.waitUntil(caches.open(VERSAO).then(function(c){ return c.put(chave(req.url), copia); }).catch(function(){}));
    }
    return resp;
  }).catch(function(erro){
    return caches.open(VERSAO).then(function(c){ return c.match(chave(req.url)); }).then(function(r){
      if (r) return r;
      if (req.mode === 'navigate'){
        return new Response('<!DOCTYPE html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<body style="font-family:Arial,sans-serif;padding:24px;color:#2b2550"><h1>Sem internet</h1>' +
          '<p>Esta página não foi guardada para usar sem internet. Volte ao painel ou tente de novo quando a internet voltar.</p></body>',
          {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}});
      }
      throw erro;
    });
  }));
});

// a página sem-internet.html manda a lista de arquivos; a resposta (progresso) vai pela porta recebida
self.addEventListener('message', function(e){
  var d = e.data || {}, porta = e.ports && e.ports[0];
  function avisa(m){ try { if (porta) porta.postMessage(m); else if (e.source) e.source.postMessage(m); } catch (x) {} }
  if (d.tipo === 'versao'){ avisa({tipo: 'versao', versao: VERSAO}); return; }
  if (d.tipo !== 'guardar' || !(d.lista instanceof Array)) return;
  var lista = d.lista.filter(function(u){ try { return serve(new Request(u)); } catch (x) { return false; } });
  var total = lista.length, feitos = 0, bytes = 0, falhas = [], i = 0;
  e.waitUntil(caches.open(VERSAO).then(function(cache){
    function proximo(){
      if (i >= total) return Promise.resolve();
      var url = lista[i++];
      return fetch(url, {cache: 'no-cache'}).then(function(resp){
        if (!guardavel(resp)) throw new Error('status ' + resp.status);
        return resp.clone().blob().then(function(b){
          if (b.size > LIMITE) return;
          bytes += b.size;
          return cache.put(chave(url), resp);
        });
      }).catch(function(){ falhas.push(url); }).then(function(){
        feitos++;
        avisa({tipo: 'progresso', feitos: feitos, total: total, bytes: bytes, falhas: falhas.length});
        return proximo();
      });
    }
    var trabalhos = [];
    for (var n = 0; n < 4; n++) trabalhos.push(proximo());
    return Promise.all(trabalhos);
  }).then(function(){
    avisa({tipo: 'fim', feitos: feitos, total: total, bytes: bytes, falhas: falhas, versao: VERSAO});
  }, function(){
    avisa({tipo: 'erro'});
  }));
});
