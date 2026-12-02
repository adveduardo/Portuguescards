# Fonte das frases e livrinhos de dados/leitura-decodificavel.json (o conferidor acrescenta as sílabas).
import json

ETAPAS = [
 ("P", "Vogais + P", ["P"], [], [
  "A PIPA.", "O PÉ.", "É A PÁ.", "É O PÓ.", "OPA! A PIPA!", "UPA, UPA!", "A PÁ E A PIPA.", "É O PAPA.",
  "É PIPA? É, É PIPA!"]),
 ("B", "+ B", ["B"], [], [
  "O BEBÊ.", "O BEBÊ BEBE.", "O BEBÊ BABA.", "A BABÁ BEBE.", "A BABÁ E O BEBÊ.", "O BEBÊ PAPA.",
  "A PIPA É BOA.", "A BABÁ É BOA.", "O BEBÊ BABA E BEBE.", "OPA, BEBÊ!"]),
 ("T", "+ T", ["T"], [], [
  "O TATU BEBE.", "A TIA BEBE.", "A BOTA É BOA.", "O PATO E A PATA.", "A PATA É BOA.", "A BATATA É BOA.",
  "O BEBÊ BATE O PÉ.", "O TATU É PATETA.", "O TIO PAPA A BATATA.", "BIA BATE A BOTA.", "PATO, BOTA E BATATA."]),
 ("D", "+ D", ["D"], [], [
  "O DEDO DO BEBÊ.", "O DADO É DA TIA.", "A PIPA É DO DUDU.", "DUDU DÁ A BATATA.", "O BODE BEBE.",
  "TODO DIA DUDU BEBE.", "A BOTA DA TIA É BOA.", "O BEBÊ DÁ O DEDO.", "DUDU PEDE A BATATA.", "O TATU DÁ O PÉ."]),
 ("M", "+ M", ["M"], [], [
  "O BEBÊ MAMA.", "A TIA AMA O BEBÊ.", "A MOTO É DO TIO.", "O TOMATE É DA TIA.", "A MOEDA É DO DUDU.",
  "O PATO É DO MATO.", "A DAMA DÁ UMA BATATA.", "O BODE TEME O PUMA.", "O MAPA É DO TIME.", "AMO A BATATA."]),
 ("N", "+ N", ["N"], [], [
  "A MENINA NADA.", "O MENINO NANA.", "NANA, NENÊ!", "O BONÉ É DO MENINO.", "A BANANA É BOA.",
  "O NOME DA MENINA É NINA.", "A NETA DA DONA ANA NADA.", "A NOTA É BOA.", "O PATO NADA NA TINA.",
  "O MENINO PEDE UMA BANANA."]),
 ("L", "+ L", ["L"], [], [
  "A LUA É BELA.", "ELE PULA.", "ELA PULA NA LAMA.", "A BOLA É DELA.", "O BOLO É DE BANANA.",
  "A MALA É DO LÉO.", "A BALA É DO MENINO.", "LÉO PULA E LILI NADA.", "O BULE É DE LATA.", "A LUPA É DO TIO."]),
 ("F", "+ F", ["F"], [], [
  "A FADA É FOFA.", "O BEBÊ É FOFO.", "O TELEFONE É DO TIO.", "A FITA É DA FADA.", "A FOTO DO BEBÊ.",
  "O BIFE É DO TIO.", "A TIA FALA NO TELEFONE.", "AMO BOLO DE FUBÁ.", "NA FILA, A MENINA FALA.", "O FIO É FINO."]),
 ("V", "+ V", ["V"], [], [
  "A VOVÓ VIVE NA VILA.", "O VOVÔ LEVA A VOVÓ.", "A AVE VOA.", "A UVA É BOA.", "O OVO É NOVO.",
  "A VELA É DA VOVÓ.", "VIVA A VIDA!", "ELA LAVA A LUVA.", "A NAVE É NOVA.", "O VOTO É DO POVO."]),
 ("C", "+ C", ["C"], [], [
  "O MACACO COME BANANA.", "A CAMA É DO BEBÊ.", "O CAFÉ É DO VOVÔ.", "A COMIDA É BOA.", "A CEBOLA E O TOMATE.",
  "A CABEÇA DO BONECO É DE PANO.", "O COPO DE CAFÉ.", "CADÊ A CANECA?", "O CINEMA É NOVO.", "O PACOTE É DA VOVÓ."]),
 ("G", "+ G", ["G"], [], [
  "O GATO DA VOVÓ É FOFO.", "O AMIGO DO DUDU TOCA VIOLA.", "O GELO É GELADO.", "A MENINA LÊ O GIBI.",
  "O BIGODE DO VOVÔ.", "NO LAGO, O PATO NADA.", "O GADO BEBE NO LAGO.", "A PÁGINA DO GIBI.",
  "A TAPIOCA É DE GOMA."]),
 ("R", "+ R", ["R"], [], [
  "O RATO MORA NO BURACO.", "A ARARA É AMARELA.", "A RUA É NOVA.", "A GIRAFA É DA MATA.", "MARIA PEGA A REDE.",
  "O PIRULITO É DO NENÊ.", "A BANANA É MADURA.", "O MURO É DURO.", "O PERU É CARO.", "O RIO É BONITO."]),
 ("S", "+ S", ["S"], [], [
  "O SAPO PULA.", "A SOPA DA VOVÓ É BOA.", "A CASA É AMARELA.", "O SUCO É DE UVA.", "O SOFÁ É NOVO.",
  "A SALADA É DE TOMATE.", "SÁBADO É DIA DE BOLO.", "O SAPATO DELE É PESADO.", "O SINO TOCA.",
  "A SACOLA DA TIA É PESADA."]),
 ("J", "+ J", ["J"], [], [
  "O JACARÉ NADA NO RIO.", "A JANELA DA SALA.", "JÁ É DIA!", "AMO SUCO DE CAJU.", "O JOGO É SÁBADO.",
  "A LOJA DE SAPATO É NOVA.", "O JABUTI COME JACA.", "O TIJOLO É PESADO.", "JUJU VIAJA DE JIPE."]),
 ("Z", "+ Z", ["Z"], [], [
  "A LIMA É AZEDA.", "O POTE VAZIO É DO ZÉ.", "A REZA DA VOVÓ.", "O ZÉ TOCA A BUZINA.", "É UMA BELEZA!",
  "ZERO A ZERO NO JOGO.", "A GAZELA PULA.", "O JACARÉ É DO ZOOLÓGICO.", "AMO O COZIDO DA VOVÓ."]),
 ("X", "+ X", ["X"], [], [
  "A XÍCARA É DA VOVÓ.", "NADA DE LIXO NA RUA!", "O ABACAXI É DOCE.", "A VOVÓ TOMA XAROPE.", "A BEXIGA É ROXA.",
  "O TÁXI PARA NA RUA.", "O BEBÊ É O XODÓ DA CASA.", "SÁBADO É DIA DE FAXINA.", "A MEXERICA É AZEDA.",
  "PUXA VIDA!"]),
 ("H", "+ H", ["H"], [], [
  "HOJE É SÁBADO.", "HOJE É DIA DE JOGO.", "JÁ É HORA!", "O HINO DO TIME.", "O HIPOPÓTAMO É PESADO.",
  "A HIENA DÁ RISADA.", "HÁ SOPA NA PANELA.", "A HÉLICE GIRA.", "HOJE DUDU FICA NA CASA DA VOVÓ.",
  "HÁ COMIDA NA MESA."]),
 ("ditongo", "Ditongos (PAI, BOI, CÉU)", [], ["ditongo"], [
  "EU AMO O MEU PAI.", "O BOI BEBE ÁGUA.", "O PAI VAI À FEIRA.", "A NOITE É BONITA.", "O PEIXE VIVE NA ÁGUA.",
  "EU VOU À AULA.", "EU LAVO A LOUÇA.", "O PAI DEU BEIJO NO BEBÊ.", "A CADEIRA É DE MADEIRA.",
  "A LUA BOIA NO CÉU.", "MEU GATO BEBE LEITE."]),
 ("nasal", "Sílabas nasais (MÃE, CAN-TO, UM)", [], ["nasal"], [
  "A MÃE DÁ PÃO À MENINA.", "O CÃO TEM FOME.", "NÃO TEM PÃO HOJE.", "O MUNDO É LINDO.", "EU CANTO UMA CANÇÃO.",
  "O VENTO BATE NA JANELA.", "O DENTE DO MENINO CAIU.", "A GENTE ANDA JUNTO.", "O LIMÃO É AZEDO.",
  "O TEMPO VOA.", "A CONTA DA ÁGUA VEM HOJE."]),
 ("final", "R, L, S e Z no fim da sílaba (MAR, SOL, LÁPIS)", [], ["final"], [
  "O SOL ESTÁ FORTE.", "EU GOSTO DO MAR AZUL.", "A FESTA É NA ESCOLA.", "O LÁPIS É DO MEU IRMÃO.",
  "A LUZ DA SALA ESTÁ ACESA.", "VAMOS COMER FEIJÃO.", "O MEL É DOCE E GOSTOSO.", "PAZ E AMOR PARA TODOS.",
  "A PORTA ESTÁ ABERTA.", "O CARTEIRO DEIXOU A CARTA.", "SEXTA TEM FUTEBOL."]),
 ("encontro", "Encontros: BR, CR, PL… (PRA-TO, FLOR)", [], ["encontro"], [
  "O PRATO TEM FEIJÃO E SALADA.", "A FLOR DO JARDIM É AMARELA.", "O LIVRO DA BIBLIOTECA É GRANDE.",
  "A PRAIA ESTÁ LIMPA.", "O TREM APITA NA ESTAÇÃO.", "A FRUTA É BOA PARA A SAÚDE.", "OBRIGADO PELA AJUDA!",
  "MEU PRIMO TEM TRÊS ANOS.", "A BLUSA BRANCA ESTÁ NO VARAL.", "A PLANTA PRECISA DE ÁGUA E SOL.",
  "O CÉU ESTÁ CLARO."]),
 ("rrss", "RR e SS (CAR-RO, PÁS-SA-RO)", [], ["rrss"], [
  "O CARRO DO MEU PAI É AZUL.", "O PÁSSARO CANTA NA ÁRVORE.", "ARROZ E FEIJÃO TODO DIA.",
  "O CÃO ESCONDEU O OSSO.", "NOSSA TERRA É BONITA.", "A MASSA DO BOLO ESTÁ PRONTA.", "EU CORRO NA PRAÇA.",
  "O BURRO PUXA A CARROÇA.", "A PESSOA ESPERA O ÔNIBUS.", "A VOVÓ TEM TOSSE."]),
 ("qugu", "QU e GU (QUEI-JO, FO-GUE-TE)", ["QU", "GU"], ["qugu"], [
  "EU QUERO PÃO COM QUEIJO.", "O FOGUETE SOBE ATÉ A LUA.", "QUEM QUER BRINCAR?", "O CAFÉ ESTÁ QUENTE.",
  "O MENINO TOCA GUITARRA.", "A ÁGUIA VOA ALTO.", "A ESCOLA FICA NA ESQUINA.", "A PREGUIÇA DORME NA ÁRVORE.",
  "AQUI TEM QUATRO PESSOAS.", "O PEQUENO SAGUI COME FRUTA."]),
 ("chlhnh", "CH, LH e NH (CHU-VA, FI-LHO, NI-NHO)", ["CH", "LH", "NH"], ["chlhnh"], [
  "A CHUVA MOLHA O CHÃO.", "O CACHORRO DORME NA CASINHA.", "A GALINHA FEZ O NINHO.",
  "MINHA FILHA TOMA BANHO DE MANHÃ.", "O VIZINHO PERDEU A CHAVE.", "O PALHAÇO FAZ A CRIANÇA RIR.",
  "EU TRABALHO PARA GANHAR MEU DINHEIRO.", "TOMO CHÁ COM MEL NA COZINHA.", "A MULHER ESCOLHE O MILHO NA FEIRA.",
  "EU SONHO COM UMA CASA MINHA."]),
]

LIVRINHOS = [
 ("O BEBÊ", "B", "criancas", "👶", [
  ("O BEBÊ.", "👶"), ("O BEBÊ BABA.", "😛"), ("O BEBÊ BEBE.", "🍼"), ("A BABÁ E O BEBÊ.", "👩"), ("OPA, BEBÊ! UPA, UPA!", "🙌")]),
 ("A BATATA", "T", "criancas", "🍠", [
  ("A BATATA.", "🍠"), ("O TATU PAPA A BATATA.", "🐾"), ("O PATO PAPA A BATATA.", "🐤"), ("A PATA PAPA A BATATA.", "🐥"),
  ("A BATATA É BOA!", "😋")]),
 ("A MENINA E O PATO", "N", "criancas", "🐤", [
  ("A MENINA NADA.", "👧"), ("O PATO NADA.", "🐤"), ("O PATO PEDE BANANA. A MENINA DÁ.", "🍌"), ("O PATO NANA.", "💤"),
  ("NANA, PATO! NANA, MENINA!", "🌙")]),
 ("A VIDA DA VOVÓ", "V", "todos", "👵", [
  ("A VOVÓ VIVE NA VILA.", "🏡"), ("ELA AMA O NETO.", "👦"), ("O NETO PEDE BOLO À VOVÓ.", "🎂"),
  ("O VOTO DA VOVÓ VALE.", "✅"), ("A VIDA É BOA, VOVÓ!", "😊")]),
 ("O MACACO E A BANANA", "C", "criancas", "🐒", [
  ("O MACACO VIVE NA MATA.", "🌳"), ("O MACACO PULA.", "🐒"), ("CADÊ A BANANA?", "🍌"), ("A BANANA É DA VACA?", "🐄"),
  ("A BANANA É DO MACACO!", "🙈"), ("O MACACO COME A BANANA.", "😋")]),
 ("A CASA NOVA", "S", "eja", "🏠", [
  ("DONA ROSA MORA NA CASA NOVA.", "🏠"), ("A CASA É AMARELA.", "🏡"), ("NA SALA, O SOFÁ É NOVO.", "🛋️"),
  ("NA MESA, A SOPA É DE BATATA.", "🍲"), ("O NETO DE DONA ROSA AMA A SOPA.", "😋"), ("VIVA A CASA NOVA!", "🎉")]),
 ("O DIA DE JOSÉ", "H", "eja", "👷", [
  ("JOSÉ MORA NA VILA.", "🏘️"), ("JOSÉ LEVA A COMIDA NA SACOLA.", "🍱"), ("JOSÉ LÊ A GAZETA.", "📰"),
  ("NO SÁBADO, JOSÉ JOGA BOLA.", "⚽"), ("HOJE É DIA DE FAXINA NA CASA.", "🏠"), ("A VIDA É DURA. A VIDA É BOA.", "😊")]),
 ("SÁBADO NA FEIRA", "final", "eja", "🍉", [
  ("NO SÁBADO, MARIA VAI À FEIRA.", "🛍️"), ("ELA PEGA BANANA E TOMATE.", "🍅"), ("O LIMÃO ESTÁ BARATO.", "🍋"),
  ("A MELANCIA ESTÁ CARA.", "🍉"), ("MARIA PAGA COM DEZ REAIS.", "💵"), ("ELA VOLTA FELIZ PARA CASA.", "🏠")]),
 ("MARTA VAI À ESCOLA", "encontro", "eja", "✏️", [
  ("MARTA ESTUDA À NOITE.", "🌙"), ("DE DIA, ELA FAZ PÃO NA PADARIA.", "🍞"), ("À NOITE, ELA VAI PARA A ESCOLA.", "🏫"),
  ("A TURMA TODA APRENDE JUNTO.", "📚"), ("MARTA JÁ ESCREVE O PRÓPRIO NOME.", "✏️"), ("AGORA ELA MANDA CARTAS PARA A NETA.", "✉️")]),
 ("A CHUVA E O NINHO", "chlhnh", "criancas", "🐦", [
  ("O CÉU FICOU ESCURO.", "☁️"), ("COMEÇOU A CHUVA.", "☔"), ("O PASSARINHO VOLTOU PARA O NINHO.", "🐦"),
  ("OS FILHOTES ESTÃO MOLHADOS.", "🐣"), ("A MAMÃE COBRE OS FILHOTES COM AS ASAS.", "🐤"), ("A CHUVA PASSOU. QUE ALÍVIO!", "🌈")]),
]

NOMES = ["BIA", "DUDU", "NINA", "ANA", "LÉO", "LILI", "MARIA", "JUJU", "ZÉ", "JOSÉ", "ROSA", "MARTA"]

d = {
 "titulo": "Primeiras leituras — frases e livrinhos decodificáveis",
 "explica": "Cada etapa usa só as famílias silábicas já ensinadas (na ordem de Silabas.FAMILIAS) e, nas etapas finais, os tipos de sílaba complexa indicados. O campo s traz a frase com as sílabas separadas por hífen (gerado pelo conferidor).",
 "nomes": NOMES,
 "etapas": [{"id": i, "nome": n, "familias": f, "tipos": t, "frases": [{"t": x} for x in fr]} for (i, n, f, t, fr) in ETAPAS],
 "livrinhos": [{"titulo": ti, "etapa": e, "publico": pu, "capa": c, "paginas": [{"t": x, "emoji": em} for (x, em) in pg]} for (ti, e, pu, c, pg) in LIVRINHOS],
}
import os
json.dump(d, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'dados', 'leitura-decodificavel.json'), 'w'), ensure_ascii=False, indent=1)
print('ok')
