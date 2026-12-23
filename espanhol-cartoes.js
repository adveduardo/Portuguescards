/* espanhol-cartoes.js — telas dos Cartões de espanhol. A conta e o banco ficam em espanhol-motor.js.
   O banco fica no banco de dados do navegador (IndexedDB), até 2 GB: palavras, conversas inteiras, sons e cenas de filme.
   "Guardar cópia" leva para outro aparelho sem repetir nem perder. O filme (espanhol-filme.js) só carrega quando é aberto. */
(function () {
'use strict';
const M = window.EspMotor, CHAVE = 'esp_banco_v1', $ = (id) => document.getElementById(id);
const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const CORES = [['#0B7A6B', '#0B7A6B', '#5CC9B8'], ['#C2185B', '#B3154F', '#F48FB1'], ['#5B3FA6', '#5B3FA6', '#B9A5F0'], ['#1D5FAE', '#1D5FAE', '#8DBBF0'], ['#A85A00', '#965000', '#F2B45A'], ['#A33A2A', '#A33A2A', '#F0A093'], ['#3F6B1F', '#3F6B1F', '#A9D183'], ['#7A2E7E', '#7A2E7E', '#DDA0E0']];
const escuro = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : {matches: false};
const IC = {voltar: 'M15 18l-6-6 6-6', aj: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', estudar: 'M7 3h9a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h4', associar: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 5l5.5 4.8M20 5l-5.5 4.8M4 19l5.5-4.8M20 19l-5.5-4.8', adicionar: 'M12 5v14M5 12h14', palavras: 'M4 5h16M4 12h16M4 19h10',
  som: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4', virar: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5', x: 'M6 6l12 12M18 6L6 18', certo: 'M5 13l4.5 4.5L19 7', copiar: 'M9 9h10v11H9zM5 15V4h10', colar: 'M8 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-2M9 3h6v4H9zM12 11v6M9.5 14.5L12 17l2.5-2.5',
  mapa: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 5l5.5 4.8M20 5l-5.5 4.8M4 19l5.5-4.8M20 19l-5.5-4.8', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', pares: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', lacuna: 'M4 8h16M4 16h4M12 16h8M4 12h9', guardar: 'M12 4v11M8 11l4 4 4-4M5 20h14', trazer: 'M12 15V4M8 8l4-4 4 4M5 20h14', lapis: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', figura: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4M15 9.2h.01', abrir: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', segue: 'M9 6l6 6-6 6', dialogo: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5', filme: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4', tocar: 'M8 5l11 7-11 7z', parar: 'M7 7h10v10H7z', gravar: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', caderno: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3'};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

// ---------- banco ----------
let B = M.novo(), TELA = 'estudar', E = {id: '', emPt: false, virada: false, pista: false, ouviu: null}, J = null, avisoT = 0;
const LIMITE = 2 * 1024 * 1024 * 1024; let db = null, gravando = false, sujo = false, canal = null; try { canal = new BroadcastChannel('espanhol-banco'); } catch (e) { /* navegador antigo */ }
const juntaNovo = (s) => { const n = M.novo(); return s && s.palavras ? Object.assign(n, s, {aj: Object.assign(n.aj, s.aj), conv: s.conv || {}, v: 2}) : n; };
const espera = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const loja = (n, modo) => db.transaction(n, modo || 'readonly').objectStore(n);
function abreDb() {
  return new Promise((ok) => {
    let r; const t = setTimeout(() => ok(null), 6000); try { r = indexedDB.open('espanhol', 1); } catch (e) { clearTimeout(t); return ok(null); }
    r.onupgradeneeded = () => { ['banco', 'conversas', 'midia'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }); };
    r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onversionchange = () => d.close(); d.onclose = () => { db = null; abreDb().then((x) => { db = x; }); }; ok(d); }; r.onerror = () => { clearTimeout(t); ok(null); };
  });
}
const local = () => { try { const s = JSON.parse(localStorage.getItem(CHAVE)); return s && s.palavras ? s : null; } catch (e) { return null; } };
async function carregar() {   // banco vazio no começo; quem já usava o modo antigo (localStorage) continua de onde estava
  db = await abreDb(); const l = local(); if (!db) return juntaNovo(l);
  let s = null; try { s = await espera(loja('banco').get('b')); } catch (e) { s = null; }
  if (!s && l) { B = juntaNovo(l); salvar(); } else if (s && l && l.fora) { B = juntaNovo(s); M.juntar(B, l); try { localStorage.removeItem(CHAVE); } catch (e) { /* fica */ } salvar(); } else B = juntaNovo(s);
  if (B.dlgs) { const d = B.dlgs; delete B.dlgs; Object.keys(d).forEach((id) => { if (B.conv[id]) guardaConv(id, d[id].dlg, ''); }); }
  return B;
}
function falhou(e) { avisar(e && e.name === 'QuotaExceededError' ? 'O espaço que este navegador liberou acabou. Faça uma cópia em Banco e apague sons ou conversas antigas.' : 'Não consegui guardar agora. Faça uma cópia em Banco.', 5000); }
function salvar() {
  if (!db) { try { localStorage.setItem(CHAVE, JSON.stringify(Object.assign({}, B, {fora: 1}))); } catch (e) { falhou({name: 'QuotaExceededError'}); } return; }
  sujo = true; if (gravando) return; gravando = true; sujo = false; let t; try { t = db.transaction('banco', 'readwrite'); t.objectStore('banco').put(B, 'b'); } catch (e) { gravando = false; return falhou(e); }
  t.oncomplete = () => { gravando = false; if (canal) canal.postMessage('mudou'); if (sujo) salvar(); }; t.onabort = () => { gravando = false; falhou(t.error); };
}
const tam = (x) => { try { return new Blob([typeof x === 'string' ? x : JSON.stringify(x)]).size; } catch (e) { return 0; } };
const usado = () => tam(B) + Object.keys(B.conv).reduce((a, id) => a + (B.conv[id].b || 0), 0) + (B.mb || 0);
const mega = (n) => n < 1e6 ? Math.max(1, Math.round(n / 1024)) + ' KB' : n < 1e9 ? (n / 1048576).toFixed(n < 1e7 ? 1 : 0).replace('.', ',') + ' MB' : (n / 1073741824).toFixed(2).replace('.', ',') + ' GB';
async function leConv(id) { if (!db) return (B.dlgs && B.dlgs[id]) || {dlg: [], bruto: []}; try { return (await espera(loja('conversas').get(id))) || {dlg: [], bruto: []}; } catch (e) { return {dlg: [], bruto: []}; } }
async function guardaConv(id, dlg, bruto) {
  const v = await leConv(id), o = {dlg: M.juntaDlg(v.dlg, dlg), bruto: (v.bruto || []).concat(bruto ? [bruto] : [])}, c = B.conv[id]; if (!c) return; c.n = o.dlg.length; c.b = tam(o);
  if (db) { try { await espera(loja('conversas', 'readwrite').put(o, id)); } catch (e) { falhou(e); } } else { (B.dlgs = B.dlgs || {})[id] = {dlg: o.dlg, bruto: []}; } salvar();
  if (db && usado() > LIMITE) for (const x of M.conversas(B).reverse()) { if (usado() <= LIMITE) break; const y = await leConv(x.id); if (y.bruto.length) { y.bruto = []; B.conv[x.id].b = tam(y); await espera(loja('conversas', 'readwrite').put(y, x.id)); } }   // passou de 2 GB: solta só o texto bruto das conversas mais velhas
}
const MID = new Map();
async function midia(k) {   // som e cena do filme, guardados no banco
  if (MID.has(k)) return MID.get(k); if (!db) return null; let o = null; try { o = await espera(loja('midia').get(k)); } catch (e) { o = null; } if (!o) return null;
  const r = {blob: o.som, som: o.som ? URL.createObjectURL(o.som) : '', img: o.img ? URL.createObjectURL(o.img) : ''}; MID.set(k, r); if (MID.size > 80) { const v = MID.keys().next().value, x = MID.get(v); MID.delete(v); setTimeout(() => { [x.som, x.img].forEach((u) => u && URL.revokeObjectURL(u)); }, 60000); } return r;
}
async function guardaMidia(k, o) { if (!db) throw new Error('sem banco'); const n = (o.som ? o.som.size : 0) + (o.img ? o.img.size : 0); if (usado() + n > LIMITE) throw new DOMException('cheio', 'QuotaExceededError'); await espera(loja('midia', 'readwrite').put(o, k)); B.mb = (B.mb || 0) + n; }
async function soltaMidia(ks) { if (!db) return; for (const k of ks) { if (!k || Object.keys(B.palavras).some((i) => (P(i).fr || []).some((f) => f.s === k))) continue; try { const o = await espera(loja('midia').get(k)); if (!o) continue; B.mb = Math.max(0, (B.mb || 0) - (o.som ? o.som.size : 0) - (o.img ? o.img.size : 0)); await espera(loja('midia', 'readwrite').delete(k)); MID.delete(k); } catch (e) { /* fica guardada */ } } salvar(); }
function poeMidia(raiz) { (raiz || document).querySelectorAll('img[data-mid]').forEach((i) => { const k = i.dataset.mid; i.removeAttribute('data-mid'); midia(k).then((m) => { if (m && m.img) i.src = m.img; else if (i.parentNode) i.parentNode.textContent = i.parentNode.dataset.e || '🎬'; }); }); }
function avisar(t, ms) { const a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('on'), ms || 2600); }
const P = (id) => B.palavras[id], C = (id) => B.cartas[id];
let ordemG = null, SONSF = null; const zera = () => { ordemG = null; SONSF = null; LGS = null; };
/** Som do filme desta frase, se houver (vale também para palavra nova que use a mesma frase). */
function somDe(f) { const t = typeof f === 'string' ? f : f.e; if (f && f.s) return f.s; if (!SONSF) { SONSF = {}; Object.keys(B.palavras).forEach((id) => (P(id).fr || []).forEach((x) => { if (x.s) SONSF[M.solta(x.e)] = x.s; })); } return SONSF[M.solta(t)] || ''; }
const cenaDe = (p) => (p.fr || []).map(somDe).filter(Boolean)[0] || '';
function cor(cat) { if (!ordemG) { ordemG = {}; Object.keys(B.palavras).forEach((id) => { const c = P(id).cat || 'sem grupo'; if (!(c in ordemG)) ordemG[c] = Object.keys(ordemG).length; }); } const c = CORES[(ordemG[cat] || 0) % CORES.length]; return `--g:${c[0]};--gt:${escuro.matches ? c[2] : c[1]}`; }
const corG = (cat) => /--gt:(#\w+)/.exec(cor(cat))[1];
const pron = (p) => p.pr || (p.lg ? '' : M.pronunciar(p.es));
let LGS = null;   // de que língua é esta frase? (só as que não são espanhol)
function lgDe(t) { if (!LGS) { LGS = {}; Object.keys(B.palavras).forEach((id) => { const p = P(id); if (!p.lg) return; LGS[M.solta(p.es)] = p.lg; (p.fr || []).forEach((f) => { LGS[M.solta(f.e)] = p.lg; }); }); } return LGS[M.solta(t)] || ''; }
const pronHtml = (t) => esc(t).replace(/([A-ZÁÉÍÓÚÂÊÔÃÕÇÑ]{2,}|(?<=^|[\s-])[A-ZÁÉÍÓÚÂÊÔ](?=$|[\s-]))/g, '<b>$1</b>');
const figSrc = (p) => B.aj.foto && p.foto !== 0 ? (p.img || (typeof p.foto === 'string' ? p.foto : '')) : '';
function fig(p) { const s = figSrc(p), e = esc(p.em || inicial(p)), k = cenaDe(p); if (k) return `<span class="fig cena" aria-hidden="true" data-e="${e}"><img data-mid="${esc(k)}" alt=""></span>`; return `<span class="fig" aria-hidden="true" data-e="${e}">${s ? `<img src="${esc(s)}" alt="" referrerpolicy="no-referrer">` : e}</span>`; }
const emG = (n) => (B.ge && B.ge[n]) || (M.grupos(B).filter((x) => x.nome === n)[0] || {}).em || '';
const inicial = (p) => emG(p.cat || 'sem grupo') || '💬';
const plural = (n, um, muitos) => n + ' ' + (n === 1 ? um : muitos);
document.addEventListener('error', (e) => { const i = e.target; if (i && i.tagName === 'IMG' && i.parentNode && i.parentNode.classList.contains('fig')) i.parentNode.textContent = i.parentNode.dataset.e; }, true);
const mistura = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---------- voz ----------
const VOZES = [['es-MX', 'México'], ['es-CO', 'Colômbia'], ['es-AR', 'Argentina'], ['es-CL', 'Chile'], ['es-PE', 'Peru'], ['es-US', 'Estados Unidos (latino)'], ['mix', 'Alternar sotaques, para acostumar o ouvido']];
let ultFala = {t: '', q: 0};
function voz() {
  const v = (window.speechSynthesis ? speechSynthesis.getVoices() : []).filter((x) => /^es/i.test(x.lang)), l = (x) => x.lang.replace('_', '-'); if (B.aj.voz === 'mix') { const m = v.filter((x) => l(x) !== 'es-ES'); if (m.length) return m[Math.floor(Math.random() * m.length)]; }
  const ordem = [B.aj.voz, 'es-MX', 'es-US', 'es-419', 'es-CO', 'es-AR', 'es-CL', 'es-PE'];
  for (const o of ordem) { const a = v.filter((x) => l(x) === o); if (a.length) return a.filter((x) => /google|natural|online|enhanced|paulina/i.test(x.name))[0] || a[0]; }
  return v.filter((x) => l(x) !== 'es-ES')[0] || v[0] || null;
}
let tocador = null;
function toca(url, lento) { if (tocador) tocador.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); tocador = new Audio(url); tocador.preservesPitch = true; tocador.playbackRate = lento ? 0.65 : 1; return tocador.play().catch(() => {}); }
function falar(t, forcar) {   // tocar de novo na mesma palavra fala devagar; frase de filme toca o som do filme
  if (!t) return; const de = forcar || (ultFala.t === t && Date.now() - ultFala.q < 6000), k = somDe(t); if (k) { ultFala = {t: de ? '' : t, q: Date.now()}; midia(k).then((m) => { if (m && m.som) toca(m.som, de); else sintese(t, de); }); return; }
  ultFala = {t: de ? '' : t, q: Date.now()}; sintese(t, de);
}
function sintese(t, de) {
  if (tocador) tocador.pause(); if (!window.speechSynthesis) return; speechSynthesis.cancel();
  const lg = lgDe(t), outra = lg ? M.LINGUAS[lg].voz : '', u = new SpeechSynthesisUtterance(t), v = lg ? speechSynthesis.getVoices().filter((x) => x.lang.replace('_', '-').indexOf(lg) === 0)[0] : voz(); u.lang = v ? v.lang : outra || lingua(); if (v) u.voice = v; u.rate = de ? 0.55 : 0.88; speechSynthesis.speak(u);
}
const lingua = () => B.aj.voz === 'mix' ? 'es-MX' : B.aj.voz;
if (window.speechSynthesis) speechSynthesis.getVoices();
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
function ouvir(es, botao, fim) {
  if (rec) { try { rec.stop(); } catch (e) { /* já parou */ } return; }
  if (window.speechSynthesis) speechSynthesis.cancel(); rec = new Rec(); rec.lang = lgDe(es) ? M.LINGUAS[lgDe(es)].voz : lingua(); rec.maxAlternatives = 5; rec.interimResults = false; let veio = false; botao.classList.add('escutando');
  rec.onresult = (e) => { veio = true; const l = []; for (let i = 0; i < e.results[0].length; i++) l.push(e.results[0][i].transcript); const r = M.corrigirFala(l, es); if (lgDe(es)) r.dicas = []; fim(r); };
  rec.onerror = (e) => { veio = true; fim({r: 'nada', ouvi: '', erro: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Libere o microfone para este site no navegador.' : e.error === 'network' ? 'O reconhecimento de voz precisa de internet.' : 'Não ouvi nada. Tente de novo.'}); };
  rec.onend = () => { rec = null; botao.classList.remove('escutando'); if (!veio) fim({r: 'nada', erro: 'Não ouvi nada. Tente de novo.'}); };
  try { rec.start(); } catch (e) { rec = null; botao.classList.remove('escutando'); }
}
const palsHtml = (f) => f.palavras.map((x) => `<i class="${x.r}">${esc(x.p)}</i>`).join(' ');
function falaHtml(f, esconde) { return !f ? '' : f.erro ? esc(f.erro) : f.r === 'certo' ? 'Perfeito! Ouvi certinho.' : `${esconde ? '' : palsHtml(f) + '<br>'}${f.r === 'quase' ? 'Quase' : 'Ainda não'}: ouvi "${esc(f.ouvi)}".${f.dicas[0] ? ' <b>' + esc(f.dicas[0]) + '</b>' : ' Escute e repita.'}`; }

// ---------- treinar a fala: corrige palavra por palavra e compara com o áudio do filme ----------
let TF = null, gra = null;
function treino(es, serie) { if (dlg.open && !serie) fecha(); TF = {es: es, k: somDe(es), r: null, c: null, minha: '', serie: serie}; pintaTreino(); falar(es); }
// ---------- meus sons difíceis ----------
const SONS = window.EspFonemas;
function treinaSom(chave, i) {
  const l = SONS.treino(B, chave, 8); if (!l.length) return; i = (i + l.length) % l.length;
  treino(l[i].es, {k: chave, i: i, n: l.length, pt: l[i].pt, meu: l[i].meu});
}
function aprendeSons(frase, r) { SONS.anotar(B, frase, r); salvar(); if (TELA === 'palavras' && ABA === 'sons') palavras(); }
function linhaSom(k) {
  const d = SONS.DIFICEIS[k], x = (B.sons || {})[k];
  return `<button class="bt som-l" data-a="somD" data-v="${k}"><b>${esc(d.nome)}</b><small>${x && x.n ? `errei ${plural(x.n, 'vez', 'vezes')}${SONS.melhorou(x) ? ' · melhorou' : ''}` : esc(d.ex.slice(0, 3).map((e) => e[0]).join(', '))}</small></button>`;
}
function abaSons() {
  const meus = SONS.meus(B), resto = Object.keys(SONS.DIFICEIS).filter((k) => meus.indexOf(k) < 0);
  return `${meus.length ? `<h3>Os que eu mais erro</h3><div class="sons-g">${meus.map(linhaSom).join('')}</div><h3>Outros sons</h3>` : '<p class="sub">Quando o senhor usar "Analisar os sons" no treino de fala, os que errar aparecem aqui em cima. Já pode treinar qualquer um.</p>'}<div class="sons-g">${resto.map(linhaSom).join('')}</div>`;
}
function pintaTreino(msg) {
  const f = TF.r, c = TF.c; const se = TF.serie, sd = se && SONS.DIFICEIS[se.k];
  abreDlg(`<h2 style="margin-top:4px">${se ? esc(sd.nome) : 'Treinar a fala'}</h2>${se ? `<p class="sub" style="margin:0 0 12px">${esc(sd.dica)}</p><p class="sub" style="margin:0">${se.i + 1} de ${se.n} · ${se.meu ? 'do meu banco' : 'exemplo'}${se.pt ? ' · ' + esc(se.pt) : ''}</p>` : ''}<p class="frasao tf">${f && f.palavras ? palsHtml(f) : esc(TF.es)}</p><p class="som" style="margin:0 0 14px">${lgDe(TF.es) ? esc(M.LINGUAS[lgDe(TF.es)].nome) : pronHtml(M.pronunciar(TF.es))}</p>
    <div class="linha"><button class="bt" data-a="som" data-v="${esc(TF.es)}">${ic('som')} Ouvir</button><button class="bt" data-a="devagar">${ic('som')} Devagar</button></div>
    <div class="linha" style="margin-top:10px">${Rec ? `<button class="bt cheio" data-a="tfala">${ic('mic')} Falar e corrigir</button>` : ''}${window.MediaRecorder && navigator.mediaDevices ? `<button class="bt" data-a="tgrava">${ic(gra ? 'parar' : 'gravar')} ${gra ? 'Parar' : 'Gravar e comparar'}</button>` : ''}</div>
    ${se ? `<div class="linha" style="margin-top:10px"><button class="bt" data-a="somI" data-v="${se.i - 1}">← Anterior</button><button class="bt" data-a="somI" data-v="${se.i + 1}">Próxima →</button></div>` : ''}${window.SonsEsp && !lgDe(TF.es) ? window.SonsEsp.caixa(TF.es) : ''}<div aria-live="polite">${msg ? `<p class="sub" style="margin:14px 0 0">${esc(msg)}</p>` : ''}
    ${f ? f.erro ? `<p class="sub" style="margin:14px 0 0">${esc(f.erro)}</p>` : `<div class="res ${f.r === 'errado' ? 'erro' : ''}"><b>${f.nota} de 100${f.r === 'certo' ? ': perfeito' : ''}</b>${f.r === 'certo' ? 'O aparelho entendeu todas as palavras.' : `<div>Ouvi: "${esc(f.ouvi)}".</div>${f.dicas.length ? `<ul class="dicas">${f.dicas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`}</div>` : ''}
    ${TF.minha ? `<div class="res neutro">${c ? `<b>Melodia ${c.melodia} · Ritmo ${c.ritmo}</b><div>${c.melodia >= 75 ? 'O sobe e desce da voz está muito parecido.' : c.melodia >= 50 ? 'Quase: veja onde a linha do filme sobe e a sua fica reta.' : 'A melodia saiu diferente. Imite a linha do filme, exagerando.'} ${c.vezes > 1.25 ? `Você falou ${c.vezes.toFixed(1).replace('.', ',')} vezes mais devagar.` : c.vezes < 0.8 ? 'Você falou mais rápido que o filme.' : 'O tempo está bom.'}</div>${curvas(c)}` : TF.k ? '<b>Gravação pronta</b><div>Não deu para medir desta vez: fale um pouco mais alto e perto do microfone.</div>' : '<b>Gravação pronta</b><div>Escute o modelo e depois a sua voz. A medida de melodia e ritmo aparece nas frases tiradas de filme.</div>'}<div class="linha" style="margin-top:10px"><button class="bt fino" data-a="som" data-v="${esc(TF.es)}">${ic('tocar')} Modelo</button><button class="bt fino" data-a="tminha">${ic('tocar')} Minha voz</button></div></div>` : ''}</div>`);
}
function curvas(c) { const l = c.a.concat(c.b), mi = Math.min(...l), ma = Math.max(...l), y = (v) => (70 - 60 * (v - mi) / Math.max(4, ma - mi)).toFixed(1), d = (q) => q.map((v, i) => (i ? 'L' : 'M') + (i * 300 / (q.length - 1)).toFixed(1) + ' ' + y(v)).join(''); return `<svg class="curvas" viewBox="0 0 300 76" role="img" aria-label="Melodia do filme e da minha voz"><path d="${d(c.a)}"/><path class="eu" d="${d(c.b)}"/></svg><div class="legenda"><span><i style="background:var(--mudo)"></i>filme</span><span><i style="background:var(--quetzal)"></i>eu</span></div>`; }
async function amostras(blob) { const X = window.AudioContext || window.webkitAudioContext, cx = new X(); try { const b = await cx.decodeAudioData(await blob.arrayBuffer()); return M.contorno(b.getChannelData(0), b.sampleRate); } finally { cx.close(); } }
async function grava() {
  if (gra) { gra.stop(); return; } let fx; if (tocador) tocador.pause(); if (window.speechSynthesis) speechSynthesis.cancel();
  try { fx = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, autoGainControl: true}}); } catch (e) { return pintaTreino('Libere o microfone para este site no navegador.'); }
  const pe = [], r = new MediaRecorder(fx); gra = r; r.ondataavailable = (e) => { if (e.data.size) pe.push(e.data); }; const fim = setTimeout(() => { if (r.state === 'recording') r.stop(); }, 9000);
  r.onstop = async () => { clearTimeout(fim); gra = null; fx.getTracks().forEach((x) => x.stop()); if (!TF || !dlg.open) return; const b = new Blob(pe, {type: r.mimeType}); if (TF.minha) URL.revokeObjectURL(TF.minha); TF.minha = URL.createObjectURL(b); TF.c = null; pintaTreino('Medindo…'); if (TF.k) { try { const m = await midia(TF.k); TF.c = M.compararVoz(await amostras(m.blob), await amostras(b)); } catch (e) { TF.c = null; } } if (TF && dlg.open) pintaTreino(); };
  r.start(); pintaTreino('Gravando. Fale a frase e toque em Parar.');
}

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
      salvar(); if (TELA === 'estudar' && !E.virada && !arr) estudar(true);
    }).catch(() => { /* sem internet: fica o emoji */ }).then(() => { buscando = false; });
}

// ---------- topo e abas ----------
$('volta').innerHTML = ic('voltar'); $('b-aj').innerHTML = ic('aj'); try { if (window.top !== window) $('volta').hidden = true; } catch (e) { $('volta').hidden = true; }
[['estudar', 'Estudar'], ['associar', 'Associar'], ['adicionar', 'Adicionar'], ['palavras', 'Banco']].forEach((x) => { document.querySelector(`.nav [data-t="${x[0]}"]`).innerHTML = `<span>${ic(x[0])}</span>${x[1]}`; });
document.querySelector('.nav').onclick = (e) => { const b = e.target.closest('button'); if (b) { J = null; mostrar(b.dataset.t); } };
function topo() { const r = M.resumo(B, Date.now()); $('m-n').textContent = r.sei; $('anel').style.opacity = r.sei ? 1 : 0; $('anel').setAttribute('stroke-dasharray', Math.min(1, r.sei / M.META) * 106.8 + ' 200'); $('m-s').textContent = `${r.total} no banco · hoje ${r.hoje[1]} certas` + (r.seguidos > 1 ? ` · ${r.seguidos} dias seguidos` : ''); }
function mostrar(t) {
  TELA = t; CV = ''; const na = t === 'filme' ? 'adicionar' : t; ['estudar', 'associar', 'adicionar', 'palavras', 'filme'].forEach((x) => { $('t-' + x).hidden = x !== t; if (x !== t) $('t-' + x).innerHTML = ''; const b = document.querySelector(`.nav [data-t="${x}"]`); if (b) { if (x === na) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } });
  $('principal').scrollTop = 0; zera(); topo(); ({estudar: () => estudar(), associar, adicionar, palavras, filme: () => window.FilmeEsp.desenha()})[t]();
}

// ---------- estudar ----------
// HIST: cartas por onde já passei hoje. HI = HIST.length é a carta da vez; antes disso, estou revendo uma que passou.
let HIST = [], HI = 0, VEZ = null, PULEI = {};
function novaCarta() {
  const f = M.fila(B, Date.now()), l = f.agora.concat(f.fila, f.depois); let c1 = l.filter((x) => !PULEI[x] && x !== E.id)[0]; if (!c1 && l.length) { PULEI = {}; c1 = l.filter((x) => x !== E.id)[0] || l[0]; }
  const id = c1 || '', c = C(id), lado = B.aj.lado; E = {id: id, emPt: !!c && (lado === 'pt' || (lado === 'mix' && (c.reps + (c.lap || 0)) % 2 === 1)) || (!c && lado === 'pt'), virada: false, pista: !c, ouviu: null};
}
function reve() { while (HI < HIST.length && !P(HIST[HI].id)) HIST.splice(HI, 1); if (HI >= HIST.length) { E = VEZ || {id: ''}; VEZ = null; return estudar(!!E.id); } const h = HIST[HI]; E = {id: h.id, emPt: h.emPt, virada: false, pista: false, ouviu: null, h: h}; estudar(true); }
function volta1() { if (!HI) { avisar('Esta é a primeira carta de agora.'); return false; } if (HI === HIST.length) VEZ = E; HI--; reve(); return true; }
function segue1() { if (HI < HIST.length) { HI++; reve(); return true; } if (!E.id) return false; HIST.push({id: E.id, emPt: E.emPt}); PULEI[E.id] = 1; HI = HIST.length; estudar(); return true; }   // pular não conta como erro: a carta volta mais tarde
const seta = (d, off) => `<button class="seta ${d < 0 ? 'e' : 'd'}" data-a="${d < 0 ? 'ant' : 'seg'}" aria-label="${d < 0 ? 'Voltar à anterior' : 'Ir para a próxima'}" ${off ? 'disabled' : ''}>${ic(d < 0 ? 'voltar' : 'segue')}</button>`;
const tamanho = (t) => t.length > 60 ? 'g' : t.length > 26 ? 'l' : t.length > 13 ? 'm' : '';
/** Frase de contexto na frente da carta: com a palavra em destaque ou com a lacuna. */
function contexto(p, esconde) { if (p.fz) return ''; const l = M.lacunas(p).filter((x) => M.solta(x.frase) !== M.solta(p.es)), f = l.filter((x) => somDe(x.frase))[0] || l[0]; if (!f) return ''; return `<p class="ctx">${esc(f.antes)}${esconde ? '<i>&nbsp;</i>' : `<b>${esc(f.palavra)}</b>`}${esc(f.depois)}${esconde && f.pt ? `<small>${esc(f.pt)}</small>` : ''}</p>`; }
const frenteFala = (p) => { const l = p.fz ? [] : M.lacunas(p).filter((x) => somDe(x.frase)); return l[0] ? l[0].frase : p.es; };
function estudar(mantem) {
  const s = $('t-estudar'); if (!mantem || !E.id || !P(E.id)) novaCarta(); const f = M.fila(B, Date.now());
  if (!Object.keys(B.palavras).length) return inicio(s);
  if (!E.id) { const h = M.resumo(B, Date.now()).hoje, fa = Object.keys(B.palavras).filter((id) => !P(id).pt).length; s.innerHTML = `<div class="vazio"><div class="grande">🎉</div><h2>¡Muy bien!</h2><p class="sub">Por hoje é isso: ${h[1]} certas e ${h[2]} para reforçar.${f.guardadas ? ` Há ${f.guardadas} palavras novas esperando.` : ''}${fa ? ` ${fa} ${fa === 1 ? 'espera' : 'esperam'} a tradução do ChatGPT.` : ''}</p>${f.guardadas ? '<button class="bt cheio" data-a="mais">Aprender mais 5 agora</button>' : '<button class="bt cheio" data-a="ir" data-v="adicionar">Trazer palavras novas</button>'}<button class="bt" data-a="ir" data-v="associar">Treinar associando</button>${HIST.length ? `<button class="bt" data-a="ant">${ic('voltar')} Voltar às cartas</button>` : ''}</div>`; return; }
  const p = P(E.id), c = C(E.id), agora = Date.now(), nova = !c, mostraFig = E.emPt || E.pista || !!cenaDe(p), h = E.h, jaDei = h && h.depois && h.depois === c, base = jaDei ? h.antes : c, tx = E.emPt ? p.pt : p.es;
  const frente = `<div class="lado frente ${E.virada ? '' : 'vivo'}" data-a="virar"><div class="selo"><span>${h ? 'Voltei' : p.fz ? 'Frase' : nova ? 'Palavra nova' : c.st === 2 ? 'Revisão' : 'De novo'}</span><span>${h ? `${HI + 1} de ${HIST.length}` : f.rever + f.novas + ' hoje'}</span></div>${mostraFig ? fig(p) : ''}
    <p class="pal ${tamanho(tx)}">${esc(tx)}</p>${contexto(p, E.emPt)}<p class="perg">${E.emPt ? `Como se diz em ${M.LINGUAS[p.lg || 'es'].nome}?` : nova ? 'Escute, repita e vire a carta.' : 'O que quer dizer?'}</p>
    ${E.emPt ? '' : `<button class="claro" data-a="som" data-v="${esc(frenteFala(p))}">${ic('som')} Ouvir</button>`}${!mostraFig ? `<button class="claro" data-a="pista">${ic('figura')} Ver uma pista</button>` : ''}</div>`;
  s.innerHTML = `<div class="mesa"><div class="palco ${E.virada ? 'virada' : ''}" data-desl style="${cor(p.cat)}"><div class="lados">${frente}<div class="lado verso ${E.virada ? 'vivo' : ''}" ${E.virada ? '' : 'aria-hidden="true" inert'}>${verso(E.id)}</div></div></div>
    <p class="ouviu ${E.ouviu ? E.ouviu.r : ''}" role="status">${E.ouviu ? falaHtml(E.ouviu, E.emPt && !E.virada) : jaDei ? `Você marcou "${h.ok ? 'acertei' : 'errei'}". Pode mudar.` : ''}</p>${seta(-1, !HI)}
    ${E.virada ? `<div class="resp"><button class="bt nao" data-a="nota" data-v="0">Errei<small>${M.quando(M.responder(base, false, agora, E.id), agora)}</small></button><button class="bt cheio" data-a="nota" data-v="1">Acertei<small>${M.quando(M.responder(base, true, agora, E.id), agora)}</small></button></div>`
      : `<div class="resp"${Rec ? '' : ' style="grid-template-columns:1fr"'}>${Rec ? `<button class="bt" data-a="mic" style="flex-direction:row;gap:8px">${ic('mic')} Falar</button>` : ''}<button class="bt cheio" data-a="virar" style="flex-direction:row;gap:8px">${ic('virar')} Virar</button></div>`}${seta(1)}</div>`; poeMidia(s);
}
// ---------- Reverso Context: toca na palavra e abre a tradução com exemplos ----------
const reverso = (x, lg) => `https://context.reverso.net/translation/${M.LINGUAS[lg || 'es'].rev}-portuguese/` + encodeURIComponent(x.toLowerCase());
const comLinks = (t, lg) => String(t).split(/(\s+)/).map((x) => { const w = x.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''); return w ? `<a class="rv" href="${reverso(w, lg === undefined ? lgDe(t) : lg)}" target="_blank" rel="noopener">${esc(x)}</a>` : esc(x); }).join('');
const botaoReverso = (es, lg) => `<a class="pil rvb" href="${reverso(M.semArtigo(es).replace(/[¿?¡!.,]/g, '').trim(), lg)}" target="_blank" rel="noopener">Reverso ↗</a>`;
function verso(id, ficha) {
  const p = P(id), a = p.minha || p.dica, cl = [p.cat && p.cat !== 'sem grupo' ? p.cat : '', p.sub, p.cl].filter(Boolean);
  return `<div class="v1"><div class="cab">${fig(p)}<div style="min-width:0;flex:1"><p class="pal ${tamanho(p.es)}">${esc(p.es)}</p><p class="som">${pronHtml(pron(p))}</p></div><button class="ouvir" data-a="som" data-v="${esc(p.es)}" aria-label="Ouvir ${esc(p.es)}">${ic('som')}</button></div>
    <p class="trad">${esc(p.pt || 'Falta a tradução: peça em Adicionar, "Completar cartões".')}</p><div class="pilulas">${cl.map((x, i) => `<span class="pil ${i ? '' : 'pg'}">${esc(x)}</span>`).join('')}${p.lg ? `<span class="pil">${M.LINGUAS[p.lg].nome}</span>` : ''}${botaoReverso(p.es, p.lg)}</div>${a ? `<div class="dica"><b>${p.minha ? 'Minha associação:' : 'Para lembrar:'}</b> ${esc(a)}</div>` : ''}</div>
    <div class="v2">${(p.fr || []).slice(-3).map((f) => `<div class="frase"><button class="ouvir" data-a="som" data-v="${esc(f.e)}" aria-label="Ouvir a frase">${ic(somDe(f) ? 'filme' : 'som')}</button><p>${comLinks(f.e, p.lg)}<br><small>${esc(f.p)}</small></p><button class="ouvir so" data-a="treino" data-v="${esc(f.e)}" aria-label="Treinar a fala desta frase">${ic('mic')}</button></div>`).join('')}
    ${p.fam && p.fam.length ? `<div class="pilulas">${p.fam.map((x) => `<button class="pil" data-a="som" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    ${ficha ? '' : `<div class="linha" style="margin-top:auto;padding-top:10px"><button class="bt fino" data-a="virar">${ic('virar')} Frente</button><button class="bt fino" data-a="mapaP" data-v="${esc(id)}">${ic('mapa')} Mapa</button><button class="bt fino" data-a="abre" data-v="${esc(id)}">${ic('lapis')} Editar</button></div>`}
    ${figSrc(p) && !p.img && !cenaDe(p) ? '<p class="credito">Foto: Wikipédia</p>' : ''}</div>`;
}
var JSON_EXEMPLO = '{\n  "palavras": [\n    {"es": "la cuenta", "pt": "a conta"},\n    {"es": "tengo hambre", "pt": "estou com fome"}\n  ]\n}';
function exemploJson() { return `<details><summary class="ver">Como é o JSON</summary><p>O ChatGPT já devolve neste formato. Para escrever à mão, basta a palavra em espanhol (es) e a tradução (pt):</p><pre class="pedido">${esc(JSON_EXEMPLO)}</pre><button class="bt fino" data-a="copiarExemplo">Copiar este exemplo</button></details>`; }
/** Colou na tela inicial: guarda e mostra o resultado na aba Adicionar */
function importarIni(t) { const x = importar(t); if (x) mostrar('adicionar'); else avisar('Não deu para ler. Copie o bloco de código inteiro.', 4000); }
function inicio(s) {
  s.innerHTML = `<div class="vazio"><div class="grande">🌎</div><h2>Seu espanhol começa aqui</h2><p class="sub">O banco está vazio e cresce com você. Converse com o ChatGPT e traga o código do fim da conversa: as palavras chegam separadas por grupo, sem repetir, e viram cartões e mapas mentais.</p>
    <div class="bloco ini"><h3><span class="num">1</span>Copie o prompt</h3><p>Cole em uma conversa nova do ChatGPT e converse em espanhol.</p><div class="linha"><button class="bt cheio" data-a="copiar">${ic('copiar')} Copiar o prompt</button><a class="bt" href="https://chatgpt.com/" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${ic('abrir')} Abrir ChatGPT</a></div><details><summary class="ver">Ver o prompt</summary><pre class="pedido">${esc(textoPedido())}</pre></details></div>
    <div class="bloco ini"><h3><span class="num">2</span>Cole o JSON</h3><p>No fim da conversa, escreva <b>gerar cartões</b>, copie o bloco de código e cole aqui.</p><textarea class="caixa" id="cxi" placeholder="Cole o JSON aqui: entra sozinho" aria-label="JSON do ChatGPT"></textarea><button class="bt cheio" data-a="colarIni">${ic('colar')} Colar e guardar no banco</button>${exemploJson()}</div>
    <button class="bt" data-a="ir" data-v="adicionar">Outras formas de adicionar</button><button class="bt" data-a="trazer">Trazer minha cópia</button></div>`;
}
function virar() { if (!E.id) return; E.virada = !E.virada; gira(E.virada); if (E.virada) falar(frenteFala(P(E.id))); }
function gira(v) { const s = $('t-estudar'), anim = s.querySelector('.palco'); estudar(true); const n = s.querySelector('.palco'); if (anim && n) { n.classList.toggle('virada', !v); void n.offsetWidth; n.classList.toggle('virada', v); } }
function nota(ok) {
  if (!E.id || !E.virada) return; const agora = Date.now(), d = M.dia(agora), x = E.h; let antes = C(E.id);
  if (x && x.depois && x.depois === antes) { const hd = B.dias[x.d]; if (hd) { hd[x.ok ? 1 : 2] = Math.max(0, hd[x.ok ? 1 : 2] - 1); if (!x.antes) hd[0] = Math.max(0, hd[0] - 1); } antes = x.antes; }   // voltei e mudei de ideia: desfaz a resposta de antes
  const h = B.dias[d] || (B.dias[d] = [0, 0, 0]); if (!antes) h[0]++; h[ok ? 1 : 2]++; const c = B.cartas[E.id] = M.responder(antes, ok, agora, E.id), reg = {id: E.id, emPt: E.emPt, antes: antes, depois: c, ok: ok, d: d}; delete PULEI[E.id]; salvar(); topo();
  if (x) { Object.assign(x, reg); segue1(); } else { HIST.push(reg); if (HIST.length > 200) HIST.shift(); HI = HIST.length; estudar(); } if (E.id && !E.emPt) falar(frenteFala(P(E.id)));
}
// deslizar para os lados: para a esquerda vai, para a direita volta
let arr = null, cortaC = 0;
function anda(d) { const alvo = TELA === 'estudar' ? '#t-estudar .palco' : '#t-associar [data-desl]', foi = TELA === 'estudar' ? (d < 0 ? volta1() : segue1()) : andaJ(d), z = foi && document.querySelector(alvo); if (foi && TELA === 'associar' && J && J.l && J.l[J.i]) { if (J.t === 'dialogo' && J.l[J.i].q === 'p') falar(J.l[J.i].e); else if (J.t === 'casa' && J.fase === 1) falar(P(J.l[J.i]).es); } if (z && z.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) z.animate([{transform: `translateX(${d * 60}px)`, opacity: 0.2}, {transform: 'none', opacity: 1}], {duration: 190, easing: 'ease-out'}); }
$('principal').addEventListener('pointerdown', (e) => { const z = e.target.closest('[data-desl]'); if (!z || arr || (e.pointerType === 'mouse' && e.button) || e.target.closest('input,select,textarea')) return; arr = {z: z, id: e.pointerId, x: e.clientX, y: e.clientY, q: Date.now(), dx: 0, on: false}; });
addEventListener('pointermove', (e) => { if (!arr || e.pointerId !== arr.id) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (!arr.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { arr = null; return; } if (Math.abs(dx) < 12) return; arr.on = true; } arr.dx = dx; arr.z.style.transform = `translateX(${dx}px) rotate(${(dx / 70).toFixed(2)}deg)`; });
const soltou = (e) => { if (!arr || e.pointerId !== arr.id) return; const a = arr; arr = null; if (!a.on) return; cortaC = Date.now() + 90; a.z.style.transform = ''; if (e.type === 'pointerup' && (Math.abs(a.dx) > 70 || (Math.abs(a.dx) > 28 && Math.abs(a.dx) / (Date.now() - a.q) > 0.45))) anda(a.dx < 0 ? 1 : -1); };
addEventListener('pointerup', soltou); addEventListener('pointercancel', soltou); document.addEventListener('click', (e) => { if (Date.now() < cortaC) { e.stopPropagation(); e.preventDefault(); } }, true);

// ---------- associar ----------
function conjuntos(min) {
  const o = [], todas = Object.keys(B.palavras).filter((id) => P(id).pt), er = M.maisErradas(B, 24).filter((id) => P(id).pt), ap = Object.keys(B.cartas).filter((id) => P(id) && C(id).st !== 2);
  if (J && J.t === 'mapa' && todas.length) o.push(['!geral', 'Meu espanhol inteiro', todas]);
  if (er.length >= min) o.push(['!erro', 'Mais erradas (' + er.length + ')', er]); if (ap.length >= min) o.push(['!apr', 'Aprendendo (' + ap.length + ')', ap]);
  M.grupos(B).forEach((g) => { const l = todas.filter((id) => (P(id).cat || 'sem grupo') === g.nome); if (l.length >= min) o.push([g.nome, g.nome + ' (' + l.length + ')', l]); });
  if (todas.length >= min && !(J && J.t === 'mapa')) o.push(['!tudo', 'Todas', todas]);
  M.conversas(B).slice(0, 60).forEach((c) => { const l = c.pal.filter((id) => P(id) && P(id).pt); if (l.length >= min) o.push(['@' + c.id, c.em + ' ' + c.t, l]); }); return o;
}
const JOGOS = {mapa: ['Mapa mental', 'Tudo o que você já sabe, ligado por grupo, por conversa e por palavra. Ele se monta sozinho.', '#5B3FA6', 1], dialogo: ['Refazer a conversa', 'A mesma conversa com o ChatGPT, de novo: escute e responda de cabeça.', '#3F6B1F', 0], casa: ['Casa da memória', 'Ponha cada palavra em um cômodo da casa e refaça o caminho de cabeça.', '#A85A00', 4], pares: ['Ligar os pares', 'Junte a palavra com a figura e a tradução.', '#1D5FAE', 4], lacuna: ['Completar a frase', 'A palavra que falta dentro da frase de contexto.', '#C2185B', 4]};
function associar() {
  const s = $('t-associar'); if (J) { ({mapa, casa, pares, lacuna, dialogo})[J.t](); poeMidia(s); return; }
  const n = Object.keys(B.palavras).length;
  s.innerHTML = `<h2>Associar para não esquecer</h2><p class="sub">Cinco jeitos de prender a palavra em uma imagem, um lugar, uma frase ou uma conversa.</p><button class="bt cheio" data-a="escuta" style="margin-bottom:12px">${ic('som')} Modo escuta: ouvir e repetir</button><div class="jogos">${Object.keys(JOGOS).map((k) => `<button class="jogo" data-a="joga" data-v="${k}"><i style="background:${JOGOS[k][2]}">${ic(k)}</i><b>${JOGOS[k][0]}</b><small>${JOGOS[k][1]}</small></button>`).join('')}</div>${n < 4 ? '<p class="sub" style="margin-top:14px">Traga a primeira conversa em Adicionar: os mapas e os treinos nascem dela.</p>' : ''}`;
}
const opcoes = (l) => l.map((x) => `<option value="${esc(x[0])}" ${x[0] === J.g ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
function cabeca(titulo, min) { const c = conjuntos(min), cv = c.filter((x) => x[0][0] === '@'); if (!c.some((x) => x[0] === J.g)) J.g = c[0] ? c[0][0] : ''; return `<div class="cabt"><button class="redondo" data-a="sai" aria-label="Voltar">${ic('voltar')}</button><h2>${titulo}</h2>${c.length ? `<select data-m="grupo" aria-label="Escolher as palavras">${opcoes(c.filter((x) => x[0][0] !== '@'))}${cv.length ? `<optgroup label="Conversas">${opcoes(cv)}</optgroup>` : ''}</select>` : ''}</div>`; }
const idsG = (min) => { const c = conjuntos(min).filter((x) => x[0] === J.g)[0]; return c ? c[2] : []; };
/** Setinhas dos treinos: voltar nunca perde nada, e a resposta dada continua marcada. */
function andaJ(d) { if (!J || !J.l) return false; const n = J.i + d; if (n < 0) { if (J.t === 'casa' && J.fase === 2) { J.fase = 1; J.i = J.l.length; associar(); return true; } avisar('Este é o começo.'); return false; } if (n > J.l.length) return false; J.i = n; if (J.t === 'casa') J.v = J.fase === 2 && J.r[n] !== undefined; associar(); return true; }
const setasJ = (meio) => `<div class="setas">${seta(-1, !J.i && !(J.t === 'casa' && J.fase === 2))}<div class="meio">${meio}</div>${seta(1, J.i >= J.l.length)}</div>`;
function errouTreino(id, ok) { const p = P(id); p.tr = Math.max(0, (p.tr || 0) + (ok ? -0.5 : 1)); salvar(); }

// mapa mental: do grupo para as palavras, e de cada palavra para o que ela puxa
function no(o) { return `<${o.a ? 'button' : 'div'} lang="${o.rot === 'tradução' || o.rot === 'lembra de' || o.rot === 'conversa' ? 'pt-BR' : 'es'}" class="no ${o.sei ? 'sei' : ''} ${o.tapado ? 'tapado' : ''}" ${o.a ? `data-a="${o.a}" data-v="${esc(o.v)}"` : ''} style="${o.cor || ''}">${o.rot ? `<u>${esc(o.rot)}</u>` : ''}${o.em ? esc(o.em) + ' ' : ''}${esc(o.t)}${o.s ? `<small>${o.h ? o.s : esc(o.s)}</small>` : ''}</${o.a ? 'button' : 'div'}>`; }
// cachos: caixas com o nome do grupo e as palavras dentro, em volta do tema
function cacho(c) {
  const ab = J.ab['+' + c.nome], l = ab ? c.ids : c.ids.slice(0, c.max), resto = c.ids.length - l.length;
  return `<div class="cacho" style="${cor(c.cor)}">${c.abre ? `<button class="ct" data-a="grupoM" data-v="${esc(c.abre)}">` : '<div class="ct">'}<span>${esc(c.em || emG(c.nome) || '•')}</span><b>${esc(c.nome)}</b>${c.ids.length ? `<small>${c.ids.length}</small>` : ''}${c.abre ? '</button>' : '</div>'}<div class="pws">${l.map((id) => J.teste && !J.ab[id] ? `<button class="pw tapado" data-a="destapa" data-v="${esc(id)}"><span>${esc(P(id).em || '·')}</span><div>${esc(P(id).pt)}<small>· · ·</small></div></button>`
    : `<button class="pw ${C(id) && C(id).st === 2 ? 'sei' : ''}" data-a="mapaP" data-v="${esc(id)}"><span>${esc(P(id).em || '·')}</span><div>${esc(P(id).es)}<small>${esc(P(id).pt)}</small></div></button>`).join('')}</div>${resto ? `<button class="mais" data-a="${c.abre ? 'grupoM' : 'abreC'}" data-v="${esc(c.abre || c.nome)}">mais ${resto}</button>` : ''}${c.html || ''}</div>`;
}
function desenhaCachos(alvo, cor0, miolo, cs) {
  const lados = [[], []], peso = [0, 0]; cs.forEach((c) => { const k = peso[0] <= peso[1] ? 0 : 1; lados[k].push(c); peso[k] += 1.4 + Math.min(c.ids.length, J.ab['+' + c.nome] ? 999 : c.max) + (c.html ? 2.5 : 0); });
  alvo.innerHTML = `<div class="mapa cach" style="${cor0}"><svg class="fios" aria-hidden="true"></svg><div class="ramo e">${lados[0].map(cacho).join('')}</div><div class="miolo">${miolo}</div><div class="ramo d">${lados[1].map(cacho).join('')}</div></div>`; fios();
}
function desenhaMapa(alvo, cor0, miolo, nos) {
  const met = Math.ceil(nos.length / 2); alvo.innerHTML = `<div class="mapa" style="${cor0}"><svg class="fios" aria-hidden="true"></svg><div class="ramo e">${nos.slice(0, met).map(no).join('')}</div><div class="miolo">${miolo}</div><div class="ramo d">${nos.slice(met).map(no).join('')}</div></div>`; fios();
}
function fios() {
  const m = document.querySelector('.mapa'); if (!m) return; const b = m.getBoundingClientRect(), c = m.querySelector('.miolo').getBoundingClientRect(), y0 = c.top + c.height / 2 - b.top, x0 = c.left + c.width / 2, cach = m.classList.contains('cach'), ls = [...m.querySelectorAll(cach ? '.cacho' : '.no')], cima = cach && ls[0] && c.bottom <= ls[0].getBoundingClientRect().top + 2;
  m.querySelector('.fios').innerHTML = ls.map((n) => { const r = n.getBoundingClientRect(), esq = r.left + r.width / 2 < x0, x2 = esq ? r.right - b.left : r.left - b.left, cs = getComputedStyle(n).getPropertyValue('--gt'); let d;
    if (cima) { const y = r.top + 26 - b.top, x = x0 - b.left, q = esq ? -9 : 9; d = `M${x} ${c.bottom - b.top}V${y - 9}Q${x} ${y} ${x + q} ${y}H${x2}`; } else { const x1 = esq ? c.left - b.left : c.right - b.left, y = cach ? r.top + 26 - b.top : r.top + r.height / 2 - b.top, k = (x1 + x2) / 2; d = `M${x1} ${y0}C${k} ${y0} ${k} ${y} ${x2} ${y}`; }
    return `<path d="${d}" fill="none" stroke="${cs}" stroke-width="2.5" stroke-opacity=".45"/>`; }).join('');
}
window.addEventListener('resize', fios);
function mapa() {
  const s = $('t-associar');
  if (J.p && P(J.p)) {
    const p = P(J.p), nos = [{rot: 'tradução', t: p.pt}, {rot: 'som', t: pron(p), a: 'som', v: p.es}]; if (p.minha || p.dica) nos.push({rot: 'lembra de', t: p.minha || p.dica});
    (p.fr || []).slice(-2).forEach((f) => nos.push({rot: 'na frase', t: f.e, s: f.p, a: 'som', v: f.e}));
    (p.fam || []).forEach((x) => { const id = Object.keys(B.palavras).filter((i) => M.solta(P(i).es) === M.solta(x))[0]; nos.push({rot: 'puxa', t: x, s: id ? P(id).pt : '', a: id ? 'mapaP' : 'som', v: id || x, sei: !!id}); });
    const jaV = nos.map((n) => n.v); M.ligadas(B, J.p, 9).filter((x) => jaV.indexOf(x.id) < 0 && x.por !== 'família').slice(0, 4).forEach((x) => nos.push({rot: x.por, t: P(x.id).es, em: P(x.id).em, a: 'mapaP', v: x.id, sei: C(x.id) && C(x.id).st === 2}));
    M.conversas(B).filter((c) => c.pal.indexOf(J.p) >= 0).slice(0, 2).forEach((c) => nos.push({rot: 'conversa', t: c.em + ' ' + c.t, a: 'conv', v: c.id}));
    const lados = [[], []]; nos.forEach((n, i) => lados[i % 2].push(n));
    s.innerHTML = `<div class="cabt"><button class="redondo" data-a="mapaG" aria-label="Voltar ao grupo">${ic('voltar')}</button><h2>${esc(p.es)}</h2><button class="bt fino" data-a="abre" data-v="${esc(J.p)}">${ic('lapis')} Editar</button></div><div id="mp"></div>`;
    desenhaMapa($('mp'), cor(p.cat), `<span>${esc(p.em || inicial(p))}</span><em>${esc(p.es)}</em>`, lados[0].concat(lados[1])); return;
  }
  const cab = cabeca('Mapa mental', 1), ids = idsG(1), por = innerWidth >= 900 ? 16 : 12, pgs = Math.max(1, Math.ceil(ids.length / por)); J.pg = Math.min(J.pg || 0, pgs - 1); const l = ids.slice(J.pg * por, J.pg * por + por), g = conjuntos(1).filter((x) => x[0] === J.g)[0];
  s.innerHTML = cab + `<label class="marca"><input type="checkbox" data-m="teste" ${J.teste ? 'checked' : ''}> Testar: esconder o espanhol</label><div id="mp"></div>${pgs > 1 ? `<div class="linha" style="margin-top:12px"><button class="bt fino" data-a="pg" data-v="-1" ${J.pg ? '' : 'disabled'}>Anteriores</button><button class="bt fino" data-a="pg" data-v="1" ${J.pg < pgs - 1 ? '' : 'disabled'}>Próximas</button></div>` : ''}<p class="sub" style="margin-top:12px">${J.teste ? 'Diga em voz alta e toque para conferir.' : 'Toque em uma palavra para ouvir e ver o que ela puxa. Em cor: já aprendida.'}</p>`;
  if (!l.length) { $('mp').innerHTML = '<p class="sub">O mapa nasce da primeira conversa. Traga uma em Adicionar.</p>'; return; }
  const cs = J.g === '!geral' ? M.cachos(B, ids, 'cat').map((c) => Object.assign(c, {cor: c.nome, abre: c.nome, max: 5})) : J.g[0] === '@' ? M.cachos(B, ids, 'cat').map((c) => Object.assign(c, {cor: c.nome, max: 8})) : J.g[0] !== '!' && M.gavetas(B, J.g).length ? M.cachos(B, ids, 'sub').map((c) => Object.assign(c, {cor: J.g, max: 10})) : null;
  if (cs) {
    const v = J.g[0] === '@' && B.conv[J.g.slice(1)]; if (v && (v.apr.length || v.cor.length)) cs.push({nome: 'o que aprendi', em: '💡', ids: [], cor: 'o que aprendi', max: 0, html: v.apr.slice(0, 3).map((x) => `<p>${esc(x.x)}</p>`).join('') + v.cor.slice(0, 3).map((x) => `<p>${x.d ? `<s>${esc(x.d)}</s> ` : ''}<b lang="es">${esc(x.c)}</b></p>`).join('')});
    const pg = s.querySelector('#mp').nextElementSibling; if (pg && pg.classList.contains('linha')) pg.remove();
    desenhaCachos($('mp'), cor(v || J.g === '!geral' ? '' : J.g), v ? `<span>${esc(v.em)}</span><em>${esc(v.t)}</em>` : J.g === '!geral' ? '<span>🌎</span><em>Meu espanhol</em>' : `<span>${esc(emG(J.g) || '💬')}</span><em>${esc(J.g)}</em>`, cs); return;
  }
  const nome = !g || g[0][0] === '!' ? (g ? g[1].replace(/\s*\(\d+\)$/, '') : '') : g[0], cat0 = g && g[0][0] !== '!' ? g[0] : P(l[0]).cat;
  desenhaMapa($('mp'), cor(cat0), `<span>${esc(g && g[0][0] !== '!' ? emG(g[0]) || '💬' : '🎯')}</span><em>${esc(nome)}</em>`, l.map((id) => J.teste && !J.ab[id] ? {t: P(id).pt, em: P(id).em, s: '· · ·', a: 'destapa', v: id, tapado: true} : {t: P(id).es, em: P(id).em, s: P(id).pt, a: 'mapaP', v: id, sei: C(id) && C(id).st === 2}));
}

// casa da memória (método dos lugares)
const LUGARES = [['🚪', 'na porta de entrada'], ['🛋️', 'em cima do sofá'], ['📺', 'dentro da televisão'], ['🍽️', 'no meio da mesa'], ['🍳', 'no fogão'], ['🚿', 'debaixo do chuveiro'], ['🛏️', 'deitada na cama'], ['🪟', 'na janela do quarto']];
function casa() {
  const cab = cabeca('Casa da memória', 4); if (!J.l) { J.l = mistura(idsG(4)).slice(0, 8); J.i = 0; J.fase = 1; J.r = []; J.v = false; }
  const s = $('t-associar'), n = J.l.length, passos = `<div class="passos">${J.l.map((x, i) => `<i class="${i < J.i || (i === J.i && J.fase === 1) ? 'x' : ''}"></i>`).join('')}</div>`; if (!n) { s.innerHTML = cab + '<p class="sub">Escolha um grupo com pelo menos 4 palavras.</p>'; return; }
  if (J.i >= n) { s.innerHTML = cab + (J.fase === 1 ? `<div class="comodo"><div class="cena">🧭</div><h2>Agora refaça o caminho</h2><p class="sub">Feche os olhos, entre pela porta e lembre o que estava em cada lugar.</p><button class="bt cheio" data-a="fase2">Começar o caminho</button></div>` + setasJ('') : `<div class="comodo"><div class="cena">🏁</div><h2>${J.r.filter(Boolean).length} de ${n} no lugar certo</h2><p class="sub">${J.r.filter(Boolean).length === n ? 'Caminho perfeito. Refaça amanhã, sem olhar.' : 'As que faltaram contam como erro e voltam nos próximos treinos.'}</p><button class="bt cheio" data-a="joga" data-v="casa">Outra casa</button></div>` + setasJ('')); return; }
  const id = J.l[J.i], p = P(id), L = LUGARES[J.i];
  s.innerHTML = cab + passos + (J.fase === 1 ? `<div class="comodo" data-desl style="${cor(p.cat)}"><div class="cena"><span>${L[0]}</span>${fig(p)}</div><p class="pal" style="color:var(--gt)">${esc(p.es)}</p><p class="som">${pronHtml(pron(p))}</p><p class="trad" style="margin:8px 0 10px">${esc(p.pt)}</p><p class="sub">Imagine isso ${L[1]}. Quanto mais estranha a cena, melhor ela gruda.</p></div>${setasJ(`<button class="bt" data-a="som" data-v="${esc(p.es)}">${ic('som')} Ouvir</button><button class="bt cheio" data-a="prox">Próximo</button>`)}`
    : `<div class="comodo" data-desl style="${cor(p.cat)}"><div class="cena"><span>${L[0]}</span>${J.v ? fig(p) : '<span class="fig">?</span>'}</div><p class="sub" style="margin-bottom:6px">O que estava ${L[1]}?</p>${J.v ? `<p class="pal" style="color:var(--gt)">${esc(p.es)}</p><p class="trad" style="margin:6px 0 0">${esc(p.pt)}</p>` : ''}</div>${setasJ(J.v ? `<button class="bt nao" data-a="lembrei" data-v="0">${J.r[J.i] === false ? '✓ ' : ''}Esqueci</button><button class="bt cheio" data-a="lembrei" data-v="1">${J.r[J.i] ? '✓ ' : ''}Lembrei</button>` : '<button class="bt cheio" data-a="mostra">Mostrar</button>')}`);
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
  const cab = cabeca('Completar a frase', 4), s = $('t-associar'); if (!J.l) { J.l = mistura(idsG(4).filter((id) => M.lacunas(P(id)).length)).slice(0, 8); J.i = 0; J.qs = []; }
  if (!J.l.length) { s.innerHTML = cab + '<div class="bloco"><p>As palavras deste grupo ainda não têm frase.</p><button class="bt cheio" data-a="completar">Pedir as frases ao ChatGPT</button></div>'; return; }
  if (J.i >= J.l.length) { s.innerHTML = cab + `<div class="comodo"><div class="cena">✍️</div><h2>${J.qs.filter((x) => x && x.r && x.r === x.certa).length} de ${J.l.length} certas</h2><button class="bt cheio" data-a="joga" data-v="lacuna">Outra rodada</button></div>` + setasJ(''); return; }
  const id = J.l[J.i]; J.q = J.qs[J.i]; if (!J.q) { const ls = M.lacunas(P(id)), l = ls.filter((x) => somDe(x.frase))[0] || ls[Math.floor(Math.random() * ls.length)], outras = mistura(idsG(4).filter((x) => x !== id)).concat(mistura(Object.keys(B.palavras).filter((x) => x !== id))), op = [M.semArtigo(l.palavra)]; outras.some((x) => { const w = M.semArtigo(P(x).es); if (op.indexOf(w) < 0 && w.split(' ').length <= 2) op.push(w); return op.length >= 4; }); J.q = J.qs[J.i] = {l: l, op: mistura(op), certa: M.semArtigo(l.palavra), r: ''}; }
  const q = J.q;
  s.innerHTML = cab + `<div class="passos">${J.l.map((x, i) => `<i class="${i < J.i ? 'x' : ''}"></i>`).join('')}</div><div class="bloco" data-desl>${somDe(q.l.frase) ? `<span class="fig cena larga" data-e="🎬"><img data-mid="${esc(somDe(q.l.frase))}" alt=""></span>` : ''}<p class="frasao" style="color:var(--tinta)">${esc(q.l.antes)}<i>${q.r ? esc(q.l.palavra) : '&nbsp;'}</i>${esc(q.l.depois)}</p><p style="margin:0">${esc(q.l.pt)}</p></div><div class="ops">${q.op.map((o) => `<button class="op ${q.r ? (o === q.certa ? 'ok' : o === q.r ? 'ruim' : '') : ''}" data-a="op" data-v="${esc(o)}" ${q.r ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${setasJ(q.r ? `<button class="bt" data-a="som" data-v="${esc(q.l.frase)}">${ic('som')} Ouvir</button><button class="bt cheio" data-a="proxl">Continuar</button>` : '')}`;
}

// refazer a conversa: as falas do ChatGPT aparecem; as minhas, eu digo de cabeça
function dialogo() {
  const cs = M.conversas(B).filter((c) => c.n), s = $('t-associar'), sair = `<button class="redondo" data-a="sai" aria-label="Voltar">${ic('voltar')}</button>`;
  if (!cs.length) { s.innerHTML = `<div class="cabt">${sair}<h2>Refazer a conversa</h2></div><div class="bloco"><p>As falas das suas conversas com o ChatGPT aparecem aqui para refazer de cabeça. Traga a primeira.</p><button class="bt cheio" data-a="ir" data-v="adicionar">Começar uma conversa</button></div>`; return; }
  if (!cs.some((c) => c.id === J.c)) J.c = cs[0].id; const cab = `<div class="cabt">${sair}<h2>Refazer a conversa</h2><select data-m="cvd" aria-label="Conversa">${cs.map((c) => `<option value="${esc(c.id)}" ${c.id === J.c ? 'selected' : ''}>${esc(c.em + ' ' + c.t)}</option>`).join('')}</select></div>`;
  if (!J.l) { s.innerHTML = cab; const j = J; leConv(J.c).then((d) => { if (J !== j) return; J.l = d.dlg; J.i = 0; J.vis = {}; J.fl = {}; dialogo(); if (J.l[0] && J.l[0].q === 'p') falar(J.l[0].e); }); return; }
  const fim = J.i >= J.l.length, x = J.l[Math.min(J.i, J.l.length - 1)], tapa = !fim && x.q === 'eu' && !J.vis[J.i];
  s.innerHTML = cab + `<div class="passos">${J.l.map((y, i) => `<i class="${i < J.i ? 'x' : ''}"></i>`).join('')}</div><div class="chat" data-desl>${J.l.slice(0, J.i + 1).map((y, i) => balao(y, i === J.i && tapa, J.fl[i])).join('')}</div>${fim ? '<p class="sub" style="text-align:center">Conversa completa. Refaça amanhã sem olhar.</p>' : ''}
    ${setasJ(fim ? '<button class="bt cheio" data-a="joga" data-v="dialogo">Refazer</button>' : tapa ? `${Rec ? `<button class="bt" data-a="dfala">${ic('mic')} Falar</button>` : ''}<button class="bt cheio" data-a="dmostra">Mostrar</button>` : `<button class="bt" data-a="som" data-v="${esc(x.e)}">${ic('som')} Ouvir</button><button class="bt cheio" data-a="seg">Continuar</button>`)}`;
  const c = s.querySelector('.chat'); if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({block: 'nearest'});
}
const balao = (y, tapa, f) => `<div class="balao ${y.q}"><p>${tapa ? '<b>Sua vez</b>' : f && f.palavras && f.r !== 'certo' ? palsHtml(f) : comLinks(y.e)}${y.p ? `<small>${esc(y.p)}</small>` : ''}${f ? `<small class="ouviu ${f.r}">${f.erro ? esc(f.erro) : f.r === 'certo' ? 'Falou certinho.' : `Ouvi: "${esc(f.ouvi)}". ${esc(f.dicas[0] || '')}`}</small>` : ''}</p>${tapa ? '' : `<button class="ouvir" data-a="som" data-v="${esc(y.e)}" aria-label="Ouvir">${ic('som')}</button>`}</div>`;

// ---------- adicionar ----------
let PED = {modo: 'conversa', assunto: '', nivel: 'iniciante', foto: false, continua: ''}, RES = '', temas = null;
const textoPedido = () => PED.modo === 'completar' ? M.pedidoCompletar(B, 20) : M.pedido(B, PED);
function adicionar() {
  const s = $('t-adicionar'), er = M.maisErradas(B, 15), fal = M.faltaAlgo(B).length, cvs = M.conversas(B), cont = PED.continua && B.conv[PED.continua], sug = cvs.map((c) => c.px).filter((x, i, l) => x && l.indexOf(x) === i).slice(0, 4);
  s.innerHTML = `<div class="grade"><h2 class="tudo">Trazer do ChatGPT</h2>
  <div class="bloco"><h3><span class="num">1</span>Converse</h3><p>Copie o pedido, cole em uma conversa nova e fale em espanhol. Ele corrige sua pronúncia e diz em que grupo entra cada palavra nova.${cvs.length ? ' O pedido já leva o que você sabe, para a conversa continuar de onde parou.' : ''}</p>
    ${fal ? `<div class="linha" style="margin-bottom:12px"><button class="bt fino ${PED.modo === 'conversa' ? 'cheio' : ''}" data-a="modo" data-v="conversa">Conversar</button><button class="bt fino ${PED.modo === 'completar' ? 'cheio' : ''}" data-a="modo" data-v="completar">Completar cartões (${fal})</button></div>` : ''}
    ${PED.modo === 'conversa' ? `${cont ? `<div class="pilulas"><span class="pil pg">Continuar: ${esc(cont.t)}</span><button class="pil" data-a="semcont">Começar outra</button></div>` : ''}<label class="campo">Assunto de hoje (se quiser)<input data-m="assunto" value="${esc(PED.assunto)}" placeholder="viagem, comida, trabalho, um texto…"></label>${sug.length ? `<div class="pilulas" style="margin:-2px 0 12px">${sug.map((x) => `<button class="pil" data-a="assunto" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}<label class="campo">Meu nível<select data-m="nivel">${['iniciante', 'básico, já entendo frases simples', 'intermediário'].map((n) => `<option ${PED.nivel === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="marca"><input type="checkbox" data-m="foto" ${PED.foto ? 'checked' : ''}> Vou começar com uma foto</label>` : '<p>Vão até 20 palavras e frases que estão sem tradução, grupo, figura ou associação. Elas se completam sozinhas quando a resposta chegar.</p>'}
    ${er.length && PED.modo === 'conversa' ? `<p>Vão junto as que você mais erra: <b style="color:var(--tinta)">${esc(er.slice(0, 5).map((id) => P(id).es).join(', '))}${er.length > 5 ? ' e mais ' + (er.length - 5) : ''}</b>.</p>` : ''}
    <div class="linha"><button class="bt cheio" data-a="copiar">${ic('copiar')} Copiar pedido</button><a class="bt" href="https://chatgpt.com/" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">${ic('abrir')} Abrir ChatGPT</a></div>
    <details><summary class="ver">Ver o texto do pedido</summary><pre class="pedido" id="ped"></pre></details></div>
  <div class="bloco"><h3><span class="num">2</span>Traga o código para o banco</h3><p>No fim, escreva <b style="color:var(--tinta)">gerar cartões</b> (no modo de voz, volte para o texto antes) e copie o bloco de código. ${navigator.permissions && !/iPhone|iPad/.test(navigator.userAgent) ? 'Ao voltar para esta página ele entra sozinho, depois da primeira vez.' : 'Volte e toque no botão.'}</p>
    <button class="bt cheio" data-a="colar">${ic('colar')} Colar e guardar no banco</button><textarea class="caixa" id="cx" style="margin-top:10px" placeholder="Ou cole aqui: entra sozinho" aria-label="Código do ChatGPT"></textarea>${exemploJson()}<div id="res" aria-live="polite">${RES}</div></div>
  <div class="bloco"><h3>Cartão com print</h3><p>Viu uma cena, uma placa, uma legenda? Ponha o print, a palavra em espanhol, a tradução e a fala.</p><div class="linha"><button class="bt" data-a="print">${ic('figura')} Escolher o print</button></div><p class="sub" style="margin:8px 0 0">No computador ou Chromebook, pode só colar (Ctrl+V) nesta tela.</p></div>
  <div class="bloco"><h3>Frases de filme</h3><p>Abra um filme do seu aparelho com a legenda. Toque na frase que quer lembrar: o som, a cena e a frase de contexto viram cartão.</p><button class="bt" data-a="filme">${ic('filme')} Abrir um filme</button></div>
  <div class="bloco"><h3>Escolher por tema</h3><p>Grupos das 1.000 palavras do curso. O que você já tem não entra de novo.</p><div class="linha"><button class="bt fino" data-a="prontas">42 prontas, com frases</button><button class="bt fino" data-a="temas">Ver os temas</button></div><div id="tm"></div></div></div>`;
  $('ped').textContent = textoPedido(); if (temas) desenhaTemas();
}
function resumoRes(r, total, cortado) {
  const g = Object.keys(r.grupos), c = r.id && B.conv[r.id]; if (!r.novas.length && !r.repetidas.length && !c) return '<div class="res erro"><b>Nada para somar.</b>Os itens vieram sem a palavra ou sem a tradução.</div>';
  return `<div class="res"><b>${r.novas.length ? `${r.novas.length} ${r.novas.length === 1 ? 'palavra nova' : 'palavras novas'}. Agora são ${total} no banco.` : `Nenhuma repetida entrou. Continuam ${total} no banco.`}</b>${g.length ? `<div class="pilulas">${g.map((x) => `<span class="pil">${esc(emG(x))} ${esc(x)} +${r.grupos[x]}</span>`).join('')}</div>` : ''}${r.repetidas.length ? `<div>${r.repetidas.length} já ${r.repetidas.length === 1 ? 'existia' : 'existiam'}${r.completadas ? `, e ${r.completadas} ${r.completadas === 1 ? 'ganhou' : 'ganharam'} grupo, frase, figura ou dica` : ''}.</div>` : ''}${r.reforco ? `<div>${r.reforco} que você errou na conversa ${r.reforco === 1 ? 'volta' : 'voltam'} primeiro no estudo.</div>` : ''}
    ${c ? `<div>${r.junta ? 'Juntei na conversa' : 'Conversa guardada'}: <b style="display:inline">${esc(c.em)} ${esc(c.t)}</b>${c.cor.length ? `, com ${c.cor.length} ${c.cor.length === 1 ? 'correção' : 'correções'}` : ''}.</div><div class="linha" style="margin-top:10px"><button class="bt fino" data-a="mapaC" data-v="${esc(r.id)}">${ic('mapa')} Mapa da conversa</button><button class="bt fino" data-a="ir" data-v="estudar">${ic('estudar')} Estudar</button></div>` : ''}${cortado ? '<div>O texto veio cortado: aproveitei as palavras inteiras. Peça "mais cartões" para o resto.</div>' : ''}</div>`;
}
const pedePersistir = () => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); };
function somar(l) { const r = M.somar(B, l, Date.now()); zera(); salvar(); topo(); pedePersistir(); buscarFotos(r.novas); RES = resumoRes(r, Object.keys(B.palavras).length); return r; }
/** O código do ChatGPT entra no banco: palavras separadas por grupo, sem repetir, e a conversa inteira guardada. */
function importar(t) {
  const r = M.ler(t); if (r.erro) { RES = `<div class="res erro"><b>Não deu para ler.</b>${esc(r.erro)}</div>`; if ($('res')) $('res').innerHTML = RES; return null; }
  const x = M.receber(B, r, Date.now()); B.ult = M.marca(t); zera();
  if (x.ja) RES = `<div class="res"><b>Este código já está no banco.</b>Nada entrou repetido: é a conversa ${esc(B.conv[x.id].em)} ${esc(B.conv[x.id].t)}.</div>`; else RES = resumoRes(x, Object.keys(B.palavras).length, r.cortado);
  salvar(); topo(); pedePersistir(); if (x.id && !x.ja) guardaConv(x.id, x.dlg, t.slice(0, 400000)); buscarFotos(x.novas); if (x.novas.length || x.id) PED.continua = '';
  if ($('cx')) $('cx').value = ''; if ($('res')) { $('res').innerHTML = RES; $('res').scrollIntoView({block: 'nearest'}); } if ($('ped')) $('ped').textContent = textoPedido(); return x;
}
/** Voltei do ChatGPT com o código copiado: entra sozinho. Só olha a área de cópia no dia em que o pedido foi copiado, se o navegador já deixou, e só aceita código de cartões. */
async function espia() {
  if (document.hidden || !document.hasFocus() || !B.aj.auto || !B.pediu || Date.now() - B.pediu > 864e5 || dlg.open || !navigator.permissions || !navigator.clipboard || !navigator.clipboard.readText) return;
  try { const q = await navigator.permissions.query({name: 'clipboard-read'}); if (q.state !== 'granted') return; const t = await navigator.clipboard.readText(); if (!t || !/"(es|palavras|conversa)"\s*:/.test(t) || M.marca(t) === B.ult || M.ler(t).erro) return; if (TELA !== 'adicionar') mostrar('adicionar'); const x = importar(t); if (x && !x.ja) avisar(x.novas.length ? `Chegou do ChatGPT: ${plural(x.novas.length, 'palavra nova', 'palavras novas')}.` : 'Conversa guardada no banco.', 3600); } catch (e) { /* o navegador não deixou: continua o botão */ }
}
addEventListener('focus', () => setTimeout(espia, 250));
function carregaTemas() { if (temas) return desenhaTemas(); $('tm').innerHTML = '<p class="sub">Abrindo…</p>'; fetch('dados/es-1000.json').then((r) => r.json()).then((d) => { temas = []; d.dias.forEach((x) => x.temas.forEach((t) => temas.push(t))); if ($('tm')) desenhaTemas(); }).catch(() => { $('tm').innerHTML = '<p class="sub">Não consegui abrir os temas. Verifique a internet.</p>'; }); }
function listaTema(t) { const m = /^(\S+)\s+(.+)$/.exec(t.titulo) || ['', '💬', t.titulo]; return t.palavras.map((p) => { const l = M.LATINO[p[0]]; return l === null ? null : {es: l ? l[0] : p[0], pt: l ? l[1] : p[1], emoji: '', categoria: m[2]}; }).filter(Boolean); }
function desenhaTemas() {
  const tem = {}; Object.keys(B.palavras).forEach((id) => { tem[M.solta(P(id).es)] = 1; });
  $('tm').innerHTML = temas.map((t, i) => { const l = listaTema(t), f = l.filter((x) => !tem[M.solta(x.es)]).length; return `<div class="tema"><div><b>${esc(t.titulo)}</b><br><small>${f ? `${f} ${f === 1 ? 'nova' : 'novas'} de ${l.length}` : 'já está no banco'}</small></div><button class="bt fino" data-a="tema" data-v="${i}" ${f ? '' : 'disabled'}>Somar</button></div>`; }).join('');
}

// ---------- palavras ----------
let BUSCA = '', ABERTO = {}, ABA = 'palavras', CV = '';
const dataBr = (q) => new Date(q).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});
function palavras() {
  const s = $('t-palavras'); if (CV && B.conv[CV]) return conversaTela(s, CV); CV = '';
  const cs = M.conversas(B), abas = `<div class="abas" role="tablist">${[['palavras', 'Palavras'], ['conversas', 'Conversas' + (cs.length ? ' · ' + cs.length : '')], ['aprendi', 'Aprendi'], ['sons', 'Sons']].map((x) => `<button role="tab" aria-selected="${ABA === x[0]}" data-a="aba" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  const dias = B.copia ? Math.floor((Date.now() - B.copia) / 864e5) : -1, pe = `<div class="bloco guardado"><h3>Guardado neste aparelho</h3><p>${mega(usado())} de 2 GB. ${dias < 0 ? 'Guarde uma cópia de vez em quando.' : dias === 0 ? 'Última cópia: hoje.' : `Última cópia: há ${plural(dias, 'dia', 'dias')}.`} Ao trazer a cópia em outro aparelho, os dois bancos se juntam sem repetir.</p><div class="linha"><button class="bt fino" data-a="guardar">${ic('guardar')} Guardar cópia</button>${B.mb ? `<button class="bt fino" data-a="guardarM">${ic('filme')} Com os filmes (${mega(B.mb)})</button>` : ''}<button class="bt fino" data-a="trazer">${ic('trazer')} Trazer cópia</button></div></div>`;
  if (ABA === 'conversas') { s.innerHTML = `<h2>Meu banco</h2>${abas}${cs.length ? `<div class="cartoes">${cs.map((c) => `<button class="conv" data-a="conv" data-v="${esc(c.id)}"><span>${esc(c.em)}</span><div><b>${esc(c.t)}</b><small>${dataBr(c.q)} · ${plural(c.pal.length, 'palavra', 'palavras')}${c.cor.length ? ' · ' + plural(c.cor.length, 'correção', 'correções') : ''}</small>${c.r ? `<p>${esc(c.r)}</p>` : ''}</div></button>`).join('')}</div>` : '<p class="sub">Cada conversa que você trouxer do ChatGPT fica guardada aqui, com o diálogo, as correções e o mapa.</p><button class="bt cheio" data-a="ir" data-v="adicionar">Começar uma conversa</button>'}${pe}`; return; }
  if (ABA === 'sons') { s.innerHTML = `<h2>Meu banco</h2>${abas}${abaSons()}`; return; }
  if (ABA === 'aprendi') { const cd = M.caderno(B); s.innerHTML = `<h2>Meu banco</h2>${abas}${cd.cor.length || cd.apr.length ? `<div class="grade">${cd.cor.length ? `<div class="bloco"><h3>Fui corrigido</h3>${cd.cor.slice(0, 80).map(linhaCor).join('')}</div>` : ''}${cd.apr.length ? `<div class="bloco"><h3>Aprendi</h3>${cd.apr.slice(0, 80).map(linhaApr).join('')}</div>` : ''}</div>` : '<p class="sub">As correções que o ChatGPT fizer e as expressões novas se juntam aqui, sozinhas.</p>'}${pe}`; return; }
  const r = M.resumo(B, Date.now()), pc = (n) => (100 * n / Math.max(1, M.META)).toFixed(2) + '%';
  s.innerHTML = `<h2>Meu banco</h2>${abas}<div class="total"><b>${r.total}</b><span>de 1.000 palavras</span></div><div class="barra"><i style="width:${pc(r.sei)};background:var(--quetzal)"></i><i style="width:${pc(r.indo)};background:#E0A030"></i><i style="width:${pc(r.total - r.sei - r.indo)};background:#9DB0B9"></i></div>
  <div class="legenda"><span><i style="background:var(--quetzal)"></i>${plural(r.sei, 'aprendida', 'aprendidas')}</span><span><i style="background:#E0A030"></i>${r.indo} aprendendo</span><span><i style="background:#9DB0B9"></i>${plural(r.total - r.sei - r.indo, 'nova', 'novas')}</span></div>
  ${r.total ? `<input class="busca" type="search" id="bs" placeholder="Buscar em espanhol ou português" value="${esc(BUSCA)}" aria-label="Buscar palavra"><div id="gl" class="grupos"></div>` : '<p class="sub">O banco está vazio. Ele cresce a cada conversa e a cada filme.</p><button class="bt cheio" data-a="ir" data-v="adicionar">Trazer a primeira conversa</button>'}${pe}`;
  if (r.total) lista();
}
const linhaCor = (x) => `<div class="nota">${x.d ? `<s lang="es">${esc(x.d)}</s> ` : ''}<b lang="es">${esc(x.c)}</b>${x.p ? `<small>${esc(x.p)}</small>` : ''}</div>`;
const linhaApr = (x) => `<div class="nota">${x.k ? `<u>${esc(x.k)}</u>` : ''}${esc(x.x)}${x.e ? `<button class="exemplo" data-a="som" data-v="${esc(x.e)}" lang="es">${ic('som')} ${esc(x.e)}</button>` : ''}</div>`;
function conversaTela(s, id) {
  const c = B.conv[id], l = c.pal.filter((i) => P(i)), comFrase = l.filter((i) => M.lacunas(P(i)).length).length;
  s.innerHTML = `<div class="cabt"><button class="redondo" data-a="aba" data-v="conversas" aria-label="Voltar às conversas">${ic('voltar')}</button><h2>${esc(c.em)} ${esc(c.t)}</h2></div>
  <p class="sub">${dataBr(c.q)}${c.as ? ' · ' + esc(c.as) : ''}${c.r ? '<br>' + esc(c.r) : ''}</p>
  <div class="linha acoes"><button class="bt fino" data-a="mapaC" data-v="${esc(id)}">${ic('mapa')} Mapa</button>${c.n ? `<button class="bt fino" data-a="dlgC" data-v="${esc(id)}">${ic('dialogo')} Refazer</button>` : ''}${comFrase >= 4 ? `<button class="bt fino" data-a="treinarC" data-v="${esc(id)}">${ic('lacuna')} Treinar</button>` : ''}<button class="bt fino cheio" data-a="continuarC" data-v="${esc(id)}">Continuar no ChatGPT</button></div>
  <div class="grade"><div class="bloco" id="cv-dlg" ${c.n ? '' : 'hidden'}><h3>Diálogo</h3><p>Abrindo…</p></div>
  ${c.cor.length ? `<div class="bloco"><h3>Fui corrigido</h3>${c.cor.map(linhaCor).join('')}</div>` : ''}${c.apr.length ? `<div class="bloco"><h3>Aprendi</h3>${c.apr.map(linhaApr).join('')}</div>` : ''}
  ${l.length ? `<div class="bloco"><h3>${plural(l.length, 'palavra', 'palavras')}</h3><div class="pilulas">${l.map((i) => `<button class="pil" data-a="abre" data-v="${esc(i)}">${esc(P(i).em || '')} ${esc(P(i).es)}</button>`).join('')}</div></div>` : ''}</div>
  <div class="linha"><button class="bt fino" data-a="apagarC" data-v="${esc(id)}">${ic('lixo')} Apagar esta conversa</button></div>`;
  leConv(id).then((d) => { const x = $('cv-dlg'); if (!x || CV !== id || !d.dlg.length) return; x.innerHTML = `<h3>Diálogo</h3><div class="chat">${d.dlg.map((y) => balao(y, false)).join('')}</div>${d.bruto && d.bruto.length ? `<details><summary class="ver">Ver o texto que veio do ChatGPT</summary><pre class="pedido">${esc(d.bruto.join('\n\n'))}</pre></details>` : ''}`; });
}
const ponto = (id) => { const c = C(id); return c ? (c.st === 2 ? 'var(--quetzal)' : '#E0A030') : '#9DB0B9'; };
const item = (id) => `<button class="item" data-a="abre" data-v="${esc(id)}"><span>${esc(P(id).em || '·')}</span><div><b>${esc(P(id).es)}</b><small>${esc(P(id).pt || 'sem tradução')}</small></div><i class="ponto" style="background:${ponto(id)}"></i></button>`;
function lista(gs) {
  const q = M.semAcento(M.limpo(BUSCA)), alvo = $('gl'); gs = gs || M.grupos(B); if (!alvo) return;
  if (q) { const l = Object.keys(B.palavras).filter((id) => M.semAcento((P(id).es + ' ' + P(id).pt).toLowerCase()).indexOf(q) >= 0).sort((a, b) => M.semArtigo(P(a).es).localeCompare(M.semArtigo(P(b).es), 'es')).slice(0, 80); alvo.innerHTML = l.length ? `<div class="bloco itens">${l.map(item).join('')}</div>` : '<p class="sub">Nenhuma palavra com isso.</p>'; return; }
  const er = M.maisErradas(B, 15);
  alvo.innerHTML = (er.length ? `<details class="grupo" data-g="!erro" ${ABERTO['!erro'] ? 'open' : ''}><summary><span>🎯</span><b>As que mais erro</b><em>${er.length}</em></summary>${ABERTO['!erro'] ? er.map(item).join('') : ''}</details>` : '')
    + gs.map((g) => `<details class="grupo" data-g="${esc(g.nome)}" ${ABERTO[g.nome] ? 'open' : ''}><summary><span>${esc(emG(g.nome) || '💬')}</span><b>${esc(g.nome)}</b><em>${g.sei} de ${g.total}</em><div class="barra"><i style="width:${100 * g.sei / g.total}%;background:var(--quetzal)"></i><i style="width:${100 * g.indo / g.total}%;background:#E0A030"></i></div></summary>${ABERTO[g.nome] ? conteudoG(g.nome) : ''}</details>`).join('');
}
const conteudoG = (n) => Object.keys(B.palavras).filter((id) => (P(id).cat || 'sem grupo') === n).sort((a, b) => M.semArtigo(P(a).es).localeCompare(M.semArtigo(P(b).es), 'es')).map(item).join('') + `<button class="item" data-a="renomear" data-v="${esc(n)}"><span>${ic('lapis')}</span><div><small>Mudar o nome do grupo ou juntar com outro</small></div></button>`;
document.addEventListener('toggle', (e) => { const d = e.target; if (!d.matches || !d.matches('details.grupo')) return; const n = d.dataset.g; ABERTO[n] = d.open; if (d.open && !d.querySelector('.item')) d.insertAdjacentHTML('beforeend', n === '!erro' ? M.maisErradas(B, 15).map(item).join('') : conteudoG(n)); }, true);

// ---------- ficha da palavra e ajustes ----------
const dlg = $('folha'); const fecha = () => { if (dlg.open) dlg.close(); }; dlg.addEventListener('click', (e) => { if (e.target === dlg) fecha(); });
const abreDlg = (h) => { dlg.innerHTML = `<div class="dentro"><button class="redondo fecha" data-a="fecha" aria-label="Fechar">${ic('x')}</button>${h}</div>`; if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); } dlg.scrollTop = 0; poeMidia(dlg); };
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
  const p = P(id), v = (k) => { const e = dlg.querySelector(`[data-e="${k}"]`); return e ? e.value.replace(/\s+/g, ' ').trim() : ''; }; if (!v('es') || !v('pt')) return avisar('Preencha o espanhol e o português.'); if (v('pt') !== p.pt) delete p.fz;
  p.minha = v('minha'); p.es = v('es'); p.pt = v('pt'); p.em = v('em'); const pr = v('pr'); p.pr = pr === M.pronunciar(p.es) ? '' : pr; p.cat = M.grupo(v('cat'), M.grupos(B).map((g) => g.nome)); zera(); salvar(); fecha(); mostrar(TELA); avisar('Cartão salvo.');
}
function ajustes() {
  const a = B.aj, dentro = window.top !== window;
  abreDlg(`<h2 style="margin-top:4px">Ajustes</h2><label class="campo">Palavras novas por dia<input type="number" min="1" max="100" data-m="porDia" value="${a.porDia}"></label><label class="campo">Lado que aparece primeiro<select data-m="lado">${[['mix', 'Alternar espanhol e português'], ['es', 'Sempre espanhol'], ['pt', 'Sempre português']].map((x) => `<option value="${x[0]}" ${a.lado === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
    <label class="campo">Sotaque<select data-m="voz">${VOZES.map((x) => `<option value="${x[0]}" ${a.voz === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label><p class="sub">Se o aparelho não tiver essa voz, uso outra da América Latina. Toque duas vezes em ouvir para falar devagar.</p>
    <label class="marca"><input type="checkbox" data-m="fotoaj" ${a.foto ? 'checked' : ''}> Fotos da Wikipédia nas coisas (el, la)</label>
    <h3 style="margin:14px 0 4px">Como ler a pronúncia</h3><p class="sub" style="margin:0"><b style="color:var(--tinta)">MAIÚSCULAS</b>: sílaba forte. <b style="color:var(--tinta)">rr</b>: o j espanhol, como em "carro". <b style="color:var(--tinta)">rrr</b>: r vibrado com a ponta da língua. <b style="color:var(--tinta)">ss</b>: sempre S, nunca Z. O <b style="color:var(--tinta)">e</b> e o <b style="color:var(--tinta)">o</b> do fim não viram i e u.</p>
    <label class="marca" style="margin-top:14px"><input type="checkbox" data-m="auto" ${a.auto ? 'checked' : ''}> Ao voltar do ChatGPT, guardar sozinho o código que copiei</label>
    <p class="sub">Banco: ${mega(usado())} usados de 2 GB.</p><p class="sub" style="margin-top:12px">Deslize a carta para os lados ou use as setas para ir e voltar. No computador: espaço vira a carta, ← → vão e voltam, 1 é errei, 2 é acertei, S repete o som.</p>${dentro ? '<div class="linha"><a class="bt" href="espanhol-cartoes.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">Abrir em tela cheia</a></div><p class="sub" style="margin-top:8px">No celular, abra em tela cheia e escolha "Adicionar à tela inicial" para usar como aplicativo.</p>' : ''}`);
}
$('b-aj').onclick = ajustes;
const arq = Object.assign(document.createElement('input'), {type: 'file', accept: '.json,application/json,text/plain'});
arq.onchange = async () => {
  const f = arq.files[0]; if (!f) return; let t = ''; try { t = await f.text(); } catch (e) { arq.value = ''; return avisar('Não consegui abrir o arquivo.'); } arq.value = ''; let d = null; try { d = JSON.parse(t); } catch (e) { /* pode ser o texto do ChatGPT */ }
  if (!(d && d.v && d.palavras && !Array.isArray(d.palavras))) { const x = importar(t); if (!x) return avisar('Este arquivo não é uma cópia dos cartões.'); return mostrar('adicionar'); }
  const r = M.juntar(B, d); if (!r) return avisar('Este arquivo não é uma cópia dos cartões.'); if (d.ge) B.ge = Object.assign({}, d.ge, B.ge); zera(); salvar();
  for (const id of Object.keys(d.dlgs || {})) if (B.conv[id]) await guardaConv(id, d.dlgs[id], '');
  let faltou = 0; for (const k of Object.keys(d.midias || {})) { try { if (await midia(k)) continue; const m = d.midias[k], bl = async (u) => u ? (await fetch(u)).blob() : null; await guardaMidia(k, {som: await bl(m.som), img: await bl(m.img)}); } catch (e) { faltou++; } }
  salvar(); mostrar(TELA === 'estudar' ? 'estudar' : 'palavras'); avisar(faltou ? `Trouxe as palavras, mas ${plural(faltou, 'cena não coube', 'cenas não couberam')}.` : r.novas ? `Pronto: ${plural(r.novas, 'palavra', 'palavras')} a mais neste aparelho.` : 'Pronto: os dois aparelhos já tinham as mesmas palavras.', 3600); buscarFotos();
};
const dataUrl = (b) => new Promise((ok) => { if (!b) return ok(''); const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(''); r.readAsDataURL(b); });
/** A cópia leva palavras, conversas e, se pedido, o som e a cena de cada filme. Montada em pedaços para não encher a memória. */
async function guardar(comFilmes) {
  B.copia = Date.now(); salvar(); avisar('Preparando a cópia…'); const base = Object.assign({}, B); delete base.dlgs; delete base.mb;
  const pe = [JSON.stringify(base).slice(0, -1), ',"dlgs":{']; let n = 0; for (const id of Object.keys(B.conv)) { const d = await leConv(id); if (d.dlg.length) pe.push((n++ ? ',' : '') + JSON.stringify(id) + ':' + JSON.stringify(d.dlg)); } pe.push('}');
  if (comFilmes && db) { pe.push(',"midias":{'); let m = 0; const ks = await espera(loja('midia').getAllKeys()); for (const k of ks) { const o = await espera(loja('midia').get(k)); pe.push(new Blob([(m++ ? ',' : '') + JSON.stringify(k) + ':' + JSON.stringify({som: await dataUrl(o.som), img: await dataUrl(o.img)})])); } pe.push('}'); }
  pe.push('}'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(pe, {type: 'application/json'})); a.download = 'cartoes-espanhol-' + M.dia(Date.now()) + (comFilmes ? '-com-filmes' : '') + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); if (TELA === 'palavras') palavras(); avisar('Cópia guardada nos downloads.');
}
function filme() {
  if (window.FilmeEsp) return mostrar('filme'); avisar('Abrindo…');
  const pega = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
  (window.Mediabunny ? Promise.resolve() : pega('ferramentas/espanhol/mediabunny.js')).then(() => pega('espanhol-filme.js?v=3')).then(() => mostrar('filme'), () => avisar('Não consegui abrir. Verifique a internet e tente de novo.'));
}
function copiar(t, ok) { const velho = () => { const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { r = false; } x.remove(); avisar(r ? ok : 'Não consegui copiar. Abra "Ver o texto do pedido" e copie de lá.'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => avisar(ok), velho); else velho(); }

// ---------- cartão a partir de um print ----------
let PR = null, grp = null;
const arqImg = Object.assign(document.createElement('input'), {type: 'file', accept: 'image/*'}); arqImg.onchange = () => { const f = arqImg.files[0]; arqImg.value = ''; if (f) comPrint(f); };
const arqSom = Object.assign(document.createElement('input'), {type: 'file', accept: 'audio/*'}); arqSom.onchange = () => { const f = arqSom.files[0]; arqSom.value = ''; if (f && PR) { if (f.size > 3e6) return avisar('Escolha um áudio curto, só da frase.'); poeSom(f); } };
async function encolhe(f) {   // o print entra pequeno no banco: no máximo 720 de largura
  const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 720 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82)); } finally { URL.revokeObjectURL(u); }
}
async function comPrint(f) {
  let img = null; try { img = await encolhe(f); } catch (e) { img = null; } if (!img) return avisar('Não consegui abrir essa imagem.');
  if (PR && dlg.open) { URL.revokeObjectURL(PR.ui); PR.img = img; PR.ui = URL.createObjectURL(img); $('pr-img').src = PR.ui; return; }
  PR = {img: img, ui: URL.createObjectURL(img), som: null, us: ''};
  abreDlg(`<h2 style="margin-top:4px">Cartão com print</h2><img id="pr-img" class="print" src="${PR.ui}" alt="Seu print">
    <label class="campo">Palavra ou frase em espanhol<input id="pr-es" lang="es" autocapitalize="off"></label><label class="campo">Tradução<input id="pr-pt" placeholder="pode deixar em branco: o ChatGPT completa"></label><label class="campo">A frase onde apareceu (se quiser)<input id="pr-fr" lang="es"></label>
    <h3 style="margin:6px 0">A fala</h3><p class="sub">Sem gravar nada, o aparelho lê em espanhol.</p><div class="linha">${window.MediaRecorder && navigator.mediaDevices ? `<button class="bt fino" data-a="prGrava">${ic('gravar')} Gravar</button>` : ''}<button class="bt fino" data-a="prArq">${ic('trazer')} Arquivo de áudio</button><button class="bt fino" data-a="prOuve">${ic('tocar')} Ouvir</button></div><p class="sub" id="pr-st" aria-live="polite"></p>
    <button class="bt cheio" data-a="prSalva">Guardar o cartão</button>`);
}
function poeSom(b) { if (PR.us) URL.revokeObjectURL(PR.us); PR.som = b; PR.us = URL.createObjectURL(b); if ($('pr-st')) $('pr-st').textContent = 'Som pronto. Toque em Ouvir para conferir.'; }
async function prGrava(v, bt) {
  if (grp) { grp.stop(); return; } let fx; try { fx = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { return avisar('Libere o microfone para este site.'); }
  const pe = [], r = new MediaRecorder(fx), meu = PR; grp = r; const fim = setTimeout(() => { if (r.state === 'recording') r.stop(); }, 15000);
  r.ondataavailable = (e) => { if (e.data.size) pe.push(e.data); }; r.onstop = () => { clearTimeout(fim); grp = null; fx.getTracks().forEach((x) => x.stop()); if (bt.isConnected) bt.innerHTML = ic('gravar') + ' Gravar de novo'; if (PR === meu) poeSom(new Blob(pe, {type: r.mimeType})); };
  r.start(); bt.innerHTML = ic('parar') + ' Parar'; $('pr-st').textContent = 'Gravando…';
}
async function prSalva() {
  const v = (i) => $(i).value.replace(/\s+/g, ' ').trim(), es = v('pr-es'), pt = v('pr-pt'), fr = v('pr-fr'); if (!es) return avisar('Escreva a palavra ou a frase em espanhol.'); if (!db) return avisar('Este navegador não deixa guardar imagens (janela anônima?).');
  const k = 'm' + Date.now().toString(36); try { await guardaMidia(k, {img: PR.img, som: PR.som}); } catch (e) { return falhou(e); }
  let id, falta; if (fr && M.solta(fr) !== M.solta(es)) { const r = M.somarFilme(B, {frase: fr, trad: '', som: k, palavra: es, filme: 'meus prints', cat: 'prints'}, Date.now()); id = r.id; const p = P(id); if (p && pt && !p.pt) p.pt = pt; falta = p && !p.pt; }
  else { const r = M.somar(B, [{es: es, pt: pt, falta: 1, fr: [{e: es, p: pt, s: k}], categoria: 'prints', subgrupo: 'meus prints'}], Date.now()); id = r.novas[0] || r.repetidas[0]; const p = P(id); if (p) { (p.fr || []).forEach((x) => { if (M.solta(x.e) === M.solta(es)) x.s = k; }); if (pt && !p.pt) p.pt = pt; falta = !p.pt; } }
  if (!id) return avisar('Não consegui guardar esse texto.'); zera(); salvar(); topo(); pedePersistir(); fecha(); PR = null; mostrar('adicionar'); avisar(falta ? 'Guardado. Falta a tradução: toque em "Completar cartões".' : 'Cartão guardado. Já entra no estudo.', 3600);
}
document.addEventListener('paste', (e) => { if (TELA !== 'adicionar' && !(PR && dlg.open)) return; const i = [...((e.clipboardData || {}).items || [])].filter((x) => x.type.indexOf('image/') === 0)[0]; if (!i) return; e.preventDefault(); comPrint(i.getAsFile()); });
dlg.addEventListener('close', () => { if (grp) grp.stop(); if (window.SonsEsp) window.SonsEsp.largar(); if (window.EscutaEsp) window.EscutaEsp.parar(); });

// ---------- cliques ----------
const A = {
  virar, nota: (v) => nota(v === '1'), som: (v) => falar(v), pista: () => { E.pista = true; estudar(true); }, ir: (v) => mostrar(v), fecha,
  mic: (v, b) => ouvir(P(E.id).es, b, (r) => { E.ouviu = r; if (r.r === 'certo') virar(); else { estudar(true); if (r.r !== 'nada' && !E.emPt) falar(P(E.id).es); } }),
  mais: () => { const h = B.dias[M.dia(Date.now())]; if (h) h[0] = Math.max(0, h[0] - 5); salvar(); estudar(); },
  prontas: () => fetch('dados/es-cartoes.json').then((r) => r.json()).then((d) => { const r = somar(d.palavras); mostrar(TELA); avisar(r.novas.length ? `${r.novas.length} palavras no banco.` : 'Essas você já tem.'); }).catch(() => avisar('Não consegui abrir. Verifique a internet.')),
  print: () => { PR = null; arqImg.click(); }, prGrava, prArq: () => arqSom.click(), prSalva, prOuve: () => { if (PR.us) return toca(PR.us); const x = $('pr-fr').value.trim() || $('pr-es').value.trim(); if (x) sintese(x); else avisar('Escreva a palavra primeiro.'); }, trazer: () => arq.click(), guardar: () => guardar(false), guardarM: () => guardar(true), filme,
  ant: () => anda(-1), seg: () => anda(1), aba: (v) => { ABA = v; CV = ''; palavras(); $('principal').scrollTop = 0; },
  conv: (v) => { fecha(); if (!B.conv[v]) return; J = null; ABA = 'conversas'; mostrar('palavras'); CV = v; palavras(); },
  mapaC: (v) => { J = {t: 'mapa', g: '@' + v, p: '', ab: {}}; mostrar('associar'); }, dlgC: (v) => { J = {t: 'dialogo', c: v, g: '', ab: {}}; mostrar('associar'); }, treinarC: (v) => { J = {t: 'lacuna', g: '@' + v, ab: {}}; mostrar('associar'); },
  continuarC: (v) => { PED.modo = 'conversa'; PED.continua = v; mostrar('adicionar'); }, semcont: () => { PED.continua = ''; adicionar(); }, assunto: (v) => { PED.assunto = v; PED.continua = ''; adicionar(); },
  apagarC: (v) => { if (!confirm(`Apagar a conversa "${B.conv[v].t}"? As palavras continuam no banco.`)) return; delete B.conv[v]; if (B.dlgs) delete B.dlgs[v]; if (db) loja('conversas', 'readwrite').delete(v); if (PED.continua === v) PED.continua = ''; CV = ''; salvar(); palavras(); },
  grupoM: (v) => { J.g = v; J.p = ''; J.ab = {}; associar(); $('principal').scrollTop = 0; }, abreC: (v) => { J.ab['+' + v] = 1; mapa(); },
  dmostra: () => { J.vis[J.i] = 1; dialogo(); falar(J.l[J.i].e); }, dfala: (v, b) => { const i = J.i, j = J; ouvir(J.l[i].e, b, (r) => { if (J !== j) return; j.fl[i] = r; if (r.r !== 'nada' && !r.erro) j.vis[i] = 1; dialogo(); }); },
  escuta: () => window.EscutaEsp.abre(), somD: (v) => treinaSom(v, 0), somI: (v) => treinaSom(TF.serie.k, +v), treino: (v) => treino(v), devagar: () => falar(TF.es, true), tgrava: grava, tminha: () => toca(TF.minha), tfala: (v, b) => { const x = TF; ouvir(x.es, b, (r) => { if (TF !== x || !dlg.open) return; x.r = r; pintaTreino(); }); },
  joga: (v) => { J = {t: v, g: J ? J.g : '', c: J ? J.c : '', ab: {}}; associar(); }, sai: () => { J = null; associar(); }, mapaP: (v) => { fecha(); if (!P(v)) return; J = {t: 'mapa', g: (J && J.t === 'mapa' && J.g && J.g !== '!geral') ? J.g : P(v).cat, p: v, ab: {}, teste: false, pg: J && J.pg || 0}; if (TELA !== 'associar') mostrar('associar'); else associar(); $('principal').scrollTop = 0; falar(P(v).es); }, mapaG: () => { J.p = ''; associar(); }, destapa: (v) => { J.ab[v] = 1; falar(P(v).es); mapa(); }, pg: (v) => { J.pg = (J.pg || 0) + Number(v); mapa(); },
  prox: () => anda(1), fase2: () => { J.fase = 2; J.i = 0; J.v = J.r[0] !== undefined; casa(); }, mostra: () => { J.v = true; casa(); falar(P(J.l[J.i]).es); }, lembrei: (v) => { const ok = v === '1'; if (J.r[J.i] === undefined) errouTreino(J.l[J.i], ok); J.r[J.i] = ok; J.i++; J.v = J.r[J.i] !== undefined; casa(); },
  par, op: (v) => { if (J.q.r) return; const ok = v === J.q.certa; J.q.r = v; errouTreino(J.l[J.i], ok); lacuna(); falar(J.q.l.frase); }, proxl: () => anda(1), completar: () => { PED.modo = 'completar'; J = null; mostrar('adicionar'); },
  modo: (v) => { PED.modo = v; adicionar(); }, copiar: () => { B.pediu = Date.now(); salvar(); copiar(textoPedido(), 'Pedido copiado. Agora cole no ChatGPT.'); },
  copiarExemplo: () => copiar(JSON_EXEMPLO, 'Exemplo copiado.'),
  colarIni: () => { const cx = $('cxi'); if (cx.value.trim()) return importarIni(cx.value.trim()); const manual = () => { cx.focus(); avisar('Toque e segure no quadro e escolha Colar.', 3600); }; if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => importarIni(t), manual); else manual(); },
  colar: () => { const manual = () => { $('cx').focus(); avisar('Toque e segure no quadro e escolha Colar.', 3600); }; if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => importar(t), manual); else manual(); },
  temas: carregaTemas, tema: (v) => { const r = somar(listaTema(temas[+v])), m = /^(\S+)\s/.exec(temas[+v].titulo); if (m && r.novas[0] && P(r.novas[0])) { (B.ge = B.ge || {})[P(r.novas[0]).cat] = B.ge[P(r.novas[0]).cat] || m[1]; salvar(); } desenhaTemas(); $('res').innerHTML = RES; avisar(`${r.novas.length} palavras somadas.`); },
  abre: (v) => ficha(v), gravar, semfoto: (v) => { P(v).foto = 0; P(v).img = ''; salvar(); ficha(v); if (TELA === 'estudar') estudar(true); },
  apagar: (v) => { if (!confirm(`Apagar "${P(v).es}" do banco?`)) return; const sons = (P(v).fr || []).map((f) => f.s); delete B.palavras[v]; delete B.cartas[v]; zera(); salvar(); soltaMidia(sons); fecha(); if (E.id === v) E.id = ''; const c = CV; mostrar(TELA); if (c) { CV = c; palavras(); } },
  renomear: (v) => { const n = prompt('Nome do grupo (se já existir, os dois se juntam):', v); if (!n || !n.trim()) return; const alvo = M.grupo(n, M.grupos(B).map((g) => g.nome).filter((x) => x !== v)); Object.keys(B.palavras).forEach((id) => { if ((P(id).cat || 'sem grupo') === v) P(id).cat = alvo; }); ABERTO = {[alvo]: true}; zera(); salvar(); palavras(); }
};
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f) f(b.dataset.v, b); });
document.addEventListener('input', (e) => { const t = e.target; if (t.id === 'bs') { BUSCA = t.value; lista(); } else if (t.id === 'cxi') { const v = t.value.trim(); if (v.length > 20 && /[\]}]\s*(```)?\s*[^{}\[\]]{0,200}$/.test(v) && !M.ler(v).erro) importarIni(v); } else if (t.id === 'cx') { const v = t.value.trim(); if (v.length > 20 && /[\]}]\s*(```)?\s*[^{}\[\]]{0,200}$/.test(v) && !M.ler(v).erro) importar(v); } else if (t.dataset && t.dataset.m === 'assunto') { PED.assunto = t.value; $('ped').textContent = textoPedido(); } });
document.addEventListener('change', (e) => {
  const t = e.target, m = t.dataset && t.dataset.m; if (!m) return;
  if (m === 'grupo') { J = {t: J.t, g: t.value, ab: {}, teste: J.teste}; associar(); } else if (m === 'teste') { J.teste = t.checked; J.ab = {}; mapa(); } else if (m === 'nivel') { PED.nivel = t.value; $('ped').textContent = textoPedido(); } else if (m === 'foto') { PED.foto = t.checked; $('ped').textContent = textoPedido(); }
  else if (m === 'auto') { B.aj.auto = t.checked ? 1 : 0; salvar(); } else if (m === 'cvd') { J = {t: 'dialogo', c: t.value, g: '', ab: {}}; associar(); } else if (m === 'porDia') { B.aj.porDia = Math.min(100, Math.max(1, parseInt(t.value, 10) || 10)); t.value = B.aj.porDia; salvar(); } else if (m === 'lado' || m === 'voz') { B.aj[m] = t.value; salvar(); if (m === 'voz') falar('Hola, ¿cómo estás?'); } else if (m === 'fotoaj') { B.aj.foto = t.checked ? 1 : 0; salvar(); buscarFotos(); }
  if (TELA === 'estudar' && dlg.open) estudar(true);
});
document.addEventListener('keydown', (e) => {
  if (dlg.open || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (TELA === 'estudar' || (TELA === 'associar' && J && J.l)) { e.preventDefault(); anda(e.key === 'ArrowLeft' ? -1 : 1); } return; }
  if (TELA !== 'estudar' || !E.id) return; if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName === 'BUTTON' && !E.virada && e.target.dataset.a !== 'virar') return; e.preventDefault(); if (!E.virada) virar(); } else if (e.key === '1') nota(false); else if (e.key === '2') nota(true); else if (/^s$/i.test(e.key)) falar(P(E.id).es);
});
if (canal) canal.onmessage = async () => { if (!db || gravando) return; try { const n = await espera(loja('banco').get('b')); if (!n) return; B = juntaNovo(n); zera(); topo(); if (TELA === 'estudar' && !E.virada && !dlg.open) estudar(true); } catch (e) { /* fica como está */ } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (tocador) tocador.pause(); return; } if (TELA === 'estudar' && !E.virada) { topo(); if (!E.id) estudar(); } });
/* o que a tela de filme usa */
window.EspApp = {aprendeSons, abreDlg, voz, get B() { return B; }, $, esc, ic, avisar, salvar, topo, zera, mostrar, guardaMidia, midia, usado, mega, plural, toca, LIMITE, temBanco: () => !!db, pedePersistir};
carregar().then(() => { mostrar('estudar'); buscarFotos(); });
})();
