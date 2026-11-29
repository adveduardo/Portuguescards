# Confere um arquivo de temas novos da roleta. Uso: python3 validar_roleta.py roleta_67.json
import json, os, sys
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
EMOJIS = set('📖 📚 🏫 🎒 📱 💻 🎮 🌳 🌎 ♻️ 💧 🔥 🌊 🐶 🐱 🐾 🍎 🍔 ⚽ 🏀 🏆 🎭 🎨 🎵 🎬 📰 💬 🗳️ ⚖️ 🏥 💊 🚌 🚲 🚗 ✈️ 🏠 👪 👴 👵 👦 👧 👫 💼 💰 🌱 🌻 🐝 ☀️ 🌙 ⭐ 🚀 🤖 🔒 📷 🎤 🎧 🎁 🏙️ 🍽️ 💙 ❤️ ✊ ♿ 🌧️ 🗺️ 🔬 🏛️ 🎓 📝 ✉️ 🕹️ 🏡 🌾 🐟 🦁 🐢 🐘 ⚡ 🔋 🚦 🧀 🤔 😴 💤 🙂 👀 🛡️ 🔑 📦 🎉 🎪 🧸'.split())
EMOJIS.discard('🧸')   # Unicode 11: não aparece nos iPads antigos
TIPOS = {'67': {'narrativa', 'opiniao'}, '89': {'artigo'}, 'ejaf': {'opiniao', 'narrativa'}, 'ejam': {'enem'}}
erros = []
existentes = json.load(open(os.path.join(RAIZ, 'dados', 'roleta-redacao.json'), encoding='utf-8'))['temas']
for arq in sys.argv[1:]:
    temas = json.load(open(arq, encoding='utf-8'))
    assert isinstance(temas, list), 'o arquivo deve ser uma lista de temas'
    vistos = set()
    for i, t in enumerate(temas):
        q = f'{os.path.basename(arq)} #{i + 1} ({t.get("tema", "?")[:40]})'
        n, tipo = t.get('nivel'), t.get('tipo')
        if n not in TIPOS or tipo not in TIPOS[n]: erros.append(f'{q}: nivel/tipo inválido ({n}, {tipo})'); continue
        for c in ('tema', 'curto', 'emoji'):
            if not str(t.get(c, '')).strip(): erros.append(f'{q}: falta "{c}"')
        if len(t.get('curto', '')) > 22: erros.append(f'{q}: "curto" com mais de 22 caracteres')
        if len(t.get('tema', '')) > 120: erros.append(f'{q}: "tema" longo demais')
        if t.get('emoji') not in EMOJIS: erros.append(f'{q}: emoji fora da lista permitida: {t.get("emoji")}')
        chave = t.get('tema', '').strip().lower()
        if chave in vistos: erros.append(f'{q}: tema repetido no arquivo')
        vistos.add(chave)
        if any(e['nivel'] == n and e['tema'].strip().lower() == chave for e in existentes): erros.append(f'{q}: tema já existe na roleta')
        if tipo == 'narrativa':
            for c in ('inicio', 'personagens', 'lugar'):
                if not str(t.get(c, '')).strip(): erros.append(f'{q}: narrativa sem "{c}"')
        else:
            if not str(t.get('proposta', '')).strip(): erros.append(f'{q}: falta "proposta"')
            for c, mn in (('motivadores', 2), ('argumentos', 2), ('agentes', 2)):
                if not isinstance(t.get(c), list) or len(t[c]) < mn: erros.append(f'{q}: "{c}" precisa de pelo menos {mn} itens')
            if tipo in ('artigo', 'enem') and (not isinstance(t.get('repertorio'), list) or len(t['repertorio']) < (3 if tipo == 'enem' else 2)):
                erros.append(f'{q}: "repertorio" curto demais')
            if tipo == 'enem':
                m = t.get('modelo') or []
                if len(m) != 5 or not all(m[k].startswith(p) for k, p in enumerate(['Agente:', 'Ação:', 'Meio/modo:', 'Finalidade:', 'Detalhamento:'])):
                    erros.append(f'{q}: "modelo" deve ter 5 linhas: Agente:, Ação:, Meio/modo:, Finalidade:, Detalhamento:')
                if not isinstance(t.get('atencao'), list) or not t['atencao']: erros.append(f'{q}: falta "atencao" (o que seria tangenciar o tema)')
    from collections import Counter
    print(os.path.basename(arq), len(temas), 'temas', dict(Counter(t.get('tipo') for t in temas)))
print('\n'.join(erros) if erros else 'OK: tudo certo')
sys.exit(1 if erros else 0)
