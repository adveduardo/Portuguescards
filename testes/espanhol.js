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
  ig(M.pedidoCompletar(b).indexOf('- palabraa = p0') >= 0, true, 'pedido para completar'); { const ex = p.split('\n').filter(x => /^\{"conversa"/.test(x)); ig([ex.length, JSON.parse(ex[0]).palavras.length], [1, 1], 'o exemplo do pedido é um JSON válido'); }
  ig(/Este é o pedido/.test(M.ler(p).erro), true, 'colar o próprio pedido não vira cartão'); ig(M.ler(p + '\n\nChatGPT:\n' + bom).lista.length, 2, 'conversa inteira copiada: ignora o exemplo e lê só a resposta'); }
{ const a = M.novo(), b = M.novo(); M.somar(a, [{es: 'uno', pt: 'um'}, {es: 'dos', pt: 'dois'}], T0); M.somar(b, [{es: 'dos', pt: 'dois'}, {es: 'tres', pt: 'três'}], T0); a.cartas.dos = M.responder(null, true, T0); b.cartas.dos = M.responder(a.cartas.dos, true, T0 + 6e5); b.dias['2026-01-05'] = [1, 2, 0];
  M.juntar(a, JSON.parse(JSON.stringify(b))); ig([Object.keys(a.palavras).length, a.cartas.dos.st, a.dias['2026-01-05']], [3, 2, [1, 2, 0]], 'juntar a cópia de outro aparelho não perde nem repete'); }

// ---- conversas: o banco começa vazio e vai se organizando ----
{ const b = M.novo(); ig([Object.keys(b.palavras).length, M.conversas(b).length], [0, 0], 'começa vazio');
  const cod = (t, ws, x) => 'Listo:\n```json\n' + JSON.stringify({conversa: Object.assign({titulo: t, assunto: 'comida', emoji: '☕', resumo: 'Pedi café.', dialogo: [{quem: 'profe', es: '¿Qué desea?', pt: 'O que deseja?'}, {quem: 'yo', es: 'Un café, por favor.', pt: 'Um café, por favor.'}], aprendi: [{tipo: 'expressão', texto: '¿Me trae…? pede com educação', exemplo: '¿Me trae la cuenta?'}], corrigi: [{disse: 'uno café', certo: 'un café', porque: 'artigo'}], proxima: 'no mercado'}, x), palavras: ws}) + '\n```';
  const w = (es, pt, c, g, f) => ({es, pt, categoria: c, subgrupo: g, classe: 'substantivo', frases: f || []});
  const r1 = M.ler(cod('Pedir um café', [w('el café', 'o café', 'comida', 'café da manhã', [{es: 'El café con leche está caliente.', pt: 'x'}]), w('la leche', 'o leite', 'Comida', 'Café da manhã'), w('buenos días', 'bom dia', 'saudações', 'chegar')])); ig([r1.lista.length, r1.conversa.dlg.map(x => x.q), r1.conversa.cor[0].c], [3, ['p', 'eu'], 'un café'], 'lê a conversa inteira');
  const s1 = M.receber(b, r1, T0); ig([s1.novas.length, M.conversas(b).length, b.palavras.leche.sub, b.palavras.leche.cat], [3, 1, 'café da manhã', 'comida'], 'palavra já chega classificada: grupo e gaveta');
  const f0 = JSON.stringify(b); ig([M.receber(b, r1, T0 + 5000).ja, JSON.stringify(b) === f0], [true, true], 'o mesmo código duas vezes não muda nada');
  const s2 = M.receber(b, M.ler(cod('Pedir um café', [w('el pan', 'o pão', 'comida', 'café da manhã')], {dialogo: []})), T0 + 6e5); ig([s2.junta, M.conversas(b).length, b.conv[s2.id].pal.length], [true, 1, 4], '"mais cartões" cai na mesma conversa');
  const s3 = M.receber(b, M.ler(cod('No hotel', [w('la llave', 'a chave', 'viagem', 'hotel'), w('buenos días', 'bom dia', 'saudações', 'chegar')], {emoji: '🏨', corrigi: []})), T0 + 3 * DIA); ig([s3.novas.length, s3.repetidas.length, M.conversas(b).map(c => c.t)], [1, 1, ['No hotel', 'Pedir um café']], 'conversa nova, sem repetir palavra');
  ig(M.cachos(b, Object.keys(b.palavras), 'cat').map(c => c.nome + c.ids.length), ['comida3', 'saudações1', 'viagem1'], 'cachos do mapa por grupo'); ig(M.gavetas(b, 'comida'), ['café da manhã'], 'gavetas');
  const lg = M.ligadas(b, 'café', 4); ig([lg[0].id, lg[0].por], ['leche', 'na mesma frase'], 'liga pela frase'); ig(lg.some(x => x.id === 'buenos días' && x.por === 'na mesma conversa'), true, 'liga pela conversa');
  const cd = M.caderno(b); ig([cd.apr.length, cd.cor.length], [1, 1], 'caderno sem repetir');
  const p2 = M.pedido(b, {continua: s1.id}); ['O QUE JÁ CONVERSAMOS', 'continuar a conversa "Pedir um café"', '"uno café" → "un café"', 'comida (café da manhã)', 'Me trae'].forEach(x => ig(p2.indexOf(x) >= 0, true, 'pedido continua de onde parou: ' + x));
  const s4 = M.receber(b, M.ler(bom), T0 + 4 * DIA); ig(b.conv[s4.id].t, 'Comida de 09/01', 'código sem conversa também fica guardado');
  const c = M.novo(); M.somar(c, [{es: 'el café', pt: 'o café'}], T0); const j = M.juntar(c, JSON.parse(JSON.stringify(b))); ig([j.conversas, c.conv[s1.id].pal.length], [3, 4], 'cópia leva as conversas ligadas às palavras'); ig(M.juntar(c, JSON.parse(JSON.stringify(b))).conversas, 0, 'de novo: nada repete');
  const cor = cod('Cortada', [w('el té', 'o chá', 'comida', 'bebidas'), w('el jugo', 'o suco', 'comida', 'bebidas')]); const rc = M.ler(cor.slice(0, cor.indexOf('el jugo') + 12)); ig([rc.cortado, rc.lista.length, rc.conversa && rc.conversa.t], [true, 1, 'Cortada'], 'código cortado: aproveita a conversa e as palavras inteiras'); }
ig(M.item({es: 'té', pt: 'chá', categoria: 'Comida › Bebidas'}).sub, 'bebidas', 'grupo › gaveta no mesmo campo'); ig(M.ler('el pan | [el PAN] | o pão | comida › café da manhã | Quiero pan.').lista.map(M.item).map(x => [x.cat, x.sub, x.fr[0].e])[0], ['comida', 'café da manhã', 'Quiero pan.'], 'linha classificada');

// ---- correção da fala ----
{ const r = M.corrigirFala(['quero un perro negro', 'qiero un pero negro'], 'Quiero un perro negro.'); ig([r.palavras.map(x => x.r), r.r], [['quase', 'certo', 'certo', 'certo'], 'quase'], 'corrige palavra por palavra'); const r2 = M.corrigirFala(['tengo un pero'], 'Tengo un perro'); ig([r2.palavras[2].r, /RR/.test(r2.dicas[0])], ['quase', true], 'dica do rr');
  ig(M.corrigirFala(['hola como estas'], '¡Hola! ¿Cómo estás?').r, 'certo', 'acento do texto não conta como erro'); ig(M.corrigirFala(['hola'], 'Hola, ¿cómo estás?').palavras.map(x => x.r), ['certo', 'errado', 'errado'], 'palavra que faltou'); ig(/RR de "carro"/.test(M.dicasSom('trabajo', 'trabao')[0]), true, 'dica do j'); }
{ const tx = 16000, voz = (f, seg) => { const n = Math.round(tx * seg), x = new Float32Array(n + tx * 0.6); let fase = 0; for (let i = 0; i < n; i++) { const q = i / n, h = f(q); fase += 2 * Math.PI * h / tx; x[i + tx * 0.3] = 0.3 * (Math.sin(fase) + 0.5 * Math.sin(2 * fase) + 0.3 * Math.sin(3 * fase)) * (0.35 + 0.65 * Math.abs(Math.sin(q * Math.PI * 4))); } return x; };
  const sobe = q => 120 + 60 * q, desce = q => 200 - 80 * q, a = M.contorno(voz(sobe, 1.5), tx), b = M.contorno(voz(q => 2 * sobe(q), 1.6), tx), c = M.contorno(voz(desce, 1.5), tx), d = M.contorno(voz(sobe, 3.4), tx), igl = M.compararVoz(a, b), dif = M.compararVoz(a, c), len = M.compararVoz(a, d);
  ig([Math.abs(a.seg - 1.5) < 0.15, igl.melodia > 85, dif.melodia < igl.melodia - 25, igl.ritmo > 80, len.ritmo < 60, len.vezes > 1.9], [true, true, true, true, true, true], 'melodia e ritmo: voz mais aguda com a mesma melodia vai bem; melodia ao contrário e fala lenta caem ' + JSON.stringify([a.seg, igl.melodia, dif.melodia, igl.ritmo, len.ritmo])); ig(M.compararVoz(a, M.contorno(new Float32Array(tx), tx)), null, 'silêncio não ganha nota'); }

// ---- legenda de filme ----
{ const srt = '1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>No sé qué</i>\r\n\r\n2\r\n00:00:02,600 --> 00:00:04,000\r\nestás diciendo.\r\n\r\n3\r\n00:01:05,000 --> 00:01:07,000\r\n- ¿Vienes?\r\n- Ya voy.\r\n\r\n4\r\n00:01:08,000 --> 00:01:09,000\r\n[música]\r\n', pt = 'WEBVTT\n\n00:01.100 --> 00:03.900\nNão sei o que está dizendo.\n\n01:05.100 --> 01:06.900\n- Você vem?\n- Já vou.\n';
  const l = M.casarLegendas(M.legenda(srt), M.legenda(pt)); ig(l.map(x => [x.i, x.f, x.t, x.p]), [[1, 4, 'No sé qué estás diciendo.', 'Não sei o que está dizendo.'], [65, 67, '¿Vienes? – Ya voy.', 'Você vem? – Já vou.']], 'legenda: junta frase cortada, tira ruído e casa com o português');
  ig(M.legenda('[Events]\nDialogue: 0,0:00:01.00,0:00:02.00,Default,,0,0,0,,{\\an8}Hola,\\Namigo.').map(x => x.t), ['Hola, amigo.'], 'legenda .ass');
  const b = M.novo(), a = M.somarFilme(b, {frase: 'No sé qué estás diciendo.', trad: 'Não sei o que está dizendo.', som: 'mabc1', filme: 'Coco'}, T0), c = M.somarFilme(b, {frase: 'No sé qué estás diciendo.', trad: 'Não sei o que está dizendo.', som: 'mabc1', palavra: 'diciendo', filme: 'Coco'}, T0); ig([a.falta, c.falta, b.palavras.diciendo.fr[0].s, b.palavras.diciendo.sub], [false, true, 'mabc1', 'Coco'], 'frase e palavra do filme com o som');
  ig(M.fila(b, T0).fila.indexOf('diciendo'), -1, 'sem tradução espera'); ig(M.pedidoCompletar(b).indexOf('- diciendo = (traduza; da frase: "No sé qué estás diciendo.")') >= 0, true, 'pede a tradução com a frase'); M.somar(b, [{es: 'diciendo', pt: 'dizendo', frases: [{es: 'No sé qué estás diciendo.', pt: 'x'}]}], T0); ig([b.palavras.diciendo.pt, b.palavras.diciendo.fr.length, b.palavras.diciendo.fr[0].s, M.fila(b, T0).fila.indexOf('diciendo') >= 0], ['dizendo', 1, 'mabc1', true], 'volta completa e entra no estudo, sem perder o som'); }

// ---- outra língua no filme ----
{ const b = M.novo(); M.somar(b, [{es: 'no', pt: 'não'}], T0); const r = M.somarFilme(b, {lg: 'en', frase: 'No way.', trad: 'De jeito nenhum.', som: 'mz1', palavra: 'no', filme: 'x'}, T0); ig([Object.keys(b.palavras).length, b.palavras[r.id].lg, r.nova], [2, 'en', true], 'palavra de outra língua não se mistura com a igual em espanhol');
  ig(M.faltaAlgo(b).indexOf(r.id), -1, 'outra língua não vai para o completar em espanhol'); ig(/no way/i.test(M.pedido(b, {})), false, 'o pedido da conversa só leva espanhol');
  const c = M.novo(); M.juntar(c, JSON.parse(JSON.stringify(b))); ig(Object.values(c.palavras).map(p => p.lg || '').sort(), ['', 'en'], 'a cópia mantém a língua'); }

// ---- sons (análise de fonemas) ----
{ const F = require('../espanhol-fonemas.js');
  const sons = t => F.sons(t).sons.map(x => x.p).join(' ');
  ig(sons('El perro y la calle'), 'e l p e r o i l a k a ʝ e', 'sons: rr, y sozinho, ll');
  ig(sons('Quiero queso, guitarra y jamón'), 'k j e ɾ o k e s o ɣ i t a r a i x a m o n', 'sons: qu, gui, j');
  ig(sons('quince'), 'k i n s e', 'sons: o u de "qui" não soa');
  ig(sons('Hielo, hueso, hijo y México'), 'ʝ e l o w e s o i x o i m e x i k o', 'sons: h mudo, x de México');
  // modelo de mentira: cada som ocupa três instantes
  const vocab = {'<pad>': 0, p: 1, e: 2, r: 3, o: 4, u: 5, 'ɾ': 6}, ouve = l => { const T = l.length * 3, V = 7, x = new Float32Array(T * V); l.forEach((s, i) => { for (let k = 0; k < 3; k++) x[(i * 3 + k) * V + (k === 1 ? vocab[s] : 0)] = 12; }); return [x, T, V]; };
  let r = F.avaliar(...ouve(['p', 'e', 'r', 'o']), vocab, 'perro'); ig([r.nota, r.erros.length], [100, 0], 'sons certos não geram aviso');
  r = F.avaliar(...ouve(['p', 'e', 'r', 'u']), vocab, 'perro'); ig([r.erros.length, r.erros[0].ouviu, /saiu como U/.test(r.erros[0].dica), r.palavras[0].ok], [1, 'u', true && true, false], 'o que virou u é avisado');
  r = F.avaliar(...ouve(['p', 'e', 'o']), vocab, 'perro'); ig(r.erros.length, 0, 'um som engolido sozinho não acusa'); }

// ---- meus sons difíceis ----
{ const F = require('../espanhol-fonemas.js'), b = M.novo();
  ig(['o', 'e', 'rr', 'r', 'd', 't', 's', 'l', 'j', 'll', 'ñ'].filter(k => F.DIFICEIS[k].ex.some(x => !F.tem(x[0], k))), [], 'todo exemplo pronto tem o som que diz treinar');
  const erro = (esperado, ouviu) => ({reconhecidos: 1, erros: [{esperado, ouviu}]}), certo = {reconhecidos: 1, erros: []};
  F.anotar(b, 'perro', erro('o', 'u'), 1); ig(F.meus(b), ['o'], 'o erro entra na minha lista');
  F.anotar(b, 'perro', {reconhecidos: 0.1, erros: [{esperado: 'r', ouviu: 'x'}]}, 2); ig(F.meus(b), ['o'], 'frase não reconhecida não conta');
  for (let i = 0; i < 3; i++) F.anotar(b, 'gato', certo, 3 + i); ig([F.melhorou(b.sons.o), b.sons.o.n], [true, 1], 'três certas seguidas: melhorou');
  M.somar(b, [{es: 'el zorro', pt: 'a raposa'}, {es: 'la mesa', pt: 'a mesa'}], T0); const t = F.treino(b, 'rr', 8); ig([t[0].es, t[0].meu, t.length > 3, t.some(x => x.es === 'la mesa')], ['el zorro', true, true, false], 'treino: minhas palavras primeiro, depois exemplos');
  ig(Object.keys(b.palavras).length, 2, 'exemplos não entram no banco');
  ig([F.molde('el perro').dizer, F.molde('el perro').n, F.molde('Quiero un café.')], ['Digo el perro otra vez.', 2, null], 'palavra solta vai dentro de uma frase');
  const rc = F.recortar({nota: 1, reconhecidos: 1, ouvido: '', palavras: ['digo', 'perro', 'otra', 'vez'].map(p => ({p})), erros: [{w: 0}, {w: 1}, {w: 3}]}, 1); ig([rc.palavras.map(x => x.p), rc.erros.length], [['perro'], 1], 'só a palavra treinada é cobrada');
  const c = M.novo(); M.juntar(c, JSON.parse(JSON.stringify(b))); ig(c.sons.o.n, 1, 'a cópia leva os sons difíceis'); }

// ---- modo escuta ----
{ const b = M.novo(); M.somar(b, [{es: 'el perro', pt: 'o cachorro', fr: [{es: 'El perro corre.', pt: 'O cachorro corre.'}]}, {es: 'la mesa', pt: 'a mesa'}, {es: 'Tengo hambre.', pt: 'Estou com fome.', fz: 1}], T0);
  const t = M.listaEscuta(b, 'tudo'); ig(t.map(x => x.es).sort(), ['El perro corre.', 'Tengo hambre', 'la mesa'], 'escuta: a frase da palavra, ou a palavra');
  ig(M.listaEscuta(b, 'frases').map(x => x.es).sort(), ['El perro corre.', 'Tengo hambre'], 'escuta: só frases');
  ig(M.listaEscuta(b, 'erros').length, 0, 'escuta: sem erros, lista vazia'); ig(M.listaEscuta(M.novo(), 'tudo'), [], 'banco vazio'); }

// ---- conteúdo ----
{ const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dados', 'es-cartoes.json'), 'utf8')); const b = M.novo(), r = M.somar(b, d.palavras, T0); ig([r.repetidas.length, r.ignoradas], [0, 0], 'cartões prontos sem repetição'); const ruins = d.palavras.filter(p => !p.pronuncia || !p.emoji || !p.dica || !(p.frases && p.frases.length === 2 && p.frases.every(f => f.es && f.pt)) || !M.lacunas(M.item(p)).length && !p.livre).map(p => p.es); ig(ruins, [], 'cartões prontos completos'); }
console.log((falhas ? '❌ ' : '✅ ') + `Cartões de espanhol: ${falhas ? falhas + ' falha(s)' : 'banco sem repetição, conversas, leitura do ChatGPT, pronúncia, correção da fala, filme, revisão e pedido'}`); erros.slice(0, 25).forEach(e => console.log('     • ' + e)); if (falhas) process.exitCode = 1;
