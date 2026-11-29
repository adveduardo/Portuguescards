# Confere um arquivo de temas novos da roleta. Uso: python3 validar_roleta.py roleta_xxx.json
# Tipos: narrativo, argumentativo, dissertativo (arquivos antigos: narrativa, opiniao, artigo, enem).
import json, os, sys
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
EMOJIS = set('📖 📚 🏫 🎒 📱 💻 🎮 🌳 🌎 ♻️ 💧 🔥 🌊 🐶 🐱 🐾 🍎 🍔 ⚽ 🏀 🏆 🎭 🎨 🎵 🎬 📰 💬 🗳️ ⚖️ 🏥 💊 🚌 🚲 🚗 ✈️ 🏠 👪 👴 👵 👦 👧 👫 💼 💰 🌱 🌻 🐝 ☀️ 🌙 ⭐ 🚀 🤖 🔒 📷 🎤 🎧 🎁 🏙️ 🍽️ 💙 ❤️ ✊ ♿ 🌧️ 🗺️ 🔬 🏛️ 🎓 📝 ✉️ 🕹️ 🏡 🌾 🐟 🦁 🐢 🐘 ⚡ 🔋 🚦 🧀 🤔 😴 💤 🙂 👀 🛡️ 🔑 📦 🎉 🎪'.split())
NOVOS = {'narrativo', 'argumentativo', 'dissertativo', 'generos'}
ANTIGOS = {'67': {'narrativa', 'opiniao'}, '89': {'artigo'}, 'ejaf': {'opiniao', 'narrativa'}, 'ejam': {'enem'}}
NARR = {'narrativo', 'narrativa'}
erros = []
existentes = json.load(open(os.path.join(RAIZ, 'dados', 'roleta-redacao.json'), encoding='utf-8'))['temas']
outros = {}
for nome in sys.argv[1:]: outros[nome] = None
for arq in sys.argv[1:]:
    temas = json.load(open(arq, encoding='utf-8'))
    assert isinstance(temas, list), 'o arquivo deve ser uma lista de temas'
    vistos = set()
    for i, t in enumerate(temas):
        q = f'{os.path.basename(arq)} #{i + 1} ({t.get("tema", "?")[:40]})'
        n, tipo = t.get('nivel'), t.get('tipo')
        if n not in ANTIGOS or (tipo not in NOVOS and tipo not in ANTIGOS[n]): erros.append(f'{q}: nivel/tipo inválido ({n}, {tipo})'); continue
        for c in ('tema', 'curto', 'emoji', 'proposta'):
            if not str(t.get(c, '')).strip(): erros.append(f'{q}: falta "{c}"')
        if len(t.get('curto', '')) > 22: erros.append(f'{q}: "curto" com mais de 22 caracteres')
        if len(t.get('tema', '')) > 120: erros.append(f'{q}: "tema" longo demais')
        if t.get('emoji') not in EMOJIS: erros.append(f'{q}: emoji fora da lista permitida: {t.get("emoji")}')
        chave = t.get('tema', '').strip().lower()
        if chave in vistos: erros.append(f'{q}: tema repetido no arquivo')
        vistos.add(chave)
        if any(e['nivel'] == n and e['tema'].strip().lower() == chave for e in existentes): erros.append(f'{q}: tema já existe na roleta')
        if tipo == 'generos':
            if not t.get('genero') or not isinstance(t.get('ideias'), list) or len(t['ideias']) < 2 or not t.get('exemplo'): erros.append(f'{q}: gênero sem "genero", "ideias" ou "exemplo"')
            continue
        if tipo in NARR:
            for c in ('inicio', 'personagens', 'lugar'):
                if not str(t.get(c, '')).strip(): erros.append(f'{q}: narrativo sem "{c}"')
        else:
            for c, mn in (('motivadores', 2), ('argumentos', 2), ('agentes', 2)):
                if not isinstance(t.get(c), list) or len(t[c]) < mn: erros.append(f'{q}: "{c}" precisa de pelo menos {mn} itens')
            minimo = {'89': 2, 'ejam': 3}.get(n, 0)
            if minimo and (not isinstance(t.get('repertorio'), list) or len(t['repertorio']) < minimo): erros.append(f'{q}: "repertorio" precisa de pelo menos {minimo} itens')
            if tipo == 'enem' or (tipo == 'dissertativo' and n == 'ejam'):
                m = t.get('modelo') or []
                if len(m) != 5 or not all(m[k].startswith(p) for k, p in enumerate(['Agente:', 'Ação:', 'Meio/modo:', 'Finalidade:', 'Detalhamento:'])):
                    erros.append(f'{q}: "modelo" deve ter 5 linhas: Agente:, Ação:, Meio/modo:, Finalidade:, Detalhamento:')
    from collections import Counter
    print(os.path.basename(arq), len(temas), 'temas', dict(Counter((t.get('nivel'), t.get('tipo')) for t in temas)))
print('\n'.join(erros) if erros else 'OK: tudo certo')
sys.exit(1 if erros else 0)
