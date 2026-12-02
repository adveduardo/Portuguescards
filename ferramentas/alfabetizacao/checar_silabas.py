# Confere um arquivo de palavras para "Monte a palavra" com sílabas e mostra a cobertura por família e tipo de sílaba.
# Uso: python3 checar_silabas.py <arquivo.json> <número de sílabas: 2 | 3 | 4 (4 = 4 ou mais)> [outros arquivos para não repetir...]
import json, re, sys, unicodedata, collections
arq, n = sys.argv[1], int(sys.argv[2])
S = '/tmp/claude-0/-home-user-Portuguescards/92eeccf7-ab89-59ff-898b-b0fcc43d7c35/scratchpad/silabas/'
existentes = set(open(S + 'existentes.txt').read().split())
outros = set()
for o in sys.argv[3:]:
    try: outros |= {p['palavra'] for p in json.load(open(o))}
    except Exception: pass
L = json.load(open(arq)); L = L['palavras'] if isinstance(L, dict) else L
def sem(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn')
V = 'AEIOU'
def familia(s):
    b = sem(s)
    m = re.match(r'(CH|LH|NH|QU|GU(?=[EI])|[BCDFGHJKLMNPRSTVWXZ])', b)
    return m.group(1) if m else None
def tipos(p):
    t = set(); pal = sem(p['palavra'])
    for s in p['partes']:
        b = sem(s)
        if re.fullmatch(r'[BCDFGHJLMNPRSTVXZ]?[AEIOU]', b) and not b.startswith('Q'): continue
        if re.match(r'(CH|LH|NH)', b): t.add('CH/LH/NH')
        if re.match(r'(QU|GU[EI])', b): t.add('QU/GU')
        if re.match(r'[BCDFGPTV][RL]', b): t.add('encontro (BR, PL…)')
        if re.search(r'[AEIOU][RLSZX]$', b): t.add('R/L/S/Z no fim')
        if re.search(r'[AEIOU][MN]$', b) or re.search('[ÃÕ]', s): t.add('nasal (M, N, Ã)')
        if re.search(r'[AEIOU][AEIOU]', b.replace('QU','Q').replace('GU','G')): t.add('ditongo')
    if 'RR' in pal or 'SS' in pal: t.add('RR/SS')
    return t or {'simples'}
erros = []; fam = collections.Counter(); tip = collections.Counter(); vistos = set(); semimg = 0
for i, p in enumerate(L):
    q = f"#{i+1} {p.get('palavra')}"
    pal = p.get('palavra', ''); pt = p.get('partes', [])
    if not pal or pal != pal.upper(): erros.append(q + ': palavra deve estar em MAIÚSCULAS')
    if ''.join(pt) != pal: erros.append(q + f': as partes {pt} não formam a palavra')
    if not all(re.search('[AEIOUÁÉÍÓÚÂÊÔÃÕ]', x) for x in pt): erros.append(q + ': toda sílaba precisa de vogal')
    if (n < 4 and len(pt) != n) or (n == 4 and len(pt) < 4): erros.append(q + f': tem {len(pt)} sílabas')
    if not str(p.get('dica', '')).strip(): erros.append(q + ': falta dica')
    exp = ' + '.join(pt) + ' = ' + pal + f' ({len(pt)} sílabas)'
    if p.get('explica') != exp: erros.append(q + f': explica deve ser exatamente "{exp}"')
    if pal in existentes: erros.append(q + ': já existe no jogo')
    if pal in outros: erros.append(q + ': repetida em outro arquivo novo')
    if pal in vistos: erros.append(q + ': repetida no arquivo')
    vistos.add(pal)
    if not p.get('imagem'): semimg += 1
    for d in p.get('distratores', []):
        if d in pt: erros.append(q + f': distrator {d} é uma parte certa')
    for s in pt:
        f = familia(s)
        if f: fam[f] += 1
    for t in tipos(p): tip[t] += 1
print(len(L), 'palavras;', semimg, 'sem imagem')
print('famílias (sílabas):', dict(sorted(fam.items())))
print('tipos (palavras):', dict(tip))
print('\n'.join(erros[:80]) if erros else 'OK: tudo certo')
