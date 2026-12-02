/* Utilidades das telas do projetor (Stop e Quiz ao Vivo). */
(function(){
'use strict';
const AV = {};
let somLigado = true, ac;
try { somLigado = localStorage.getItem('painel_som') !== '0'; } catch (e) {}   // a escolha de som vale para todas as atividades deste aparelho

AV.esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let timerAviso;
AV.avisar = t => {
  let a = document.getElementById('avAviso');
  if (!a){ a = document.createElement('div'); a.id = 'avAviso'; document.body.appendChild(a); }
  a.textContent = t; a.classList.add('mostrar');
  clearTimeout(timerAviso); timerAviso = setTimeout(() => a.classList.remove('mostrar'), 3200);
};

AV.mostrarTela = id => {
  document.querySelectorAll('.tela').forEach(t => t.classList.toggle('ativa', t.id === id));
  window.scrollTo(0, 0);
};

AV.urlJogar = () => location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, 'jogar.html');

// ---------- sons ----------
const pintarSom = b => {
  const grande = b.classList.contains('avSomGrande');
  b.textContent = grande ? (somLigado ? '🔊 Som ligado' : '🔇 Som desligado') : (somLigado ? '🔊' : '🔇');
  b.title = somLigado ? 'Desligar o som e a voz' : 'Ligar o som e a voz';
  b.setAttribute('aria-pressed', String(!somLigado));
  b.classList.toggle('desligado', !somLigado);
};
Object.defineProperty(AV, 'som', {get: () => somLigado, set: v => {
  somLigado = !!v;
  try { localStorage.setItem('painel_som', somLigado ? '1' : '0'); } catch (e) {}
  if (!somLigado) try { speechSynthesis.cancel(); } catch (e) {}
  document.querySelectorAll('#chkSom').forEach(c => { c.checked = somLigado; });
  document.querySelectorAll('.avSom').forEach(pintarSom);
}});
// Botão 🔊/🔇: AV.botaoSom(lugar) (pequeno) ou AV.botaoSom(lugar, true) ("🔊 Som ligado")
AV.botaoSom = (lugar, grande) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'avSom' + (grande ? ' avSomGrande' : '');
  b.onclick = () => { AV.som = !AV.som; };
  pintarSom(b);
  if (lugar) lugar.appendChild(b);
  return b;
};
// Barra fixa no alto para mudar de rodada: ⏮️ Voltar · números (ir direto) · ⏭️ Pular · 🔊
// AV.barraNavegacao({lugar, total(), atual(), estado(i) → 'ok' | 'erro' | 'pulou' | '', irPara(i, avancando), respondida(), legenda})
AV.barraNavegacao = op => {
  const caixa = document.createElement('div');
  caixa.innerHTML = '<div class="avNav"><button type="button" class="avNavVoltar" title="Voltar (seta ←)">⏮️ <span class="txt">Voltar</span></button>' +
    '<div class="avMapa" aria-label="Toque num número para ir direto"></div>' +
    '<button type="button" class="avNavPular" title="Pular; dá para voltar depois (seta →)">⏭️ <span class="txt">Pular</span></button><span class="avNavSom"></span></div>' +
    '<div class="avLegenda">' + (op.legendaHtml || (op.legenda ? AV.esc(op.legenda) : 'Toque num número para ir direto · <i class="avPonto ok"></i> acertou · <i class="avPonto erro"></i> errou · <i class="avPonto pulou"></i> pulada (dá para voltar)')) + '</div>';
  op.lugar.appendChild(caixa);
  const mapa = caixa.querySelector('.avMapa'), voltar = caixa.querySelector('.avNavVoltar'), pular = caixa.querySelector('.avNavPular');
  AV.botaoSom(caixa.querySelector('.avNavSom'));
  voltar.onclick = () => op.irPara(op.atual() - 1, false);
  pular.onclick = () => op.irPara(op.atual() + 1, true);
  const atualizar = () => {
    const n = op.total(), i0 = op.atual(), ultimo = i0 === n - 1;
    voltar.disabled = i0 === 0;
    pular.innerHTML = ultimo ? '🏁 <span class="txt">Fim</span>' : '⏭️ <span class="txt">' + (op.respondida && op.respondida() ? 'Avançar' : 'Pular') + '</span>';
    let h = '';
    for (let i = 0; i < n; i++) h += `<button type="button" class="${op.estado(i) || ''}${i === i0 ? ' atual' : ''}" data-i="${i}">${i + 1}</button>`;
    mapa.innerHTML = h;
    mapa.querySelectorAll('button').forEach(b => b.onclick = () => { const k = +b.dataset.i; if (k !== op.atual()) op.irPara(k, k > op.atual()); });
    const at = mapa.querySelector('.atual'); if (at) try { at.scrollIntoView({block: 'nearest', inline: 'center'}); } catch (e) {}
  };
  return {atualizar};
};
// Pular e voltar nos jogos de "fila" (o proxima() do jogo tira a próxima rodada da fila).
// const R = AV.rodadas({lugar, total, mostrar(i), placar, aoAvancar, girarVez, btnProxima, btnPuladas, telaJogo})
//   mostrar(i): o jogo monta a fila a partir da rodada i e chama o seu proxima() (i = total leva ao fim)
//   R.ir(i, avancando) · R.idx · R.noFim() · R.valePonto() · R.marcarFeito()
// A rodada conta como feita quando o botão "Próxima" aparece (ou quando o jogo chama R.marcarFeito()).
// Rodada já feita pode ser refeita, mas não vale ponto de novo.
AV.rodadas = op => {
  const lugar = op.lugar;
  const r = {idx: 0, total: op.total, iniciado: false, telaJogo: op.telaJogo || 'tJogo', automatico: !!op.btnProxima,
    est: Array.from({length: op.total}, () => ({feito: false, pulada: false, jaFeito: false}))};
  lugar._rodadas = r;
  if (!lugar._nav){
    lugar._nav = AV.barraNavegacao({lugar, total: () => lugar._rodadas.total, atual: () => lugar._rodadas.idx,
      irPara: (i, av) => lugar._rodadas.ir(i, av),
      respondida: () => { const x = lugar._rodadas; return !!x.est[x.idx] && x.est[x.idx].feito; },
      estado: i => { const e = lugar._rodadas.est[i]; return e.feito ? 'ok' : e.pulada ? 'pulou' : ''; },
      legendaHtml: 'Toque num número para ir direto · <i class="avPonto ok"></i> feita · <i class="avPonto pulou"></i> pulada (dá para voltar)'});
    const aviso = document.createElement('div'); aviso.className = 'avRefazer'; aviso.hidden = true;
    aviso.textContent = '✅ Esta rodada já foi feita: dá para refazer, mas não vale ponto de novo.';
    lugar.appendChild(aviso); lugar._aviso = aviso;
    document.addEventListener('keydown', e => {
      const x = lugar._rodadas, tela = document.getElementById(x.telaJogo);
      if (!tela || !tela.classList.contains('ativa') || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); x.ir(x.idx + 1, true); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); x.ir(x.idx - 1, false); }
    });
  }
  r.valePonto = () => !r.est[r.idx] || !r.est[r.idx].jaFeito;
  if (op.placar){ const orig = op.placar.pontuar.bind(op.placar); op.placar.pontuar = (...a) => { if (r.valePonto()) return orig(...a); }; }
  r.marcarFeito = () => { const e = r.est[r.idx]; if (e){ e.feito = true; e.pulada = false; } lugar._nav.atualizar(); };
  if (op.btnProxima && !op.btnProxima._observado){
    op.btnProxima._observado = true;
    new MutationObserver(() => { const x = lugar._rodadas; if (!op.btnProxima.hidden && x.automatico && x.iniciado) x.marcarFeito(); })
      .observe(op.btnProxima, {attributes: true, attributeFilter: ['hidden']});
  }
  r.ir = (novo, avancando) => {
    if (novo < 0) return;
    const e = r.est[r.idx];
    if (r.iniciado && e && !e.feito && novo !== r.idx) e.pulada = true;
    if (avancando && r.iniciado){ if (op.placar && op.girarVez !== false) op.placar.proxima(); if (op.aoAvancar) op.aoAvancar(); }
    if (novo >= r.total){ lugar._aviso.hidden = true; op.mostrar(r.total); return; }
    r.iniciado = true; r.idx = novo; r.est[novo].jaFeito = r.est[novo].feito;
    lugar._aviso.hidden = !r.est[novo].jaFeito;
    op.mostrar(novo);
    lugar._nav.atualizar();
  };
  r.noFim = () => {
    const b = op.btnPuladas; if (!b) return;
    const faltam = r.est.filter(e => !e.feito).length;
    b.hidden = !faltam; b.textContent = `↩️ Voltar às não respondidas (${faltam})`;
    b.onclick = () => { const p = r.est.findIndex(e => !e.feito); if (p < 0) return; AV.mostrarTela(r.telaJogo); r.ir(p, false); };
  };
  return r;
};
// a caixinha "Sons e voz" de cada atividade passa a lembrar a última escolha
const ligarCaixaSom = () => document.querySelectorAll('#chkSom').forEach(c => {
  c.checked = somLigado;
  if (!c.dataset.avSom){ c.dataset.avSom = '1'; c.addEventListener('change', () => { AV.som = c.checked; }); }
});
ligarCaixaSom();
document.addEventListener('DOMContentLoaded', ligarCaixaSom);
AV.tom = (freq, dur = .12, tipo = 'triangle', vol = .15, atraso = 0, freqFim) => {
  if (!somLigado) return;
  if (window.PAINEL_CALMO){ tipo = 'sine'; vol *= .35; }   // visual calmo: sons mais baixos e suaves
  try{
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + atraso;
    o.type = tipo; o.frequency.setValueAtTime(freq, t0);
    if (freqFim) o.frequency.linearRampToValueAtTime(freqFim, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .02);
  }catch(e){}
};
AV.fanfarra = () => [523,659,784,1047].forEach((f, i) => AV.tom(f, .22, 'triangle', .18, i * .1));
AV.sirene = () => { for (let i = 0; i < 2; i++){ AV.tom(600, .4, 'sawtooth', .12, i * .8, 1200); AV.tom(1200, .4, 'sawtooth', .12, i * .8 + .4, 600); } };
AV.erro = () => { AV.tom(240, .25, 'sawtooth', .07); AV.tom(180, .3, 'sawtooth', .07, .15); };
AV.tique = () => AV.tom(1000, .04, 'square', .05);
// Idioma da voz: o JSON da atividade pode trazer "idioma": "en-US" (padrão: português)
AV.idioma = 'pt-BR';
AV.vozPara = lang => {
  const vs = speechSynthesis.getVoices(), alvo = String(lang).replace('_', '-').toLowerCase(), base = alvo.slice(0, 2);
  return vs.find(v => String(v.lang).replace('_', '-').toLowerCase() === alvo) || vs.find(v => String(v.lang).toLowerCase().startsWith(base)) || null;
};
// AV.falar('texto') ou AV.falar('texto', 'pt-BR') ou AV.falar([{t: 'Isso!', l: 'pt-BR'}, {t: 'apple'}])
AV.falar = (t, idioma) => {
  if (!somLigado || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  // tira os emojis (a voz leria "rosto de cachorro" e entregaria a resposta)
  const semEmoji = x => String(x).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, '').replace(/\s+/g, ' ').trim();
  const partes = (Array.isArray(t) ? t : [{t, l: idioma}]).map(p => p && p.t ? {t: semEmoji(p.t), l: p.l} : null);
  partes.filter(p => p && p.t).forEach(p => {
    const lang = p.l || AV.idioma || 'pt-BR';
    const u = new SpeechSynthesisUtterance(p.t); u.lang = lang; u.rate = .95;
    const v = AV.vozPara(lang); if (v) u.voice = v;
    speechSynthesis.speak(u);
  });
};
AV.confete = () => {
  if (window.PAINEL_CALMO) return;
  const itens = ['⭐','🎉','✨','🌟','🎈','🏆'];
  for (let i = 0; i < 30; i++){
    const s = document.createElement('span'); s.className = 'avConfete'; s.textContent = itens[i % itens.length];
    s.style.setProperty('--dx', (Math.random()*900-450)+'px'); s.style.setProperty('--dy', (Math.random()*600-300)+'px');
    s.style.setProperty('--rot', (Math.random()*720-360)+'deg');
    document.body.appendChild(s); setTimeout(() => s.remove(), 1500);
  }
};

// ---------- copiar e colar JSON ----------
(() => {
  const css = document.createElement('style');
  css.textContent = `
    #avCaixaJson{position:fixed;inset:0;background:#0008;display:none;align-items:center;justify-content:center;z-index:60;padding:14px}
    #avCaixaJson.mostrar{display:flex}
    #avCaixaJson .avCaixa{background:#fff;color:#243049;border-radius:22px;padding:16px 20px;width:min(920px,100%);max-height:94vh;display:flex;flex-direction:column;box-shadow:0 10px 30px #0005}
    #avCaixaJson h2{margin:0 0 4px;text-align:left}
    #avCaixaJson .avCaixaDica{margin:0 0 8px;opacity:.8}
    #avCaixaJson textarea{flex:1;min-height:320px;font-family:Consolas,"Courier New",monospace;font-size:.95rem;border:2px solid #ccd;border-radius:12px;padding:10px;resize:vertical;width:100%;box-sizing:border-box}
    #avCaixaJson .avCaixaMsg{min-height:1.4em;margin:8px 0 2px;font-weight:bold}
    #avCaixaJson .avCaixaMsg.erro{color:#c0392b}
    #avCaixaJson .linha{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;margin-top:6px}`;
  document.head.appendChild(css);
})();
// Copia um texto; se o navegador não deixar, mostra o texto numa caixa para copiar à mão
AV.copiarTexto = (texto, aviso = '📋 Copiado!') => {
  const semApi = () => {
    const t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select();
    let ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
    t.remove(); return ok;
  };
  const mostrar = () => AV.abrirCaixaJson({titulo: '📋 Copie o texto abaixo', dica: 'O navegador não deixou copiar sozinho. Selecione tudo (Ctrl+A) e copie (Ctrl+C).', texto, soLeitura: true});
  if (navigator.clipboard && window.isSecureContext)
    navigator.clipboard.writeText(texto).then(() => AV.avisar(aviso)).catch(() => { if (semApi()) AV.avisar(aviso); else mostrar(); });
  else if (semApi()) AV.avisar(aviso); else mostrar();
};
// Lê o JSON colado: aceita o texto com ```json em volta (como as IAs respondem) e aspas “curvas” do Word
AV.lerJSONColado = texto => {
  let t = String(texto || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  const tentar = s => { try{ return {ok: true, d: JSON.parse(s)}; }catch(e){ return {ok: false, e}; } };
  let r = tentar(t);
  if (!r.ok){
    const ini = t.search(/[[{]/), fim = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (ini >= 0 && fim > ini){ const r2 = tentar(t.slice(ini, fim + 1)); if (r2.ok) return r2.d; }
    const r3 = tentar(t.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'")); if (r3.ok) return r3.d;
    const m = /position (\d+)/.exec(r.e.message) || /line (\d+)/.exec(r.e.message);
    const linha = m ? (/line/.test(m[0]) ? +m[1] : t.slice(0, +m[1]).split('\n').length) : 0;
    throw new Error((linha ? `O JSON tem um erro perto da linha ${linha}. ` : 'Esse texto não é um JSON válido. ') + 'Confira as vírgulas, as aspas e as chaves { }.');
  }
  return r.d;
};
AV.abrirCaixaJson = ({titulo, dica = '', texto = '', soLeitura = false, aoUsar}) => {
  let c = document.getElementById('avCaixaJson');
  if (!c){
    c = document.createElement('div'); c.id = 'avCaixaJson';
    c.innerHTML = `<div class="avCaixa"><h2></h2><p class="avCaixaDica"></p><textarea spellcheck="false"></textarea><div class="avCaixaMsg"></div>
      <div class="linha"><button type="button" class="avCopiar">📋 Copiar</button><button type="button" class="avFechar">Fechar</button><button type="button" class="principal avUsar">✅ Usar este JSON</button></div></div>`;
    document.body.appendChild(c);
    c.addEventListener('click', e => { if (e.target === c) c.classList.remove('mostrar'); });
    c.querySelector('.avFechar').onclick = () => c.classList.remove('mostrar');
  }
  const ta = c.querySelector('textarea'), msg = c.querySelector('.avCaixaMsg');
  c.querySelector('h2').textContent = titulo; c.querySelector('.avCaixaDica').textContent = dica;
  ta.value = texto; ta.readOnly = soLeitura; msg.textContent = ''; msg.className = 'avCaixaMsg';
  c.querySelector('.avUsar').hidden = soLeitura;
  c.querySelector('.avCopiar').hidden = !soLeitura;
  c.querySelector('.avCopiar').onclick = () => { ta.select(); let ok = false; try{ ok = document.execCommand('copy'); }catch(e){} msg.textContent = ok ? '📋 Copiado!' : 'Use Ctrl+C para copiar o texto selecionado.'; };
  c.querySelector('.avUsar').onclick = () => {
    let d;
    try{ d = AV.lerJSONColado(ta.value); }catch(e){ msg.textContent = '❌ ' + e.message; msg.className = 'avCaixaMsg erro'; return; }
    c.classList.remove('mostrar');
    if (aoUsar) aoUsar(d);
  };
  c.classList.add('mostrar');
  setTimeout(() => { ta.focus(); if (soLeitura) ta.select(); }, 50);
};

// ---------- arquivos JSON ----------
AV.baixarArquivo = (url, nome) => {
  fetch(url).then(r => r.blob()).then(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
  }).catch(() => AV.avisar('Não foi possível baixar o modelo.'));
};
AV.prepararSeletorJson = ({tipo, tipos, select, botaoAbrir, input, aoCarregar: aoCarregarOriginal}) => {
  let ultimo = null;   // o último JSON carregado (para copiar quando não houver modelo)
  const aoCarregar = (d, origem) => { ultimo = d; AV.idioma = d && typeof d.idioma === 'string' && d.idioma ? d.idioma : 'pt-BR'; return aoCarregarOriginal(d, origem); };
  const listaTipos = tipos || [tipo];
  const CHAVE = 'aovivo_json_' + listaTipos[0];
  const carregarUrl = arq => fetch('dados/' + arq + '?v=' + Date.now()).then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(d => aoCarregar(d)).catch(() => AV.avisar('Não foi possível abrir dados/' + arq));
  const opcaoLocal = () => {
    let salvo = null; try{ salvo = JSON.parse(localStorage.getItem(CHAVE)); }catch(e){}
    if (!salvo) return;
    let o = select.querySelector('option[value="__local"]');
    if (!o){ o = document.createElement('option'); o.value = '__local'; select.appendChild(o); }
    o.textContent = '📂 ' + (salvo.titulo || 'Arquivo aberto do computador');
  };
  select.onchange = () => {
    if (select.value === '__local'){
      try{ aoCarregar(JSON.parse(localStorage.getItem(CHAVE)), 'aberto do computador'); }catch(e){}
    } else carregarUrl(select.value);
  };
  fetch('dados/indice.json?v=' + Date.now()).then(r => r.json()).then(ind => {
    listaTipos.forEach(t => (ind[t] || []).forEach(e => {
      if (select.querySelector(`option[value="${e.arquivo}"]`)) return;
      const o = document.createElement('option'); o.value = e.arquivo; o.textContent = e.titulo || e.arquivo; select.appendChild(o);
    }));
  }).catch(() => {
    const o = document.createElement('option'); o.value = listaTipos[0] + '-padrao.json'; o.textContent = 'Modelo padrão'; select.appendChild(o);
  }).finally(() => {
    opcaoLocal();
    // o endereço pode pedir um arquivo específico: jogo.html?arquivo=nome.json
    const pedido = new URLSearchParams(location.search).get('arquivo');
    if (pedido && /^[\w.-]+\.json$/.test(pedido)){
      if (!select.querySelector(`option[value="${pedido}"]`)){
        const o = document.createElement('option'); o.value = pedido; o.textContent = pedido; select.appendChild(o);
      }
      select.value = pedido;
    }
    // jogo.html?usar=local: abre o JSON guardado neste navegador (ex.: gerado no Banco da alfabetização)
    if (new URLSearchParams(location.search).get('usar') === 'local' && select.querySelector('option[value="__local"]')) select.value = '__local';
    if (select.options.length) select.onchange();
  });
  // JSON aberto do computador ou colado: fica guardado neste navegador como "📂 ..."
  const usarObjeto = (d, origem) => {
    try{ localStorage.setItem(CHAVE, JSON.stringify(d)); }catch(err){}
    opcaoLocal(); select.value = '__local';
    aoCarregar(d, origem);
  };
  botaoAbrir.onclick = () => input.click();
  input.onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let d;
      try{ d = JSON.parse(r.result); }catch(err){ return AV.avisar('Esse arquivo não é um JSON válido.'); }
      usarObjeto(d, f.name);
    };
    r.readAsText(f); e.target.value = '';
  };
  // 📋 Colar JSON (copiado de um e-mail, de um documento ou de uma IA)
  if (!botaoAbrir.parentNode.querySelector('.avBtnColar')){
    const bc = document.createElement('button'); bc.type = 'button'; bc.className = 'avBtnColar'; bc.textContent = '📋 Colar JSON';
    botaoAbrir.insertAdjacentElement('afterend', bc);
    bc.onclick = () => AV.abrirCaixaJson({titulo: '📋 Colar JSON',
      dica: 'Cole aqui o JSON (Ctrl+V, ou toque e segure → Colar) e clique em "Usar este JSON". Ele fica guardado neste navegador.',
      aoUsar: d => { usarObjeto(d, 'JSON colado'); AV.avisar('✅ JSON colado e carregado.'); }});
  }
  // 📋 Copiar o modelo: ao lado de "Baixar o modelo", copia o mesmo arquivo do modelo
  const bm = document.getElementById('btnModelo');
  if (bm && !document.getElementById('avBtnCopiarModelo')){
    const bcm = document.createElement('button'); bcm.type = 'button'; bcm.id = 'avBtnCopiarModelo'; bcm.textContent = '📋 Copiar o modelo';
    bm.insertAdjacentElement('afterend', bcm);
    const AVISO = '📋 Modelo copiado! Cole num editor de texto (ou numa IA), troque o conteúdo e depois use "📋 Colar JSON".';
    bcm.onclick = () => {
      let url = null; const original = AV.baixarArquivo;
      AV.baixarArquivo = u => { url = u; };            // descobre qual arquivo o "Baixar o modelo" usaria
      try{ if (bm.onclick) bm.onclick(); }catch(e){} finally { AV.baixarArquivo = original; }
      const copiarUltimo = () => ultimo ? AV.copiarTexto(JSON.stringify(ultimo, null, 2), AVISO) : AV.avisar('Carregue um JSON primeiro.');
      if (!url) return copiarUltimo();
      fetch(url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now()).then(r => { if (!r.ok) throw 0; return r.text(); })
        .then(t => AV.copiarTexto(t.trim(), AVISO)).catch(copiarUltimo);
    };
  }
};

// ---------- grupos e placar ----------
AV.desenharGrupos = (el, grupos, aoRemover, totais) => {
  const ids = Object.keys(grupos || {});
  el.innerHTML = '';
  ids.forEach(id => {
    const g = grupos[id];
    const d = document.createElement('div'); d.className = 'grupoChip'; d.style.background = g.cor;
    d.innerHTML = `<span class="e">${AV.esc(g.emoji)}</span><span>${AV.esc(g.nome)}${totais && totais[id] ? `<small>${totais[id]} pts</small>` : ''}</span>`;
    if (aoRemover){
      const x = document.createElement('button'); x.textContent = '✖'; x.title = 'Tirar este grupo';
      x.onclick = () => { if (confirm(`Tirar a equipe ${g.nome} da sala?`)) aoRemover(id); };
      d.appendChild(x);
    }
    el.appendChild(d);
  });
};
// Grupos na ordem em que entraram na sala
AV.ordemGrupos = grupos => Object.keys(grupos || {}).sort((a, b) => ((grupos[a].entrou || 0) - (grupos[b].entrou || 0)));
AV.mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

AV.posicoes = totais => {
  const ord = Object.keys(totais).sort((a, b) => totais[b] - totais[a]);
  const pos = {}; let ult = null, p = 0;
  ord.forEach((id, i) => { if (totais[id] !== ult){ p = i + 1; ult = totais[id]; } pos[id] = p; });
  return pos;
};
AV.desenharRanking = (el, grupos, totais, daRodada, final) => {
  const ids = Object.keys(grupos).concat(Object.keys(totais).filter(id => !grupos[id]));
  const unicos = [...new Set(ids)];
  unicos.forEach(id => { if (totais[id] == null) totais[id] = 0; });
  const pos = AV.posicoes(Object.fromEntries(unicos.map(id => [id, totais[id]])));
  const max = Math.max(1, ...unicos.map(id => totais[id]));
  const medalha = p => p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p + 'º';
  el.innerHTML = unicos.sort((a, b) => totais[b] - totais[a]).map((id, i) => {
    const g = grupos[id] || {nome: id, emoji: '❔', cor: '#999'};
    return `<div class="linhaRank ${final && pos[id] === 1 ? 'campeao' : ''}" style="animation-delay:${i * .12}s">
      <span class="pos">${medalha(pos[id])}</span>
      <span class="nomeRank">${AV.esc(g.emoji + ' ' + g.nome)}</span>
      <span class="barraRank"><span style="width:${totais[id] / max * 100}%;background:${g.cor}"></span></span>
      <span class="pts">${totais[id]}${daRodada && daRodada[id] != null ? `<small>+${daRodada[id]}</small>` : ''}</span></div>`;
  }).join('');
};

// ---------- conexão ----------
AV.iniciarConexao = el => {
  Rede.aoMudarConexao = ok => { const a = document.getElementById('conexaoAviso'); if (a) a.style.display = ok ? 'none' : 'block'; };
  Rede.iniciar(modo => {
    const regras = `{
  "rules": {
    "salas": {
      ".read": true,
      "$sala": { ".write": true }
    }
  }
}`;
    el.innerHTML = (modo === 'firebase'
      ? `<div class="status ok">🟢 Banco de dados conectado. Os iPads podem entrar.</div>`
      : `<div class="status teste">🟡 <b>Modo teste</b>: o banco de dados ainda não foi configurado. Por enquanto o jogo só funciona entre abas <b>deste computador</b> (abra o jogar.html em outra aba para experimentar).</div>`) +
      `<details ${modo === 'firebase' ? '' : 'open'}><summary>⚙️ Como configurar o banco de dados (Firebase, gratuito)</summary>
        <ol>
          <li>Entre em <b>console.firebase.google.com</b> com uma conta Google e clique em <b>Criar projeto</b> (ex.: <i>painel-aula</i>). O Google Analytics pode ficar desligado.</li>
          <li>No menu, abra <b>Realtime Database</b> → <b>Criar banco de dados</b> → escolha o local (Estados Unidos) → <b>Iniciar no modo bloqueado</b>.</li>
          <li>Na aba <b>Regras</b>, apague tudo, cole o texto abaixo e clique em <b>Publicar</b>:
            <pre>${AV.esc(regras)}</pre></li>
          <li>Copie o endereço que aparece no topo da aba <b>Dados</b> (algo como <i>https://painel-aula-default-rtdb.firebaseio.com</i>).</li>
          <li>Coloque esse endereço no arquivo <b>rede-config.json</b> do projeto, para valer em todos os aparelhos (o Claude pode fazer isso para você).
            Para testar agora só neste computador, cole aqui:
            <div class="linha" style="justify-content:flex-start"><input type="text" id="inEndereco" placeholder="https://....firebaseio.com" style="flex:1;min-width:240px">
            <button id="btnEndereco">Usar neste computador</button></div></li>
        </ol>
        <p class="dica">Os dados de cada sala são apagados quando você clica em "Encerrar sala".</p>
      </details>`;
    const b = el.querySelector('#btnEndereco');
    if (b) b.onclick = () => { Rede.definirEnderecoLocal(el.querySelector('#inEndereco').value.trim()); location.reload(); };
    const i = el.querySelector('#inEndereco'); if (i && modo === 'firebase') i.value = Rede.base;
  });
};

// ---------- link curto para os alunos copiarem do quadro ----------
// Toda tela que mostra o endereço (#urlJogar) ganha o botão "✂️ Link curto". O is.gd (gratuito, sem conta)
// devolve algo como is.gd/04821 (o is.gd pede no mínimo 5 caracteres, por isso o 0 na frente do código), que abre o jogar.html já com o código da sala preenchido.
// "✏️ Meu link" guarda um link curto do próprio professor (bit.ly, TinyURL…) no lugar do is.gd.
// A escolha fica neste computador: nas próximas salas o link curto já aparece sozinho.
const LINK = {modo: 'painel_link_modo', meu: 'painel_link_meu', guardados: 'painel_links_curtos'};
const lsLer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsGravar = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
const semProtocolo = u => String(u || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
const mesmoEndereco = (a, b) => {
  const n = u => { let t = String(u || '').replace(/&amp;/g, '&'); try { t = decodeURIComponent(t); } catch (e) {} return semProtocolo(t); };
  return n(a) !== '' && n(a) === n(b);
};
let nLink = 0;
// pede ao is.gd com JSONP (funciona sem permissão especial do site); se o JSONP não responder, tenta fetch
const pedirJsonp = url => new Promise((ok, falha) => {
  const nome = 'avLinkCurto' + (++nLink) + '_' + Date.now().toString(36), s = document.createElement('script');
  let fim = false, relogio = null;
  const acabar = (erro, dados) => {
    if (fim) return;
    fim = true; clearTimeout(relogio);
    window[nome] = () => {};   // resposta atrasada não vira erro
    s.remove();
    if (erro) falha(erro); else ok(dados || {});
  };
  window[nome] = dados => acabar(null, dados);
  s.onerror = () => acabar(new Error('rede'));
  s.onload = () => setTimeout(() => acabar(new Error('sem-jsonp')), 30);
  relogio = setTimeout(() => acabar(new Error('tempo')), 10000);
  s.src = url + '&callback=' + nome;
  document.head.appendChild(s);
});
const pedirLink = url => pedirJsonp(url).catch(e => {
  if (e.message !== 'sem-jsonp' || !window.fetch) throw e;
  return fetch(url, {cache: 'no-store'}).then(r => r.json());
});
// AV.encurtar(endereço, apelidos?, {semGuardado}) → Promise com o link curto. Tenta os apelidos (ex.: 04821) na ordem;
// apelido que já existe só serve se já aponta para o mesmo endereço. Sem apelido livre, o is.gd escolhe um.
// O link criado fica guardado neste computador; semGuardado: true pede de novo (ex.: para tentar um nome novo).
// nomes só com números, no formato da sala (0 + 4 números, ex.: is.gd/04821); se estiverem ocupados, 6 números
const sorteio = n => String(Math.floor(Math.random() * Math.pow(10, n)) + Math.pow(10, n)).slice(1);
AV.apelidosNumericos = () => ['0' + sorteio(4), '0' + sorteio(4), '0' + sorteio(4), '0' + sorteio(4), '1' + sorteio(5), '2' + sorteio(5), '3' + sorteio(5)];
const ehNumerico = u => /\/\d{5,}$/.test(String(u || ''));
AV.encurtar = (longo, apelidos, op) => {
  const proprios = !!(apelidos && apelidos.length && !apelidos.every(a => /^\d+$/.test(a)));   // nome escolhido pelo professor
  if (!apelidos || !apelidos.length) apelidos = AV.apelidosNumericos();
  let guardados = {};
  try { guardados = JSON.parse(lsLer(LINK.guardados)) || {}; } catch (e) {}
  if (guardados[longo] && !proprios && !ehNumerico(guardados[longo])) delete guardados[longo];   // link antigo com letras: gera de novo só com números
  if (guardados[longo] && !(op && op.semGuardado)) return Promise.resolve(guardados[longo]);
  const API = 'https://is.gd/';
  const criar = apelido => pedirLink(API + 'create.php?format=json&url=' + encodeURIComponent(longo) + (apelido ? '&shorturl=' + encodeURIComponent(apelido) : ''));
  const ehNosso = apelido => pedirLink(API + 'forward.php?format=json&shorturl=' + encodeURIComponent(apelido)).then(r => mesmoEndereco(r.url, longo), () => false);
  const recusa = r => new Error(r && +r.errorcode === 3 ? 'limite' : 'recusado');
  const tentar = lista => {
    if (!lista.length) return criar('').then(r => { if (r.shorturl) return r.shorturl; throw recusa(r); });
    const apelido = lista[0];
    return criar(apelido).then(r => {
      if (r.shorturl) return r.shorturl;
      if (+r.errorcode !== 2) throw recusa(r);
      return ehNosso(apelido).then(nosso => nosso ? API + apelido : tentar(lista.slice(1)));
    });
  };
  return tentar((apelidos || []).slice()).then(curto => {
    curto = String(curto).trim().replace(/^http:\/\//i, 'https://');
    guardados[longo] = curto;
    const chaves = Object.keys(guardados);
    chaves.slice(0, Math.max(0, chaves.length - 200)).forEach(k => { delete guardados[k]; });
    lsGravar(LINK.guardados, JSON.stringify(guardados));
    return curto;
  });
};
const copiarTexto = t => {
  const velho = () => {
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta); ta.select();
    let feito = false; try { feito = document.execCommand('copy'); } catch (e) {}
    ta.remove(); return feito;
  };
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(() => true, () => velho());
  return Promise.resolve(velho());
};
AV.linkCurto = () => {
  const longoEl = document.getElementById('urlJogar');
  if (!longoEl || longoEl.dataset.linkCurto) return;
  longoEl.dataset.linkCurto = '1';
  const grande = document.createElement('div');
  grande.className = 'avCurto'; grande.hidden = true;
  longoEl.parentNode.insertBefore(grande, longoEl);
  const barra = document.createElement('div');
  barra.className = 'avCurtoBarra';
  barra.innerHTML = '<button type="button" class="avCurtoGerar" title="Mostrar um link curto para os alunos copiarem do quadro">✂️ Link curto</button>' +
    '<button type="button" class="avCurtoCopiar" hidden title="Copiar o link (para mandar no grupo da turma, por exemplo)">📋 Copiar</button>' +
    '<button type="button" class="avCurtoMeu" title="Usar um link curto seu (bit.ly, TinyURL…)">✏️ Meu link</button>';
  longoEl.parentNode.insertBefore(barra, longoEl.nextSibling);
  const bGerar = barra.querySelector('.avCurtoGerar'), bCopiar = barra.querySelector('.avCurtoCopiar'), bMeu = barra.querySelector('.avCurtoMeu');
  let atual = '', vez = 0;
  const codigo = () => { const c = document.getElementById('codigoSala'), t = c ? c.textContent.trim() : ''; return /^\d{4}$/.test(t) ? t : ''; };
  const mostrar = link => {
    atual = link || '';
    grande.textContent = semProtocolo(atual); grande.hidden = !atual;
    longoEl.classList.toggle('avLongoMiudo', !!atual);
    bCopiar.hidden = !atual;
    bGerar.disabled = false;
    bGerar.textContent = atual ? '↩️ Link comprido' : '✂️ Link curto';
  };
  const voltarAoComprido = () => { vez++; lsGravar(LINK.modo, null); mostrar(''); };
  const gerar = () => {
    const meu = lsLer(LINK.meu);
    vez++;
    if (meu){ lsGravar(LINK.modo, 'curto'); return mostrar(meu); }
    const c = codigo(), minha = vez;
    bGerar.disabled = true; bGerar.textContent = '⏳ Encurtando…';
    AV.encurtar(AV.urlJogar() + (c ? '?sala=' + c : ''), c ? ['0' + c, '00' + c, '000' + c].concat(AV.apelidosNumericos()) : []).then(link => {
      if (minha !== vez) return;
      lsGravar(LINK.modo, 'curto'); mostrar(link);
    }, e => {
      if (minha !== vez) return;
      mostrar('');
      AV.avisar(e.message === 'limite' ? 'O site de links curtos pediu uma pausa. Tente de novo daqui a alguns minutos.'
        : e.message === 'recusado' ? 'O is.gd não aceitou encurtar este endereço agora. Dá para colar um link seu em ✏️ Meu link.'
        : 'Não deu para encurtar agora (sem internet ou o is.gd está bloqueado na rede). Dá para colar um link seu em ✏️ Meu link.');
    });
  };
  bGerar.onclick = () => { if (atual) voltarAoComprido(); else gerar(); };
  bCopiar.onclick = () => { const t = atual; copiarTexto(/^https?:\/\//i.test(t) ? t : 'https://' + t).then(feito => AV.avisar(feito ? '📋 Copiado: ' + semProtocolo(t) : 'Não deu para copiar. Selecione o link e copie.')); };
  bMeu.onclick = () => {
    const antes = lsLer(LINK.meu) || '';
    const v = prompt('Cole o seu link curto (ex.: bit.ly/minhaturma).\nEle precisa abrir este endereço:\n' + AV.urlJogar() + '\n\nPara apagar o seu link, deixe em branco.', antes);
    if (v === null) return;
    const t = v.trim();
    if (!t){
      lsGravar(LINK.meu, null);
      if (antes && atual === antes) voltarAoComprido();
      if (antes) AV.avisar('Seu link foi apagado.');
      return;
    }
    if (!/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)) return AV.avisar('Isso não parece um link. Exemplo: bit.ly/minhaturma');
    lsGravar(LINK.meu, t); lsGravar(LINK.modo, 'curto'); vez++; mostrar(t);
  };
  // sala nova (o jogo escreve o endereço de novo): refaz o link curto se ele estava em uso
  const aplicar = () => { vez++; if (lsLer(LINK.modo) === 'curto' && longoEl.textContent.trim()) gerar(); else mostrar(''); };
  new MutationObserver(aplicar).observe(longoEl, {childList: true, characterData: true, subtree: true});
  aplicar();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', AV.linkCurto); else AV.linkCurto();

// ---------- a sala termina quando o professor sai da atividade ----------
// Ao trocar de atividade no painel (ou fechar ou recarregar a página), a sala deste telão é apagada: os celulares
// mostram "A sala foi encerrada pelo professor" e voltam para a tela do código. Duas garantias:
// 1) ao sair, a página apaga a sala (pedido que continua mesmo com a página fechando);
// 2) a próxima atividade ao vivo aberta neste aparelho apaga a sala anterior, se a página dela já fechou.
const SALA_VIVA = 'painel_sala_viva';
const codigoDaTela = () => { const c = document.getElementById('codigoSala'), t = c ? c.textContent.trim() : ''; return /^\d{4}$/.test(t) ? t : ''; };
const apagarSala = (cod, saindo) => {
  if (!cod || !window.Rede) return;
  if (saindo && Rede.modo === 'firebase' && Rede.base && window.fetch){
    try { fetch(Rede.base + '/salas/' + cod + '.json', {method: 'DELETE', keepalive: true}).catch(() => {}); return; } catch (e) {}
  }
  try { Rede.apagar('salas/' + cod); } catch (e) {}
};
AV.acompanharSala = () => {
  const el = document.getElementById('codigoSala');
  if (!el || el.dataset.acompanhada || !window.Rede) return;
  el.dataset.acompanhada = '1';
  let minha = '';
  const marcar = fechada => { if (minha) lsGravar(SALA_VIVA, JSON.stringify({codigo: minha, t: Date.now(), fechada: !!fechada})); };
  const ver = () => {
    const cod = codigoDaTela();
    if (!cod || cod === minha) return;
    let antes = null;
    try { antes = JSON.parse(lsLer(SALA_VIVA)); } catch (e) {}
    if (minha) apagarSala(minha);   // esta mesma página abriu uma sala nova
    else if (antes && antes.codigo && antes.codigo !== cod && (antes.fechada || Date.now() - antes.t > 20000)) apagarSala(antes.codigo);
    minha = cod; marcar(false);
  };
  new MutationObserver(ver).observe(el, {childList: true, characterData: true, subtree: true});
  ver();
  setInterval(() => marcar(false), 5000);   // "esta sala está aberta" (outra aba com jogo ao vivo não apaga esta)
  window.addEventListener('pagehide', () => { if (!minha) return; marcar(true); apagarSala(minha, true); });
  window.addEventListener('pageshow', e => { if (e.persisted && minha) location.reload(); });   // voltou pelo "voltar" do navegador: a sala antiga já foi apagada
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', AV.acompanharSala); else AV.acompanharSala();

window.AoVivo = AV;
})();
