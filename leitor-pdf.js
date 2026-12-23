/* Leitor de PDF para estudo: o arquivo fica no aparelho; só o trecho escolhido vai para a busca. */
import * as pdfjs from './libs/pdfjs/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = './libs/pdfjs/pdf.worker.min.mjs';

const $ = (s) => document.querySelector(s);
const paginas = $('#paginas'), barra = $('#barra'), acoes = $('#acoes'), busca = $('#busca'), campo = $('#q'), painel = $('#marcas');
let doc = null, chave = '', zoom = 1, base = null, atual = 1, trecho = '', selecao = null, vigia = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const le = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const poe = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* aparelho cheio */ } };
let avisoT = 0;
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 4000); }

// ---- o último PDF aberto fica guardado no aparelho ----
function banco() { return new Promise((ok, no) => { const r = indexedDB.open('leitor-pdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
async function guardar(v) { try { const b = await banco(); b.transaction('a', 'readwrite').objectStore('a').put(v, 'ultimo'); } catch { /* sem espaço: segue sem guardar */ } }
async function ultimo() { try { const b = await banco(); return await new Promise((ok) => { const r = b.transaction('a').objectStore('a').get('ultimo'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); } catch { return null; } }

// ---- páginas: só desenha as que estão perto da tela ----
async function abrir(arquivo, nome, guarda) {
  const dados = await arquivo.arrayBuffer();
  let novo;
  try { novo = await pdfjs.getDocument({data: new Uint8Array(dados)}).promise; } catch (e) { aviso(e && e.name === 'PasswordException' ? 'Este PDF tem senha.' : 'Não consegui abrir este arquivo.'); return; }
  if (doc) doc.destroy();
  doc = novo; chave = `${nome}|${arquivo.size}`; fechaAcoes(); painel.hidden = true;
  $('#nome').textContent = nome; $('#total').textContent = `de ${doc.numPages}`; $('#ir').max = doc.numPages;
  for (const id of ['#ondeBox', '#menos', '#mais', '#verMarcas']) $(id).hidden = false;
  base = (await doc.getPage(1)).getViewport({scale: 1});
  if (guarda && arquivo.size <= 80e6) guardar({nome, arquivo});
  montar(le('leitor:pg:' + chave, 1));
}
function escala() { return Math.min(Math.max(320, innerWidth - 16), 900) / base.width * zoom; }
function montar(ir) {
  if (vigia) vigia.disconnect();
  paginas.textContent = '';
  const s = escala();
  vigia = new IntersectionObserver((l) => l.forEach((e) => (e.isIntersecting ? desenhar : soltar)(e.target)), {rootMargin: '900px 0px'});
  const f = document.createDocumentFragment();
  for (let n = 1; n <= doc.numPages; n++) { const d = document.createElement('section'); d.className = 'pg'; d.dataset.n = n; d.style.width = base.width * s + 'px'; d.style.height = base.height * s + 'px'; f.appendChild(d); }
  paginas.appendChild(f);
  paginas.querySelectorAll('.pg').forEach((d) => vigia.observe(d));
  irPara(ir);
}
async function desenhar(d) {
  if (d.dataset.ok) return; d.dataset.ok = '1'; const dono = doc, s = escala();
  const p = await dono.getPage(+d.dataset.n); if (dono !== doc || !d.dataset.ok) return;
  const v = p.getViewport({scale: s}); d.style.width = v.width + 'px'; d.style.height = v.height + 'px';
  const c = document.createElement('canvas'), px = Math.min(2, devicePixelRatio || 1);
  c.width = Math.floor(v.width * px); c.height = Math.floor(v.height * px);
  const t = document.createElement('div'); t.className = 'textLayer'; d.style.setProperty('--total-scale-factor', s); d.style.setProperty('--scale-factor', s); d.style.setProperty('--user-unit', 1); d.style.setProperty('--scale-round-x', '1px'); d.style.setProperty('--scale-round-y', '1px');
  d.replaceChildren(c, t); pintaMarcas(d);
  try {
    await p.render({canvas: c, viewport: v, transform: px === 1 ? null : [px, 0, 0, px, 0, 0]}).promise;
    const texto = await p.getTextContent();
    await new pdfjs.TextLayer({textContentSource: texto, container: t, viewport: v}).render();
    if (!texto.items.length && !d.dataset.semTexto) { d.dataset.semTexto = '1'; aviso('Esta página é uma imagem (escaneada): não dá para selecionar o texto.'); }
  } catch (e) { if (e && e.name !== 'RenderingCancelledException') delete d.dataset.ok; }
}
function soltar(d) { if (!d.dataset.ok) return; delete d.dataset.ok; d.replaceChildren(); }
function irPara(n) { const d = paginas.querySelector(`.pg[data-n="${Math.min(Math.max(1, n | 0), doc.numPages)}"]`); if (d) { scrollTo(0, d.offsetTop - 52); marcaPagina(+d.dataset.n); } }
function marcaPagina(n) { atual = n; if (document.activeElement !== $('#ir')) $('#ir').value = n; poe('leitor:pg:' + chave, n); }
let antes = 0, quadro = 0;
addEventListener('scroll', () => {
  if (quadro) return; quadro = requestAnimationFrame(() => {
    quadro = 0; if (!doc) return; const y = scrollY;
    if (Math.abs(y - antes) > 6) { barra.classList.toggle('some', y > antes && y > 80); antes = y; }
    for (const d of paginas.children) if (d.offsetTop + d.offsetHeight > y + innerHeight / 3) { marcaPagina(+d.dataset.n); break; }
  });
}, {passive: true});

// ---- trecho selecionado ----
function lerSelecao() {
  const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return;
  const r = s.getRangeAt(0); const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
  const pg = el && el.closest('.textLayer') && el.closest('.pg'); if (!pg) return;
  const t = s.toString().replace(/-\n/g, '').replace(/\s+/g, ' ').trim(); if (t.length < 3) return;
  const q = pg.getBoundingClientRect();
  trecho = t.slice(0, 600);
  selecao = {p: +pg.dataset.n, r: [...r.getClientRects()].filter((c) => c.width > 2 && c.bottom > q.top && c.top < q.bottom).slice(0, 40).map((c) => [(c.left - q.left) / q.width, (c.top - q.top) / q.height, c.width / q.width, c.height / q.height])};
  acoes.hidden = false;
}
let selT = 0;
document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(lerSelecao, 350); });
function fechaAcoes() { acoes.hidden = true; busca.hidden = true; trecho = ''; }

const P = 'https://www.planalto.gov.br/ccivil_03/';
export const LEIS = [
  ['Constituição Federal', /\b(CF(\/88)?|CRFB|Constitui[cç][aã]o)\b/i, 'constituicao/constituicao.htm'],
  ['Código de Processo Civil', /\b(CPC|C[oó]digo de Processo Civil)\b/i, '_ato2015-2018/2015/lei/l13105.htm'],
  ['Código de Processo Penal', /\b(CPP|C[oó]digo de Processo Penal)\b/i, 'decreto-lei/del3689compilado.htm'],
  ['Código Civil', /\b(CC(\/2002)?|C[oó]digo Civil)\b/i, 'leis/2002/l10406compilada.htm'],
  ['Código Penal', /\b(CP|C[oó]digo Penal)\b/i, 'decreto-lei/del2848compilado.htm'],
  ['CLT', /\b(CLT|Consolida[cç][aã]o das Leis do Trabalho)\b/i, 'decreto-lei/del5452compilado.htm'],
  ['Código de Defesa do Consumidor', /\b(CDC|C[oó]digo de Defesa do Consumidor)\b/i, 'leis/l8078compilado.htm'],
  ['ECA', /\b(ECA|Estatuto da Crian[cç]a)\b/i, 'leis/l8069.htm'],
  ['Código Tributário', /\b(CTN|C[oó]digo Tribut[aá]rio)\b/i, 'leis/l5172compilado.htm'],
  ['Lei 8.112', /\b8\.?112\b/, 'leis/l8112cons.htm'],
];
const SIGLA = {CF: 0, CPC: 1, CPP: 2, CC: 3, CP: 4, CLT: 5, CDC: 6, ECA: 7, CTN: 8};
// artigos tão conhecidos que o número sozinho já diz a lei
const FAMOSOS = [
  [0, [1, 2, 3, 4, 5, 6, 7, 8, 12, 14, 18, 20, 21, 22, 23, 24, 29, 30, 37, 38, 39, 40, 41, 60, 61, 62, 84, 85, 93, 95, 102, 103, 105, 109, 114, 127, 129, 133, 134, 144, 145, 150, 195, 196, 201, 203, 205, 225, 226, 227]],
  [4, [13, 15, 19, 25, 26, 33, 59, 69, 121, 122, 129, 138, 139, 140, 147, 155, 157, 158, 159, 163, 168, 171, 180, 213, 288, 297, 299, 304, 312, 316, 317, 319, 330, 331, 333, 339]],
  [3, [186, 187, 189, 205, 206, 421, 422, 927, 944, 1228, 1238, 1511, 1694, 1723, 1829]],
  [1, [300, 311, 319, 330, 332, 334, 335, 355, 356, 373, 485, 487, 489, 523, 525, 535, 784, 926, 927, 966, 1009, 1015, 1021, 1022, 1026]],
  [5, [442, 443, 461, 468, 477, 482, 483, 818]],
];
const famoso = (n) => { const l = FAMOSOS.find((x) => x[1].includes(n)); return l ? LEIS[l[0]] : null; };
/** A lei citada mais perto da posição (ponto), preferindo a que vem depois do artigo. */
function leiPerto(t, ponto) {
  let melhor = null, dist = Infinity;
  for (const l of LEIS) for (const m of t.matchAll(new RegExp(l[1].source, 'gi'))) { const d = m.index >= ponto ? m.index - ponto : (ponto - m.index) * 2; if (d < dist) { dist = d; melhor = l; } }
  return melhor;
}
/** "ART 5", "art. 5º, LV", "121 CP", "CF 37": número, inciso e lei. */
export function artigosDo(t) {
  let m = /\bart(?:igo|s)?s?\.?\s*(\d{1,2}\.\d{3}|\d{1,4})(?:\s*[º°o]\b|\s*[º°])?(?:-([A-Z])\b)?/i.exec(t), sigla = null;
  if (!m) {
    const c = /^\s*(?:(CF|CPC|CPP|CC|CP|CLT|CDC|ECA|CTN)\s+(\d{1,4})|(\d{1,4})\s*[º°]?\s+(?:d[oa]\s+)?(CF|CPC|CPP|CC|CP|CLT|CDC|ECA|CTN))\b/i.exec(t);
    if (!c) return null;
    m = Object.assign([c[0], c[2] || c[3]], {index: c.index}); sigla = LEIS[SIGLA[(c[1] || c[4]).toUpperCase()]];
  }
  const resto = t.slice(m.index + m[0].length), inc = /^\s*,?\s*(?:inciso\s+|inc\.\s*)?([IVXLC]+)\b/.exec(resto);
  return {num: m[1].replace('.', ''), letra: (m[2] || '').toUpperCase(), inciso: inc ? inc[1] : '', achada: sigla || leiPerto(t, m.index)};
}
// leis citadas na página do trecho e nas duas anteriores
let perto = {k: '', lei: null};
async function leiDoPdf() {
  if (!doc) return null;
  const p = selecao && trecho ? selecao.p : atual, k = chave + '|' + p; if (perto.k === k) return perto.lei;
  const conta = new Map(), dono = doc;
  for (let n = p; n >= Math.max(1, p - 2); n--) {
    const t = (await (await dono.getPage(n)).getTextContent()).items.map((x) => x.str).join(' ');
    for (const l of LEIS) { const q = (t.match(new RegExp(l[1].source, 'gi')) || []).length; if (q) conta.set(l, (conta.get(l) || 0) + q * (n === p ? 3 : 1)); }
  }
  perto = {k, lei: [...conta].sort((a, b) => b[1] - a[1]).map((x) => x[0])[0] || null}; return perto.lei;
}
/** Qual lei: escrita no trecho → escolhida pelo leitor neste PDF → a mais citada por perto → artigo conhecido. */
async function qualLei(a) {
  if (a.achada) return [a.achada, ''];
  const dita = LEIS[le('leitor:lei:' + chave, -1)]; if (dita) return [dita, 'lei que o senhor escolheu'];
  let l = null; try { l = await leiDoPdf(); } catch { /* sem texto */ }
  if (l) return [l, 'lei mais citada perto do trecho']; l = famoso(+a.num);
  return [l, l ? 'artigo mais conhecido com esse número' : ''];
}
const liga = (rotulo, url, forte) => `<a class="bt ${forte || ''}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(rotulo)}</a>`;
// no computador, os resultados abrem em uma janelinha ao lado do PDF, sempre a mesma, com o login do próprio navegador
let mini = null;
$('#res').addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a || innerWidth < 900 || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const w = Math.min(640, Math.round(screen.availWidth * 0.42)), url = a.href;
  try {
    if (!mini || mini.closed) { mini = window.open('about:blank', '', `popup,width=${w},height=${screen.availHeight - 60},left=${(screen.availLeft || 0) + screen.availWidth - w},top=0`); if (!mini) return; }
    mini.location.replace(url); mini.focus(); e.preventDefault();
  } catch { mini = null; /* o link abre em uma aba, como sempre */ }
});
// Ctrl+K, Alt+H ou "/" abrem a lupa; e basta começar a digitar que o texto já cai nela
addEventListener('keydown', (e) => {
  if (e.isComposing || e.defaultPrevented) return;
  const k = e.key.toLowerCase(), atalho = (k === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey) || (e.code === 'KeyH' && e.altKey && !e.ctrlKey);
  if (atalho) { e.preventDefault(); if (trecho) { pesquisar(trecho, true); campo.select(); } else { pesquisar(campo.value, true); campo.select(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey || /^(input|select|textarea|button|a)$/i.test(document.activeElement.tagName) && document.activeElement !== document.body) return;
  if (e.key === '/') { e.preventDefault(); pesquisar('', true); }
  else if (/^[\p{L}\d]$/u.test(e.key)) pesquisar('', true); // a própria tecla entra no campo que acabou de receber o foco
});
const google = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);
/** Tudo sobre o assunto em um quadro só: artigo, jurisprudência e questões. */
let vez = 0;
async function resultados() {
  const minha = ++vez, t = campo.value.trim(), alvo = $('#res');
  if (t.length < 3) { alvo.innerHTML = '<p class="miudo">Escreva o assunto, como "art 5" ou "ação penal", ou selecione um trecho do PDF.</p>'; return; }
  const a = artigosDo(t), [lei, porque] = a ? await qualLei(a) : [null, '']; if (minha !== vez) return;
  const ref = a && lei ? `art. ${a.num}${+a.num < 10 ? 'º' : ''}${a.letra ? '-' + a.letra : ''}${a.inciso ? ', ' + a.inciso : ''} ${lei[0]}` : '';
  // só o número do artigo: busca pela referência completa; trecho com assunto: busca pelo assunto com a lei junto
  const soRef = a && t.length < 40, c = soRef && ref ? ref : t.slice(0, 180);
  const q = encodeURIComponent(c), grupo = (nome, itens) => `<h2>${nome}</h2><div class="grade">${itens}</div>`;
  let art = liga('Procurar a lei', google(`${c} artigo de lei site:planalto.gov.br`));
  if (a) {
    const url = (l) => `${P}${l[2]}#art${a.num}${a.letra.toLowerCase()}`;
    art = (lei ? `<a class="bt forte" target="_blank" rel="noopener noreferrer" href="${esc(url(lei))}">${esc(ref.replace(/^art/, 'Art'))}</a>` : '') +
      `<select class="bt" id="lei" aria-label="Escolher a lei"><option value="">${lei ? 'É outra lei?' : 'De qual lei?'}</option>${LEIS.map((l, i) => `<option value="${i}">${esc(l[0])}</option>`).join('')}</select>`;
  }
  alvo.innerHTML = grupo('Artigo', art) + (porque ? `<p class="miudo porque">Entendi pela ${porque === 'artigo mais conhecido com esse número' ? 'numeração: é o ' + porque : porque}.</p>` : '') +
    grupo('Jurisprudência', liga('STF', `https://jurisprudencia.stf.jus.br/pages/search?base=acordaos&queryString=${q}`) + liga('STJ', `https://scon.stj.jus.br/SCON/pesquisar.jsp?b=ACOR&livre=${q}`) + liga('Jusbrasil', `https://www.jusbrasil.com.br/jurisprudencia/busca?q=${q}`)) +
    grupo('Questões', liga('QConcursos', `https://www.qconcursos.com/questoes-de-concursos/questoes?q=${encodeURIComponent(ref || c)}`, 'forte') + liga('QC pelo Google', google(`site:qconcursos.com ${ref || c}`)) + liga('Provas em PDF', google(`prova concurso gabarito ${ref || c} filetype:pdf`)));

}

document.addEventListener('change', (e) => {
  if (e.target.id !== 'lei' || e.target.value === '') return;
  poe('leitor:lei:' + chave, +e.target.value);
  const a = artigosDo(campo.value); if (a && a.achada) campo.value = `art. ${a.num}${a.letra ? '-' + a.letra : ''}${a.inciso ? ', ' + a.inciso : ''} ${LEIS[+e.target.value][0]}`;
  resultados();
});
function pesquisar(t, digitar) {
  campo.value = t; busca.hidden = false; acoes.hidden = true; painel.hidden = true; resultados();
  if (digitar) campo.focus();
}
// ao fechar a pesquisa, o trecho continua ali para marcar
function fechaBusca() { campo.blur(); busca.hidden = true; acoes.hidden = !trecho; }
campo.addEventListener('input', resultados);
$('#fb').onsubmit = async (e) => { e.preventDefault(); await resultados(); if (innerWidth < 900) campo.blur(); else { const a = $('#res a'); if (a) a.focus(); } };

// ---- marcações ----
const marcas = () => le('leitor:m:' + chave, []);
function pintaMarcas(d) {
  d.querySelectorAll('.marca').forEach((x) => x.remove());
  for (const m of marcas().filter((x) => x.p === +d.dataset.n)) for (const [x, y, w, h] of m.r) { const e = document.createElement('div'); e.className = 'marca'; e.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`; d.appendChild(e); }
}
function repinta() { paginas.querySelectorAll('.pg[data-ok]').forEach(pintaMarcas); }
function lista() {
  const l = marcas().map((m, i) => ({...m, i})).sort((a, b) => a.p - b.p);
  painel.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">Marcações</b>${l.length ? '<button class="bt" data-a="copiarTudo">Copiar</button>' : ''}<button class="bt" data-a="fechaLista" aria-label="Fechar">✕</button></div>` +
    (l.length ? l.map((m) => `<div class="item"><button class="ir" data-pg="${m.p}">${esc(m.t)}</button><small>página ${m.p}</small> <button class="bt" data-apaga="${m.i}">Apagar</button></div>`).join('') : '<p class="miudo">Selecione um trecho e toque em Marcar.</p>');
}
const copiar = (t, ok) => navigator.clipboard.writeText(t).then(() => aviso(ok), () => aviso('Não consegui copiar neste aparelho.'));
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a],[data-pg],[data-apaga]'); if (!b) return;
  if (b.dataset.pg) { painel.hidden = true; irPara(+b.dataset.pg); return; }
  if (b.dataset.apaga !== undefined) { const l = marcas(); l.splice(+b.dataset.apaga, 1); poe('leitor:m:' + chave, l); lista(); repinta(); return; }
  const a = b.dataset.a;
  if (a === 'pesquisar') pesquisar(trecho); else if (a === 'lupa') pesquisar(trecho || campo.value, !trecho); else if (a === 'fechaBusca') fechaBusca();

  else if (a === 'marcar') { if (!selecao) return; const l = marcas(); l.push({p: selecao.p, t: trecho, r: selecao.r}); poe('leitor:m:' + chave, l); repinta(); getSelection().removeAllRanges(); fechaAcoes(); aviso('Marcado.'); }
  else if (a === 'fechar') { getSelection().removeAllRanges(); fechaAcoes(); }
  else if (a === 'fechaLista') painel.hidden = true;
  else if (a === 'copiarTudo') copiar(marcas().sort((x, y) => x.p - y.p).map((m) => `• ${m.t} (p. ${m.p})`).join('\n'), 'Marcações copiadas.');
});
// tocar nos botões não pode desfazer a seleção do texto
acoes.addEventListener('mousedown', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!busca.hidden) fechaBusca(); painel.hidden = true; } });
$('#verMarcas').onclick = () => { busca.hidden = true; painel.hidden = !painel.hidden; if (!painel.hidden) lista(); };
$('#menos').onclick = () => { zoom = Math.max(0.6, zoom / 1.2); montar(atual); };
$('#mais').onclick = () => { zoom = Math.min(3, zoom * 1.2); montar(atual); };
$('#ir').onchange = (e) => irPara(+e.target.value);
for (const id of ['#arq', '#arq2']) $(id).onchange = (e) => { const f = e.target.files[0]; if (f) abrir(f, f.name, true); e.target.value = ''; };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) abrir(f, f.name, true); });
let larg = innerWidth, redT = 0;
addEventListener('resize', () => { clearTimeout(redT); redT = setTimeout(() => { if (doc && Math.abs(innerWidth - larg) > 40) { larg = innerWidth; montar(atual); } }, 300); });
ultimo().then((u) => { if (u && !doc) abrir(u.arquivo, u.nome, false); });
