/* espanhol-filme.js — frases de filme: abre o vídeo e as duas legendas DENTRO do navegador (nada é enviado),
   tira o som e a cena de cada frase escolhida e transforma em cartão. Só carrega quando a tela é aberta.
   Lê o vídeo com a biblioteca Mediabunny (ferramentas/espanhol/mediabunny.js). */
(function () {
'use strict';
const A = window.EspApp, M = window.EspMotor, MB = window.Mediabunny, $ = A.$, esc = A.esc, ic = A.ic;
const F = {lg: 'es', video: null, nome: '', es: null, pt: null, nomeEs: '', nomePt: '', linhas: [], marc: {}, pal: {}, busca: '', ate: 80, atraso: 0, input: null, audios: [], audio: 0, temVideo: false, temAudio: false, fazendo: null, aviso: '', vista: null};

const pede = (aceita, fim) => { const i = Object.assign(document.createElement('input'), {type: 'file', accept: aceita}); i.onchange = () => { if (i.files[0]) fim(i.files[0]); }; i.click(); };
const hora = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
const limpaNome = (n) => n.replace(/\.\w{2,4}$/, '').replace(/[._]+/g, ' ').replace(/\b(1080p|720p|2160p|480p|bluray|brrip|webrip|web-dl|x26[45]|h ?26[45]|aac|dual|latino)\b.*$/i, '').replace(/[[(].*$/, '').trim().slice(0, 40) || 'filme';
/** Legenda antiga costuma vir em Windows-1252: se não for UTF-8 certo, lê assim para não estragar os acentos. */
async function texto(f) { const b = await f.arrayBuffer(); const u = new Uint8Array(b); if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }
function casa() { F.linhas = F.es ? (F.pt ? M.casarLegendas(F.es, F.pt) : F.es.map((x) => ({i: x.i, f: x.f, t: x.t, p: ''}))) : []; F.marc = {}; F.pal = {}; F.ate = 80; }

async function abreVideo(f) {
  if (F.input) { try { F.input.dispose(); } catch (e) { /* já fechado */ } }
  F.video = f; F.nome = limpaNome(f.name); F.audios = []; F.aviso = 'Lendo o filme…'; F.temVideo = F.temAudio = false; desenha();
  try {
    F.input = new MB.Input({formats: MB.ALL_FORMATS, source: new MB.BlobSource(f)});
    const faixas = await F.input.getAudioTracks(), v = await F.input.getPrimaryVideoTrack();
    for (const t of faixas) F.audios.push({t: t, codec: await t.getCodec(), lingua: await t.getLanguageCode(), nome: await t.getName()});
    const es = F.audios.findIndex((a) => /^(spa|es)/i.test(a.lingua || '') || /espa|spanish|latino/i.test(a.nome || '')); F.audio = es >= 0 ? es : 0;
    F.temVideo = !!v && await v.canDecode(); await preparaAudio();
    F.aviso = [!v ? 'Este arquivo não tem imagem.' : F.temVideo ? '' : 'Este navegador não consegue abrir a imagem deste vídeo: os cartões saem sem a cena. Um arquivo MP4 (H.264) resolve.', !F.audios.length ? 'Este arquivo não tem som.' : F.temAudio ? '' : 'Não consigo abrir este tipo de som: os cartões usam a voz do aparelho.'].filter(Boolean).join(' ');
  } catch (e) { F.video = null; F.input = null; F.aviso = 'Não consegui ler este arquivo. Use MP4, MKV, MOV ou WebM.'; }
  desenha();
}
const carregaScript = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(); }; document.head.appendChild(e); });
async function preparaAudio() {
  F.temAudio = false; const a = F.audios[F.audio]; if (!a) return;
  if (/^e?ac3$/.test(a.codec || '') && !(await a.t.canDecode())) { try { if (!window.MediabunnyAc3) await carregaScript('ferramentas/espanhol/mediabunny-ac3.js'); window.MediabunnyAc3.registerAc3Decoder(); } catch (e) { /* segue sem o som */ } }
  F.temAudio = await a.t.canDecode();
}
/** O trecho falado, em um arquivo pequeno (Opus; WAV se o navegador não souber gravar Opus). */
async function som(ini, fim) {
  if (!F.temAudio) return null; const id = F.audios[F.audio].t.id;
  const opus = await MB.canEncodeAudio('opus', {numberOfChannels: 1, sampleRate: 48000});
  const saida = new MB.Output({format: opus ? new MB.WebMOutputFormat() : new MB.WavOutputFormat(), target: new MB.BufferTarget()});
  const c = await MB.Conversion.init({input: F.input, output: saida, tracks: 'all', showWarnings: false, trim: {start: Math.max(0, ini), end: Math.max(ini + 0.4, fim)}, video: {discard: true},
    audio: (t) => t.id !== id ? {discard: true} : opus ? {codec: 'opus', numberOfChannels: 1, sampleRate: 48000, bitrate: 32000, forceTranscode: true} : {numberOfChannels: 1, sampleRate: 22050, forceTranscode: true}});
  if (!c.isValid) return null; await c.execute(); return new Blob([saida.target.buffer], {type: opus ? 'audio/webm' : 'audio/wav'});
}
let visor = null;
async function cena(t) {
  if (!F.temVideo) return null; if (!visor || visor.de !== F.input) visor = {de: F.input, s: new MB.CanvasSink(await F.input.getPrimaryVideoTrack(), {width: 640, poolSize: 1})};
  const r = await visor.s.getCanvas(Math.max(0, t)); if (!r) return null; const c = r.canvas;
  return c.convertToBlob ? c.convertToBlob({type: 'image/jpeg', quality: 0.8}) : new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.8));
}
const meio = (l) => l.i + Math.min(1, (l.f - l.i) / 2) + F.atraso;
const trecho = (l) => [l.i + F.atraso - 0.2, l.f + F.atraso + 0.25];

async function ver(n) {
  const l = F.linhas[n]; if (!l || !F.input) return A.avisar('Escolha o filme primeiro.');
  if (F.vista) { [F.vista.som, F.vista.img].forEach((u) => u && URL.revokeObjectURL(u)); }
  const v = F.vista = {n: n, som: '', img: '', t: l.t, p: l.p}; desenhaVista('Abrindo…');
  try { const s = await som(...trecho(l)), i = await cena(meio(l)); if (F.vista !== v) return; v.som = s ? URL.createObjectURL(s) : ''; v.img = i ? URL.createObjectURL(i) : ''; desenhaVista(); if (v.som) A.toca(v.som); } catch (e) { desenhaVista('Não consegui abrir este trecho.'); }
}
function desenhaVista(msg) { const c = $('fv'), v = F.vista; if (!c) return; c.innerHTML = !v ? '' : `<div class="bloco vista">${v.img ? `<img class="print" src="${v.img}" alt="Cena do filme">` : ''}<p class="frasao">${esc(v.t)}</p><p>${esc(v.p)}</p>${msg ? `<p>${esc(msg)}</p>` : v.som ? `<div class="linha"><button class="bt fino" data-f="toca">${ic('tocar')} Ouvir de novo</button><button class="bt fino" data-f="fecha">Fechar</button></div>` : ''}</div>`; if (v) c.scrollIntoView({block: 'nearest'}); }

const marcadas = () => Object.keys(F.marc).filter((n) => F.marc[n]).map(Number).sort((a, b) => a - b);
/** Faz os cartões: um som e uma cena por frase, guardados no banco do navegador. */
async function fazer() {
  const l = marcadas(); if (!l.length || F.fazendo) return; if (!A.temBanco()) return A.avisar('Este navegador não deixa guardar sons e imagens (janela anônima?).');
  const job = F.fazendo = {n: 0, total: l.length, para: false}; let novos = 0, ganhou = 0, sem = 0, falta = 0, cheio = false; rodape(); A.pedePersistir();
  for (const n of l) {
    if (job.para) break; const x = F.linhas[n], k = 'm' + M.marca(F.lg + '|' + F.nome + '|' + x.i.toFixed(2) + '|' + x.t);
    try {
      if (!(await A.midia(k))) { let s = null, i = null; try { s = await som(...trecho(x)); } catch (e) { s = null; } try { i = await cena(meio(x)); } catch (e) { i = null; } if (!s && !i) sem++; else await A.guardaMidia(k, {som: s, img: i}); }
      const r = M.somarFilme(A.B, {lg: F.lg === 'es' ? '' : F.lg, frase: x.t, trad: x.p, som: k, palavra: F.pal[n] || '', filme: F.nome}, Date.now()); if (r.nova) novos++; else ganhou++; if (r.falta) falta++;
      F.marc[n] = false;
    } catch (e) { if (e && e.name === 'QuotaExceededError') { cheio = true; break; } sem++; }
    job.n++; if (job.n % 5 === 0) { A.zera(); A.salvar(); } rodape();
  }
  F.fazendo = null; A.zera(); A.salvar(); A.topo();
  F.fim = `${A.plural(novos, 'cartão novo', 'cartões novos')}${ganhou ? `. ${A.plural(ganhou, 'que já existia ganhou a cena', 'que já existiam ganharam a cena')}` : ''}${falta ? `. ${falta} sem tradução: use "Completar cartões"` : ''}${sem ? `. ${sem} sem som e sem cena` : ''}${cheio ? '. O espaço acabou' : ''}.`;
  if ($('t-filme').hidden) A.avisar(F.fim, 4000); else desenha();
}

function frasePartes(x, n) { return x.t.split(/(\s+)/).map((p) => { const limpa = p.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''); return limpa ? `<button class="pala ${F.pal[n] === limpa.toLowerCase() ? 'on' : ''}" data-f="pal" data-n="${n}" data-v="${esc(limpa.toLowerCase())}">${esc(p)}</button>` : esc(p); }).join(''); }
const linha = (x, n) => `<div class="fala ${F.marc[n] ? 'on' : ''}" id="fl${n}"><input type="checkbox" data-n="${n}" ${F.marc[n] ? 'checked' : ''} aria-label="Escolher a frase"><div><p lang="es">${frasePartes(x, n)}</p><small>${hora(x.i)} · ${esc(x.p || 'sem legenda em português')}</small>${F.pal[n] ? `<em>cartão da palavra: ${esc(F.pal[n])}</em>` : ''}</div><button class="ouvir" data-f="ver" data-n="${n}" aria-label="Ver a cena e ouvir">${ic('tocar')}</button></div>`;
function lista() {
  const c = $('fl'); if (!c) return; const q = M.semAcento(F.busca.toLowerCase()), l = []; F.linhas.forEach((x, n) => { if (!q || M.semAcento((x.t + ' ' + x.p).toLowerCase()).indexOf(q) >= 0) l.push(n); });
  c.innerHTML = l.slice(0, F.ate).map((n) => linha(F.linhas[n], n)).join('') + (l.length > F.ate ? `<button class="bt" data-f="mais">Mostrar mais (${l.length - F.ate})</button>` : '') || '<p class="sub">Nenhuma frase com isso.</p>';
}
function rodape() {
  const c = $('fp'); if (!c) return; const n = marcadas().length, j = F.fazendo;
  const semTrad = F.lg !== 'es' && !F.pt;
  c.innerHTML = j ? `<div class="barra"><i style="width:${100 * j.n / j.total}%;background:var(--quetzal)"></i></div><div class="linha"><span class="sub" style="flex:1;margin:0;align-self:center">${j.n} de ${j.total} cartões…</span><button class="bt fino" data-f="para">Parar</button></div>` : `<button class="bt cheio" data-f="fazer" ${n && F.video && !semTrad ? '' : 'disabled'}>${semTrad ? 'Falta a legenda da tradução' : n ? `Fazer ${A.plural(n, 'cartão', 'cartões')}` : F.video ? 'Marque as frases' : 'Escolha o filme'}</button>`;
}
function desenha() {
  const s = $('t-filme'); if (!s || s.hidden) return;
  const botao = (f, rot, nome, extra) => `<button class="bt arquivo ${nome ? 'ok' : ''}" data-f="${f}"><b>${rot}</b><small>${nome ? esc(nome) : extra}</small></button>`;
  s.innerHTML = `<div class="cabt"><button class="redondo" data-a="ir" data-v="adicionar" aria-label="Voltar">${ic('voltar')}</button><h2>Frases de filme</h2></div>
  <p class="sub">Tudo acontece neste aparelho: o filme não é enviado para lugar nenhum. Use um arquivo de vídeo que você tem e as legendas (.srt, .vtt ou .ass).</p>
  <label class="campo lingua">Que língua o senhor quer aprender?<select data-fm="lg">${Object.keys(M.LINGUAS).map((k) => `<option value="${k}" ${k === F.lg ? 'selected' : ''}>${M.LINGUAS[k].nome}</option>`).join('')}</select></label>
  <div class="arquivos">${botao('video', '1. Filme', F.video && F.video.name, 'MP4, MKV, MOV ou WebM')}${botao('es', `2. Legenda em ${M.LINGUAS[F.lg].nome}`, F.es && F.nomeEs, 'a que vou aprender · frente')}${botao('pt', '3. Legenda em português', F.pt && F.nomePt, F.lg === 'es' ? 'a tradução · verso (se tiver)' : 'a tradução · verso')}</div>
  ${F.es || F.pt ? `<p style="margin:-4px 0 10px"><button class="bt fino" data-f="troca">Coloquei trocado: inverter as legendas</button></p>` : ''}
  ${F.aviso ? `<p class="sub">${esc(F.aviso)}</p>` : ''}${F.fim ? `<div class="res"><b>${esc(F.fim)}</b><div class="linha" style="margin-top:8px"><button class="bt fino" data-a="ir" data-v="estudar">${ic('estudar')} Estudar</button></div></div>` : ''}
  ${F.audios.length > 1 ? `<label class="campo">Som do filme<select data-fm="audio">${F.audios.map((a, i) => `<option value="${i}" ${i === F.audio ? 'selected' : ''}>Faixa ${i + 1}${a.lingua && a.lingua !== 'und' ? ' · ' + esc(a.lingua) : ''}${a.nome ? ' · ' + esc(a.nome) : ''}</option>`).join('')}</select></label>` : ''}
  <div id="fv"></div>
  ${F.linhas.length ? `<div class="ferr"><input class="busca" type="search" data-fm="busca" placeholder="Buscar uma fala" value="${esc(F.busca)}" aria-label="Buscar uma fala"><label class="campo">Ajuste da legenda (segundos)<input type="number" step="0.5" data-fm="atraso" value="${F.atraso}"></label></div>
  <p class="sub">Marque as frases. Para um cartão de uma palavra só, toque na palavra: a frase fica como contexto. ${F.linhas.length} falas.</p><div class="linha" style="margin-bottom:10px"><button class="bt fino" data-f="todas">Marcar todas</button><button class="bt fino" data-f="nenhuma">Limpar</button></div><div id="fl" class="falas"></div><div id="fp" class="pe"></div>` : F.es ? '<p class="sub">Não achei falas nesta legenda.</p>' : ''}`;
  lista(); rodape(); desenhaVista();
}

const legenda = (qual) => pede('.srt,.vtt,.ass,.ssa,text/vtt,text/plain', async (f) => { const l = M.legenda(await texto(f)); if (!l.length) return A.avisar('Não achei falas neste arquivo. Use .srt, .vtt ou .ass.'); F[qual] = l; F[qual === 'es' ? 'nomeEs' : 'nomePt'] = f.name; F.fim = ''; casa(); desenha(); });
const AC = {
  video: () => pede('video/*,.mkv,.mp4,.mov,.webm,.m4v', (f) => { F.fim = ''; F.vista = null; abreVideo(f); }), es: () => legenda('es'), pt: () => legenda('pt'),
  ver: (v, n) => ver(n), toca: () => { if (F.vista && F.vista.som) A.toca(F.vista.som); }, fecha: () => { F.vista = null; desenhaVista(); },
  pal: (v, n) => { F.pal[n] = F.pal[n] === v ? '' : v; if (F.pal[n]) F.marc[n] = true; const c = $('fl' + n); if (c) c.outerHTML = linha(F.linhas[n], n); rodape(); },
  todas: () => { const q = M.semAcento(F.busca.toLowerCase()); F.linhas.forEach((x, n) => { if ((!q || M.semAcento((x.t + ' ' + x.p).toLowerCase()).indexOf(q) >= 0) && x.t.split(/\s+/).length > 1) F.marc[n] = true; }); lista(); rodape(); },
  troca: () => { [F.es, F.pt] = [F.pt, F.es]; [F.nomeEs, F.nomePt] = [F.nomePt, F.nomeEs]; F.fim = ''; F.vista = null; casa(); desenha(); }, nenhuma: () => { F.marc = {}; F.pal = {}; lista(); rodape(); }, mais: () => { F.ate += 120; lista(); }, fazer, para: () => { if (F.fazendo) F.fazendo.para = true; }
};
$('t-filme').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b && !b.disabled && AC[b.dataset.f]) AC[b.dataset.f](b.dataset.v, Number(b.dataset.n)); });
$('t-filme').addEventListener('input', (e) => { const t = e.target; if (t.dataset.fm === 'busca') { F.busca = t.value; F.ate = 80; lista(); } });
$('t-filme').addEventListener('change', async (e) => {
  const t = e.target; if (t.dataset.fm === 'lg') { F.lg = t.value; F.fim = ''; desenha(); }
  else if (t.dataset.fm === 'atraso') { F.atraso = Math.max(-600, Math.min(600, parseFloat(String(t.value).replace(',', '.')) || 0)); }
  else if (t.dataset.fm === 'audio') { F.audio = Number(t.value); await preparaAudio(); F.aviso = F.temAudio ? '' : 'Não consigo abrir este tipo de som: os cartões usam a voz do aparelho.'; desenha(); }
  else if (t.type === 'checkbox') { F.marc[t.dataset.n] = t.checked; t.closest('.fala').classList.toggle('on', t.checked); rodape(); }
});
window.FilmeEsp = {desenha: desenha, estado: F};
})();
