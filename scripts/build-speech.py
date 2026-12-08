#!/usr/bin/env python3
"""Graba las frases de PokeAprendo con voz argentina (edge-tts es-AR-ElenaNeural)."""
import asyncio
import json
import re
import subprocess
import unicodedata
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
VOICE = "es-AR-ElenaNeural"
RATE = "-10%"
TRIM = (
    "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB:"
    "stop_periods=-1:stop_duration=0.28:stop_threshold=-42dB,"
    "areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-42dB,areverse"
)

PHRASES = [
    "Hola. Elegí un juego.",
    "Poke Aprendo",
    "Tocá para empezar",
    "Armar palabras",
    "Sumas",
    "Escribir",
    "¿Con qué letra empieza?",
    "¿Con qué sílaba empieza?",
    "Leer y elegir",
    "Decir la palabra",
    "Arrastrá las sílabas.",
    "Escuchá y escribí.",
    "Contá y tocá el número.",
    "Contá.",
    "Contá las figuras y tocá el número.",
    "Leé y tocá el dibujo.",
    "Decí esta palabra.",
    "Decí",
    "Todavía no. Seguí jugando.",
    "Todavía no tenés Pokémon. Jugá y juntá pokébolas.",
    "Tenés un Pokémon.",
    "Tenés",
    "Pokémon",
    "Mirá tus Pokémon.",
    "Solo para grandes.",
    "Diez pokébolas. ¡Un Pokémon!",
    "¡Buen trabajo! ¿Seguimos?",
    "¡Racha! Una pokébola más.",
    "Se abrió un nivel nuevo.",
    "¡Atrapaste a!",
    "Escuchá.",
    "Casi. Probá otra vez.",
    "Uy, no era. Dale de nuevo.",
    "Tranqui, intentá otra vez.",
    "No pasa nada. Otra vez.",
    "¡Muy bien!",
    "¡Genial!",
    "¡Bárbaro!",
    "¡Eso!",
    "¡Qué bien!",
    "¡Sos un crack!",
    "Mirá la que brilla.",
    "Casi. Escuchá otra vez.",
    "Es esta.",
    "Contemos juntos.",
    "Casi. Contá otra vez.",
    "Tocá el número.",
    "Este aparato no puede escuchar.",
    "Pedile a un grande el micrófono.",
    "No te escuché. Probá otra vez.",
    "No se pudo escuchar. Probá otra vez.",
    "Casi. Decí otra vez.",
    "Dijiste",
    "Empieza con",
    "Es la",
    "Son",
]

NUM = [
    "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
    "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho",
    "diecinueve", "veinte", "una",
]
BALL_NUM = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"]


def audio_key(text):
    value = unicodedata.normalize("NFC", str(text or "").lower())
    value = re.sub(r"[¡!¿?.,;:«»\"'’]", "", value)
    value = re.sub(r"\s+", " ", value).strip()
    return value


def ball_line(n):
    if n >= 10:
        return "Diez pokébolas. ¡Un Pokémon!"
    have = "Una" if n == 1 else BALL_NUM[n].capitalize()
    left = 10 - n
    falta = "Te falta una" if left == 1 else "Te faltan " + BALL_NUM[left]
    return have + " de diez pokébolas. " + falta + " para un Pokémon."


def slug(key):
    safe = key
    for src, dst in (("á", "a1"), ("é", "e1"), ("í", "i1"), ("ó", "o1"), ("ú", "u1"), ("ñ", "nh"), ("ü", "u2")):
        safe = safe.replace(src, dst)
    safe = re.sub(r"[^a-z0-9]+", "-", safe).strip("-")
    return (safe or "clip")[:90]


def load_bank():
    script = r"""
const fs = require('fs');
const window = {};
eval(fs.readFileSync('data/words.js', 'utf8'));
const words = window.PAWords.all.map((item) => item.say);
const syl = new Set();
window.PAWords.all.forEach((item) => item.syllables.forEach((part) => syl.add(part.toLowerCase())));
for (let level = 1; level <= 5; level += 1) {
  window.PAWords.syllables(level).forEach((part) => syl.add(part.toLowerCase()));
}
['á', 'é', 'í', 'ó', 'ú'].forEach((part) => syl.add(part));
console.log(JSON.stringify({ words, syllables: [...syl] }));
"""
    raw = subprocess.check_output(["node", "-e", script], cwd=ROOT, text=True)
    return json.loads(raw)


def collect():
    items = []
    for text in PHRASES:
        items.append(("phrases", text))
    for n in range(0, 11):
        items.append(("phrases", ball_line(n)))
    bank = load_bank()
    for text in bank["words"]:
        items.append(("words", text))
    for text in bank["syllables"]:
        items.append(("syllables", text))
    for text in NUM:
        items.append(("numbers", text))
    seen = {}
    unique = []
    for folder, text in items:
        key = audio_key(text)
        if not key or key in seen:
            continue
        seen[key] = folder
        unique.append((folder, key, text))
    return unique


async def synth(text, dest):
    tmp = dest.with_suffix(".raw.mp3")
    last = None
    for _ in range(4):
        try:
            communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
            await communicate.save(str(tmp))
            if tmp.stat().st_size < 400:
                raise RuntimeError("archivo corto")
            subprocess.check_call(
                ["ffmpeg", "-y", "-i", str(tmp), "-af", TRIM, "-ar", "24000", "-ac", "1", "-b:a", "48k", str(dest)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            tmp.unlink(missing_ok=True)
            if dest.stat().st_size < 300:
                raise RuntimeError("trim corto")
            return
        except Exception as error:
            last = error
            await asyncio.sleep(0.4)
    raise RuntimeError(f"{text}: {last}")


async def main():
    items = collect()
    sem = asyncio.Semaphore(6)
    done = 0
    manifest = {}

    async def one(folder, key, text):
        nonlocal done
        name = slug(key) + ".mp3"
        dest = ROOT / "audio" / folder / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        rel = f"audio/{folder}/{name}"
        async with sem:
            if not (dest.exists() and dest.stat().st_size > 300):
                await synth(text, dest)
        manifest[key] = rel
        done += 1
        if done % 25 == 0 or done == len(items):
            print(f"{done}/{len(items)}", flush=True)

    await asyncio.gather(*(one(folder, key, text) for folder, key, text in items))
    lines = [
        "/* Generado por scripts/build-speech.py. Voz: es-AR-ElenaNeural. */",
        "window.PA_AUDIO = {",
    ]
    for key in sorted(manifest):
        lines.append(f"  {json.dumps(key, ensure_ascii=False)}: {json.dumps(manifest[key])},")
    lines.append("};")
    lines.append("")
    (ROOT / "data" / "audio-manifest.js").write_text("\n".join(lines), encoding="utf-8")
    print("manifest", len(manifest), "files")


if __name__ == "__main__":
    asyncio.run(main())
