#!/usr/bin/env python3
"""Vídeo em pé (celular) sobre um fundo 16:9, com painel explicativo ao lado.

O vídeo fica à esquerda, com cantos arredondados e sombra. À direita ficam um
cabeçalho fixo, uma ilustração que muda a cada etapa e um checklist que vai
sendo marcado conforme o vídeo avança.

Uso:
  python3 painel.py gravacao.mp4 plano.json -o editado.mp4
  python3 painel.py gravacao.mp4 plano.json --formato 9x16 -o celular.mp4

Plano:
{
  "rotulo": "Relatório de campo · Cidade · data",
  "titulo": "Teste semanal do gerador",
  "etapas": [
    {"inicio": 0, "titulo": "Partida sem carga", "texto": "...", "icone": "gerador", "destaque": "10 min"},
    ...
  ],
  "resumo": {"inicio": 47.5, "titulo": "Tudo em ordem", "texto": "..."}
}
Opcionais: "etiqueta" (ETAPA), "lista" (CHECKLIST DA VISTORIA), "fim" (RESULTADO).
Opcional: "video": {"zoom": 1.3, "foco_y": 0.6} aproxima e centraliza o rosto;
"legendas": {"correcoes": {...}, "remover": ["tá"], "realce": ["palavra"]} (com --palavras).
Ícones: gerador, motor, correia, tanque, painel, globo, pergunta, palavra, nomes, objetos, ok.
"""
import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from editar import (AMARELO, BRANCO, CINZA, FPS, FUNDO, ROXO, VERDE, A, L,  # noqa: E402
                    duracao, fonte, fundo_com_grade, rodar, texto_quebrado)

# posição do vídeo em pé
VH = 980
VW = int(VH * 9 / 16) // 2 * 2
VX, VY = 110, (A - VH) // 2
PX = VX + VW + 110          # início do painel da direita
PW = L - PX - 100           # largura do painel
LINHA = (52, 74, 88)
CAIXA = (18, 34, 45)
VERMELHO = (226, 96, 86)


# ---------------------------------------------------------------- ícones
def icone(nome, tam=300):
    """Desenha uma ilustração simples em traço, no estilo dos cartões."""
    img = Image.new("RGBA", (tam, tam), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = tam / 300
    w = max(3, int(6 * s))

    def r(x0, y0, x1, y1, **k):
        d.rounded_rectangle([x0 * s, y0 * s, x1 * s, y1 * s], radius=int(k.pop("rad", 12) * s), **k)

    if nome == "gerador":
        r(30, 90, 270, 250, outline=BRANCO, width=w)
        for i in range(6):                        # grade de ventilação
            d.line([(60 * s, (120 + i * 18) * s), (150 * s, (120 + i * 18) * s)], fill=CINZA, width=w // 2)
        r(175, 115, 245, 175, outline=VERDE, width=w, rad=8)  # visor
        d.ellipse([190 * s, 195 * s, 210 * s, 215 * s], fill=VERDE)
        d.ellipse([220 * s, 195 * s, 240 * s, 215 * s], fill=AMARELO)
        d.line([(60 * s, 250 * s), (60 * s, 270 * s)], fill=BRANCO, width=w)
        d.line([(240 * s, 250 * s), (240 * s, 270 * s)], fill=BRANCO, width=w)
        d.polygon([(150 * s, 20 * s), (125 * s, 65 * s), (150 * s, 65 * s), (135 * s, 85 * s),  # raio
                   (180 * s, 45 * s), (155 * s, 45 * s), (170 * s, 20 * s)], fill=AMARELO)
    elif nome == "motor":
        r(50, 110, 230, 240, outline=BRANCO, width=w)
        for i in range(4):                        # cilindros
            r(65 + i * 42, 70, 95 + i * 42, 110, outline=BRANCO, width=w, rad=6)
        d.line([(230 * s, 150 * s), (265 * s, 150 * s)], fill=BRANCO, width=w)
        d.line([(265 * s, 130 * s), (265 * s, 200 * s)], fill=BRANCO, width=w)
        d.ellipse([100 * s, 145 * s, 180 * s, 225 * s], outline=CINZA, width=w)
        # lupa
        d.ellipse([150 * s, 150 * s, 250 * s, 250 * s], outline=VERDE, width=w + 2)
        d.line([(235 * s, 235 * s), (285 * s, 285 * s)], fill=VERDE, width=w + 6)
    elif nome == "correia":
        d.ellipse([40 * s, 60 * s, 160 * s, 180 * s], outline=BRANCO, width=w)
        d.ellipse([85 * s, 105 * s, 115 * s, 135 * s], fill=BRANCO)
        d.ellipse([190 * s, 150 * s, 260 * s, 220 * s], outline=BRANCO, width=w)
        d.ellipse([215 * s, 175 * s, 235 * s, 195 * s], fill=BRANCO)

        def tangente(cx1, cy1, r1, cx2, cy2, r2, lado):
            ang = math.atan2(cy2 - cy1, cx2 - cx1)
            delta = math.acos((r1 - r2) / math.dist((cx1, cy1), (cx2, cy2)))
            a = ang + lado * delta
            return ((cx1 + r1 * math.cos(a)) * s, (cy1 + r1 * math.sin(a)) * s,
                    (cx2 + r2 * math.cos(a)) * s, (cy2 + r2 * math.sin(a)) * s)
        for lado in (1, -1):
            x1, y1, x2, y2 = tangente(100, 120, 72, 225, 185, 47, lado)
            d.line([(x1, y1), (x2, y2)], fill=VERDE, width=w + 2)
        d.arc([28 * s, 48 * s, 172 * s, 192 * s], 0, 360, fill=VERDE, width=w // 2)
    elif nome == "tanque":
        r(40, 100, 250, 250, outline=BRANCO, width=w, rad=30)
        r(80, 70, 130, 100, fill=VERDE, rad=6)                 # bocal fechado
        d.rectangle([44 * s, 180 * s, 246 * s, 246 * s], fill=(40, 70, 80))
        d.text((70 * s, 190 * s), "DIESEL", font=fonte("mono", int(30 * s)), fill=BRANCO)
        # gota riscada
        cx, cy = 225, 45
        d.polygon([(cx * s, (cy - 30) * s), ((cx - 20) * s, (cy + 5) * s), ((cx + 20) * s, (cy + 5) * s)], fill=AMARELO)
        d.ellipse([(cx - 20) * s, (cy - 10) * s, (cx + 20) * s, (cy + 28) * s], fill=AMARELO)
        d.line([((cx - 32) * s, (cy - 30) * s), ((cx + 32) * s, (cy + 34) * s)], fill=VERMELHO, width=w + 2)
    elif nome == "painel":
        r(50, 30, 250, 270, outline=BRANCO, width=w)
        r(75, 55, 225, 135, fill=(30, 60, 70), outline=VERDE, width=w // 2, rad=6)
        d.text((92 * s, 75 * s), "60 Hz", font=fonte("mono", int(34 * s)), fill=VERDE)
        for i, cor in enumerate((VERDE, AMARELO, VERMELHO)):
            d.ellipse([(85 + i * 50) * s, 160 * s, (115 + i * 50) * s, 190 * s], fill=cor)
        for i in range(3):
            r(80 + i * 50, 215, 120 + i * 50, 245, outline=CINZA, width=w // 2, rad=6)
        # lâmpada
        d.ellipse([235 * s, 10 * s, 285 * s, 60 * s], outline=AMARELO, width=w)
        for ang in (-60, -20, 20):
            a = math.radians(ang - 90)
            d.line([((260 + 34 * math.cos(a)) * s, (35 + 34 * math.sin(a)) * s),
                    ((260 + 48 * math.cos(a)) * s, (35 + 48 * math.sin(a)) * s)], fill=AMARELO, width=w // 2)
    elif nome == "globo":
        d.ellipse([40 * s, 40 * s, 260 * s, 260 * s], outline=BRANCO, width=w)
        d.ellipse([100 * s, 40 * s, 200 * s, 260 * s], outline=VERDE, width=w // 2 + 1)
        d.line([(150 * s, 40 * s), (150 * s, 260 * s)], fill=VERDE, width=w // 2 + 1)
        for yy, mx in ((100, 32), (150, 0), (200, 32)):
            d.line([((40 + mx) * s, yy * s), ((260 - mx) * s, yy * s)], fill=VERDE, width=w // 2 + 1)
    elif nome == "pergunta":
        d.ellipse([40 * s, 40 * s, 260 * s, 260 * s], outline=AMARELO, width=w)
        fq = fonte("negrito", int(170 * s))
        d.text((150 * s, 155 * s), "?", font=fq, fill=AMARELO, anchor="mm")
    elif nome == "palavra":
        r(30, 60, 270, 240, outline=BRANCO, width=w)
        fq = fonte("negrito", int(120 * s))
        d.text((150 * s, 150 * s), "Aa", font=fq, fill=VERDE, anchor="mm")
        d.line([(70 * s, 215 * s), (230 * s, 215 * s)], fill=ROXO, width=w)
    elif nome == "nomes":
        # patinha (nome comum) + estrela (nome próprio)
        d.ellipse([40 * s, 150 * s, 130 * s, 230 * s], fill=BRANCO)
        for cx, cy in ((42, 128), (68, 104), (100, 104), (126, 128)):
            d.ellipse([(cx - 13) * s, (cy - 16) * s, (cx + 13) * s, (cy + 16) * s], fill=BRANCO)
        cx, cy, R, rr = 220, 125, 64, 27
        pts = []
        for k in range(10):
            a = math.radians(-90 + k * 36)
            raio = R if k % 2 == 0 else rr
            pts.append(((cx + raio * math.cos(a)) * s, (cy + raio * math.sin(a)) * s))
        d.polygon(pts, fill=AMARELO)
        d.text((85 * s, 262 * s), "comum", font=fonte("mono", int(26 * s)), fill=CINZA, anchor="mm")
        d.text((220 * s, 262 * s), "próprio", font=fonte("mono", int(26 * s)), fill=CINZA, anchor="mm")
    elif nome == "objetos":
        # cadeira
        d.line([(60 * s, 40 * s), (60 * s, 260 * s)], fill=BRANCO, width=w)
        d.line([(60 * s, 150 * s), (150 * s, 150 * s)], fill=BRANCO, width=w)
        d.line([(150 * s, 150 * s), (150 * s, 260 * s)], fill=BRANCO, width=w)
        d.line([(60 * s, 60 * s), (95 * s, 60 * s)], fill=BRANCO, width=w)
        # mesa
        d.rectangle([140 * s, 110 * s, 285 * s, 128 * s], fill=VERDE)
        d.line([(160 * s, 128 * s), (160 * s, 260 * s)], fill=VERDE, width=w)
        d.line([(265 * s, 128 * s), (265 * s, 260 * s)], fill=VERDE, width=w)
        # lâmpada (invenção)
        d.ellipse([195 * s, 30 * s, 245 * s, 80 * s], outline=AMARELO, width=w)
        d.line([(212 * s, 88 * s), (228 * s, 88 * s)], fill=AMARELO, width=w)
    elif nome == "ok":
        d.ellipse([30 * s, 30 * s, 270 * s, 270 * s], outline=VERDE, width=w + 4)
        d.line([(90 * s, 155 * s), (135 * s, 200 * s), (215 * s, 105 * s)], fill=VERDE, width=w + 10, joint="curve")
    return img


def visto(d, x, y, tam, cor):
    d.line([(x, y + tam * 0.5), (x + tam * 0.38, y + tam * 0.85), (x + tam, y + tam * 0.1)], fill=cor, width=5, joint="curve")


# ---------------------------------------------------------------- quadros
def fundo(plano):
    img = fundo_com_grade()
    d = ImageDraw.Draw(img)
    # sombra e moldura do vídeo
    sombra = Image.new("L", (L, A), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([VX + 8, VY + 22, VX + VW + 8, VY + VH + 22], 28, fill=200)
    img.paste((0, 0, 0), (0, 0), sombra.filter(ImageFilter.GaussianBlur(26)))
    d.rounded_rectangle([VX - 3, VY - 3, VX + VW + 3, VY + VH + 3], 30, outline=LINHA, width=3)
    # cabeçalho fixo
    d.text((PX, 70), plano.get("rotulo", "").upper(), font=fonte("mono", 22), fill=CINZA)
    d.text((PX, 108), plano.get("titulo", ""), font=fonte("titulo", 58), fill=BRANCO)
    d.line([(PX, 200), (PX + PW, 200)], fill=LINHA, width=2)
    return img


def quadro_etapa(plano, i):
    """Painel da direita no momento da etapa i (len(etapas) = resumo)."""
    img = Image.new("RGBA", (L, A), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    etapas = plano["etapas"]
    resumo = i >= len(etapas)
    e = plano.get("resumo", {}) if resumo else etapas[i]

    # caixa da etapa atual: ilustração + texto
    y0, y1 = 235, 610
    d.rounded_rectangle([PX, y0, PX + PW, y1], 18, fill=CAIXA + (255,), outline=LINHA + (255,), width=2)
    ic = icone("ok" if resumo else e.get("icone", "gerador"), 290)
    img.alpha_composite(ic, (PX + 40, y0 + 42))
    tx = PX + 380
    etiqueta = (plano.get("fim", "RESULTADO") if resumo
                else f"{plano.get('etiqueta', 'ETAPA')} {i + 1} DE {len(etapas)}").upper()
    d.text((tx, y0 + 45), etiqueta, font=fonte("mono", 22), fill=VERDE)
    ft = fonte("titulo", 50)
    linhas_t = texto_quebrado(d, e.get("titulo", ""), ft, PX + PW - tx - 40)
    for j, linha in enumerate(linhas_t):
        d.text((tx, y0 + 85 + j * 60), linha, font=ft, fill=BRANCO)
    ty = y0 + 95 + len(linhas_t) * 60
    for j, linha in enumerate(texto_quebrado(d, e.get("texto", ""), fonte("texto", 32), PX + PW - tx - 40)):
        d.text((tx, ty + j * 44), linha, font=fonte("texto", 32), fill=(190, 204, 212))
    if e.get("destaque"):
        fd = fonte("negrito", 56)
        larg = d.textlength(e["destaque"], font=fd)
        d.rounded_rectangle([tx, y1 - 100, tx + larg + 40, y1 - 30], 12, fill=(40, 34, 90, 255))
        d.text((tx + 20, y1 - 98), e["destaque"], font=fd, fill=ROXO)

    # checklist
    d.text((PX, 650), plano.get("lista", "CHECKLIST DA VISTORIA").upper(), font=fonte("mono", 22), fill=CINZA)
    for k, et in enumerate(etapas):
        y = 695 + k * 64
        feito, atual = k < i, k == i
        if atual:
            d.rounded_rectangle([PX - 14, y - 10, PX + PW, y + 50], 10, fill=(28, 52, 64, 255))
        caixa = [PX, y, PX + 40, y + 40]
        if feito or resumo:
            d.rounded_rectangle(caixa, 8, fill=VERDE)
            visto(d, PX + 8, y + 8, 24, FUNDO)
        else:
            d.rounded_rectangle(caixa, 8, outline=VERDE if atual else LINHA, width=3)
        cor = BRANCO if (atual or feito or resumo) else CINZA
        d.text((PX + 64, y + 2), et.get("item", et["titulo"]), font=fonte("texto", 32), fill=cor)
        if atual:
            d.text((PX + PW - 160, y + 8), "agora", font=fonte("mono", 22), fill=VERDE)
    return img


def mascara_video(pasta, vw=None, vh=None):
    vw, vh = vw or VW, vh or VH
    m = Image.new("L", (vw, vh), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, vw - 1, vh - 1], 28, fill=255)
    caminho = os.path.join(pasta, "mascara.png")
    m.save(caminho)
    return caminho



# ---------------------------------------------------------------- 9:16 (celular)
# Pensado para Reels, Stories, TikTok e WhatsApp: vídeo grande, cartão sobre a
# parte de baixo do vídeo e uma faixa livre no rodapé (onde ficam os botões do app).
CL, CA = 1080, 1920
CVW = 900
CVH = 1600
CVX, CVY = (CL - CVW) // 2, 250
CY0, CY1 = 1395, 1665          # cartão da etapa (acima da faixa de segurança)
LEG_Y = 1330                   # linha de base das legendas


def fundo_celular(plano):
    img = Image.new("RGB", (CL, CA), FUNDO)
    d = ImageDraw.Draw(img)
    for x in range(0, CL, 80):
        d.line([(x, 0), (x, CA)], fill=(24, 42, 54), width=1)
    for y in range(0, CA, 80):
        d.line([(0, y), (CL, y)], fill=(24, 42, 54), width=1)
    sombra = Image.new("L", (CL, CA), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([CVX + 6, CVY + 20, CVX + CVW + 6, CVY + CVH + 20], 28, fill=200)
    img.paste((0, 0, 0), (0, 0), sombra.filter(ImageFilter.GaussianBlur(26)))
    d.rounded_rectangle([CVX - 3, CVY - 3, CVX + CVW + 3, CVY + CVH + 3], 30, outline=LINHA, width=3)
    m = 60
    d.text((m, 52), plano.get("rotulo", "").upper(), font=fonte("mono", 26), fill=CINZA)
    d.text((m, 95), plano.get("titulo", ""), font=fonte("titulo", 72), fill=BRANCO)
    return img


def quadro_celular(plano, i):
    img = Image.new("RGBA", (CL, CA), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    etapas = plano["etapas"]
    n = len(etapas)
    resumo = i >= n
    e = plano.get("resumo", {}) if resumo else etapas[i]
    m = 60
    # barra de progresso (um segmento por etapa)
    gap, y = 12, 205
    seg = (CL - 2 * m - gap * (n - 1)) / n
    for k in range(n):
        x = m + k * (seg + gap)
        cor = VERDE if (k < i or resumo) else (ROXO if k == i else LINHA)
        d.rounded_rectangle([x, y, x + seg, y + 14], 7, fill=cor)
    # cartão da etapa, sobre a parte de baixo do vídeo
    y0, y1 = CY0, CY1
    sombra = Image.new("L", (CL, CA), 0)
    ImageDraw.Draw(sombra).rounded_rectangle([m - 20, y0 + 14, CL - m + 20, y1 + 14], 24, fill=170)
    img.paste((0, 0, 0, 170), (0, 0), sombra.filter(ImageFilter.GaussianBlur(20)))
    d.rounded_rectangle([m - 20, y0, CL - m + 20, y1], 24, fill=CAIXA + (245,), outline=LINHA + (255,), width=2)
    ic = icone("ok" if resumo else e.get("icone", "gerador"), 200)
    img.alpha_composite(ic, (m + 10, y0 + (y1 - y0 - 200) // 2))
    tx = m + 250
    larg = CL - m - tx
    etiqueta = (plano.get("fim", "RESULTADO") if resumo
                else f"{plano.get('etiqueta', 'ETAPA')} {i + 1} DE {n}").upper()
    d.text((tx, y0 + 30), etiqueta, font=fonte("mono", 26), fill=VERDE)
    ft = fonte("titulo", 54)
    lt = texto_quebrado(d, e.get("titulo", ""), ft, larg)[:2]
    for j, linha in enumerate(lt):
        d.text((tx, y0 + 68 + j * 60), linha, font=ft, fill=BRANCO)
    ty = y0 + 82 + len(lt) * 60
    fx = fonte("texto", 34)
    for j, linha in enumerate(texto_quebrado(d, e.get("texto", ""), fx, larg)[:3]):
        d.text((tx, ty + j * 44), linha, font=fx, fill=(190, 204, 212))
    if e.get("destaque"):
        fd = fonte("negrito", 50)
        w = d.textlength(e["destaque"], font=fd)
        sx, sy = CVX + CVW - w - 80, CVY + 36
        d.rounded_rectangle([sx, sy, sx + w + 44, sy + 78], 16, fill=(40, 34, 90, 235))
        d.text((sx + 22, sy + 6), e["destaque"], font=fd, fill=(200, 192, 255))
    return img


# ---------------------------------------------------------------- legendas
def _limpa(p):
    return "".join(c for c in p.lower() if c.isalnum())


def legendas_ass(palavras, plano, caminho, largura=CL, altura=CA, base=LEG_Y, ml=90, mr=90):
    """Gera legendas .ass (blocos curtos, palavras-chave em destaque)."""
    leg = plano.get("legendas", {})
    corr = {_limpa(k): v for k, v in leg.get("correcoes", {}).items()}
    tirar = {_limpa(x) for x in leg.get("remover", ["tá", "né"])}
    realce = {_limpa(x) for x in leg.get("realce", [])}
    ps = []
    for w in palavras:
        chave = _limpa(w["p"])
        if chave in tirar:
            if ps and w["p"][-1:] in ".?!":
                ps[-1]["p"] = ps[-1]["p"].rstrip(",") + w["p"][-1]
            continue
        texto = w["p"]
        if chave in corr:
            pont = texto[-1] if texto[-1:] in ",.?!" else ""
            texto = corr[chave] + pont
        ps.append({"t0": w["t0"], "t1": w["t1"], "p": texto})

    blocos, atual = [], []
    for k, w in enumerate(ps):
        atual.append(w)
        prox = ps[k + 1] if k + 1 < len(ps) else None
        chars = len(" ".join(x["p"] for x in atual))
        if (prox is None or len(atual) >= 3 or chars >= 16 or w["p"][-1:] in ",.?!"
                or prox["t0"] - w["t1"] > 0.35):
            blocos.append(atual)
            atual = []

    def tempo(t):
        return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"

    linhas = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {largura}", f"PlayResY: {altura}", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
        "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: L,Inter,66,&H00FFFFFF,&H00FFFFFF,&H00241B0E,&H96000000,-1,0,0,0,100,100,0,0,1,7,3,2,{ml},{mr},"
        f"{altura - base},1", "",
        "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for j, b in enumerate(blocos):
        t0 = b[0]["t0"]
        t1 = blocos[j + 1][0]["t0"] if j + 1 < len(blocos) else b[-1]["t1"] + 0.4
        t1 = min(t1, b[-1]["t1"] + 0.6)
        partes = []
        for w in b:
            txt = w["p"].replace("{", "(").replace("}", ")")
            partes.append("{\\c&H50BEE8&}" + txt + "{\\c&HFFFFFF&}" if _limpa(w["p"]) in realce else txt)
        linhas.append(f"Dialogue: 0,{tempo(t0)},{tempo(t1)},L,,0,0,0,,{{\\fad(60,40)}}" + " ".join(partes))
    with open(caminho, "w", encoding="utf-8") as f:
        f.write("\n".join(linhas) + "\n")
    return caminho


def enquadrar(cfg, vw, vh):
    """Zoom opcional no vídeo: {"zoom": 1.3, "foco_y": 0.6} (0 = topo, 1 = base)."""
    z = float(cfg.get("zoom", 1))
    if z <= 1.001:
        return ""
    w, h = int(vw / z) // 2 * 2, int(vh / z) // 2 * 2
    y = int(min(max(vh * float(cfg.get("foco_y", 0.5)) - h / 2, 0), vh - h))
    return f"crop={w}:{h}:{(vw - w) // 2}:{y},scale={vw}:{vh}:flags=lanczos,"


# ---------------------------------------------------------------- montagem
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada")
    ap.add_argument("plano")
    ap.add_argument("-o", "--saida")
    ap.add_argument("--formato", choices=["16x9", "9x16"], default="16x9")
    ap.add_argument("--palavras", help="JSON de palavras do transcrever.py: liga as legendas")
    ap.add_argument("--sem-limpeza-audio", action="store_true", help="não reduz ruído/vento")
    a = ap.parse_args()

    with open(a.plano, encoding="utf-8") as f:
        plano = json.load(f)
    total = duracao(a.entrada)
    saida = a.saida or os.path.splitext(a.entrada)[0] + "_editado.mp4"
    pasta = tempfile.mkdtemp(prefix="painel_")
    try:
        cel = a.formato == "9x16"
        vw, vh, vx, vy = (CVW, CVH, CVX, CVY) if cel else (VW, VH, VX, VY)
        (fundo_celular if cel else fundo)(plano).save(os.path.join(pasta, "fundo.png"))
        inicios = [e["inicio"] for e in plano["etapas"]]
        if plano.get("resumo"):
            inicios.append(plano["resumo"]["inicio"])
        quadros = []
        for i, ini in enumerate(inicios):
            fim = inicios[i + 1] if i + 1 < len(inicios) else total
            png = os.path.join(pasta, f"q{i}.png")
            (quadro_celular if cel else quadro_etapa)(plano, i).save(png)
            quadros.append((png, ini, fim))

        entradas = ["-loop", "1", "-framerate", str(FPS), "-t", f"{total:.3f}", "-i", os.path.join(pasta, "fundo.png"),
                    "-i", a.entrada,
                    "-loop", "1", "-framerate", str(FPS), "-t", f"{total:.3f}", "-i", mascara_video(pasta, vw, vh)]
        filtros = [
            f"[1:v]scale={vw}:{vh}:force_original_aspect_ratio=increase,crop={vw}:{vh},"
            + enquadrar(plano.get("video", {}), vw, vh) +
            "eq=contrast=1.04:saturation=1.08,format=rgba[vid]",
            "[2:v]format=gray[msk]",
            "[vid][msk]alphamerge[vr]",
            f"[0:v][vr]overlay={vx}:{vy}:shortest=1[b0]",
        ]
        rot = "b0"
        for k, (png, ini, fim) in enumerate(quadros):
            entradas += ["-loop", "1", "-framerate", str(FPS), "-t", f"{total:.3f}", "-i", png]
            idx = entradas.count("-i") - 1
            fade = 0.3
            filtros.append(f"[{idx}:v]format=rgba,fade=t=in:st={ini:.3f}:d={fade}:alpha=1[q{k}]")
            filtros.append(f"[{rot}][q{k}]overlay=enable='between(t,{ini:.3f},{fim:.3f})'[b{k + 1}]")
            rot = f"b{k + 1}"
        if a.palavras:
            with open(a.palavras, encoding="utf-8") as f:
                palavras = json.load(f)
            ass = legendas_ass(palavras, plano, os.path.join(pasta, "leg.ass"),
                               *((CL, CA, LEG_Y, 90, 90) if cel else (L, A, VY + VH - 170, VX + 20, L - VX - VW + 20)))
            filtros.append(f"[{rot}]subtitles={ass}[leg]")
            rot = "leg"
        limpeza = "" if a.sem_limpeza_audio else "highpass=f=120,afftdn=nf=-25,"
        filtros.append(f"[1:a]{limpeza}acompressor=threshold=-20dB:ratio=3:attack=5:release=80,"
                       "loudnorm=I=-14:TP=-1.5:LRA=11[a]")
        rodar(["ffmpeg", "-y", "-v", "error", *entradas, "-filter_complex", ";".join(filtros),
               "-map", f"[{rot}]", "-map", "[a]", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium",
               "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
               "-movflags", "+faststart", "-t", f"{total:.3f}", saida])
    finally:
        shutil.rmtree(pasta, ignore_errors=True)
    print(f"Pronto: {saida}")


if __name__ == "__main__":
    main()
