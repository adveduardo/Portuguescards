#!/usr/bin/env python3
"""Coloca uma música de fundo suave, gerada aqui (sem direitos autorais), no vídeo.

A trilha é um lo-fi calmo (piano elétrico em arpejo, pad, baixo e batida leve).
Ela fica baixa e abaixa sozinha quando há voz (ducking), com entrada e saída suaves.

Uso:
  python3 musica.py video.mp4 -o video_com_musica.mp4 [--volume -16] [--bpm 78] [--semente 3]
"""
import argparse
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from editar import duracao  # noqa: E402

SR = 44100
# acordes (MIDI): Cmaj7 - Am7 - Fmaj7 - G6, um clima leve e "de estudo"
ACORDES = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]]


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def envelope(n, ataque, queda):
    t = np.arange(n) / SR
    return np.minimum(1, t / ataque) * np.exp(-t / queda)


def epiano(f, dur, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    mod = np.sin(2 * np.pi * f * t) * np.exp(-t * 4) * 1.0             # timbre de piano elétrico (FM suave)
    som = np.sin(2 * np.pi * f * t + mod) + 0.25 * np.sin(2 * np.pi * f * 2 * t)
    return som * envelope(n, 0.012, 0.9) * vel


def pad(notas, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    som = np.zeros(n)
    for nota in notas:
        for desafina in (-0.12, 0.12):
            f = hz(nota + 12) * 2 ** (desafina / 12)
            som += np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    env = np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.8).clip(0)
    return som * env / (len(notas) * 2)


def bumbo(dur=0.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def chimbal(rng, dur=0.06):
    n = int(dur * SR)
    ruido = rng.standard_normal(n)
    ruido = np.diff(np.diff(ruido, prepend=0), prepend=0)           # só os agudos
    return ruido * np.exp(-np.arange(n) / SR * 90) * 0.012


def gerar(total, bpm, semente):
    rng = np.random.default_rng(semente)
    batida = 60 / bpm
    compasso = batida * 4
    n = int((total + 2) * SR)
    mix = np.zeros(n)

    def soma(sinal, inicio, ganho=1.0):
        i = max(0, int(inicio * SR))
        if i >= n:
            return
        j = min(n, i + len(sinal))
        mix[i:j] += sinal[: j - i] * ganho

    t, k = 0.0, 0
    while t < total + 1:
        acorde = ACORDES[k % len(ACORDES)]
        dur = compasso * 2
        soma(pad(acorde, dur), t, 0.22)
        soma(epiano(hz(acorde[0] - 12), dur, 0.9), t, 0.30)                 # baixo
        soma(epiano(hz(acorde[0] - 12), dur, 0.6), t + compasso + batida * 2, 0.18)
        notas = acorde[1:] + [acorde[0] + 12, acorde[2] + 12]
        for c in range(int(dur / (batida / 2))):                            # arpejo em colcheias
            if rng.random() < 0.78:
                nota = notas[(c * 3 + k) % len(notas)] + 12
                atraso = rng.normal(0, 0.008)                               # toque humano
                soma(epiano(hz(nota), 1.2, rng.uniform(0.5, 0.85)), t + c * batida / 2 + atraso, 0.16)
        for b in range(int(dur / batida)):                                  # batida leve
            if b % 4 in (0, 2) or (b % 8 == 7 and rng.random() < 0.5):
                soma(bumbo(), t + b * batida, 0.30)
            soma(chimbal(rng), t + b * batida + batida / 2, 0.5)
        t += dur
        k += 1

    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    fade = int(2.5 * SR)
    mix[:fade] *= np.linspace(0, 1, fade)
    mix[-fade:] *= np.linspace(1, 0, fade)
    esq = mix + 0.15 * np.roll(mix, int(0.012 * SR))                        # estéreo simples
    dir_ = mix + 0.15 * np.roll(mix, int(0.019 * SR))
    est = np.stack([esq, dir_], 1)
    return (est / np.max(np.abs(est)) * 0.9 * 32767).astype(np.int16)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("entrada")
    ap.add_argument("-o", "--saida")
    ap.add_argument("--volume", type=float, default=-16, help="volume da música em dB (mais negativo = mais baixo)")
    ap.add_argument("--bpm", type=float, default=78)
    ap.add_argument("--semente", type=int, default=3, help="muda a melodia")
    ap.add_argument("--so-trilha", help="só salva a trilha (.wav) e sai")
    a = ap.parse_args()

    total = duracao(a.entrada)
    trilha = gerar(total, a.bpm, a.semente)
    pasta = tempfile.mkdtemp(prefix="musica_")
    wav = a.so_trilha or os.path.join(pasta, "trilha.wav")
    with wave.open(wav, "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(trilha.tobytes())
    if a.so_trilha:
        print(f"Trilha: {wav}")
        return

    saida = a.saida or os.path.splitext(a.entrada)[0] + "_musica.mp4"
    filtro = (
        "[1:a]lowpass=f=6000,aecho=0.8:0.5:60|110:0.25|0.15,"            # leve ambiência
        f"volume={a.volume}dB[mus];"
        "[0:a]asplit=2[voz][chave];"
        "[mus][chave]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[musd];"
        "[voz][musd]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]"
    )
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", a.entrada, "-i", wav, "-filter_complex", filtro,
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", saida], check=True)
    os.remove(wav)
    os.rmdir(pasta)
    print(f"Pronto: {saida}")


if __name__ == "__main__":
    main()
