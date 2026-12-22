/* Testes da parte que pensa dos Cartões de espanhol (espanhol-motor.js). Rode com: node testes/espanhol.js */
'use strict';
const path = require('path'), fs = require('fs');
const M = require(path.join(__dirname, '..', 'espanhol-motor.js'));
let falhas = 0; const erros = [];
const ig = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { falhas++; erros.push(`${m}: esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`); } };
const T0 = new Date(2026, 0, 5, 12).getTime(), DIA = 864e5;

// ---- não repete palavra ----
{ const b = M.novo(); const r1 = M.somar(b, [{es: 'la cuenta', pt: 'a conta', categoria: 'Comida'}, {es: 'Cuenta', pt: 'conta', categoria: 'comidas', frases: [{es: 'La cuenta, por favor.', pt: 'A conta, por favor.'}], emoji: '🧾'}], T0);
  ig([r1.novas.length, r1.repetidas.length, r1.completadas], [1, 1, 1], 'mesma palavra com e sem artigo'); ig(Object.keys(b.palavras).length, 1, 'uma só no banco');
  ig([b.palavras.cuenta.em, b.palavras.cuenta.fr.length, b.palavras.cuenta.cat, b.palavras.cuenta.vezes], ['🧾', 1, 'comida', 2], 'repetida completa o que faltava'); }
{ const b = M.novo(); M.somar(b, [{es: 'la papa', pt: 'a batata'}, {es: 'el papa', pt: 'o papa'}, {es: 'el papá', pt: 'o pai'}, {es: 'el año', pt: 'o ano'}, {es: 'el ano', pt: 'o ânus'}, {es: 'el mar', pt: 'o mar'}, {es: 'la mar', pt: 'o mar'}], T0);
  ig(Object.keys(b.palavras).length, 6, 'papa, papá, año e ano são palavras diferentes; el mar e la mar são a mesma'); }
{ const b = M.novo(); M.somar(b, [{es: 'adiós', pt: 'tchau, adeus'}], T0); const r = M.somar(b, [{es: 'Adios', pt: 'tchau'}], T0); ig([r.novas.length, r.repetidas.length], [0, 1], 'sem o acento, mas com a mesma tradução'); }
{ const b = M.novo(); M.somar(b, [{es: 'manzana', pt: 'maçã'}], T0); M.somar(b, [{es: 'la manzana', pt: 'a maçã'}], T0); ig(b.palavras.manzana.es, 'la manzana', 'ganha o artigo'); }
{ const b = M.novo(); M.somar(b, [{es: 'hola', pt: 'olá', categoria: 'Saudações'}], T0); const r = M.somar(b, [{es: 'chao', pt: 'tchau', categoria: 'saudação'}, {es: 'el perro', pt: 'o cachorro', categoria: 'Animais'}], T0);
  ig(M.grupos(b).map(g => g.nome + g.total), ['saudações2', 'animais1'], 'agrupa no grupo que já existe'); ig(r.grupos, {'saudações': 1, animais: 1}, 'conta por grupo'); }

// ---- lê o que o ChatGPT manda ----
const bom = '{"palavras":[{"es":"el pan","pt":"o pão","frases":[{"es":"Quiero pan.","pt":"Quero pão."}],"categoria":"comida"},{"es":"la sal","pt":"o sal","frases":[{"es":"Falta sal.","pt":"Falta sal."}],"categoria":"comida"}]}';
const casos = {puro: bom, 'com cerca de código': 'Claro!\n```json\n' + bom + '\n```\nBons estudos!', 'aspas tortas': bom.replace(/"/g, (x, i) => i % 2 ? '”' : '“'), 'vírgula sobrando': bom.replace(']}', ',]}'),
  'lista direta': JSON.stringify(JSON.parse(bom).palavras), 'cópia do site antigo': JSON.stringify({palavras: {pan: {es: 'el pan', pt: 'o pão'}, sal: {es: 'la sal', pt: 'o sal'}}, cartas: {}})};
Object.keys(casos).forEach(k => { const r = M.ler(casos[k]); ig((r.lista || []).map(M.item).filter(Boolean).map(p => p.es), ['el pan', 'la sal'], 'lê: ' + k); });
{ const r = M.ler(bom.slice(0, bom.length - 60)); ig([r.cortado, (r.lista || []).map(x => x.es)], [true, ['el pan']], 'JSON cortado: aproveita as palavras inteiras, sem confundir com as frases'); }
{ const r = M.ler('1. la mesa | [la MÊ-ssa] | a mesa | La mesa es grande.\n2. la silla | [la SÍ-ia] | a cadeira'); ig(r.lista.map(M.item).map(p => p.es + '=' + p.pt), ['la mesa=a mesa', 'la silla=a cadeira'], 'linhas com barra'); }
ig(!!M.ler('Bom dia, tudo bem?').erro, true, 'texto sem cartão avisa'); ig(!!M.ler('').erro, true, 'vazio avisa');
ig(M.item({es: 'x', pt: 'y', imagem: 'javascript:alert(1)'}).img, '', 'imagem só com https');

// ---- pronúncia ----
const pr = {hola: 'Ô-la', 'la calle': 'la CÁ-ie', 'el trabajo': 'el tra-BÁ-rro', 'el perro': 'el PÊ-rrro', mañana: 'ma-NHÁ-na', querer: 'ke-RÊR', 'la ciudad': 'la siu-DÁD', 'la lección': 'la lek-SIÔN', 'la piscina': 'la pi-SSÍ-na', 'el examen': 'el ek-SÁ-men',
  'el taxi': 'el TÁK-si', 'el país': 'el pa-ÍS', 'el huevo': 'el UÊ-bo', 'la gente': 'la RRÊN-te', México: 'MÊ-rri-co', 'buenos días': 'BUÊ-nos DÍ-as', ayer: 'a-IÊR', 'el corazón': 'el co-ra-SSÔN', excelente: 'ek-se-LÊN-te', 'la guitarra': 'la gui-TÁ-rrra'};
Object.keys(pr).forEach(k => ig(M.pronunciar(k), pr[k], 'pronúncia de ' + k));

// ---- fala e lacuna ----
ig(['la manzana', 'mansana', 'pera'].map(x => M.conferirFala([x], 'la manzana').r), ['certo', 'quase', 'errado'], 'confere a fala');
ig(M.conferirFala(['ayer comi', 'adios'], 'adiós').r, 'certo', 'usa as outras hipóteses do navegador');
ig(M.lacunas({es: 'el gato', fr: [{e: 'Tenemos dos gatos negros.', p: 'x'}, {e: 'Nada.', p: ''}]}).map(l => l.antes + '_' + l.depois + '|' + l.palavra), ['Tenemos dos _ negros.|gatos'], 'lacuna no plural');

// ---- revisão: mesma conta do Anki ----
{ let c = null, t = T0; const passos = []; [true, true].forEach(x => { c = M.responder(c, x, t); t = c.due; passos.push(c.st); }); ig(passos, [1, 2], 'nova: duas vezes certa no dia e vira aprendida');
  for (let i = 0, ant = 0; i < 6; i++) { c = M.responder(c, true, t); if (!(c.iv > ant)) { falhas++; erros.push('intervalo não cresce'); } ant = c.iv; t = c.due; }
  const forte = c.iv; c = M.responder(c, false, t); ig([c.st, c.lap], [3, 1], 'errou a aprendida: volta a aprender'); c = M.responder(c, true, t + 6e5); ig(c.st, 2, 'acertou: volta para a revisão'); if (!(c.iv < forte / 2)) { falhas++; erros.push('depois do erro o intervalo tem de cair'); } }
{ let F = null; const alt = process.env.TS_FSRS; if (alt && fs.existsSync(alt)) F = import(alt); if (F) F.then(L => { const f = L.fsrs(L.generatorParameters({enable_fuzz: false})); let dif = 0, n = 0;
    for (let k = 0; k < 300; k++) { let a = L.createEmptyCard(new Date(T0)), b = null, t = T0; for (let i = 0; i < 14; i++) { const ok = ((k * 7 + i * 13 + (k >> 2)) % 5) !== 0; a = f.next(a, new Date(t), ok ? 3 : 1).card; b = M.responder(b, ok, t); n++; if (Math.abs(a.stability - b.s) > 1e-6 || Math.abs(a.difficulty - b.d) > 1e-6 || Math.abs(a.due.getTime() - b.due) > DIA + 1000 || a.lapses !== b.lap) { dif++; if (dif < 4) console.log('  dif', k, i, a.stability, b.s, a.difficulty, b.d, a.state, b.st, (a.due.getTime() - b.due) / 6e4); } t = a.due.getTime() + ((k + i) % 4 === 0 ? DIA * (k % 5) : 0); } }
    console.log((dif ? '❌ ' : '✅ ') + `mesma conta da biblioteca do Anki (ts-fsrs): ${n - dif} de ${n} respostas iguais`); if (dif) process.exitCode = 1; }); }

// ---- fila do dia e pedido ----
{ const b = M.novo(); b.aj.porDia = 3; M.somar(b, [...Array(8)].map((_, i) => ({es: 'palabra' + 'abcdefgh'[i], pt: 'p' + i, categoria: 'x'})).concat([{es: 'el jugo', pt: 'o suco', errei: true}]), T0);
  let f = M.fila(b, T0); ig([f.novas, f.guardadas, f.proxima], [3, 6, 'jugo'], 'limite por dia e a que errei na conversa vem primeiro');
  ig(M.maisErradas(b, 5), ['jugo'], 'a que errei na conversa entra nas mais erradas'); const p = M.pedido(b, {assunto: 'viagem ao Chile', foto: true}); ['el jugo', 'viagem ao Chile', 'América Latina', 'transcrição', 'foto', '"categoria"', 'GERAR CARTÕES'].forEach(x => ig(p.indexOf(x) >= 0, true, 'pedido tem ' + x));
  ig(M.pedidoCompletar(b).indexOf('- palabraa = p0') >= 0, true, 'pedido para completar'); ig(M.ler(p).lista && M.ler(p).lista.length >= 1, true, 'o exemplo do pedido é um JSON válido'); }
{ const a = M.novo(), b = M.novo(); M.somar(a, [{es: 'uno', pt: 'um'}, {es: 'dos', pt: 'dois'}], T0); M.somar(b, [{es: 'dos', pt: 'dois'}, {es: 'tres', pt: 'três'}], T0); a.cartas.dos = M.responder(null, true, T0); b.cartas.dos = M.responder(a.cartas.dos, true, T0 + 6e5); b.dias['2026-01-05'] = [1, 2, 0];
  M.juntar(a, JSON.parse(JSON.stringify(b))); ig([Object.keys(a.palavras).length, a.cartas.dos.st, a.dias['2026-01-05']], [3, 2, [1, 2, 0]], 'juntar a cópia de outro aparelho não perde nem repete'); }

// ---- conteúdo ----
{ const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dados', 'es-cartoes.json'), 'utf8')); const b = M.novo(), r = M.somar(b, d.palavras, T0); ig([r.repetidas.length, r.ignoradas], [0, 0], 'cartões prontos sem repetição'); const ruins = d.palavras.filter(p => !p.pronuncia || !p.emoji || !p.dica || !(p.frases && p.frases.length === 2 && p.frases.every(f => f.es && f.pt)) || !M.lacunas(M.item(p)).length && !p.livre).map(p => p.es); ig(ruins, [], 'cartões prontos completos'); }
console.log((falhas ? '❌ ' : '✅ ') + `Cartões de espanhol: ${falhas ? falhas + ' falha(s)' : 'banco sem repetição, leitura do ChatGPT, pronúncia, revisão e pedido'}`); erros.slice(0, 25).forEach(e => console.log('     • ' + e)); if (falhas) process.exitCode = 1;
