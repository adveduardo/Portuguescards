/* Roda o modelo de fonemas fora da tela, para o site não travar. O áudio nunca sai do aparelho. */
'use strict';
var ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
var BASE = 'https://huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX/resolve/c69750f5043e5e1f8a71ab95dd3b98338c280c92/';
var GUARDA = 'esp-sons-v1';
var pronto = null, vocab = null;
importScripts('espanhol-fonemas.js?v=1');

function avisa(m) { self.postMessage(m); }
function baixar(url, rotulo) {
  return caches.open(GUARDA).then(function (c) {
    return c.match(url).then(function (ja) {
      if (ja) return ja.arrayBuffer();
      return fetch(url).then(function (r) {
        if (!r.ok || !r.body) throw new Error('baixar ' + r.status);
        var total = +r.headers.get('content-length') || 196911845, lidos = 0, ultimo = 0, leitor = r.body.getReader(), buf = new Uint8Array(total);
        function mais() {
          return leitor.read().then(function (x) {
            if (x.done) return buf.buffer.byteLength === lidos ? buf.buffer : buf.slice(0, lidos).buffer;
            if (lidos + x.value.length > buf.length) { var maior = new Uint8Array((lidos + x.value.length) * 1.2 | 0); maior.set(buf.subarray(0, lidos)); buf = maior; }
            buf.set(x.value, lidos); lidos += x.value.length;
            var pc = Math.min(100, Math.round(100 * lidos / total));
            if (rotulo && pc !== ultimo) { ultimo = pc; avisa({tipo: 'baixando', pc: pc}); }
            return mais();
          });
        }
        return mais().then(function (dados) {
          // sem espaço para guardar: usa assim mesmo e baixa de novo da próxima vez
          return c.put(url, new Response(dados, {headers: {'Content-Type': 'application/octet-stream'}})).catch(function () { avisa({tipo: 'semEspaco'}); }).then(function () { return dados; });
        });
      });
    });
  });
}
function carrega() {
  if (!pronto) pronto = Promise.resolve().then(function () {
    importScripts(ORT + 'ort.wasm.min.js');
    self.ort.env.wasm.wasmPaths = ORT;
    self.ort.env.wasm.numThreads = 1;
    return baixar(BASE + 'vocab.json');
  }).then(function (v) {
    vocab = JSON.parse(new TextDecoder().decode(v));
    return baixar(BASE + 'onnx/model_q4f16.onnx', true);
  }).then(function (m) {
    avisa({tipo: 'abrindo'});
    return self.ort.InferenceSession.create(new Uint8Array(m), {executionProviders: ['wasm']});
  }).catch(function (e) { pronto = null; throw e; });
  return pronto;
}
self.onmessage = function (ev) {
  var d = ev.data;
  carrega().then(function (sessao) {
    var p = self.EspFonemas.preparar(d.audio);
    if (p.pico < 0.02 || p.segundos < 0.4) return avisa({tipo: 'mudo', id: d.id});
    avisa({tipo: 'ouvindo', id: d.id});
    return sessao.run({input_values: new self.ort.Tensor('float32', p.x, [1, p.x.length])}).then(function (r) {
      var l = r.logits;
      avisa({tipo: 'resultado', id: d.id, r: self.EspFonemas.avaliar(l.data, l.dims[1], l.dims[2], vocab, d.frase)});
    });
  }).catch(function (e) { avisa({tipo: 'falhou', id: d.id, msg: String(e && e.message || e)}); });
};
