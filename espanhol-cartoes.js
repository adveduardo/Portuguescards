/* espanhol-cartoes.js — telas dos Cartões de espanhol. A conta e o banco ficam em espanhol-motor.js.
   Tudo é guardado neste aparelho (localStorage); "Guardar cópia" leva para outro aparelho sem repetir nem perder. */
(function () {
'use strict';
const M = window.EspMotor, CHAVE = 'esp_banco_v1', $ = (id) => document.getElementById(id);
const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const CORES = [['#0B7A6B', '#0B7A6B', '#5CC9B8'], ['#C2185B', '#B3154F', '#F48FB1'], ['#5B3FA6', '#5B3FA6', '#B9A5F0'], ['#1D5FAE', '#1D5FAE', '#8DBBF0'], ['#A85A00', '#965000', '#F2B45A'], ['#A33A2A', '#A33A2A', '#F0A093'], ['#3F6B1F', '#3F6B1F', '#A9D183'], ['#7A2E7E', '#7A2E7E', '#DDA0E0']];
const escuro = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : {matches: false};
const IC = {voltar: 'M15 18l-6-6 6-6', aj: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', estudar: 'M7 3h9a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h4', associar: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 5l5.5 4.8M20 5l-5.5 4.8M4 19l5.5-4.8M20 19l-5.5-4.8', adicionar: 'M12 5v14M5 12h14', palavras: 'M4 5h16M4 12h16M4 19h10',
  som: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4', virar: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5', x: 'M6 6l12 12M18 6L6 18', certo: 'M5 13l4.5 4.5L19 7', copiar: 'M9 9h10v11H9zM5 15V4h10', colar: 'M8 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-2M9 3h6v4H9zM12 11v6M9.5 14.5L12 17l2.5-2.5',
  mapa: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 5l5.5 4.8M20 5l-5.5 4.8M4 19l5.5-4.8M20 19l-5.5-4.8', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', pares: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', lacuna: 'M4 8h16M4 16h4M12 16h8M4 12h9', guardar: 'M12 4v11M8 11l4 4 4-4M5 20h14', trazer: 'M12 15V4M8 8l4-4 4 4M5 20h14', lapis: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', figura: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4M15 9.2h.01', abrir: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6'};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

// ---------- banco ----------
let B = carregar(), TELA = 'estudar', E = {id: '', emPt: false, virada: false, pista: false, ouviu: null}, J = null, avisoT = 0;
function carregar() { const n = M.novo(); try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && s.palavras) return Object.assign(n, s, {aj: Object.assign(n.aj, s.aj)}); } catch (e) { /* começa vazio */ } return n; }
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(B)); } catch (e) { avisar('Não consegui guardar: o espaço deste navegador acabou. Faça uma cópia em Palavras.'); } }
function avisar(t, ms) { const a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('on'), ms || 2600); }
const P = (id) => B.palavras[id], C = (id) => B.cartas[id];
let ordemG = null;
function cor(cat) { if (!ordemG) { ordemG = {}; Object.keys(B.palavras).forEach((id) => { const c = P(id).cat || 'sem grupo'; if (!(c in ordemG)) ordemG[c] = Object.keys(ordemG).length; }); } const c = CORES[(ordemG[cat] || 0) % CORES.length]; return `--g:${c[0]};--gt:${escuro.matches ? c[2] : c[1]}`; }
const corG = (cat) => /--gt:(#\w+)/.exec(cor(cat))[1];
const pron = (p) => p.pr || M.pronunciar(p.es);
const pronHtml = (t) => esc(t).replace(/([A-ZÁÉÍÓÚÂÊÔÃÕÇÑ]{2,}|(?<=^|[\s-])[A-ZÁÉÍÓÚÂÊÔ](?=$|[\s-]))/g, '<b>$1</b>');
const figSrc = (p) => B.aj.foto && p.foto !== 0 ? (p.img || (typeof p.foto === 'string' ? p.foto : '')) : '';
function fig(p) { const s = figSrc(p), e = esc(p.em || inicial(p)); return `<span class="fig" aria-hidden="true" data-e="${e}">${s ? `<img src="${esc(s)}" alt="" referrerpolicy="no-referrer">` : e}</span>`; }
const emG = (n) => (B.ge && B.ge[n]) || (M.grupos(B).filter((x) => x.nome === n)[0] || {}).em || '';
const inicial = (p) => emG(p.cat || 'sem grupo') || '💬';
const plural = (n, um, muitos) => n + ' ' + (n === 1 ? um : muitos);
document.addEventListener('error', (e) => { const i = e.target; if (i && i.tagName === 'IMG' && i.parentNode && i.parentNode.classList.contains('fig')) i.parentNode.textContent = i.parentNode.dataset.e; }, true);
const mistura = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---------- voz ----------
const VOZES = [['es-MX', 'México'], ['es-CO', 'Colômbia'], ['es-AR', 'Argentina'], ['es-CL', 'Chile'], ['es-PE', 'Peru'], ['es-US', 'Estados Unidos (latino)']];
let ultFala = {t: '', q: 0};
function voz() {
  const v = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter((x) => /^es/i.test(x.lang)), l = (x) => x.lang.replace('_', '-'); const ordem = [B.aj.voz, 'es-MX', 'es-US', 'es-419', 'es-CO', 'es-AR', 'es-CL', 'es-PE'];
  for (const o of ordem) { const a = v.filter((x) => l(x) === o); if (a.length) return a.filter((x) => /google|natural|online|enhanced|paulina/i.test(x.name))[0] || a[0]; }
  return v.filter((x) => l(x) !== 'es-ES')[0] || v[0] || null;
}
function falar(t) {   // tocar de novo na mesma palavra fala devagar
  if (!window.speechSynthesis || !t) return; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t), v = voz(), de = ultFala.t === t && Date.now() - ultFala.q < 6000; u.lang = v ? v.lang : B.aj.voz; if (v) u.voice = v; u.rate = de ? 0.55 : 0.88; ultFala = {t: de ? '' : t, q: Date.now()}; speechSynthesis.speak(u);
}
if (window.speechSynthesis) speechSynthesis.getVoices();
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
function ouvir(es, botao, fim) {
  if (rec) { try { rec.stop(); } catch (e) { /* já parou */ } return; }
  if (window.speechSynthesis) speechSynthesis.cancel(); rec = new Rec(); rec.lang = B.aj.voz; rec.maxAlternatives = 5; rec.interimResults = false; let veio = false; botao.classList.add('escutando');
  rec.onresult = (e) => { veio = true; const l = []; for (let i = 0; i < e.results[0].length; i++) l.push(e.results[0][i].transcript); fim(M.conferirFala(l, es)); };
  rec.onerror = (e) => { veio = true; fim({r: 'nada', ouvi: '', erro: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Libere o microfone para este site no navegador.' : e.error === 'network' ? 'O reconhecimento de voz precisa de internet.' : 'Não ouvi nada. Tente de novo.'}); };
  rec.onend = () => { rec = null; botao.classList.remove('escutando'); if (!veio) fim({r: 'nada', erro: 'Não ouvi nada. Tente de novo.'}); };
  try { rec.start(); } catch (e) { rec = null; botao.classList.remove('escutando'); }
}
const falaTexto = (f) => !f ? '' : f.erro || (f.r === 'certo' ? 'Perfeito! Ouvi "' + f.ouvi + '".' : f.r === 'quase' ? 'Quase: ouvi "' + f.ouvi + '". Tente de novo, mais devagar.' : 'Ouvi "' + f.ouvi + '". Escute e repita.');

// ---------- fotos da Wikipédia (só para coisas: palavras com el/la) ----------
let buscando = false;
function buscarFotos(ids) {
  ids = (ids || Object.keys(B.palavras)).filter((id) => { const p = P(id); return p && p.foto === undefined && !p.img && M.artigo(p.es) && !/falso/.test(p.cat || ''); }).slice(0, 40);
  if (!B.aj.foto || buscando || !ids.length || !window.fetch || navigator.onLine === false) return;
  buscando = true; const nome = {}; ids.forEach((id) => { const t = M.semArtigo(P(id).es); nome[t.charAt(0).toUpperCase() + t.slice(1)] = id; });
  fetch('https://es.wikipedia.org/w/api.php?action=query&titles=' + encodeURIComponent(Object.keys(nome).join('|')) + '&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pilimit=50&pithumbsize=480&redirects=1&format=json&formatversion=2&origin=*')
    .then((r) => r.json()).then((d) => {
      const q = d.query || {}, vira = {}; (q.normalized || []).concat(q.redirects || []).forEach((x) => { vira[x.from] = x.to; }); const pg = {}; (q.pages || []).forEach((x) => { pg[x.title] = x; });
      Object.keys(nome).forEach((t) => { let f = t; for (let i = 0; i < 3 && vira[f]; i++) f = vira[f]; const x = pg[f], u = x && !x.missing && !(x.pageprops && 'disambiguation' in x.pageprops) && x.thumbnail && x.thumbnail.source; if (P(nome[t])) P(nome[t]).foto = /^https:\/\//.test(u || '') ? u : 0; });
      salvar(); if (TELA === 'estudar' && !E.virada) estudar(true);
    }).catch(() => { /* sem internet: fica o emoji */ }).then(() => { buscando = false; });
}

// ---------- topo e abas ----------
$('volta').innerHTML = ic('voltar'); $('b-aj').innerHTML = ic('aj'); try { if (window.top !== window) $('volta').hidden = true; } catch (e) { $('volta').hidden = true; }
[['estudar', 'Estudar'], ['associar', 'Associar'], ['adicionar', 'Adicionar'], ['palavras', 'Palavras']].forEach((x) => { document.querySelector(`.nav [data-t="${x[0]}"]`).innerHTML = `<span>${ic(x[0])}</span>${x[1]}`; });
document.querySelector('.nav').onclick = (e) => { const b = e.target.closest('button'); if (b) { J = null; mostrar(b.dataset.t); } };
function topo() { const r = M.resumo(B, Date.now()); $('m-n').textContent = r.sei; $('anel').style.opacity = r.sei ? 1 : 0; $('anel').setAttribute('stroke-dasharray', Math.min(1, r.sei / M.META) * 106.8 + ' 200'); $('m-s').textContent = `${r.total} no banco · hoje ${r.hoje[1]} certas` + (r.seguidos > 1 ? ` · ${r.seguidos} dias seguidos` : ''); }
function mostrar(t) {
  TELA = t; ['estudar', 'associar', 'adicionar', 'palavras'].forEach((x) => { $('t-' + x).hidden = x !== t; if (x !== t) $('t-' + x).innerHTML = ''; const b = document.querySelector(`.nav [data-t="${x}"]`); if (x === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('principal').scrollTop = 0; ordemG = null; topo(); ({estudar: () => estudar(), associar, adicionar, palavras})[t]();
}

// ---------- estudar ----------
function novaCarta() {
  const f = M.fila(B, Date.now()); let id = f.proxima; if (id && id === E.id && f.fila.concat(f.depois).filter((x) => x !== id).length) id = f.fila.concat(f.depois).filter((x) => x !== id)[0];
  const c = C(id), lado = B.aj.lado; E = {id: id, emPt: !!c && (lado === 'pt' || (lado === 'mix' && (c.reps + (c.lap || 0)) % 2 === 1)) || (!c && lado === 'pt'), virada: false, pista: !c, ouviu: null};
}
function estudar(mantem) {
  const s = $('t-estudar'); if (!mantem || !E.id || !P(E.id)) novaCarta(); const f = M.fila(B, Date.now());
  if (!Object.keys(B.palavras).length) return inicio(s);
  if (!E.id) { const h = M.resumo(B, Date.now()).hoje; s.innerHTML = `<div class="vazio"><div class="grande">🎉</div><h2>¡Muy bien!</h2><p class="sub">Por hoje é isso: ${h[1]} certas e ${h[2]} para reforçar.${f.guardadas ? ` Há ${f.guardadas} palavras novas esperando.` : ''}</p>${f.guardadas ? '<button class="bt cheio" data-a="mais">Aprender mais 5 agora</button>' : '<button class="bt cheio" data-a="ir" data-v="adicionar">Trazer palavras novas</button>'}<button class="bt" data-a="ir" data-v="associar">Treinar associando</button></div>`; return; }
  const p = P(E.id), c = C(E.id), agora = Date.now(), nova = !c, mostraFig = E.emPt || E.pista;
  const frente = `<div class="lado frente ${E.virada ? '' : 'vivo'}" data-a="virar"><div class="selo"><span>${nova ? 'Palavra nova' : c.st === 2 ? 'Revisão' : 'De novo'}</span><span>${f.rever + f.novas} hoje</span></div>${mostraFig ? fig(p) : ''}
    <p class="pal ${E.emPt ? 'm' : ''}">${esc(E.emPt ? p.pt : p.es)}</p><p class="perg">${E.emPt ? 'Como se diz em espanhol?' : nova ? 'Escute, repita e vire a carta.' : 'O que quer dizer?'}</p>
    ${E.emPt ? '' : `<button class="claro" data-a="som" data-v="${esc(p.es)}">${ic('som')} Ouvir</button>`}${!mostraFig ? `<button class="claro" data-a="pista">${ic('figura')} Ver uma pista</button>` : ''}</div>`;
  s.innerHTML = `<div class="palco ${E.virada ? 'virada' : ''}" style="${cor(p.cat)}"><div class="lados">${frente}<div class="lado verso ${E.virada ? 'vivo' : ''}" ${E.virada ? '' : 'aria-hidden="true" inert'}>${verso(E.id)}</div></div></div>
    <p class="ouviu ${E.ouviu ? E.ouviu.r : ''}" role="status">${esc(falaTexto(E.ouviu))}</p>
    ${E.virada ? `<div class="resp"><button class="bt nao" data-a="nota" data-v="0">Errei<small>${M.quando(M.responder(c, false, agora, E.id), agora)}</small></button><button class="bt cheio" data-a="nota" data-v="1">Acertei<small>${M.quando(M.responder(c, true, agora, E.id), agora)}</small></button></div>`
      : `<div class="resp"${Rec ? '' : ' style="grid-template-columns:1fr"'}>${Rec ? `<button class="bt" data-a="mic" style="flex-direction:row;gap:8px">${ic('mic')} Falar</button>` : ''}<button class="bt cheio" data-a="virar" style="flex-direction:row;gap:8px">${ic('virar')} Virar a carta</button></div>`}`;
}
function verso(id) {
  const p = P(id), a = p.minha || p.dica;
  return `<div class="cab">${fig(p)}<div style="min-width:0;flex:1"><p class="pal">${esc(p.es)}</p><p class="som">${pronHtml(pron(p))}</p></div><button class="ouvir" data-a="som" data-v="${esc(p.es)}" aria-label="Ouvir ${esc(p.es)}">${ic('som')}</button></div>
    <p class="trad">${esc(p.pt)}</p>${a ? `<div class="dica"><b>${p.minha ? 'Minha associação:' : 'Para lembrar:'}</b> ${esc(a)}</div>` : ''}
    ${(p.fr || []).slice(-2).map((f) => `<div class="frase"><button class="ouvir" data-a="som" data-v="${esc(f.e)}" aria-label="Ouvir a frase">${ic('som')}</button><p>${esc(f.e)}<br><small>${esc(f.p)}</small></p></div>`).join('')}
    ${p.fam && p.fam.length ? `<div class="pilulas">${p.fam.map((x) => `<button class="pil" data-a="som" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    <div class="linha" style="margin-top:auto;padding-top:10px"><button class="bt fino" data-a="mapaP" data-v="${esc(id)}">${ic('mapa')} Mapa</button><button class="bt fino" data-a="abre" data-v="${esc(id)}">${ic('lapis')} Editar</button></div>
    ${figSrc(p) && !p.img ? '<p class="credito">Foto: Wikipédia</p>' : ''}`;
}
function inicio(s) {
  s.innerHTML = `<div class="vazio"><div class="grande">🌎</div><h2>Mil palavras, uma conversa por vez</h2><p class="sub">Converse com o ChatGPT em espanhol, cole aqui os cartões que ele fizer e revise na hora certa para não esquecer.</p>
    <button class="bt cheio" data-a="ir" data-v="adicionar">Começar com o ChatGPT</button><button class="bt" data-a="prontas">Usar 42 palavras prontas</button><button class="bt" data-a="trazer">Trazer minha cópia</button></div>`;
}
function virar() { if (!E.id || E.virada) return; E.virada = true; const pal = document.querySelector('#t-estudar .palco'); estudarVirada(pal); falar(P(E.id).es); }
function estudarVirada() { const s = $('t-estudar'), anim = s.querySelector('.palco'); estudar(true); const n = s.querySelector('.palco'); if (anim && n) { n.classList.remove('virada'); void n.offsetWidth; n.classList.add('virada'); } }
function nota(ok) {
  if (!E.id || !E.virada) return; const agora = Date.now(), d = M.dia(agora), h = B.dias[d] || (B.dias[d] = [0, 0, 0]); if (!C(E.id)) h[0]++; h[ok ? 1 : 2]++;
  B.cartas[E.id] = M.responder(C(E.id), ok, agora, E.id); salvar(); topo(); estudar(); if (E.id && !E.emPt) falar(P(E.id).es);
}

// ---------- associar ----------
function conjuntos(min) {
  const o = [], er = M.maisErradas(B, 24), ap = Object.keys(B.cartas).filter((id) => P(id) && C(id).st !== 2);
  if (er.length >= min) o.push(['!erro', 'Mais erradas (' + er.length + ')', er]); if (ap.length >= min) o.push(['!apr', 'Aprendendo (' + ap.length + ')', ap]);
  M.grupos(B).forEach((g) => { if (g.total >= min) o.push([g.nome, g.nome + ' (' + g.total + ')', Object.keys(B.palavras).filter((id) => (P(id).cat || 'sem grupo') === g.nome)]); });
  if (Object.keys(B.palavras).length >= min) o.push(['!tudo', 'Todas', Object.keys(B.palavras)]); return o;
}
const JOGOS = {mapa: ['Mapa mental', 'As palavras do grupo em volta do tema. Toque para ouvir e abrir as ligações.', '#5B3FA6', 1], casa: ['Casa da memória', 'Ponha cada palavra em um cômodo da casa e refaça o caminho de cabeça.', '#A85A00', 4], pares: ['Ligar os pares', 'Junte a palavra com a figura e a tradução.', '#1D5FAE', 4], lacuna: ['Completar a frase', 'A palavra dentro de uma frase de verdade.', '#C2185B', 4]};
function associar() {
  const s = $('t-associar'); s.classList.toggle('largo', !!(J && J.t === 'mapa')); if (J) return ({mapa, casa, pares, lacuna})[J.t]();
  const n = Object.keys(B.palavras).length;
  s.innerHTML = `<h2>Associar para não esquecer</h2><p class="sub">Quatro jeitos de prender a palavra em uma imagem, um lugar ou uma frase.</p><div class="jogos">${Object.keys(JOGOS).map((k) => `<button class="jogo" data-a="joga" data-v="${k}"><i style="background:${JOGOS[k][2]}">${ic(k)}</i><b>${JOGOS[k][0]}</b><small>${JOGOS[k][1]}</small></button>`).join('')}</div>${n < 4 ? '<p class="sub" style="margin-top:14px">Ponha pelo menos 4 palavras no banco para treinar.</p>' : ''}`;
}
function cabeca(titulo, min) { const c = conjuntos(min); if (!c.some((x) => x[0] === J.g)) J.g = c[0] ? c[0][0] : ''; return `<div class="cabt"><button class="redondo" data-a="sai" aria-label="Voltar">${ic('voltar')}</button><h2>${titulo}</h2>${c.length ? `<select data-m="grupo" aria-label="Grupo de palavras">${c.map((x) => `<option value="${esc(x[0])}" ${x[0] === J.g ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select>` : ''}</div>`; }
const idsG = (min) => { const c = conjuntos(min).filter((x) => x[0] === J.g)[0]; return c ? c[2] : []; };
function errouTreino(id, ok) { const p = P(id); p.tr = Math.max(0, (p.tr || 0) + (ok ? -0.5 : 1)); salvar(); }

// mapa mental: do grupo para as palavras, e de cada palavra para o que ela puxa
function no(o) { return `<${o.a ? 'button' : 'div'} lang="${o.rot === 'tradução' || o.rot === 'lembra de' ? 'pt-BR' : 'es'}" class="no ${o.sei ? 'sei' : ''} ${o.tapado ? 'tapado' : ''}" ${o.a ? `data-a="${o.a}" data-v="${esc(o.v)}"` : ''} style="${o.cor || ''}">${o.rot ? `<u>${esc(o.rot)}</u>` : ''}${o.em ? esc(o.em) + ' ' : ''}${esc(o.t)}${o.s ? `<small>${o.h ? o.s : esc(o.s)}</small>` : ''}</${o.a ? 'button' : 'div'}>`; }
function desenhaMapa(alvo, cor0, miolo, nos) {
  const met = Math.ceil(nos.length / 2); alvo.innerHTML = `<div class="mapa" style="${cor0}"><svg class="fios" aria-hidden="true"></svg><div class="ramo e">${nos.slice(0, met).map(no).join('')}</div><div class="miolo">${miolo}</div><div class="ramo d">${nos.slice(met).map(no).join('')}</div></div>`; fios();
}
function fios() {
  const m = document.querySelector('.mapa'); if (!m) return; const b = m.getBoundingClientRect(), c = m.querySelector('.miolo').getBoundingClientRect(), y0 = c.top + c.height / 2 - b.top, cs = getComputedStyle(m).getPropertyValue('--gt');
  m.querySelector('.fios').innerHTML = [...m.querySelectorAll('.no')].map((n) => { const r = n.getBoundingClientRect(), esq = r.left < c.left, x1 = esq ? c.left - b.left : c.right - b.left, x2 = esq ? r.right - b.left : r.left - b.left, y = r.top + r.height / 2 - b.top, k = (x1 + x2) / 2; return `<path d="M${x1} ${y0}C${k} ${y0} ${k} ${y} ${x2} ${y}" fill="none" stroke="${cs}" stroke-width="2.5" stroke-opacity=".45"/>`; }).join('');
}
window.addEventListener('resize', fios);
function mapa() {
  const s = $('t-associar');
  if (J.p && P(J.p)) {
    const p = P(J.p), nos = [{rot: 'tradução', t: p.pt}, {rot: 'som', t: pron(p), a: 'som', v: p.es}]; if (p.minha || p.dica) nos.push({rot: 'lembra de', t: p.minha || p.dica});
    (p.fr || []).slice(-2).forEach((f) => nos.push({rot: 'na frase', t: f.e, s: f.p, a: 'som', v: f.e}));
    (p.fam || []).forEach((x) => { const id = Object.keys(B.palavras).filter((i) => M.solta(P(i).es) === M.solta(x))[0]; nos.push({rot: 'puxa', t: x, s: id ? P(id).pt : '', a: id ? 'mapaP' : 'som', v: id || x, sei: !!id}); });
    Object.keys(B.palavras).filter((i) => i !== J.p && P(i).cat === p.cat).slice(0, 40).sort(() => Math.random() - 0.5).slice(0, 3).forEach((i) => nos.push({rot: 'do mesmo grupo', t: P(i).es, em: P(i).em, a: 'mapaP', v: i, sei: C(i) && C(i).st === 2}));
    const lados = [[], []]; nos.forEach((n, i) => lados[i % 2].push(n));
    s.innerHTML = `<div class="cabt"><button class="redondo" data-a="mapaG" aria-label="Voltar ao grupo">${ic('voltar')}</button><h2>${esc(p.es)}</h2><button class="bt fino" data-a="abre" data-v="${esc(J.p)}">${ic('lapis')} Editar</button></div><div id="mp"></div>`;
    desenhaMapa($('mp'), cor(p.cat), `<span>${esc(p.em || inicial(p))}</span><em>${esc(p.es)}</em>`, lados[0].concat(lados[1])); return;
  }
  const cab = cabeca('Mapa mental', 1), ids = idsG(1), por = innerWidth >= 900 ? 16 : 12, pgs = Math.max(1, Math.ceil(ids.length / por)); J.pg = Math.min(J.pg || 0, pgs - 1); const l = ids.slice(J.pg * por, J.pg * por + por), g = conjuntos(1).filter((x) => x[0] === J.g)[0];
  s.innerHTML = cab + `<label class="marca"><input type="checkbox" data-m="teste" ${J.teste ? 'checked' : ''}> Testar: esconder o espanhol</label><div id="mp"></div>${pgs > 1 ? `<div class="linha" style="margin-top:12px"><button class="bt fino" data-a="pg" data-v="-1" ${J.pg ? '' : 'disabled'}>Anteriores</button><button class="bt fino" data-a="pg" data-v="1" ${J.pg < pgs - 1 ? '' : 'disabled'}>Próximas</button></div>` : ''}<p class="sub" style="margin-top:12px">${J.teste ? 'Diga em voz alta e toque para conferir.' : 'Toque em uma palavra para ouvir e ver o que ela puxa. Borda colorida: já aprendida.'}</p>`;
  if (!l.length) { $('mp').innerHTML = '<p class="sub">O banco ainda está vazio.</p>'; return; }
  const nome = !g || g[0][0] === '!' ? (g ? g[1].replace(/\s*\(\d+\)$/, '') : '') : g[0], cat0 = g && g[0][0] !== '!' ? g[0] : P(l[0]).cat;
  desenhaMapa($('mp'), cor(cat0), `<span>${esc(g && g[0][0] !== '!' ? emG(g[0]) || '💬' : '🎯')}</span><em>${esc(nome)}</em>`, l.map((id) => J.teste && !J.ab[id] ? {t: P(id).pt, em: P(id).em, s: '· · ·', a: 'destapa', v: id, tapado: true} : {t: P(id).es, em: P(id).em, s: P(id).pt, a: 'mapaP', v: id, sei: C(id) && C(id).st === 2}));
}

// casa da memória (método dos lugares)
const LUGARES = [['🚪', 'na porta de entrada'], ['🛋️', 'em cima do sofá'], ['📺', 'dentro da televisão'], ['🍽️', 'no meio da mesa'], ['🍳', 'no fogão'], ['🚿', 'debaixo do chuveiro'], ['🛏️', 'deitada na cama'], ['🪟', 'na janela do quarto']];
function casa() {
  const cab = cabeca('Casa da memória', 4); if (!J.l) { J.l = mistura(idsG(4)).slice(0, 8); J.i = 0; J.fase = 1; J.ok = 0; J.v = false; }
  const s = $('t-associar'), n = J.l.length, passos = `<div class="passos">${J.l.map((x, i) => `<i class="${i < J.i || (i === J.i && J.fase === 1) ? 'x' : ''}"></i>`).join('')}</div>`; if (!n) { s.innerHTML = cab + '<p class="sub">Escolha um grupo com pelo menos 4 palavras.</p>'; return; }
  if (J.i >= n) { s.innerHTML = cab + (J.fase === 1 ? `<div class="comodo"><div class="cena">🧭</div><h2>Agora refaça o caminho</h2><p class="sub">Feche os olhos, entre pela porta e lembre o que estava em cada lugar.</p><button class="bt cheio" data-a="fase2">Começar o caminho</button></div>` : `<div class="comodo"><div class="cena">🏁</div><h2>${J.ok} de ${n} no lugar certo</h2><p class="sub">${J.ok === n ? 'Caminho perfeito. Refaça amanhã, sem olhar.' : 'As que faltaram contam como erro e voltam nos próximos treinos.'}</p><button class="bt cheio" data-a="joga" data-v="casa">Outra casa</button></div>`); return; }
  const id = J.l[J.i], p = P(id), L = LUGARES[J.i];
  s.innerHTML = cab + passos + (J.fase === 1 ? `<div class="comodo" style="${cor(p.cat)}"><div class="cena"><span>${L[0]}</span>${fig(p)}</div><p class="pal" style="color:var(--gt)">${esc(p.es)}</p><p class="som">${pronHtml(pron(p))}</p><p class="trad" style="margin:8px 0 10px">${esc(p.pt)}</p><p class="sub">Imagine isso ${L[1]}. Quanto mais estranha a cena, melhor ela gruda.</p></div><div class="linha"><button class="bt" data-a="som" data-v="${esc(p.es)}">${ic('som')} Ouvir</button><button class="bt cheio" data-a="prox">Próximo lugar</button></div>`
    : `<div class="comodo" style="${cor(p.cat)}"><div class="cena"><span>${L[0]}</span>${J.v ? fig(p) : '<span class="fig">?</span>'}</div><p class="sub" style="margin-bottom:6px">O que estava ${L[1]}?</p>${J.v ? `<p class="pal" style="color:var(--gt)">${esc(p.es)}</p><p class="trad" style="margin:6px 0 0">${esc(p.pt)}</p>` : ''}</div>${J.v ? '<div class="resp"><button class="bt nao" data-a="lembrei" data-v="0">Esqueci</button><button class="bt cheio" data-a="lembrei" data-v="1">Lembrei</button></div>' : '<button class="bt cheio" data-a="mostra">Mostrar</button>'}`);
}

// ligar os pares
function pares() {
  const cab = cabeca('Ligar os pares', 4), s = $('t-associar'); if (!J.l) { J.l = mistura(idsG(4)).slice(0, innerHeight > 760 ? 6 : 5); J.a = mistura(J.l); J.b = mistura(J.l); J.ok = {}; J.sel = ''; J.er = 0; }
  if (!J.l.length) { s.innerHTML = cab + '<p class="sub">Escolha um grupo com pelo menos 4 palavras.</p>'; return; }
  const fim = Object.keys(J.ok).length === J.l.length; const b = (lado, id) => `<button class="par ${J.ok[id] ? 'ok' : ''} ${J.sel === lado + id ? 'sel' : ''} ${J.ruim && J.ruim.indexOf(lado + id) >= 0 ? 'ruim' : ''}" data-a="par" data-v="${lado}${esc(id)}" ${J.ok[id] ? 'disabled' : ''}>${lado === 'a' ? esc(P(id).es) : esc((P(id).em ? P(id).em + ' ' : '') + P(id).pt)}</button>`;
  s.innerHTML = cab + `<div class="pares">${J.l.map((x, i) => b('a', J.a[i]) + b('b', J.b[i])).join('')}</div>${fim ? `<p class="sub" style="margin-top:14px">${J.er ? `Todos ligados, com ${J.er} ${J.er === 1 ? 'troca' : 'trocas'}.` : 'Todos ligados, sem nenhuma troca.'}</p><button class="bt cheio" data-a="joga" data-v="pares">Outra rodada</button>` : '<p class="sub" style="margin-top:14px">Toque em uma palavra e depois no par dela.</p>'}`;
}
function par(v) {
  const lado = v[0], id = v.slice(1); J.ruim = null; if (lado === 'a') falar(P(id).es); if (!J.sel || J.sel[0] === lado) { J.sel = v; return pares(); }
  const o = J.sel.slice(1); if (o === id) { J.ok[id] = 1; errouTreino(id, true); } else { J.er++; J.ruim = [v, J.sel]; errouTreino(o, false); setTimeout(() => { if (J && J.t === 'pares' && J.ruim) { J.ruim = null; pares(); } }, 650); } J.sel = ''; pares();
}

// completar a frase
function lacuna() {
  const cab = cabeca('Completar a frase', 4), s = $('t-associar'); if (!J.l) { J.l = mistura(idsG(4).filter((id) => M.lacunas(P(id)).length)).slice(0, 8); J.i = 0; J.ok = 0; J.q = null; }
  if (!J.l.length) { s.innerHTML = cab + '<div class="bloco"><p>As palavras deste grupo ainda não têm frase.</p><button class="bt cheio" data-a="completar">Pedir as frases ao ChatGPT</button></div>'; return; }
  if (J.i >= J.l.length) { s.innerHTML = cab + `<div class="comodo"><div class="cena">✍️</div><h2>${J.ok} de ${J.l.length} certas</h2><button class="bt cheio" data-a="joga" data-v="lacuna">Outra rodada</button></div>`; return; }
  const id = J.l[J.i]; if (!J.q) { const ls = M.lacunas(P(id)), l = ls[Math.floor(Math.random() * ls.length)], outras = mistura(idsG(4).filter((x) => x !== id)).concat(mistura(Object.keys(B.palavras).filter((x) => x !== id))), op = [M.semArtigo(l.palavra)]; outras.some((x) => { const w = M.semArtigo(P(x).es); if (op.indexOf(w) < 0 && w.split(' ').length <= 2) op.push(w); return op.length >= 4; }); J.q = {l: l, op: mistura(op), certa: M.semArtigo(l.palavra), r: ''}; }
  const q = J.q;
  s.innerHTML = cab + `<div class="passos">${J.l.map((x, i) => `<i class="${i < J.i ? 'x' : ''}"></i>`).join('')}</div><div class="bloco"><p class="frasao" style="color:var(--tinta)">${esc(q.l.antes)}<i>${q.r ? esc(q.l.palavra) : '&nbsp;'}</i>${esc(q.l.depois)}</p><p style="margin:0">${esc(q.l.pt)}</p></div><div class="ops">${q.op.map((o) => `<button class="op ${q.r ? (o === q.certa ? 'ok' : o === q.r ? 'ruim' : '') : ''}" data-a="op" data-v="${esc(o)}" ${q.r ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${q.r ? '<button class="bt cheio" data-a="proxl" style="margin-top:12px">Continuar</button>' : ''}`;
}

// ---------- adicionar ----------
let PED = {modo: 'conversa', assunto: '', nivel: 'iniciante', foto: false}, RES = '', temas = null;
const textoPedido = () => PED.modo === 'completar' ? M.pedidoCompletar(B, 20) : M.pedido(B, PED);
function adicionar() {
  const s = $('t-adicionar'), er = M.maisErradas(B, 15), fal = M.faltaAlgo(B).length;
  s.innerHTML = `<h2>Trazer palavras</h2>
  <div class="bloco"><h3><span class="num">1</span>Converse com o ChatGPT</h3><p>Copie o pedido, cole em uma conversa nova e fale em espanhol. Ele corrige sua pronúncia e anota o que você errou.</p>
    ${fal ? `<div class="linha" style="margin-bottom:12px"><button class="bt fino ${PED.modo === 'conversa' ? 'cheio' : ''}" data-a="modo" data-v="conversa">Conversar</button><button class="bt fino ${PED.modo === 'completar' ? 'cheio' : ''}" data-a="modo" data-v="completar">Completar cartões (${fal})</button></div>` : ''}
    ${PED.modo === 'conversa' ? `<label class="campo">Assunto de hoje (se quiser)<input data-m="assunto" value="${esc(PED.assunto)}" placeholder="viagem, comida, trabalho, um texto…"></label><label class="campo">Meu nível<select data-m="nivel">${['iniciante', 'básico, já entendo frases simples', 'intermediário'].map((n) => `<option ${PED.nivel === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="marca"><input type="checkbox" data-m="foto" ${PED.foto ? 'checked' : ''}> Vou começar com uma foto</label>` : '<p>Vão até 20 palavras que estão sem frase, figura ou associação. Os cartões prontos se completam sozinhos quando você colar a resposta.</p>'}
    ${er.length && PED.modo === 'conversa' ? `<p>Vão junto as que você mais erra: <b style="color:var(--tinta)">${esc(er.slice(0, 5).map((id) => P(id).es).join(', '))}${er.length > 5 ? ' e mais ' + (er.length - 5) : ''}</b>.</p>` : ''}
    <div class="linha"><button class="bt cheio" data-a="copiar">${ic('copiar')} Copiar pedido</button><a class="bt" href="https://chatgpt.com/" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${ic('abrir')} Abrir ChatGPT</a></div>
    <details><summary class="ver">Ver o texto do pedido</summary><pre class="pedido" id="ped"></pre></details></div>
  <div class="bloco"><h3><span class="num">2</span>Cole os cartões aqui</h3><p>No fim da conversa, escreva <b style="color:var(--tinta)">gerar cartões</b> (no modo de voz, volte para o texto antes). Copie o bloco de código e toque no botão.</p>
    <button class="bt cheio" data-a="colar">${ic('colar')} Colar e somar ao banco</button><textarea class="caixa" id="cx" style="margin-top:10px" placeholder="Ou cole aqui: entra sozinho" aria-label="Cartões do ChatGPT"></textarea><div id="res" aria-live="polite">${RES}</div></div>
  <div class="bloco"><h3>Escolher por tema</h3><p>Grupos das 1.000 palavras do curso. O que você já tem não entra de novo.</p><div class="linha"><button class="bt fino" data-a="prontas">42 prontas, com frases</button><button class="bt fino" data-a="temas">Ver os temas</button></div><div id="tm"></div></div>`;
  $('ped').textContent = textoPedido(); if (temas) desenhaTemas();
}
function somar(lista, origem) {
  const antes = Object.keys(B.palavras).length, r = M.somar(B, lista, Date.now()); ordemG = null; salvar(); topo(); const total = antes + r.novas.length, g = Object.keys(r.grupos);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); buscarFotos(r.novas);
  RES = !r.novas.length && !r.repetidas.length ? '<div class="res erro"><b>Nada para somar.</b>Os itens vieram sem a palavra ou sem a tradução.</div>' : `<div class="res"><b>${r.novas.length ? `${r.novas.length} ${r.novas.length === 1 ? 'palavra nova' : 'palavras novas'}. Agora são ${total} no banco.` : `Nenhuma repetida entrou. Continuam ${total} no banco.`}</b>${g.length ? `<div class="pilulas">${g.map((x) => `<span class="pil">${esc(x)} +${r.grupos[x]}</span>`).join('')}</div>` : ''}${r.repetidas.length ? `<div>${r.repetidas.length} já ${r.repetidas.length === 1 ? 'existia' : 'existiam'}${r.completadas ? `, e ${r.completadas} ${r.completadas === 1 ? 'ganhou' : 'ganharam'} frase, figura ou dica nova` : ''}.</div>` : ''}${r.reforco ? `<div>${r.reforco} que você errou na conversa ${r.reforco === 1 ? 'volta' : 'voltam'} primeiro no estudo.</div>` : ''}${origem === 'cortado' ? '<div>O texto veio cortado: aproveitei as palavras inteiras. Peça "mais cartões" para o resto.</div>' : ''}</div>`;
  return r;
}
function importar(t) {
  const r = M.ler(t); if (r.erro) { RES = `<div class="res erro"><b>Não deu para ler.</b>${esc(r.erro)}</div>`; $('res').innerHTML = RES; return false; }
  somar(r.lista, r.cortado ? 'cortado' : ''); if ($('cx')) $('cx').value = ''; if ($('res')) { $('res').innerHTML = RES; $('res').scrollIntoView({block: 'nearest'}); } if ($('ped')) $('ped').textContent = textoPedido(); return true;
}
function carregaTemas() { if (temas) return desenhaTemas(); $('tm').innerHTML = '<p class="sub">Abrindo…</p>'; fetch('dados/es-1000.json').then((r) => r.json()).then((d) => { temas = []; d.dias.forEach((x) => x.temas.forEach((t) => temas.push(t))); if ($('tm')) desenhaTemas(); }).catch(() => { $('tm').innerHTML = '<p class="sub">Não consegui abrir os temas. Verifique a internet.</p>'; }); }
function listaTema(t) { const m = /^(\S+)\s+(.+)$/.exec(t.titulo) || ['', '💬', t.titulo]; return t.palavras.map((p) => { const l = M.LATINO[p[0]]; return l === null ? null : {es: l ? l[0] : p[0], pt: l ? l[1] : p[1], emoji: '', categoria: m[2]}; }).filter(Boolean); }
function desenhaTemas() {
  const tem = {}; Object.keys(B.palavras).forEach((id) => { tem[M.solta(P(id).es)] = 1; });
  $('tm').innerHTML = temas.map((t, i) => { const l = listaTema(t), f = l.filter((x) => !tem[M.solta(x.es)]).length; return `<div class="tema"><div><b>${esc(t.titulo)}</b><br><small>${f ? `${f} ${f === 1 ? 'nova' : 'novas'} de ${l.length}` : 'já está no banco'}</small></div><button class="bt fino" data-a="tema" data-v="${i}" ${f ? '' : 'disabled'}>Somar</button></div>`; }).join('');
}

// ---------- palavras ----------
let BUSCA = '', ABERTO = {};
function palavras() {
  const r = M.resumo(B, Date.now()), gs = M.grupos(B), s = $('t-palavras'), pc = (n) => (100 * n / Math.max(1, M.META)).toFixed(2) + '%';
  const dias = B.copia ? Math.floor((Date.now() - B.copia) / 864e5) : -1;
  s.innerHTML = `<h2>Meu banco de palavras</h2><div class="total"><b>${r.total}</b><span>de 1.000 palavras</span></div><div class="barra"><i style="width:${pc(r.sei)};background:var(--quetzal)"></i><i style="width:${pc(r.indo)};background:#E0A030"></i><i style="width:${pc(r.total - r.sei - r.indo)};background:#9DB0B9"></i></div>
  <div class="legenda"><span><i style="background:var(--quetzal)"></i>${plural(r.sei, 'aprendida', 'aprendidas')}</span><span><i style="background:#E0A030"></i>${r.indo} aprendendo</span><span><i style="background:#9DB0B9"></i>${plural(r.total - r.sei - r.indo, 'nova', 'novas')}</span></div>
  <input class="busca" type="search" id="bs" placeholder="Buscar em espanhol ou português" value="${esc(BUSCA)}" aria-label="Buscar palavra"><div id="gl"></div>
  <div class="bloco" style="margin-top:14px"><h3>Levar para outro aparelho</h3><p>${dias < 0 ? 'O banco fica guardado só neste navegador. Guarde uma cópia de vez em quando.' : dias === 0 ? 'Última cópia: hoje.' : `Última cópia: há ${dias} ${dias === 1 ? 'dia' : 'dias'}.`} Ao trazer a cópia no outro aparelho, os dois bancos se juntam sem repetir.</p><div class="linha"><button class="bt fino" data-a="guardar">${ic('guardar')} Guardar cópia</button><button class="bt fino" data-a="trazer">${ic('trazer')} Trazer cópia</button></div></div>`;
  lista(gs);
}
const ponto = (id) => { const c = C(id); return c ? (c.st === 2 ? 'var(--quetzal)' : '#E0A030') : '#9DB0B9'; };
const item = (id) => `<button class="item" data-a="abre" data-v="${esc(id)}"><span>${esc(P(id).em || '·')}</span><div><b>${esc(P(id).es)}</b><small>${esc(P(id).pt)}</small></div><i class="ponto" style="background:${ponto(id)}"></i></button>`;
function lista(gs) {
  const q = M.semAcento(M.limpo(BUSCA)), alvo = $('gl'); gs = gs || M.grupos(B); if (!alvo) return;
  if (q) { const l = Object.keys(B.palavras).filter((id) => M.semAcento((P(id).es + ' ' + P(id).pt).toLowerCase()).indexOf(q) >= 0).sort((a, b) => M.semArtigo(P(a).es).localeCompare(M.semArtigo(P(b).es), 'es')).slice(0, 80); alvo.innerHTML = l.length ? `<div class="bloco" style="padding:4px 0">${l.map(item).join('')}</div>` : '<p class="sub">Nenhuma palavra com isso.</p>'; return; }
  const er = M.maisErradas(B, 15);
  alvo.innerHTML = (er.length ? `<details class="grupo" data-g="!erro" ${ABERTO['!erro'] ? 'open' : ''}><summary><span>🎯</span><b>As que mais erro</b><em>${er.length}</em></summary>${ABERTO['!erro'] ? er.map(item).join('') : ''}</details>` : '')
    + gs.map((g) => `<details class="grupo" data-g="${esc(g.nome)}" ${ABERTO[g.nome] ? 'open' : ''}><summary><span>${esc(emG(g.nome) || '💬')}</span><b>${esc(g.nome)}</b><em>${g.sei} de ${g.total}</em><div class="barra"><i style="width:${100 * g.sei / g.total}%;background:var(--quetzal)"></i><i style="width:${100 * g.indo / g.total}%;background:#E0A030"></i></div></summary>${ABERTO[g.nome] ? conteudoG(g.nome) : ''}</details>`).join('');
}
const conteudoG = (n) => Object.keys(B.palavras).filter((id) => (P(id).cat || 'sem grupo') === n).sort((a, b) => M.semArtigo(P(a).es).localeCompare(M.semArtigo(P(b).es), 'es')).map(item).join('') + `<button class="item" data-a="renomear" data-v="${esc(n)}"><span>${ic('lapis')}</span><div><small>Mudar o nome do grupo ou juntar com outro</small></div></button>`;
document.addEventListener('toggle', (e) => { const d = e.target; if (!d.matches || !d.matches('details.grupo')) return; const n = d.dataset.g; ABERTO[n] = d.open; if (d.open && !d.querySelector('.item')) d.insertAdjacentHTML('beforeend', n === '!erro' ? M.maisErradas(B, 15).map(item).join('') : conteudoG(n)); }, true);

// ---------- ficha da palavra e ajustes ----------
const dlg = $('folha'); const fecha = () => { if (dlg.open) dlg.close(); }; dlg.addEventListener('click', (e) => { if (e.target === dlg) fecha(); });
const abreDlg = (h) => { dlg.innerHTML = `<div class="dentro"><button class="redondo fecha" data-a="fecha" aria-label="Fechar">${ic('x')}</button>${h}</div>`; if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); } dlg.scrollTop = 0; };
function ficha(id) {
  const p = P(id); if (!p) return; const c = C(id), cats = M.grupos(B).map((g) => g.nome);
  abreDlg(`<div class="verso" style="transform:none;position:static;padding:0;${cor(p.cat)}">${verso(id).replace(/<div class="linha"[\s\S]*?<\/div>\s*(?=(<p class="credito">|$))/, '')}</div>
    <p class="sub" style="margin:10px 0">${c ? `Estudada ${c.reps} ${c.reps === 1 ? 'vez' : 'vezes'}${c.er ? `, ${c.er} com erro` : ''}. Próxima: ${new Date(c.due).toLocaleDateString('pt-BR')}.` : 'Ainda não estudada.'}</p>
    <label class="campo">Minha associação<textarea data-e="minha" placeholder="Uma imagem, um som parecido, uma história sua. A sua gruda mais do que a pronta.">${esc(p.minha || '')}</textarea></label>
    <details><summary class="ver">Corrigir o cartão</summary><label class="campo">Espanhol<input data-e="es" value="${esc(p.es)}"></label><label class="campo">Português<input data-e="pt" value="${esc(p.pt)}"></label><label class="campo">Pronúncia escrita<input data-e="pr" value="${esc(pron(p))}"></label><label class="campo">Figura (emoji)<input data-e="em" value="${esc(p.em)}"></label><label class="campo">Grupo<input data-e="cat" list="gps" value="${esc(p.cat)}"><datalist id="gps">${cats.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></label></details>
    <div class="linha" style="margin-top:12px"><button class="bt cheio" data-a="gravar" data-v="${esc(id)}">Salvar</button></div>
    <div class="linha" style="margin-top:10px"><button class="bt fino" data-a="mapaP" data-v="${esc(id)}">${ic('mapa')} Ver no mapa</button>${p.img || typeof p.foto === 'string' ? `<button class="bt fino" data-a="semfoto" data-v="${esc(id)}">${ic('figura')} Usar o emoji</button>` : ''}<button class="bt fino" data-a="apagar" data-v="${esc(id)}">${ic('lixo')} Apagar</button></div>`);
}
function gravar(id) {
  const p = P(id), v = (k) => { const e = dlg.querySelector(`[data-e="${k}"]`); return e ? e.value.replace(/\s+/g, ' ').trim() : ''; }; if (!v('es') || !v('pt')) return avisar('Preencha o espanhol e o português.');
  p.minha = v('minha'); p.es = v('es'); p.pt = v('pt'); p.em = v('em'); const pr = v('pr'); p.pr = pr === M.pronunciar(p.es) ? '' : pr; p.cat = M.grupo(v('cat'), M.grupos(B).map((g) => g.nome)); ordemG = null; salvar(); fecha(); mostrar(TELA); avisar('Cartão salvo.');
}
function ajustes() {
  const a = B.aj, dentro = window.top !== window;
  abreDlg(`<h2 style="margin-top:4px">Ajustes</h2><label class="campo">Palavras novas por dia<input type="number" min="1" max="100" data-m="porDia" value="${a.porDia}"></label><label class="campo">Lado que aparece primeiro<select data-m="lado">${[['mix', 'Alternar espanhol e português'], ['es', 'Sempre espanhol'], ['pt', 'Sempre português']].map((x) => `<option value="${x[0]}" ${a.lado === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
    <label class="campo">Sotaque<select data-m="voz">${VOZES.map((x) => `<option value="${x[0]}" ${a.voz === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label><p class="sub">Se o aparelho não tiver essa voz, uso outra da América Latina. Toque duas vezes em ouvir para falar devagar.</p>
    <label class="marca"><input type="checkbox" data-m="fotoaj" ${a.foto ? 'checked' : ''}> Fotos da Wikipédia nas coisas (el, la)</label>
    <h3 style="margin:14px 0 4px">Como ler a pronúncia</h3><p class="sub" style="margin:0"><b style="color:var(--tinta)">MAIÚSCULAS</b>: sílaba forte. <b style="color:var(--tinta)">rr</b>: o j espanhol, como em "carro". <b style="color:var(--tinta)">rrr</b>: r vibrado com a ponta da língua. <b style="color:var(--tinta)">ss</b>: sempre S, nunca Z. O <b style="color:var(--tinta)">e</b> e o <b style="color:var(--tinta)">o</b> do fim não viram i e u.</p>
    <p class="sub" style="margin-top:12px">No computador: espaço vira a carta, 1 é errei, 2 é acertei, S repete o som.</p>${dentro ? '<div class="linha"><a class="bt" href="espanhol-cartoes.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">Abrir em tela cheia</a></div><p class="sub" style="margin-top:8px">No celular, abra em tela cheia e escolha "Adicionar à tela inicial" para usar como aplicativo.</p>' : ''}`);
}
$('b-aj').onclick = ajustes;
const arq = Object.assign(document.createElement('input'), {type: 'file', accept: '.json,application/json,text/plain'}); arq.onchange = () => { const f = arq.files[0]; if (!f) return; f.text().then((t) => { let d = null; try { d = JSON.parse(t); } catch (e) { /* pode ser o texto do ChatGPT */ } let n = -1; if (d && d.palavras && !Array.isArray(d.palavras) && d.v) { const r = M.juntar(B, d); n = r ? r.novas : -1; if (r && d.ge) B.ge = Object.assign({}, d.ge, B.ge); } else { const r = M.ler(t); if (r.lista) n = M.somar(B, r.lista, Date.now()).novas.length; } arq.value = ''; if (n < 0) return avisar('Este arquivo não é uma cópia dos cartões.'); ordemG = null; salvar(); mostrar(TELA === 'estudar' ? 'estudar' : 'palavras'); avisar(n ? `Pronto: ${n} palavras a mais neste aparelho.` : 'Pronto: os dois aparelhos já tinham as mesmas palavras.'); buscarFotos(); }); };
function guardar() {
  B.copia = Date.now(); salvar(); const nome = 'cartoes-espanhol-' + M.dia(Date.now()) + '.json', bl = new Blob([JSON.stringify(B)], {type: 'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); palavras(); avisar('Cópia guardada nos downloads.');
}
function copiar(t, ok) { const velho = () => { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { r = false; } x.remove(); avisar(r ? ok : 'Não consegui copiar. Abra "Ver o texto do pedido" e copie de lá.'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => avisar(ok), velho); else velho(); }

// ---------- cliques ----------
const A = {
  virar, nota: (v) => nota(v === '1'), som: (v) => falar(v), pista: () => { E.pista = true; estudar(true); }, ir: (v) => mostrar(v), fecha,
  mic: (v, b) => ouvir(P(E.id).es, b, (r) => { E.ouviu = r; if (r.r === 'certo') virar(); else { estudar(true); if (r.r !== 'nada' && !E.emPt) falar(P(E.id).es); } }),
  mais: () => { const h = B.dias[M.dia(Date.now())]; if (h) h[0] = Math.max(0, h[0] - 5); salvar(); estudar(); },
  prontas: () => fetch('dados/es-cartoes.json').then((r) => r.json()).then((d) => { const r = somar(d.palavras); mostrar(TELA); avisar(r.novas.length ? `${r.novas.length} palavras no banco.` : 'Essas você já tem.'); }).catch(() => avisar('Não consegui abrir. Verifique a internet.')),
  trazer: () => arq.click(), guardar,
  joga: (v) => { J = {t: v, g: J ? J.g : '', ab: {}}; associar(); }, sai: () => { J = null; associar(); }, mapaP: (v) => { fecha(); if (!P(v)) return; J = {t: 'mapa', g: (J && J.t === 'mapa' && J.g) || P(v).cat, p: v, ab: {}, teste: false, pg: J && J.pg || 0}; if (TELA !== 'associar') mostrar('associar'); else associar(); $('principal').scrollTop = 0; falar(P(v).es); }, mapaG: () => { J.p = ''; associar(); }, destapa: (v) => { J.ab[v] = 1; falar(P(v).es); mapa(); }, pg: (v) => { J.pg = (J.pg || 0) + Number(v); mapa(); },
  prox: () => { J.i++; casa(); if (J.i < J.l.length) falar(P(J.l[J.i]).es); }, fase2: () => { J.fase = 2; J.i = 0; casa(); }, mostra: () => { J.v = true; casa(); falar(P(J.l[J.i]).es); }, lembrei: (v) => { const ok = v === '1'; if (ok) J.ok++; errouTreino(J.l[J.i], ok); J.i++; J.v = false; casa(); },
  par, op: (v) => { const ok = v === J.q.certa; J.q.r = v; if (ok) J.ok++; errouTreino(J.l[J.i], ok); lacuna(); falar(J.q.l.frase); }, proxl: () => { J.i++; J.q = null; lacuna(); }, completar: () => { PED.modo = 'completar'; J = null; mostrar('adicionar'); },
  modo: (v) => { PED.modo = v; adicionar(); }, copiar: () => copiar(textoPedido(), 'Pedido copiado. Agora cole no ChatGPT.'),
  colar: () => { const manual = () => { $('cx').focus(); avisar('Toque e segure no quadro e escolha Colar.', 3600); }; if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => importar(t), manual); else manual(); },
  temas: carregaTemas, tema: (v) => { const r = somar(listaTema(temas[+v])), m = /^(\S+)\s/.exec(temas[+v].titulo); if (m && r.novas[0] && P(r.novas[0])) { (B.ge = B.ge || {})[P(r.novas[0]).cat] = B.ge[P(r.novas[0]).cat] || m[1]; salvar(); } desenhaTemas(); $('res').innerHTML = RES; avisar(`${r.novas.length} palavras somadas.`); },
  abre: (v) => ficha(v), gravar, semfoto: (v) => { P(v).foto = 0; P(v).img = ''; salvar(); ficha(v); if (TELA === 'estudar') estudar(true); },
  apagar: (v) => { if (!confirm(`Apagar "${P(v).es}" do banco?`)) return; delete B.palavras[v]; delete B.cartas[v]; ordemG = null; salvar(); fecha(); if (E.id === v) E.id = ''; mostrar(TELA); },
  renomear: (v) => { const n = prompt('Nome do grupo (se já existir, os dois se juntam):', v); if (!n || !n.trim()) return; const alvo = M.grupo(n, M.grupos(B).map((g) => g.nome).filter((x) => x !== v)); Object.keys(B.palavras).forEach((id) => { if ((P(id).cat || 'sem grupo') === v) P(id).cat = alvo; }); ABERTO = {[alvo]: true}; ordemG = null; salvar(); palavras(); }
};
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) f(b.dataset.v, b); });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'bs') { BUSCA = t.value; lista(); } else if (t.id === 'cx') { const v = t.value.trim(); if (v.length > 20 && /[\]}]\s*(```)?\s*[^{}\[\]]{0,200}$/.test(v) && !M.ler(v).erro) importar(v); } else if (t.dataset && t.dataset.m === 'assunto') { PED.assunto = t.value; $('ped').textContent = textoPedido(); } });
document.addEventListener('change', (e) => {
  const t = e.target, m = t.dataset && t.dataset.m; if (!m) return;
  if (m === 'grupo') { J = {t: J.t, g: t.value, ab: {}, teste: J.teste}; associar(); } else if (m === 'teste') { J.teste = t.checked; J.ab = {}; mapa(); } else if (m === 'nivel') { PED.nivel = t.value; $('ped').textContent = textoPedido(); } else if (m === 'foto') { PED.foto = t.checked; $('ped').textContent = textoPedido(); }
  else if (m === 'porDia') { B.aj.porDia = Math.min(100, Math.max(1, parseInt(t.value, 10) || 10)); t.value = B.aj.porDia; salvar(); } else if (m === 'lado' || m === 'voz') { B.aj[m] = t.value; salvar(); if (m === 'voz') falar('Hola, ¿cómo estás?'); } else if (m === 'fotoaj') { B.aj.foto = t.checked ? 1 : 0; salvar(); buscarFotos(); }
  if (TELA === 'estudar' && dlg.open) estudar(true);
});
document.addEventListener('keydown', (e) => { if (TELA !== 'estudar' || dlg.open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !E.id) return; if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName === 'BUTTON' && !E.virada && e.target.dataset.a !== 'virar') return; e.preventDefault(); if (!E.virada) virar(); } else if (e.key === '1') nota(false); else if (e.key === '2') nota(true); else if (/^s$/i.test(e.key)) falar(P(E.id).es); });
window.addEventListener('storage', (e) => { if (e.key === CHAVE) { B = carregar(); ordemG = null; mostrar(TELA); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && TELA === 'estudar' && !E.virada) { topo(); if (!E.id) estudar(); } });
mostrar('estudar'); buscarFotos();
})();
