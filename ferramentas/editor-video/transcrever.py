#!/usr/bin/env python3
"""Transcreve a gravação (tempos da gravação original), para montar o plano dos cartões.

Uso: python3 transcrever.py gravacao.mp4 [-o gravacao.txt] [--modelo small]
Precisa de: pip install faster-whisper (o modelo é baixado do Hugging Face na 1ª vez).
"""
import argparse
import os
import subprocess

import numpy as np
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument("entrada")
ap.add_argument("-o", "--saida")
ap.add_argument("--modelo", default="small")
ap.add_argument("--palavras", help="salva também um JSON com o tempo de cada palavra (para legendas)")
a = ap.parse_args()

# decodifica com o ffmpeg (evita incompatibilidades da biblioteca av)
bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", a.entrada, "-af", "highpass=f=120,afftdn", "-ac", "1", "-ar", "16000",
                        "-f", "s16le", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(bruto, np.int16).astype(np.float32) / 32768
modelo = WhisperModel(a.modelo, device="cpu", compute_type="int8")
trechos, _ = modelo.transcribe(audio, language="pt", word_timestamps=True,
                               condition_on_previous_text=False)
trechos = list(trechos)
saida = a.saida or os.path.splitext(a.entrada)[0] + ".txt"
with open(saida, "w", encoding="utf-8") as f:
    for t in trechos:
        linha = f"[{t.start:7.1f} - {t.end:7.1f}] {t.text.strip()}"
        print(linha)
        f.write(linha + "\n")
print(f"Transcrição: {saida}")
if a.palavras:
    import json
    lista = [{"t0": round(w.start, 2), "t1": round(w.end, 2), "p": w.word.strip()}
             for t in trechos for w in (t.words or [])]
    with open(a.palavras, "w", encoding="utf-8") as f:
        json.dump(lista, f, ensure_ascii=False, indent=0)
    print(f"Palavras: {a.palavras}")
