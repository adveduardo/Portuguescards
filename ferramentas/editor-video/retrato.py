#!/usr/bin/env python3
"""Vídeo para celular em tela cheia, com visual "modo retrato".

- corrige a luz e a cor (balanço de branco suave, sombras mais claras);
- fundo normal (padrão) ou, com --fundo desfocado, recorta a pessoa com IA e desfoca o fundo;
- título grande em cima, legenda com a palavra falada acesa numa caixinha;
- cartão de vidro (fundo desfocado por trás) com ilustração e barra de progresso;
- rodapé livre para os botões do Reels/Stories/WhatsApp.

Uso:
  python3 transcrever.py gravacao.mp4 --palavras palavras.json
  python3 retrato.py gravacao.mp4 plano.json palavras.json -o celular.mp4

Usa o mesmo plano do painel.py (etapas, resumo, legendas, video.zoom/foco_y).
Opcional no plano: "titulo_linhas": ["O que é", "substantivo?"].
Para --fundo desfocado: pip install "rembg[cpu]" (o modelo vem do GitHub na 1ª vez).
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from editar import duracao, fonte  # noqa: E402
from painel import _limpa, icone  # noqa: E402

W, H, FPS = 1080, 1920, 30
VERDE = (79, 179, 169)
VERDE_CLARO = (120, 220, 205)
M = 60
CARD = (M, 1400, W - M, 1600)      # cartão (acima da faixa de segurança)
LEG_Y = 1225                        # topo da linha da legenda


# ---------------------------------------------------------------- imagem
def luz(a):
    """a: float32 HxWx3 em 0..1. Balanço de branco suave e levemente quente."""
    g = a.reshape(-1, 3).mean(0) + 1e-6
    ganho = (g.mean() / g) ** 0.45 * np.array([1.03, 1.0, 0.97], np.float32)
    a = np.clip(a * ganho, 0, 1) ** 0.86
    a = np.clip((a - 0.5) * 1.06 + 0.52, 0, 1)
    lum = a.mean(2, keepdims=True)
    return np.clip(lum + (a - lum) * 1.08, 0, 1)


def vidro(base, caixa, raio=32):
    """Desfoca o que está atrás da caixa (efeito vidro fosco) e devolve a base."""
    x0, y0, x1, y1 = caixa
    reg = base.crop(caixa).filter(ImageFilter.GaussianBlur(22))
    reg = Image.blend(reg, Image.new("RGB", reg.size, (12, 22, 28)), 0.55)
    mask = Image.new("L", reg.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, x1 - x0 - 1, y1 - y0 - 1], raio, fill=255)
    base.paste(reg, (x0, y0), mask)
    return base


# ---------------------------------------------------------------- camadas
def camada_titulo(plano):
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    for y in range(420):
        d.line([(0, y), (W, y)], fill=(0, 0, 0, int(160 * (1 - y / 420) ** 1.4)))
    rot = plano.get("rotulo_curto", plano.get("rotulo", "").split("·")[0].strip()).upper()
    fr = fonte("mono", 26)
    lw = d.textlength(rot, font=fr)
    d.rounded_rectangle([M, 90, M + lw + 52, 146], 28, fill=(255, 255, 255, 42))
    d.text((M + 26, 101), rot, font=fr, fill=(255, 255, 255, 235))
    linhas = plano.get("titulo_linhas")
    if not linhas:
        t = plano.get("titulo", "").split()
        linhas = [" ".join(t[:-1]), t[-1]] if len(t) > 1 else t
    if len(linhas) > 1:
        d.text((M, 168), linhas[0], font=fonte("titulo", 58), fill=(255, 255, 255, 235))
    d.text((M + 3, 238), linhas[-1], font=fonte("negrito", 96), fill=(0, 0, 0, 90))
    d.text((M, 233), linhas[-1], font=fonte("negrito", 96), fill=(255, 255, 255, 255))
    return ov


def camada_cartao(plano, i):
    """Conteúdo do cartão (o vidro é aplicado por quadro)."""
    etapas = plano["etapas"]
    n, resumo = len(etapas), i >= len(plano["etapas"])
    e = plano.get("resumo", {}) if resumo else etapas[i]
    x0, y0, x1, y1 = CARD
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    d.rounded_rectangle(CARD, 32, outline=(255, 255, 255, 55), width=2)
    ic = icone("ok" if resumo else e.get("icone", "palavra"), 140)
    ov.alpha_composite(ic, (x0 + 30, y0 + (y1 - y0 - 140) // 2))
    tx = x0 + 200
    etiqueta = (plano.get("fim", "RESULTADO") if resumo
                else f"{plano.get('etiqueta', 'ETAPA')} {i + 1} DE {n}").upper()
    d.text((tx, y0 + 28), etiqueta, font=fonte("mono", 26), fill=VERDE_CLARO)
    d.text((tx, y0 + 66), e.get("titulo", ""), font=fonte("titulo", 54), fill=(255, 255, 255))
    sub = e.get("sub") or e.get("texto", "")
    fx = fonte("texto", 32)
    while d.textlength(sub, font=fx) > x1 - tx - 30 and " " in sub:
        sub = sub.rsplit(" ", 1)[0].rstrip(",.") + "…"
    d.text((tx, y0 + 136), sub, font=fx, fill=(215, 225, 230))
    for k in range(n):  # progresso
        cor = VERDE + (255,) if (k < i or resumo) else ((255, 255, 255, 230) if k == i else (255, 255, 255, 70))
        bx = x1 - 30 - (n - k) * 58
        d.rounded_rectangle([bx, y0 + 34, bx + 46, y0 + 46], 6, fill=cor)
    return ov


def preparar_palavras(palavras, plano):
    leg = plano.get("legendas", {})
    corr = {_limpa(k): v for k, v in leg.get("correcoes", {}).items()}
    tirar = {_limpa(x) for x in leg.get("remover", ["tá", "né"])}
    ps = []
    for w in palavras:
        chave = _limpa(w["p"])
        if chave in tirar:
            continue
        txt = w["p"].strip(",")
        if chave in corr:
            txt = corr[chave] + (txt[-1] if txt[-1:] in ".?!" else "")
        ps.append({"t0": w["t0"], "t1": w["t1"], "p": txt})
    blocos, atual = [], []
    for k, w in enumerate(ps):
        atual.append(w)
        prox = ps[k + 1] if k + 1 < len(ps) else None
        if (prox is None or len(atual) >= 4 or len(" ".join(x["p"] for x in atual)) >= 18
                or w["p"][-1:] in ".?!" or prox["t0"] - w["t1"] > 0.35):
            blocos.append(atual)
            atual = []
    return blocos


def camada_legenda(bloco, ativa, realce):
    ov = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(ov)
    f = fonte("negrito", 74)
    esp = 22
    larg = [d.textlength(w["p"], font=f) for w in bloco]
    x = (W - (sum(larg) + esp * (len(bloco) - 1))) / 2
    for k, (w, l) in enumerate(zip(bloco, larg)):
        destaque = _limpa(w["p"]) in realce
        if k == ativa:
            d.rounded_rectangle([x - 14, LEG_Y - 6, x + l + 14, LEG_Y + 92], 18,
                                fill=VERDE + (255,))
        d.text((x + 3, LEG_Y + 5), w["p"], font=f, fill=(0, 0, 0, 120))
        cor = (255, 255, 255) if k == ativa else ((255, 226, 120) if destaque else (255, 255, 255))
        d.text((x, LEG_Y), w["p"], font=f, fill=cor)
        x += l + esp
    return ov


def alpha(img, a):
    if a >= 0.999:
        return img
    r, g, b, al = img.split()
    return Image.merge("RGBA", (r, g, b, al.point(lambda v: int(v * a))))


def desfocar_fundo(img, claro, sessao, estado, desfoque):
    """Modo retrato: recorta a pessoa com IA e desfoca/escurece o resto."""
    pequena = img.resize((360, 640))
    m = np.asarray(sessao.predict(pequena)[0].resize((W, H), Image.BILINEAR), np.float32) / 255
    m = np.clip((m - 0.35) / 0.35, 0, 1)   # corta vazamentos fracos da máscara
    ant = estado.get("mascara")
    mascara = m if ant is None else 0.6 * m + 0.4 * ant   # suaviza no tempo para não tremer
    estado["mascara"] = mascara
    mk = np.asarray(Image.fromarray((mascara * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)),
                    np.float32)[..., None] / 255
    fundo = np.asarray(Image.fromarray((claro * 255).astype(np.uint8)).resize((W // 4, H // 4))
                       .filter(ImageFilter.GaussianBlur(desfoque / 4)).resize((W, H), Image.BILINEAR),
                       np.float32) / 255
    cinza = fundo.mean(2, keepdims=True)
    fundo = cinza + (fundo - cinza) * 0.55          # tira parte da cor do fundo
    fundo = fundo * 0.6 + np.array([20, 24, 28], np.float32) / 255 * 0.4
    return Image.fromarray(((claro * mk + fundo * (1 - mk)) * 255).astype(np.uint8))


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada")
    ap.add_argument("plano")
    ap.add_argument("palavras")
    ap.add_argument("-o", "--saida")
    ap.add_argument("--fundo", choices=["normal", "desfocado"], default="normal",
                    help="normal: mantém o fundo como foi gravado; desfocado: modo retrato com IA")
    ap.add_argument("--desfoque", type=float, default=40)
    a = ap.parse_args()

    sessao = None
    if a.fundo == "desfocado":
        from rembg import new_session
        sessao = new_session("u2net_human_seg")

    plano = json.load(open(a.plano, encoding="utf-8"))
    blocos = preparar_palavras(json.load(open(a.palavras, encoding="utf-8")), plano)
    realce = {_limpa(x) for x in plano.get("legendas", {}).get("realce", [])}
    total = duracao(a.entrada)
    saida = a.saida or os.path.splitext(a.entrada)[0] + "_retrato.mp4"

    inicios = [e["inicio"] for e in plano["etapas"]] + ([plano["resumo"]["inicio"]] if plano.get("resumo") else [])
    cartoes = [camada_cartao(plano, i) for i in range(len(inicios))]
    titulo = camada_titulo(plano)
    cache_leg = {}

    # enquadramento (zoom no rosto) feito pelo ffmpeg na leitura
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
    estado = {}
    n_quadros = int(total * FPS)
    q = 0
    while True:
        raw = leitor.stdout.read(W * H * 3)
        if len(raw) < W * H * 3:
            break
        t = q / FPS
        frame = np.frombuffer(raw, np.uint8).reshape(H, W, 3)
        img = Image.fromarray(frame)

        claro = luz(frame.astype(np.float32) / 255)
        if sessao is None:                 # fundo normal: só a correção de luz
            comp = Image.fromarray((claro * 255).astype(np.uint8))
        else:
            comp = desfocar_fundo(img, claro, sessao, estado, a.desfoque)

        # cartão da etapa atual, com entrada suave (sobe 30 px e aparece)
        k = max([i for i, s in enumerate(inicios) if s <= t], default=0)
        ent = min(1.0, (t - inicios[k]) / 0.35) if t >= inicios[k] else 1.0
        ent = 1 - (1 - ent) ** 3
        desl = int(30 * (1 - ent))
        caixa = (CARD[0], CARD[1] + desl, CARD[2], CARD[3] + desl)
        if ent > 0.05:
            comp = vidro(comp, caixa) if ent > 0.6 else Image.blend(comp, vidro(comp.copy(), caixa), ent)
        comp = comp.convert("RGBA")
        comp.alpha_composite(titulo)
        cart = alpha(cartoes[k], ent)
        comp.alpha_composite(cart, (0, desl))

        # legenda: bloco atual e palavra falada acesa
        for bi, b in enumerate(blocos):
            fim_b = blocos[bi + 1][0]["t0"] if bi + 1 < len(blocos) else b[-1]["t1"] + 0.4
            fim_b = min(fim_b, b[-1]["t1"] + 0.6)
            if b[0]["t0"] <= t < fim_b:
                ativa = max([j for j, w in enumerate(b) if w["t0"] <= t], default=0)
                chave = (bi, ativa)
                if chave not in cache_leg:
                    cache_leg[chave] = camada_legenda(b, ativa, realce)
                comp.alpha_composite(cache_leg[chave])
                break
        escritor.stdin.write(comp.convert("RGB").tobytes())
        q += 1
        if q % 30 == 0:
            print(f"\r  {q}/{n_quadros} quadros", end="", flush=True)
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
