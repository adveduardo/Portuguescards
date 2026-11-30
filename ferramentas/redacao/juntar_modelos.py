# Junta as redações-modelo (ferramentas/redacao/modelos/saida*.json) em dados/redacoes-modelo.json,
# só para os temas que existem na roleta. Uso: python3 ferramentas/redacao/juntar_modelos.py
import json, os, glob
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ids = {t['id'] for t in json.load(open(os.path.join(RAIZ, 'dados', 'roleta-redacao.json'), encoding='utf-8'))['temas']}
M = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modelos', 'saida*.json'))):
    for k, v in json.load(open(f, encoding='utf-8')).items():
        if k in ids: M[k] = {'titulo': v.get('titulo', ''), 'paragrafos': v['paragrafos']}
json.dump(M, open(os.path.join(RAIZ, 'dados', 'redacoes-modelo.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('redações-modelo:', len(M), 'de', len(ids), 'temas')
