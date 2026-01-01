from faster_whisper import WhisperModel
from TTS.api import TTS
import tempfile, os

import re

def clean_text_for_tts(text: str) -> str:
    # Remove markdown and special symbols
    text = re.sub(r"[*_`#>-]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


_whisper = None
_tts = None

def get_whisper():
    global _whisper
    if _whisper is None:
        _whisper = WhisperModel("base", compute_type="int8")
    return _whisper

def get_tts():
    global _tts
    if _tts is None:
        _tts = TTS(
            model_name="tts_models/en/ljspeech/tacotron2-DDC",
            progress_bar=False,
            gpu=False
        )
    return _tts

def speech_to_text(audio_path: str) -> str:
    whisper = get_whisper()
    segments, _ = whisper.transcribe(audio_path)
    return " ".join(seg.text for seg in segments).strip()

def text_to_speech(text: str) -> str:
    tts = get_tts()
    text = clean_text_for_tts(text)

    fd, path = tempfile.mkstemp(suffix=".wav")
    os.close(fd)
    tts.tts_to_file(text=text, file_path=path)
    return path

