/* Leitor de PDF para estudo: o arquivo fica no aparelho; só o trecho escolhido vai para a busca. */
import * as pdfjs from './libs/pdfjs/pdf.min.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = './libs/pdfjs/pdf.worker.min.mjs';

const $ = (s) => document.querySelector(s);
const paginas = $('#paginas'), barra = $('#barra'), acoes = $('#acoes'), linha2 = $('#linha2'), painel = $('#marcas');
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
  acoes.hidden = false; linha2.textContent = '';
}
let selT = 0;
document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(lerSelecao, 350); });
function fechaAcoes() { acoes.hidden = true; linha2.textContent = ''; trecho = ''; }

const P = 'https://www.planalto.gov.br/ccivil_03/';
export const LEIS = [
  ['Constituição', /\b(CF(\/88)?|CRFB|Constitui[cç][aã]o)\b/i, 'constituicao/constituicao.htm'],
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
export function artigosDo(t) {
  const m = /\bart(?:igo|s?\.)?\s*(\d{1,2}\.\d{3}|\d{1,4})(?:\s*[º°o])?(?:-([A-Z])\b)?/i.exec(t);
  if (!m) return null;
  const num = m[1].replace('.', ''), letra = (m[2] || '').toUpperCase();
  return {num, letra, achada: LEIS.find((l) => l[1].test(t)) || null};
}
const liga = (rotulo, url) => `<a class="bt" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(rotulo)}</a>`;
const google = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);
const curto = () => trecho.slice(0, 180);
function artigo() {
  const a = artigosDo(trecho);
  if (!a) { linha2.innerHTML = liga('Procurar a lei deste trecho', google(`${curto()} artigo de lei site:planalto.gov.br`)); return; }
  const ir = (l) => liga(`Art. ${a.num}${a.letra ? '-' + a.letra : ''} · ${l[0]}`, `${P}${l[2]}#art${a.num}${a.letra.toLowerCase()}`);
  linha2.innerHTML = a.achada ? ir(a.achada) : `<span class="miudo">De qual lei?</span> ${LEIS.slice(0, 7).map(ir).join('')}`;
}
function juris() {
  const q = encodeURIComponent(curto());
  linha2.innerHTML = liga('STF', `https://jurisprudencia.stf.jus.br/pages/search?base=acordaos&queryString=${q}`) + liga('STJ', `https://scon.stj.jus.br/SCON/pesquisar.jsp?b=ACOR&livre=${q}`) + liga('Jusbrasil', `https://www.jusbrasil.com.br/jurisprudencia/busca?q=${q}`);
}
function questoes() {
  linha2.innerHTML = liga('Buscar questões', google(`questões de concurso ${curto()}`)) + '<button class="bt" data-a="pedido">Copiar pedido para o ChatGPT</button>';
}
export const pedido = (t) => `Sou candidato a concurso. Crie 5 questões de múltipla escolha (A a E), no estilo de banca, sobre o trecho abaixo. Mostre primeiro só as questões. Quando eu responder, corrija uma a uma, explique cada alternativa e cite o artigo de lei ou a súmula. Se não tiver certeza de uma citação, diga que precisa ser conferida.\n\nTrecho:\n"""${t}"""`;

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
  if (a === 'artigo') artigo(); else if (a === 'juris') juris(); else if (a === 'questoes') questoes();
  else if (a === 'pedido') copiar(pedido(trecho), 'Copiado. Cole no ChatGPT.');
  else if (a === 'marcar') { if (!selecao) return; const l = marcas(); l.push({p: selecao.p, t: trecho, r: selecao.r}); poe('leitor:m:' + chave, l); repinta(); getSelection().removeAllRanges(); fechaAcoes(); aviso('Marcado.'); }
  else if (a === 'fechar') { getSelection().removeAllRanges(); fechaAcoes(); }
  else if (a === 'fechaLista') painel.hidden = true;
  else if (a === 'copiarTudo') copiar(marcas().sort((x, y) => x.p - y.p).map((m) => `• ${m.t} (p. ${m.p})`).join('\n'), 'Marcações copiadas.');
});
// tocar nos botões não pode desfazer a seleção do texto
acoes.addEventListener('mousedown', (e) => e.preventDefault());
$('#verMarcas').onclick = () => { painel.hidden = !painel.hidden; if (!painel.hidden) lista(); };
$('#menos').onclick = () => { zoom = Math.max(0.6, zoom / 1.2); montar(atual); };
$('#mais').onclick = () => { zoom = Math.min(3, zoom * 1.2); montar(atual); };
$('#ir').onchange = (e) => irPara(+e.target.value);
for (const id of ['#arq', '#arq2']) $(id).onchange = (e) => { const f = e.target.files[0]; if (f) abrir(f, f.name, true); e.target.value = ''; };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) abrir(f, f.name, true); });
let larg = innerWidth, redT = 0;
addEventListener('resize', () => { clearTimeout(redT); redT = setTimeout(() => { if (doc && Math.abs(innerWidth - larg) > 40) { larg = innerWidth; montar(atual); } }, 300); });
ultimo().then((u) => { if (u && !doc) abrir(u.arquivo, u.nome, false); });
