#!/usr/bin/env python3
"""Editor de vídeo no estilo "cabeça falante + cartões".

Recebe a gravação bruta e devolve o vídeo editado:
  1. corta as pausas e os silêncios (jump cuts);
  2. alterna o enquadramento a cada corte (plano aberto / zoom no rosto);
  3. aplica correção de cor leve (contraste, saturação, vinheta);
  4. trata o áudio (corta graves, compressor, volume padrão do YouTube: -14 LUFS);
  5. coloca por cima os cartões de tela cheia, as telas (prints) e a tarja
     inferior descritos no plano (JSON), nos tempos da gravação ORIGINAL.

Uso:
  python3 editar.py gravacao.mp4 -o editado.mp4 [--plano plano.json]
  python3 editar.py gravacao.mp4 --so-cortes     # mostra os cortes e sai
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

L, A = 1920, 1080
FPS = 30

# Paleta dos cartões (fundo azul-petróleo escuro, como na referência)
FUNDO = (14, 27, 36)
GRADE = (24, 42, 54)
BRANCO = (236, 240, 242)
CINZA = (120, 142, 155)
VERDE = (79, 179, 169)
ROXO = (123, 108, 240)
AMARELO = (232, 190, 80)

FONTES = {
    "titulo": ["/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", "DejaVuSans-Bold.ttf"],
    "negrito": ["/usr/share/fonts/opentype/inter/Inter-Bold.otf", "DejaVuSans-Bold.ttf"],
    "texto": ["/usr/share/fonts/opentype/inter/Inter-Regular.otf", "DejaVuSans.ttf"],
    "mono": ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", "DejaVuSansMono.ttf"],
}


def fonte(tipo, tam):
    for caminho in FONTES[tipo]:
        try:
            return ImageFont.truetype(caminho, tam)
        except OSError:
            continue
    return ImageFont.load_default()


def rodar(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        sys.exit(f"Falhou: {' '.join(cmd[:6])}...\n{r.stderr[-2000:]}")
    return r


def duracao(arq):
    r = rodar(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq])
    return float(r.stdout.strip())


# ---------------------------------------------------------------- cortes
def trechos_de_fala(arq, limiar_db, pausa_min, folga, trecho_min):
    """Devolve [(inicio, fim)] dos trechos com voz, já com folga nas bordas."""
    r = subprocess.run(
        ["ffmpeg", "-nostats", "-i", arq, "-vn", "-af",
         f"highpass=f=100,silencedetect=n={limiar_db}dB:d={pausa_min}", "-f", "null", "-"],
        capture_output=True, text=True)
    total = duracao(arq)
    silencios, ini = [], None
    for linha in r.stderr.splitlines():
        m = re.search(r"silence_start: (-?[\d.]+)", linha)
        if m:
            ini = max(0.0, float(m.group(1)))
        m = re.search(r"silence_end: ([\d.]+)", linha)
        if m and ini is not None:
            silencios.append((ini, float(m.group(1))))
            ini = None
    if ini is not None:
        silencios.append((ini, total))

    falas, cursor = [], 0.0
    for s, e in silencios:
        if s > cursor:
            falas.append((cursor, s))
        cursor = e
    if cursor < total:
        falas.append((cursor, total))

    # folga nas bordas para não comer o começo/fim das palavras
    falas = [(max(0.0, s - folga), min(total, e + folga)) for s, e in falas]
    # junta trechos que se encostaram por causa da folga
    unidos = []
    for s, e in falas:
        if unidos and s <= unidos[-1][1] + 0.05:
            unidos[-1] = (unidos[-1][0], e)
        else:
            unidos.append((s, e))
    return [(s, e) for s, e in unidos if e - s >= trecho_min]


def mapear(t, trechos):
    """Tempo da gravação original -> tempo no vídeo editado."""
    acum = 0.0
    for s, e in trechos:
        if t < s:
            return acum
        if t <= e:
            return acum + (t - s)
        acum += e - s
    return acum


# ---------------------------------------------------------------- vídeo base
def filtro_enquadramento(zoom, foco_y):
    """Escala para 1080p e, se zoom>1, corta em volta do rosto."""
    base = f"scale={L}:{A}:force_original_aspect_ratio=increase,crop={L}:{A}"
    if zoom <= 1.001:
        return base
    w, h = int(L / zoom) // 2 * 2, int(A / zoom) // 2 * 2
    x = (L - w) // 2
    y = int(min(max(A * foco_y - h / 2, 0), A - h))
    return f"{base},crop={w}:{h}:{x}:{y},scale={L}:{A}:flags=lanczos"


COR = ("eq=contrast=1.06:saturation=1.12:gamma=0.98,"
       "colorbalance=rs=0.02:bs=-0.02:rm=0.01:bm=-0.01,vignette=PI/5")


def montar_base(arq, trechos, zooms, foco_y, pasta, cor=True):
    partes = []
    for i, (s, e) in enumerate(trechos):
        z = zooms[i % len(zooms)]
        vf = filtro_enquadramento(z, foco_y) + (("," + COR) if cor else "") + f",fps={FPS},format=yuv420p"
        dur = e - s
        fade = min(0.012, dur / 4)
        af = (f"aresample=48000,afade=t=in:d={fade},afade=t=out:st={max(0, dur - fade)}:d={fade}")
        saida = os.path.join(pasta, f"p{i:04d}.mp4")
        rodar(["ffmpeg", "-y", "-v", "error", "-ss", f"{s:.3f}", "-i", arq, "-t", f"{dur:.3f}",
               "-vf", vf, "-af", af, "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
               "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", saida.replace(".mp4", ".mov")])
        partes.append(saida.replace(".mp4", ".mov"))
        print(f"\r  trecho {i + 1}/{len(trechos)}", end="", flush=True)
    print()
    lista = os.path.join(pasta, "lista.txt")
    with open(lista, "w") as f:
        f.writelines(f"file '{p}'\n" for p in partes)
    base = os.path.join(pasta, "base.mov")
    rodar(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", base])
    return base


# ---------------------------------------------------------------- cartões
def fundo_com_grade():
    img = Image.new("RGB", (L, A), FUNDO)
    d = ImageDraw.Draw(img)
    for x in range(0, L, 80):
        d.line([(x, 0), (x, A)], fill=GRADE, width=1)
    for y in range(0, A, 80):
        d.line([(0, y), (L, y)], fill=GRADE, width=1)
    # escurece as bordas para a grade sumir nos cantos
    mascara = Image.new("L", (L, A), 0)
    ImageDraw.Draw(mascara).ellipse([-300, -300, L + 300, A + 300], fill=255)
    mascara = mascara.filter(ImageFilter.GaussianBlur(220))
    return Image.composite(img, Image.new("RGB", (L, A), FUNDO), mascara)


def texto_quebrado(d, texto, fnt, larg_max):
    palavras, linhas, atual = texto.split(), [], ""
    for p in palavras:
        teste = (atual + " " + p).strip()
        if d.textlength(teste, font=fnt) <= larg_max:
            atual = teste
        else:
            linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    return linhas


def desenhar_cartao(c):
    """Cartão de tela cheia: rótulo pequeno, título e um conteúdo."""
    img = fundo_com_grade()
    d = ImageDraw.Draw(img)
    m = 110
    y = 95
    if c.get("rotulo"):
        d.text((m, y), c["rotulo"].upper(), font=fonte("mono", 22), fill=CINZA)
        y += 45
    d.text((m, y), c.get("titulo", ""), font=fonte("titulo", 64), fill=BRANCO)
    y += 140

    if "barras" in c:  # comparação em barras verticais
        barras = c["barras"]
        maior = max(b["valor"] for b in barras) or 1
        alt_max, larg = 520, min(220, (L - 2 * m) // (len(barras) * 2))
        passo = (L - 2 * m) / len(barras)
        base_y = y + alt_max + 60
        d.line([(m, base_y), (L - m, base_y)], fill=CINZA, width=2)
        for i, b in enumerate(barras):
            cx = m + passo * (i + 0.5)
            h = alt_max * b["valor"] / maior
            cor = tuple(b.get("cor", VERDE if i % 2 == 0 else ROXO))
            d.rectangle([cx - larg / 2, base_y - h, cx + larg / 2, base_y], fill=cor)
            val = b.get("texto", f"{b['valor']:,}".replace(",", "."))
            fv = fonte("mono", 40)
            d.text((cx - d.textlength(val, font=fv) / 2, base_y - h - 60), val, font=fv, fill=BRANCO)
            fr = fonte("mono", 26)
            d.text((cx - d.textlength(b["rotulo"], font=fr) / 2, base_y + 20), b["rotulo"], font=fr, fill=CINZA)

    elif "numeros" in c:  # números grandes lado a lado, em caixas
        nums = c["numeros"]
        larg = (L - 2 * m - 40 * (len(nums) - 1)) / len(nums)
        for i, n in enumerate(nums):
            x = m + i * (larg + 40)
            d.rounded_rectangle([x, y, x + larg, y + 380], radius=14, outline=(52, 74, 88), width=2, fill=(18, 34, 45))
            d.text((x + 40, y + 40), n.get("rotulo", "").upper(), font=fonte("mono", 24), fill=CINZA)
            d.text((x + 40, y + 100), str(n["valor"]), font=fonte("negrito", 150), fill=tuple(n.get("cor", BRANCO)))
            if n.get("legenda"):
                d.text((x + 40, y + 300), n["legenda"], font=fonte("texto", 30), fill=CINZA)

    elif "itens" in c:  # lista
        for i, item in enumerate(c["itens"]):
            fy = y + i * 120
            d.text((m, fy), f"{i + 1:02d}", font=fonte("mono", 34), fill=VERDE)
            for j, linha in enumerate(texto_quebrado(d, item, fonte("texto", 46), L - 2 * m - 110)):
                d.text((m + 100, fy - 6 + j * 56), linha, font=fonte("texto", 46), fill=BRANCO)

    if c.get("nota"):
        fn = fonte("texto", 28)
        d.text((L - m - d.textlength(c["nota"], font=fn), A - 90), c["nota"], font=fn, fill=CINZA)
    return img


def desenhar_tela(c, pasta_plano):
    """Print/imagem flutuando sobre o fundo escuro, com sombra."""
    img = fundo_com_grade()
    foto = Image.open(os.path.join(pasta_plano, c["imagem"])).convert("RGB")
    esc = min(L * 0.72 / foto.width, A * 0.78 / foto.height)
    foto = foto.resize((int(foto.width * esc), int(foto.height * esc)), Image.LANCZOS)
    x, y = (L - foto.width) // 2, (A - foto.height) // 2 + (30 if c.get("titulo") else 0)
    sombra = Image.new("L", (L, A), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([x + 10, y + 24, x + foto.width + 10, y + foto.height + 24], 18, fill=170)
    img.paste((0, 0, 0), (0, 0), sombra.filter(ImageFilter.GaussianBlur(28)))
    mascara = Image.new("L", foto.size, 0)
    ImageDraw.Draw(mascara).rounded_rectangle([0, 0, foto.width, foto.height], 14, fill=255)
    img.paste(foto, (x, y), mascara)
    if c.get("titulo"):
        ImageDraw.Draw(img).text((110, 60), c["titulo"], font=fonte("titulo", 54), fill=BRANCO)
    return img


def desenhar_tarja(c):
    """Tarja inferior (chamada de patrocínio, link, nome...). PNG transparente."""
    img = Image.new("RGBA", (L, A), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    w, h = 880, 130
    x, y = (L - w) // 2, A - h - 70
    sombra = Image.new("L", (L, A), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([x, y + 10, x + w, y + h + 10], 16, fill=120)
    img.paste((0, 0, 0, 255), (0, 0), sombra.filter(ImageFilter.GaussianBlur(18)))
    d.rounded_rectangle([x, y, x + w, y + h], 16, fill=(250, 250, 250, 255))
    d.rounded_rectangle([x + 22, y + 22, x + 108, y + 108], 12, fill=(20, 20, 20, 255))
    sigla = c.get("sigla", c["texto"][:1]).upper()
    fs = fonte("negrito", 52)
    d.text((x + 65 - d.textlength(sigla, font=fs) / 2, y + 32), sigla, font=fs, fill=(255, 255, 255, 255))
    d.text((x + 140, y + 30), c["texto"], font=fonte("titulo", 38), fill=(25, 25, 25, 255))
    if c.get("subtexto"):
        d.text((x + 140, y + 80), c["subtexto"], font=fonte("texto", 24), fill=(110, 110, 110, 255))
    return img


# ---------------------------------------------------------------- composição
def compor(base, plano, trechos, pasta, pasta_plano, saida):
    entradas, filtros, rotulo = ["-i", base], [], "0:v"
    for k, c in enumerate(plano.get("elementos", [])):
        ini, fim = mapear(c["inicio"], trechos), mapear(c["fim"], trechos)
        if fim - ini < 0.3:
            print(f"  aviso: elemento {k} cai numa pausa cortada; ignorado")
            continue
        tipo = c.get("tipo", "cartao")
        img = desenhar_tarja(c) if tipo == "tarja" else desenhar_tela(c, pasta_plano) if tipo == "tela" else desenhar_cartao(c)
        png = os.path.join(pasta, f"el{k:03d}.png")
        img.save(png)
        entradas += ["-loop", "1", "-framerate", str(FPS), "-t", f"{fim + 0.5:.3f}", "-i", png]
        idx = entradas.count("-i") - 1
        f = 0.25
        if tipo == "tela":  # leve zoom lento nas telas
            efeito = (f"scale={int(L * 1.04)}:-2,zoompan=z='min(1+0.0004*on,1.04)':d=1:"
                      f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={L}x{A}:fps={FPS},")
        else:
            efeito = ""
        filtros.append(f"[{idx}:v]{efeito}format=rgba,fade=t=in:st={ini:.3f}:d={f}:alpha=1,"
                       f"fade=t=out:st={fim - f:.3f}:d={f}:alpha=1[e{k}]")
        filtros.append(f"[{rotulo}][e{k}]overlay=enable='between(t,{ini:.3f},{fim:.3f})'[v{k}]")
        rotulo = f"v{k}"
    audio = "[0:a]highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-14:TP=-1.5:LRA=11[a]"
    filtros.append(audio)
    mapa_v = f"[{rotulo}]" if rotulo != "0:v" else "0:v"
    rodar(["ffmpeg", "-y", "-v", "error", *entradas, "-filter_complex", ";".join(filtros),
           "-map", mapa_v, "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
           "-shortest", saida])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada")
    ap.add_argument("-o", "--saida", default=None)
    ap.add_argument("--plano", help="JSON com cartões, telas e tarjas")
    ap.add_argument("--limiar", type=float, default=-35, help="volume (dB) abaixo do qual é silêncio")
    ap.add_argument("--pausa", type=float, default=0.45, help="pausa mínima (s) para cortar")
    ap.add_argument("--folga", type=float, default=0.12, help="folga (s) mantida antes/depois da fala")
    ap.add_argument("--zoom", type=float, default=1.15, help="zoom dos planos fechados")
    ap.add_argument("--foco-y", type=float, default=0.38, help="altura do rosto (0=topo, 1=base)")
    ap.add_argument("--sem-cor", action="store_true")
    ap.add_argument("--so-cortes", action="store_true")
    a = ap.parse_args()

    trechos = trechos_de_fala(a.entrada, a.limiar, a.pausa, a.folga, 0.25)
    total, fica = duracao(a.entrada), sum(e - s for s, e in trechos)
    print(f"Original {total:.1f}s -> editado {fica:.1f}s ({len(trechos)} trechos, "
          f"{total - fica:.1f}s de pausas cortadas)")
    if a.so_cortes:
        for s, e in trechos:
            print(f"  {s:8.2f} -> {e:8.2f}")
        return

    plano, pasta_plano = {}, "."
    if a.plano:
        with open(a.plano, encoding="utf-8") as f:
            plano = json.load(f)
        pasta_plano = os.path.dirname(os.path.abspath(a.plano))
    saida = a.saida or os.path.splitext(a.entrada)[0] + "_editado.mp4"
    pasta = tempfile.mkdtemp(prefix="editor_")
    try:
        print("1/2 cortando e enquadrando")
        base = montar_base(a.entrada, trechos, [1.0, a.zoom], a.foco_y, pasta, cor=not a.sem_cor)
        print("2/2 cartões, tarjas e áudio")
        compor(base, plano, trechos, pasta, pasta_plano, saida)
    finally:
        shutil.rmtree(pasta, ignore_errors=True)
    print(f"Pronto: {saida}")


if __name__ == "__main__":
    main()
