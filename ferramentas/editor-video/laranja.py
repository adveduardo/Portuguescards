#!/usr/bin/env python3
"""Estilo "preto + laranja" para celular (9:16), com o fundo da gravação mantido.

Elementos (todos com tempos da gravação original):
  - selo do capítulo no canto de cima (número no quadradinho laranja + nome);
  - legenda com a palavra falada em laranja;
  - frase de impacto: linha pequena branca + palavra GRANDE laranja ("impacto");
  - abertura de capítulo: tela preta com número grande em serifa fina ("abertura": true na etapa);
  - tela explicativa com você no cantinho ("telas", tipo "comparar");
  - lista que vai se marcando sobre o vídeo ("telas", tipo "lista");
  - cartão "quem está falando" com nome e títulos ("telas", tipo "credenciais").

Uso:
  python3 transcrever.py gravacao.mp4 --palavras palavras.json
  python3 laranja.py gravacao.mp4 plano.json palavras.json -o celular.mp4
  python3 musica.py celular.mp4 -o final.mp4

Plano (exemplo em LEIAME.md). Em textos, *palavra* sai em laranja.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from editar import duracao, fonte  # noqa: E402
from painel import _limpa  # noqa: E402
from retrato import alpha, desfocar_fundo, luz, preparar_palavras  # noqa: E402

W, H, FPS = 1080, 1920, 30
PRETO = (14, 14, 16)
CARTAO = (24, 24, 27)
BORDA = (44, 44, 48)
LARANJA = (242, 107, 45)
BRANCO = (244, 244, 245)
CINZA = (150, 150, 158)
M = 60
IMP_Y = 1440                       # frase de impacto (abaixo do queixo)
LEG_Y = 1530                       # legenda na altura do peito (acima da faixa dos botões do app)
BODONI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fontes", "BodoniModa.ttf")
PIP = (W - M - 420, 1290, W - M, 1794)             # você no cantinho (x0, y0, x1, y1)
PIP_RECORTE = (170, 420, 910, 1308)                # área do quadro usada no cantinho


def bodoni(tam):
    try:
        f = ImageFont.truetype(BODONI, tam)
        f.set_variation_by_axes([400, 96])
        return f
    except OSError:
        return fonte("titulo", tam)


def partes(texto):
    """'Todo nome tem dois *tipos*' -> [('Todo nome tem dois ', False), ('tipos', True)]"""
    out = []
    for i, p in enumerate(texto.split("*")):
        if p:
            out.append((p, i % 2 == 1))
    return out


def texto_misto(d, xy, texto, fnt, centro=False):
    x, y = xy
    ps = partes(texto)
    if centro:
        x -= sum(d.textlength(p, font=fnt) for p, _ in ps) / 2
    for p, lar in ps:
        d.text((x, y), p, font=fnt, fill=LARANJA if lar else BRANCO)
        x += d.textlength(p, font=fnt)


def com_sombra(desenho):
    """Aplica uma sombra suave a uma camada RGBA de texto."""
    r, g, b, a = desenho.split()
    sombra = Image.merge("RGBA", (r.point(lambda v: 0), g.point(lambda v: 0), b.point(lambda v: 0),
                                  a.point(lambda v: int(v * 0.7))))
    sombra = sombra.transform(sombra.size, Image.AFFINE, (1, 0, 0, 0, 1, -6)).filter(ImageFilter.GaussianBlur(10))
    sombra.alpha_composite(desenho)
    return sombra


# ---------------------------------------------------------------- camadas
def camada_selo(numero, texto):
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    x, y = M, 90
    ft = fonte("titulo", 34)
    larg = 84 + d.textlength(texto, font=ft) + 26
    d.rounded_rectangle([x - 8, y - 8, x + larg, y + 72], 20, fill=PRETO + (170,))
    d.rounded_rectangle([x, y, x + 64, y + 64], 14, fill=LARANJA)
    d.text((x + 32, y + 32), str(numero), font=fonte("negrito", 36), fill=PRETO, anchor="mm")
    d.text((x + 84, y + 32), texto, font=ft, fill=BRANCO, anchor="lm")
    return ov


def camada_degrade():
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    y0 = 1000
    for y in range(y0, H):
        d.line([(0, y), (W, y)], fill=(0, 0, 0, int(170 * ((y - y0) / (H - y0)) ** 1.3)))
    return ov


def camada_impacto(linha, palavra):
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    tam = 190
    while d.textlength(palavra, font=fonte("negrito", tam)) > W - 2 * M and tam > 80:
        tam -= 6
    if linha:
        texto_misto(d, (W // 2, IMP_Y), linha, fonte("titulo", 50), centro=True)
    d.text((W // 2, IMP_Y + 65 + (190 - tam) // 2), palavra, font=fonte("negrito", tam), fill=LARANJA, anchor="ma")
    return com_sombra(ov)


def camada_legenda(bloco, ativa):
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    f = fonte("negrito", 66)
    esp = 20
    larg = [d.textlength(w["p"], font=f) for w in bloco]
    x = (W - (sum(larg) + esp * (len(bloco) - 1))) / 2
    for k, (w, lg) in enumerate(zip(bloco, larg)):
        d.text((x, LEG_Y), w["p"], font=f, fill=LARANJA if k == ativa else BRANCO)
        x += lg + esp
    return com_sombra(ov)


def camada_abertura(numero, titulo, total):
    img = Image.new("RGBA", (W, H), PRETO + (255,))
    brilho = Image.new("L", (W, H), 0)
    ImageDraw.Draw(brilho).ellipse([140, 480, 940, 1280], fill=70)
    img.paste(LARANJA + (255,), (0, 0), brilho.filter(ImageFilter.GaussianBlur(220)))
    d = ImageDraw.Draw(img)
    d.text((W // 2, 900), str(numero), font=bodoni(560), fill=BRANCO, anchor="ms")
    texto_misto(d, (W // 2, 990), titulo, fonte("titulo", 62), centro=True)
    d.text((W // 2, 1090), f"PARTE {numero} DE {total}", font=fonte("mono", 26), fill=CINZA, anchor="ma")
    return img


def camada_comparar(tela, numero, nome):
    """Tela cheia escura com cartões de exemplos; o cantinho com você é colado por quadro."""
    img = Image.new("RGBA", (W, H), PRETO + (255,))
    img.alpha_composite(camada_selo(numero, nome))
    d = ImageDraw.Draw(img)
    for j, linha in enumerate(tela.get("titulo", "").split("\n")):
        texto_misto(d, (M, 210 + j * 80), linha, fonte("titulo", 66))
    y = 430
    for c in tela.get("cartoes", []):
        d.rounded_rectangle([M, y, W - M, y + 380], 28, fill=CARTAO, outline=BORDA, width=2)
        d.rounded_rectangle([100, y + 40, 172, y + 112], 16, fill=LARANJA)
        d.text((136, y + 76), c.get("icone", "•"), font=fonte("negrito", 40), fill=PRETO, anchor="mm")
        d.text((200, y + 50), c["titulo"], font=fonte("negrito", 54), fill=BRANCO)
        fx = fonte("titulo", 48)
        x, yy = 100, y + 170
        for ex in c.get("exemplos", []):
            larg = d.textlength(ex, font=fx) + 44
            if x + larg > W - 100:
                x, yy = 100, yy + 84
            d.rounded_rectangle([x, yy, x + larg, yy + 68], 34, outline=BORDA, width=2, fill=(32, 32, 36))
            if c.get("destacar_inicial"):
                d.text((x + 22, yy + 8), ex[0], font=fx, fill=LARANJA)
                d.text((x + 22 + d.textlength(ex[0], font=fx), yy + 8), ex[1:], font=fx, fill=BRANCO)
            else:
                d.text((x + 22, yy + 8), ex, font=fx, fill=BRANCO)
            x += larg + 18
        if c.get("nota"):
            d.text((100, y + 320), c["nota"], font=fonte("texto", 32), fill=CINZA)
        y += 420
    for j, linha in enumerate(tela.get("resumo", [])):
        texto_misto(d, (M, PIP[1] + 40 + j * 65), linha, fonte("titulo", 44))
    # sombra do cantinho
    sombra = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([PIP[0], PIP[1] + 16, PIP[2], PIP[3] + 16], 36, fill=200)
    img.paste((0, 0, 0, 255), (0, 0), sombra.filter(ImageFilter.GaussianBlur(24)))
    return img


def camada_lista(tela, marcados):
    """Cartão de vidro com a lista; o vidro em si é aplicado por quadro."""
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    itens = tela["itens"]
    alt = 130 + len(itens) * 78
    y0 = int(tela.get("y", H - 60 - alt))        # colado embaixo, longe do rosto
    y1 = y0 + alt
    d.rounded_rectangle([M, y0, W - M, y1], 32, outline=(255, 255, 255, 50), width=2)
    texto_misto(d, (110, y0 + 45), tela.get("titulo", ""), fonte("titulo", 50))
    for k, it in enumerate(itens):
        y = y0 + 135 + k * 78
        if k < marcados:
            d.rounded_rectangle([110, y, 160, y + 50], 12, fill=LARANJA)
            d.line([(121, y + 26), (131, y + 37), (150, y + 14)], fill=PRETO, width=6, joint="curve")
        else:
            d.rounded_rectangle([110, y, 160, y + 50], 12, outline=LARANJA, width=3)
        d.text((190, y + 2), it, font=fonte("titulo", 42), fill=BRANCO if k < marcados else CINZA)
    return ov, (M, y0, W - M, y1)


def camada_credenciais(tela, mostrados):
    """Cartão "quem está falando": nome e títulos aparecendo um a um."""
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    itens = tela["itens"]
    alt = 160 + len(itens) * 52
    y0 = int(tela.get("y", H - 60 - alt))        # colado embaixo, longe do rosto
    y1 = y0 + alt
    d.rounded_rectangle([M, y0, W - M, y1], 32, outline=(255, 255, 255, 50), width=2)
    d.text((110, y0 + 36), tela.get("rotulo", "QUEM ESTÁ FALANDO").upper(), font=fonte("mono", 24), fill=LARANJA)
    texto_misto(d, (110, y0 + 70), tela.get("nome", ""), fonte("negrito", 62))
    for k, it in enumerate(itens[:mostrados]):
        y = y0 + 158 + k * 52
        d.rounded_rectangle([112, y + 14, 128, y + 30], 4, fill=LARANJA)
        texto_misto(d, (150, y), it, fonte("titulo", 36))
    return ov, (M, y0, W - M, y1)


def vidro(img, caixa):
    x0, y0, x1, y1 = caixa
    reg = img.crop(caixa).convert("RGB").filter(ImageFilter.GaussianBlur(24))
    reg = Image.blend(reg, Image.new("RGB", reg.size, PRETO), 0.62)
    m = Image.new("L", reg.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, x1 - x0 - 1, y1 - y0 - 1], 32, fill=255)
    img.paste(reg, (x0, y0), m)


def entrada(t, ini, fim, d=0.25):
    """Opacidade com entrada e saída suaves."""
    if t < ini or t >= fim:
        return 0.0
    return max(0.0, min(1.0, (t - ini) / d, (fim - t) / d))


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada")
    ap.add_argument("plano")
    ap.add_argument("palavras")
    ap.add_argument("-o", "--saida")
    ap.add_argument("--fundo", choices=["normal", "desfocado"], default="normal")
    ap.add_argument("--previas", help="só imagens, sem vídeo: tempos em segundos, ex. 1,7.5,20 (-o vira a pasta)")
    a = ap.parse_args()

    plano = json.load(open(a.plano, encoding="utf-8"))
    blocos = preparar_palavras(json.load(open(a.palavras, encoding="utf-8")), plano)
    total = duracao(a.entrada)
    saida = a.saida or os.path.splitext(a.entrada)[0] + "_laranja.mp4"
    etapas = plano["etapas"]
    n = len(etapas)
    inicios = [e["inicio"] for e in etapas]
    dur_ab = float(plano.get("duracao_abertura", 1.4))

    selos = [camada_selo(i + 1, e.get("item", e["titulo"])) for i, e in enumerate(etapas)]
    aberturas = {i: camada_abertura(i + 1, e.get("titulo_abertura", e.get("item", e["titulo"])), n)
                 for i, e in enumerate(etapas) if e.get("abertura")}
    impactos = [(c["inicio"], c["fim"], camada_impacto(c.get("linha", ""), c["palavra"]))
                for c in plano.get("impacto", [])]
    telas = plano.get("telas", [])
    degrade = camada_degrade()
    cache = {}
    pip_rec = tuple(plano.get("video", {}).get("pip_recorte", PIP_RECORTE))

    sessao = None
    if a.fundo == "desfocado":
        from rembg import new_session
        sessao = new_session("u2net_human_seg")
    estado = {}

    z = float(plano.get("video", {}).get("zoom", 1))
    fy = float(plano.get("video", {}).get("foco_y", 0.5))
    cw, ch = int(W / z) // 2 * 2, int(H / z) // 2 * 2
    cy = int(min(max(H * fy - ch / 2, 0), H - ch))
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
          f"crop={cw}:{ch}:{(W - cw) // 2}:{cy},scale={W}:{H}:flags=lanczos,fps={FPS}")
    leitor = subprocess.Popen(["ffmpeg", "-v", "error", "-i", a.entrada, "-vf", vf, "-f", "rawvideo",
                               "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = saida + ".video.mp4"
    escritor = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                                 "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                                 "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", tmp],
                                stdin=subprocess.PIPE)
    def compor(frame, t):
        claro = luz(frame.astype(np.float32) / 255)
        video = Image.fromarray((claro * 255).astype(np.uint8))
        if sessao is not None:
            video = desfocar_fundo(Image.fromarray(frame), claro, sessao, estado, 40)
        comp = video.convert("RGBA")
        k = max([i for i, s in enumerate(inicios) if s <= t], default=0)
        nome = etapas[k].get("item", etapas[k]["titulo"])

        # 1) tela explicativa (com você no cantinho) ou lista sobre o vídeo
        tela_ativa, op_tela = None, 0.0
        for ti, tl in enumerate(telas):
            op = entrada(t, tl["inicio"], tl["fim"])
            if op > 0:
                tela_ativa, op_tela = (ti, tl), op
                break
        cheia = False
        if tela_ativa and tela_ativa[1].get("tipo", "comparar") == "comparar":
            ti, tl = tela_ativa
            if ("cmp", ti) not in cache:
                cache[("cmp", ti)] = camada_comparar(tl, k + 1, nome)
            fundo = cache[("cmp", ti)].copy()
            rosto = video.crop(pip_rec).resize((PIP[2] - PIP[0], PIP[3] - PIP[1]), Image.LANCZOS)
            mk = Image.new("L", rosto.size, 0)
            ImageDraw.Draw(mk).rounded_rectangle([0, 0, rosto.width - 1, rosto.height - 1], 36, fill=255)
            fundo.paste(rosto, PIP[:2], mk)
            comp = Image.blend(comp, fundo, op_tela) if op_tela < 1 else fundo
            cheia = op_tela >= 1
        if not cheia:
            comp.alpha_composite(degrade)
            comp.alpha_composite(selos[k])

        # 2) frase de impacto ou legenda (não na tela explicativa)
        imp = [(op, img) for ini, fim, img in impactos if (op := entrada(t, ini, fim, 0.18)) > 0]
        lista = tela_ativa and tela_ativa[1].get("tipo") in ("lista", "credenciais")
        if not cheia:
            if imp:
                op, img = imp[0]
                desl = int(24 * (1 - op))
                camada = alpha(img, op)
                comp.alpha_composite(camada, (0, desl))
            elif not lista:
                for bi, b in enumerate(blocos):
                    fim_b = blocos[bi + 1][0]["t0"] if bi + 1 < len(blocos) else b[-1]["t1"] + 0.4
                    fim_b = min(fim_b, b[-1]["t1"] + 0.6)
                    if b[0]["t0"] <= t < fim_b:
                        ativa = max([j for j, w in enumerate(b) if w["t0"] <= t], default=0)
                        if ("leg", bi, ativa) not in cache:
                            cache[("leg", bi, ativa)] = camada_legenda(b, ativa)
                        comp.alpha_composite(cache[("leg", bi, ativa)])
                        break

        # 3) lista que vai se marcando
        if lista:
            ti, tl = tela_ativa
            passo = float(tl.get("passo", 0.7))
            marc = min(len(tl["itens"]), int((t - tl["inicio"]) / passo) + 1)
            chave = ("lista", ti, marc)
            if chave not in cache:
                fazer = camada_credenciais if tl.get("tipo") == "credenciais" else camada_lista
                cache[chave] = fazer(tl, marc)
            camada, caixa = cache[chave]
            desl = int(30 * (1 - op_tela))
            caixa_d = (caixa[0], caixa[1] + desl, caixa[2], caixa[3] + desl)
            base = comp.copy()
            vidro(base, caixa_d)
            base.alpha_composite(camada, (0, desl))
            comp = Image.blend(comp, base, op_tela) if op_tela < 1 else base

        # 4) abertura de capítulo por cima de tudo
        if k in aberturas:
            op = entrada(t, inicios[k], inicios[k] + dur_ab, 0.2)
            if op > 0:
                comp = Image.blend(comp, aberturas[k], op) if op < 1 else aberturas[k].copy()
        return comp

    if a.previas:
        leitor.kill()
        escritor.stdin.close()
        escritor.wait()
        os.remove(tmp) if os.path.exists(tmp) else None
        pasta = a.saida or os.path.splitext(a.entrada)[0] + "_previas"
        os.makedirs(pasta, exist_ok=True)
        for t in [float(x) for x in a.previas.split(",")]:
            raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", a.entrada, "-vf", vf,
                                  "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                 capture_output=True, check=True).stdout[:W * H * 3]
            img = compor(np.frombuffer(raw, np.uint8).reshape(H, W, 3), t)
            img.convert("RGB").save(os.path.join(pasta, f"previa_{t:05.1f}.png"))
        print(f"Prévias em: {pasta}")
        return

    q = 0
    while True:
        raw = leitor.stdout.read(W * H * 3)
        if len(raw) < W * H * 3:
            break
        t = q / FPS
        frame = np.frombuffer(raw, np.uint8).reshape(H, W, 3)
        comp = compor(frame, t)

        escritor.stdin.write(comp.convert("RGB").tobytes())
        q += 1
        if q % 60 == 0:
            print(f"\r  {q}/{int(total * FPS)} quadros", end="", flush=True)
    print()
    escritor.stdin.close()
    escritor.wait()
    leitor.wait()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-i", a.entrada, "-map", "0:v", "-map", "1:a",
                    "-af", "highpass=f=100,afftdn=nf=-25,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,"
                    "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", "-shortest", saida], check=True)
    os.remove(tmp)
    print(f"Pronto: {saida}")


if __name__ == "__main__":
    main()
