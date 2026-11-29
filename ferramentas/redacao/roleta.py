# Gera dados/roleta-redacao.json: os temas da Roleta de Redação, separados por nível,
# reaproveitando os temas já conferidos do painel (redacao-maos.json e os encontros 73 a 89).
#   6º e 7º ano ......... histórias + textos de opinião curtos
#   8º e 9º ano ......... artigo de opinião (dois argumentos e uma solução)
#   EJA Fundamental ..... opinião e histórias com temas da vida adulta
#   EJA Médio / ENEM .... texto dissertativo-argumentativo com proposta de intervenção
import json, os, re
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
maos = json.load(open(os.path.join(RAIZ, 'dados', 'redacao-maos.json'), encoding='utf-8'))
enc = json.load(open(os.path.join(RAIZ, 'dados', 'encontros-portugues.json'), encoding='utf-8'))['encontros']

NIVEIS = [
  {'id': '67', 'nome': '6º e 7º ano', 'emoji': '🎒', 'tempo': 40, 'linhas': '15 a 20 linhas',
   'desc': 'Histórias e textos de opinião curtos, com dicas simples passo a passo.'},
  {'id': '89', 'nome': '8º e 9º ano', 'emoji': '📝', 'tempo': 50, 'linhas': '20 a 25 linhas',
   'desc': 'Artigo de opinião: título, opinião clara, dois argumentos e uma solução.'},
  {'id': 'ejaf', 'nome': 'EJA – Ensino Fundamental', 'emoji': '📒', 'tempo': 40, 'linhas': '15 a 20 linhas',
   'desc': 'Temas da vida adulta: texto de opinião ou história, com linguagem simples.'},
  {'id': 'ejam', 'nome': 'EJA – Ensino Médio / ENEM', 'emoji': '🎓', 'tempo': 60, 'linhas': '20 a 30 linhas',
   'desc': 'Texto dissertativo-argumentativo do ENEM, com repertório e proposta de intervenção.'},
]
EMOJI = {'Tecnologia': '📱', 'Meio ambiente': '🌳', 'Cidadania': '🗳️', 'Saúde': '🏥', 'Escola': '🏫', 'Educação': '📚',
         'Direitos humanos': '⚖️', 'Cidades': '🚌', 'Cultura': '🎭', 'Sociedade': '👥', 'Trabalho': '💼',
         'Meio ambiente e sociedade': '🌎', 'Saúde e sociedade': '🏥', 'Lazer e tecnologia': '🎮', 'Meio ambiente e cidadania': '♻️',
         'Convivência': '👫', 'Esporte': '⚽', 'Economia': '💰'}
EMOJI_ENC = {73: '💙', 74: '📱', 75: '📰', 76: '🍽️', 77: '⚖️', 78: '♿', 79: '✊', 80: '♻️', 81: '🚌', 82: '🏫', 83: '👦',
             84: '👵', 85: '👫', 86: '📚', 87: '🤖', 88: '🌳', 89: '❤️'}
# rótulos curtos para a roleta (o tema completo aparece quando ele é sorteado)
CURTO = {
  'Celular na sala de aula: vilão ou aliado?': 'Celular na aula', 'O recreio deveria ser maior?': 'Recreio maior?',
  'Videogame: faz bem ou faz mal?': 'Videogame', 'Animais de estimação: amor e responsabilidade': 'Animais de estimação',
  'Os super-heróis são bons exemplos?': 'Super-heróis', 'Uniforme escolar: sim ou não?': 'Uniforme escolar',
  'Lanche saudável na cantina': 'Lanche saudável', 'Influenciadores mirins: brincadeira ou trabalho?': 'Influenciadores mirins',
  'Zoológicos devem continuar existindo?': 'Zoológicos', 'Lição de casa: ajuda ou atrapalha?': 'Lição de casa',
  'O lixo da escola tem solução?': 'Lixo da escola', 'Robôs e inteligência artificial na escola': 'Robôs e IA na escola',
  'Amizade na era das redes': 'Amizade e redes', 'Esporte na escola: para todos ou só para os bons?': 'Esporte para todos',
  'Os desafios do uso consciente das redes sociais pelos jovens': 'Redes sociais', 'A valorização da leitura na formação dos estudantes': 'Leitura',
  'O combate ao desperdício de alimentos no Brasil': 'Desperdício de comida', 'A inclusão das pessoas com deficiência na escola': 'Inclusão na escola',
  'O bullying nas escolas': 'Bullying', 'O lixo e a reciclagem nas cidades': 'Lixo e reciclagem',
  'A importância da vacinação para a saúde coletiva': 'Vacinação', 'O esporte como ferramenta de transformação social': 'Esporte e sociedade',
  'A falta de água e o uso consciente': 'Falta de água', 'A preservação da Amazônia': 'Amazônia',
  'Os golpes digitais e a segurança na internet': 'Golpes digitais', 'A gravidez na adolescência': 'Gravidez na adolescência',
  'A importância do voto consciente': 'Voto consciente', 'Voltar a estudar depois de adulto': 'Voltar a estudar',
  'O trabalho informal e os direitos do trabalhador': 'Trabalho informal', 'O preço dos alimentos e o orçamento da família': 'Preço dos alimentos',
  'A importância do SUS': 'O SUS', 'Golpes pelo celular contra adultos e idosos': 'Golpes pelo celular',
  'Transporte público para quem trabalha': 'Transporte público', 'Mulheres, trabalho e a dupla jornada': 'Dupla jornada',
  'Ler e escrever para exercer a cidadania': 'Ler e escrever', 'A violência no bairro e a segurança das famílias': 'Segurança no bairro',
  'A aposentadoria e o futuro do trabalhador': 'Aposentadoria',
  # histórias
  'O mapa encontrado no livro da biblioteca': 'O mapa da biblioteca', 'O dia em que a internet acabou': 'O dia sem internet',
  'A porta que não existia ontem': 'A porta misteriosa', 'O robô que queria ser gente': 'Robô quer ser gente', 'A viagem no ônibus errado': 'O ônibus errado',
  'O cachorro que sabia demais': 'O cachorro esperto', 'O campeonato da última chance': 'A última chance', 'A ilha que aparecia de madrugada': 'A ilha da madrugada',
  'O aluno novo que não falava': 'O aluno novo', 'A tempestade na festa junina': 'Tempestade na festa', 'O celular que trocava de dono': 'O celular trocado',
  'A horta que cresceu em uma noite': 'A horta mágica', 'A estrela que caiu no quintal': 'A estrela no quintal', 'O primeiro dia de aula aos 50 anos': 'Aula aos 50 anos',
  'O ônibus que quebrou na chuva': 'Ônibus na chuva', 'A carta que nunca foi enviada': 'A carta não enviada',
}
CURTO_ENC = {73: 'Saúde mental dos jovens', 74: 'Internet consciente', 75: 'Fake news', 76: 'Desperdício e fome', 77: 'Violência contra a mulher',
             78: 'Inclusão de PcD', 79: 'Combate ao racismo', 80: 'Consumo e lixo', 81: 'Trânsito e mobilidade', 82: 'Evasão escolar',
             83: 'Trabalho infantil', 84: 'Respeito ao idoso', 85: 'Bullying', 86: 'Cultura e leitura', 87: 'IA e trabalho',
             88: 'Povos indígenas', 89: 'Doação de sangue e órgãos'}

def curto(t):
    return CURTO.get(t) or (t if len(t) <= 24 else t[:22].rsplit(' ', 1)[0] + '…')
def proposta_opiniao(p):
    p = p.replace('a opinião do seu grupo', 'a sua opinião').replace('a opinião do grupo', 'a sua opinião').replace('do seu grupo', 'sua').replace('seu grupo', 'você')
    return p
def base(nivel, tipo, tema, **k):
    d = {'nivel': nivel, 'tipo': tipo, 'tema': tema}
    d.update({c: v for c, v in k.items() if v})
    return d

T = []
diss = maos['dissertacao']; narr = maos['narrativa']
fund = [t for t in diss if t['nivel'] == 'fund']; enem = [t for t in diss if t['nivel'] == 'enem']; ejad = [t for t in diss if t['nivel'] == 'eja']
def de_maos(nivel, tipo, t, proposta=None):
    return base(nivel, tipo, t['tema'], curto=curto(t['tema']), emoji=EMOJI.get(t.get('eixo'), '✍️'), eixo=t.get('eixo'),
                proposta=proposta or proposta_opiniao(t.get('proposta', '')), motivadores=t.get('motivadores'),
                argumentos=t.get('argumentos'), repertorio=t.get('repertorio'), agentes=t.get('agentes'))

# ---------- 6º e 7º ano ----------
for t in narr:
    if t['nivel'] == 'fund':
        T.append(base('67', 'narrativa', t['titulo'], curto=curto(t['titulo']), emoji='📖', proposta=f'Escreva uma história com o título “{t["titulo"]}”.',
                      inicio=t.get('inicio'), personagens=t.get('personagens'), lugar=t.get('lugar')))
OPINIAO_67 = ['Celular na sala de aula: vilão ou aliado?', 'O recreio deveria ser maior?', 'Videogame: faz bem ou faz mal?', 'Animais de estimação: amor e responsabilidade',
              'Os super-heróis são bons exemplos?', 'Uniforme escolar: sim ou não?', 'Lanche saudável na cantina', 'Lição de casa: ajuda ou atrapalha?',
              'O lixo da escola tem solução?', 'Esporte na escola: para todos ou só para os bons?', 'Zoológicos devem continuar existindo?', 'Amizade na era das redes']
for t in fund:
    if t['tema'] in OPINIAO_67: T.append(de_maos('67', 'opiniao', t))
# ---------- 8º e 9º ano ----------
for t in fund:
    if t['tema'] not in ('Os super-heróis são bons exemplos?', 'O recreio deveria ser maior?', 'Animais de estimação: amor e responsabilidade'):
        T.append(de_maos('89', 'artigo', t, proposta=f'Escreva um artigo de opinião sobre o tema “{t["tema"]}”, defendendo o seu ponto de vista com dois argumentos e uma solução.'))
ENEM_89 = ['Os desafios do uso consciente das redes sociais pelos jovens', 'A valorização da leitura na formação dos estudantes', 'O combate ao desperdício de alimentos no Brasil',
           'O bullying nas escolas', 'O lixo e a reciclagem nas cidades', 'A importância da vacinação para a saúde coletiva', 'O esporte como ferramenta de transformação social',
           'A falta de água e o uso consciente', 'A preservação da Amazônia', 'Os golpes digitais e a segurança na internet', 'A inclusão das pessoas com deficiência na escola']
for t in enem:
    if t['tema'] in ENEM_89:
        d = de_maos('89', 'artigo', t, proposta=f'Escreva um artigo de opinião sobre o tema “{t["tema"]}”, defendendo o seu ponto de vista com dois argumentos e uma solução.')
        d['repertorio'] = (t.get('repertorio') or [])[:3]
        T.append(d)
# ---------- EJA Fundamental ----------
for t in ejad: T.append(de_maos('ejaf', 'opiniao', t, proposta=t.get('proposta', '').replace('Redija um texto', 'Escreva um texto de opinião')))
for t in narr:
    if t['nivel'] == 'eja':
        T.append(base('ejaf', 'narrativa', t['titulo'], curto=curto(t['titulo']), emoji='📖', proposta=f'Escreva uma história (ou um relato) com o título “{t["titulo"]}”.',
                      inicio=t.get('inicio'), personagens=t.get('personagens'), lugar=t.get('lugar')))
# ---------- EJA Médio / ENEM ----------
def secoes(quadro):
    s, atual = {}, None
    for l in quadro:
        if l.startswith('# '): atual = l[2:]; s[atual] = []
        elif atual: s[atual].append(l[2:] if l.startswith('- ') else l)
    return s
for e in enc:
    if e['bloco'] != 'Redação: temas': continue
    s = secoes(e['quadro']); tema_txt = next(k for k in s if k.startswith('Tema: '))[6:]
    tema_txt = tema_txt[0].upper() + tema_txt[1:]
    sec = lambda prefixo: next((v for k, v in s.items() if k.startswith(prefixo)), [])
    T.append(base('ejam', 'enem', tema_txt, curto=CURTO_ENC[e['n']], emoji=EMOJI_ENC[e['n']], encontro=e['n'],
                  proposta=f'Redija um texto dissertativo-argumentativo, em norma-padrão, sobre o tema “{tema_txt}”, apresentando proposta de intervenção que respeite os direitos humanos.',
                  pergunta=next((l.replace('Pergunta-guia: o', 'O').replace('Pergunta-guia: ', '') for l in s.get('Tema: ' + tema_txt[0].lower() + tema_txt[1:], []) if l.startswith('Pergunta-guia')), None),
                  palavras=sec('Entenda o tema'), repertorio=sec('Repertório'), argumentos=sec('Argumentos possíveis'),
                  modelo=sec('Proposta de intervenção'), conectivos=sec('Conectivos úteis'), atencao=sec('Fique atento')))
ENEM_SO = ['A importância da vacinação para a saúde coletiva', 'A gravidez na adolescência', 'A preservação da Amazônia', 'Os golpes digitais e a segurança na internet',
           'O esporte como ferramenta de transformação social', 'A importância do voto consciente', 'A falta de água e o uso consciente']
for t in enem:
    if t['tema'] in ENEM_SO:
        T.append(de_maos('ejam', 'enem', t, proposta=f'Redija um texto dissertativo-argumentativo, em norma-padrão, sobre o tema “{t["tema"]}”, apresentando proposta de intervenção que respeite os direitos humanos.'))
for t in ejad:
    if t['tema'] in ('O trabalho informal e os direitos do trabalhador', 'A importância do SUS', 'Mulheres, trabalho e a dupla jornada', 'A aposentadoria e o futuro do trabalhador'):
        T.append(de_maos('ejam', 'enem', t, proposta=f'Redija um texto dissertativo-argumentativo, em norma-padrão, sobre o tema “{t["tema"]}”, apresentando proposta de intervenção que respeite os direitos humanos.'))

# temas novos escritos para a roleta (conferidos com validar_roleta.py)
import sys
AQUI = os.path.dirname(os.path.abspath(__file__))
EXTRAS = [a for a in sys.argv[1:] if a.endswith('.json')] or sorted(f for f in os.listdir(AQUI) if f.startswith('roleta') and f.endswith('.json'))
for nome in EXTRAS:
    arq = os.path.join(AQUI, nome)
    if not os.path.exists(arq): continue
    for t in json.load(open(arq, encoding='utf-8')):
        if any(x['nivel'] == t['nivel'] and x['tema'].strip().lower() == t['tema'].strip().lower() for x in T): continue
        T.append({k: v for k, v in t.items() if v})
# histórias de nível ENEM que já existiam na Redação a Várias Mãos
for t in narr:
    if t['nivel'] == 'enem' and not any(x['nivel'] == 'ejam' and x['tema'] == t['titulo'] for x in T):
        T.append(base('ejam', 'narrativo', t['titulo'], curto=curto(t['titulo']), emoji='📖', genero='conto', proposta=f'Escreva um conto com o título “{t["titulo"]}”.',
                      inicio=t.get('inicio'), personagens=t.get('personagens'), lugar=t.get('lugar')))

# ---------- três tipos de texto: narrativo, argumentativo e dissertativo ----------
TIPO = {'narrativa': 'narrativo', 'opiniao': 'argumentativo', 'artigo': 'argumentativo', 'enem': 'dissertativo'}
GENERO_PADRAO = {('67', 'narrativo'): 'conto', ('ejaf', 'narrativo'): 'relato', ('89', 'narrativo'): 'conto', ('ejam', 'narrativo'): 'conto',
                 ('67', 'argumentativo'): 'texto de opinião', ('ejaf', 'argumentativo'): 'texto de opinião', ('89', 'argumentativo'): 'artigo de opinião',
                 ('ejam', 'argumentativo'): 'artigo de opinião', ('67', 'dissertativo'): 'texto dissertativo', ('ejaf', 'dissertativo'): 'texto dissertativo',
                 ('89', 'dissertativo'): 'texto dissertativo-argumentativo', ('ejam', 'dissertativo'): 'dissertativo-argumentativo (ENEM)'}
for t in T:
    t['tipo'] = TIPO.get(t['tipo'], t['tipo'])
    t['genero'] = t.get('genero') or GENERO_PADRAO[(t['nivel'], t['tipo'])]
ORDEM = {'67': 0, '89': 1, 'ejaf': 2, 'ejam': 3}
T.sort(key=lambda t: (ORDEM[t['nivel']], ['narrativo', 'argumentativo', 'dissertativo', 'generos'].index(t['tipo'])))
import zlib
for t in T: t['id'] = f"{t['nivel']}-{zlib.crc32(t['tema'].encode('utf-8')) & 0xffffff:06x}"   # id estável: não muda quando entram temas novos
assert len({t['id'] for t in T}) == len(T), 'ids repetidos'
for t in T:
    if t.get('pergunta'): t['pergunta'] = t['pergunta'][0].upper() + t['pergunta'][1:]
# os anos que o professor escolhe na tela inicial (6º e 7º usam os temas do grupo 67; 8º e 9º, os do grupo 89)
ANOS = [
  {'id': '6', 'nome': '6º ano', 'emoji': '🎒', 'grupo': '67', 'tempo': 40, 'linhas': '12 a 15 linhas', 'mascote': '🐇'},
  {'id': '7', 'nome': '7º ano', 'emoji': '🎒', 'grupo': '67', 'tempo': 45, 'linhas': '15 a 20 linhas', 'mascote': '🐇'},
  {'id': '8', 'nome': '8º ano', 'emoji': '📝', 'grupo': '89', 'tempo': 50, 'linhas': '20 a 25 linhas', 'mascote': '🚀'},
  {'id': '9', 'nome': '9º ano', 'emoji': '📝', 'grupo': '89', 'tempo': 50, 'linhas': '25 a 30 linhas', 'mascote': '🚀'},
  {'id': 'ejaf', 'nome': 'EJA – Ensino Fundamental', 'emoji': '📒', 'grupo': 'ejaf', 'tempo': 40, 'linhas': '15 a 20 linhas', 'mascote': '🚌'},
  {'id': 'ejam', 'nome': 'EJA – Ensino Médio / ENEM', 'emoji': '🎓', 'grupo': 'ejam', 'tempo': 60, 'linhas': '20 a 30 linhas', 'mascote': '🚀'},
]
TIPOS = {
  'narrativo': {'nome': 'Narrativo', 'emoji': '📖', 'desc': {'67': 'Contar uma história: personagens, conflito, clímax e desfecho.', '89': 'Conto ou crônica, com narrador, conflito e desfecho.',
                'ejaf': 'Relato ou história da vida, com começo, meio e fim.', 'ejam': 'Crônica, conto ou relato, com linguagem expressiva.'}},
  'argumentativo': {'nome': 'Argumentativo', 'emoji': '💬', 'desc': {'67': 'Texto de opinião: dizer o que pensa e explicar dois motivos.', '89': 'Artigo de opinião: título, opinião clara, argumentos e solução.',
                'ejaf': 'Texto de opinião com exemplos da vida.', 'ejam': 'Artigo de opinião ou carta aberta, com repertório e contra-argumento.'}},
  'generos': {'nome': 'Outros gêneros', 'emoji': '📰', 'desc': {'67': 'Notícia, reportagem, resenha, carta, e-mail, poema, tirinha, anúncio e entrevista.', '89': 'Notícia, reportagem, resenha, carta, e-mail formal, poema, tirinha, anúncio e entrevista.',
                 'ejaf': 'Carta, e-mail formal, notícia, anúncio, entrevista e poema.', 'ejam': 'Reportagem, resenha, e-mail formal, carta, notícia e poema.'}},
  'dissertativo': {'nome': 'Dissertativo', 'emoji': '📝', 'desc': {'67': 'Explicar um assunto: introdução, desenvolvimento e conclusão.', '89': 'Dissertativo-argumentativo: tese, dois argumentos e proposta.',
                'ejaf': 'Explicar um assunto do dia a dia, com introdução, desenvolvimento e conclusão.', 'ejam': 'Dissertativo-argumentativo do ENEM, com proposta de intervenção.'}},
}
dados = {'titulo': 'Roleta de temas de redação', 'anos': ANOS, 'tipos': TIPOS, 'niveis': NIVEIS, 'surpresas': maos.get('surpresas', []), 'temas': T}
json.dump(dados, open(os.path.join(RAIZ, 'dados', 'roleta-redacao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print('temas:', len(T), dict(sorted(Counter((t['nivel'], t['tipo']) for t in T).items())))
