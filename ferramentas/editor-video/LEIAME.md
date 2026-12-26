# Editor de vídeo (cabeça falante + cartões)

Replica o estilo do vídeo de referência: cortes nas pausas, enquadramento que alterna
(aberto / zoom no rosto) a cada corte, cor levemente quente, áudio a -14 LUFS e
cartões de tela cheia em azul-petróleo com grade, prints flutuando e tarja inferior.

```bash
python3 ferramentas/editor-video/editar.py gravacao.mp4 --plano plano.json -o editado.mp4
```

Para montar o plano, primeiro transcreva (tempos da gravação original):

```bash
pip install faster-whisper
python3 ferramentas/editor-video/transcrever.py gravacao.mp4
```

Os tempos do plano são os da **gravação original** (o script converte para o vídeo já cortado).

```json
{"elementos": [
  {"tipo": "tela",   "inicio": 4,  "fim": 10, "imagem": "print.png", "titulo": "O anúncio"},
  {"tipo": "cartao", "inicio": 16, "fim": 24, "rotulo": "Teste 1", "titulo": "O que muda é o consumo",
   "barras": [{"rotulo": "A", "valor": 50000}, {"rotulo": "B", "valor": 120000}], "nota": "Mesmo prompt."},
  {"tipo": "cartao", "inicio": 30, "fim": 37, "titulo": "O placar",
   "numeros": [{"rotulo": "Antes", "valor": "24,6"}, {"rotulo": "Depois", "valor": "28,3"}]},
  {"tipo": "cartao", "inicio": 52, "fim": 58, "titulo": "Resumo", "itens": ["Um", "Dois", "Três"]},
  {"tipo": "tarja",  "inicio": 42, "fim": 49, "sigla": "P", "texto": "Painel do Professor", "subtexto": "Link na descrição"}
]}
```

Ajustes: `--limiar -35` (dB do silêncio), `--pausa 0.45` (pausa mínima cortada), `--folga 0.12`,
`--zoom 1.15`, `--foco-y 0.38` (altura do rosto), `--sem-cor`, `--so-cortes` (só lista os cortes).

## Vídeo em pé (celular) com painel explicativo

`painel.py` coloca o vídeo vertical sobre o fundo 16:9 e, ao lado, mostra uma ilustração por etapa
e um checklist que vai sendo marcado. Também limpa o vento e o chiado do áudio.

```bash
python3 ferramentas/editor-video/painel.py gravacao.mp4 plano.json -o editado.mp4
python3 ferramentas/editor-video/painel.py gravacao.mp4 plano.json --formato 9x16 -o celular.mp4
```

O formato do plano (etapas com `inicio`, `titulo`, `texto`, `icone`, `destaque` e o `resumo` final) está
no topo do arquivo. Ícones disponíveis: gerador, motor, correia, tanque, painel.

### Celular com legendas (recomendado)

```bash
python3 ferramentas/editor-video/transcrever.py gravacao.mp4 --palavras palavras.json
python3 ferramentas/editor-video/painel.py gravacao.mp4 plano.json --formato 9x16 --palavras palavras.json -o celular.mp4
```

No 9:16 o vídeo ocupa quase a tela toda, o cartão da etapa fica sobre a parte de baixo do vídeo e o rodapé
fica livre para os botões do Reels/Stories/WhatsApp. As legendas tiram os "tá" e destacam as palavras de
`"realce"`; `"correcoes"` conserta palavras que a transcrição errou. `"video": {"zoom", "foco_y"}` centraliza o rosto.

## Modo retrato (celular, visual moderno)

`retrato.py` faz o vídeo em tela cheia: corrige a luz, mantém o fundo normal (padrão) ou, com
`--fundo desfocado`, recorta a pessoa com IA e desfoca/escurece o fundo,
título grande em cima, legenda com a palavra falada acesa e cartão de vidro com ilustração e progresso.

```bash
pip install "rembg[cpu]"   # só para --fundo desfocado
python3 ferramentas/editor-video/transcrever.py gravacao.mp4 --palavras palavras.json
python3 ferramentas/editor-video/retrato.py gravacao.mp4 plano.json palavras.json -o celular.mp4
```

Usa o mesmo plano do `painel.py`. Extras: `"titulo_linhas"`, `"rotulo_curto"` e `"sub"` (frase curta do
cartão) em cada etapa. Com fundo normal leva uns 5 min para 50 s de vídeo; com `--fundo desfocado`, uns 17 min.

## Música de fundo

`musica.py` gera uma trilha lo-fi calma (sem direitos autorais, feita por código) e mistura baixinha,
abaixando sozinha quando há voz.

```bash
python3 ferramentas/editor-video/musica.py celular.mp4 -o celular_musica.mp4 [--volume -16] [--semente 3]
```

`--volume` mais negativo deixa mais baixo; `--semente` troca a melodia; `--bpm` muda o andamento.

## Estilo preto + laranja (padrão atual para celular)

`laranja.py`: fundo da gravação mantido, luz corrigida, selo do capítulo no canto, legenda com a palavra
falada em laranja, frases de impacto (linha pequena + palavra GRANDE laranja), abertura de capítulo com
número grande em serifa fina (Bodoni Moda, em `fontes/`), tela explicativa com você no cantinho e lista que
vai se marcando. Cerca de 5 min para 50 s de vídeo.

```bash
python3 ferramentas/editor-video/transcrever.py gravacao.mp4 --palavras palavras.json
python3 ferramentas/editor-video/laranja.py gravacao.mp4 plano.json palavras.json -o celular.mp4
python3 ferramentas/editor-video/musica.py celular.mp4 -o final.mp4
```

Só imagens, sem vídeo (prévia em segundos): `laranja.py gravacao.mp4 plano.json palavras.json -o pasta --previas 1,2.2,7.5,20`.

Plano de exemplo completo: `exemplo-plano-laranja.json` (aula de substantivo). Em textos, `*palavra*` sai
em laranja. Etapas com `"abertura": true` ganham a tela do número; `"impacto"` são as frases de destaque;
`"telas"` aceitam `"comparar"` (cartões + você no cantinho), `"lista"` (marca um item a cada `passo` s) e `"credenciais"` (nome e títulos de quem fala). Os cartões ficam colados embaixo, longe do rosto; a legenda fica na altura do peito.
