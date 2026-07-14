"""Local F5-TTS server for the AAC board.

Runs entirely on this machine. Exposes:
  GET  /voices        -> list of available voice presets
  POST /tts {text, voice} -> audio/wav bytes

Not meant to be exposed beyond localhost.
"""
import io
import json
from pathlib import Path

import soundfile as sf
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

from f5_tts.api import F5TTS

BASE_DIR = Path(__file__).parent
VOICES_DIR = BASE_DIR / "voices"

app = FastAPI(title="AAC F5-TTS server")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

tts = None
voice_manifest = []


@app.on_event("startup")
def load_model():
    global tts, voice_manifest
    voice_manifest = json.loads((VOICES_DIR / "manifest.json").read_text(encoding="utf-8"))
    print(f"[f5-tts] loading model (first run downloads the checkpoint, can take a while)...")
    tts = F5TTS()
    print(f"[f5-tts] model ready, {len(voice_manifest)} voices available")


class TTSRequest(BaseModel):
    text: str
    voice: str = "tingting"


@app.get("/voices")
def list_voices():
    return voice_manifest


@app.post("/tts")
def synthesize(req: TTSRequest):
    text = (req.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="text is required")

    voice_dir = VOICES_DIR / req.voice
    ref_wav = voice_dir / "ref.wav"
    ref_txt = voice_dir / "ref.txt"
    if not ref_wav.exists() or not ref_txt.exists():
        raise HTTPException(status_code=400, detail=f"unknown voice: {req.voice}")

    ref_text = ref_txt.read_text(encoding="utf-8").strip()

    # nfe_step=16 trades some quality for speed (~8-9s vs ~21s at the
    # default 32 on an M2); still far from instant, so this is only used
    # for the "speak full sentence" action, never per-tap word feedback.
    wav, sr, _ = tts.infer(
        ref_file=str(ref_wav),
        ref_text=ref_text,
        gen_text=text,
        nfe_step=16,
    )

    buf = io.BytesIO()
    sf.write(buf, wav, sr, format="WAV")
    return Response(content=buf.getvalue(), media_type="audio/wav")


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": tts is not None}
