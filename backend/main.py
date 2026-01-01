from fastapi import FastAPI, UploadFile, File
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests, os, json, uuid
from dotenv import load_dotenv
import base64

from database import SessionLocal, Chat, init_db
from voice import speech_to_text, text_to_speech
from rag.query import query_rag
from rag.ingest import ingest_pdf

# ---------- ENV ----------
load_dotenv()
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "llama3.1")

# ---------- APP ----------
app = FastAPI(
    title="Local LLM Backend",
    description="GPU-accelerated local LLM backend",
    version="1.0"
)

# ---------- CORS ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:1420",
        "tauri://localhost",
        "http://tauri.localhost"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- INIT ----------
init_db()

# ---------- SCHEMA ----------
class ChatRequest(BaseModel):
    prompt: str
    model: str | None = DEFAULT_MODEL

# ---------- STREAM ----------
def ollama_stream(payload):
    full = ""
    with requests.post(
        f"{OLLAMA_URL}/api/generate",
        json=payload,
        stream=True,
        timeout=600
    ) as r:
        r.raise_for_status()
        for line in r.iter_lines():
            if line:
                data = json.loads(line.decode())
                if "response" in data:
                    token = data["response"]
                    full += token
                    yield token

    db = SessionLocal()
    db.add(Chat(prompt=payload["prompt"], response=full))
    db.commit()
    db.close()

# ---------- ROUTES ----------

@app.post("/chat/stream")
def chat_stream(req: ChatRequest):
    payload = {
        "model": req.model,
        "prompt": req.prompt,
        "stream": True,
        "options": {
            "num_gpu": 35,
            "num_ctx": 2048,
            "temperature": 0.7
        }
    }
    return StreamingResponse(ollama_stream(payload), media_type="text/plain")

@app.post("/chat")
def chat(req: ChatRequest):
    payload = {
        "model": req.model,
        "prompt": req.prompt,
        "stream": False
    }
    r = requests.post(f"{OLLAMA_URL}/api/generate", json=payload, timeout=300)
    response = r.json()["response"]

    db = SessionLocal()
    db.add(Chat(prompt=req.prompt, response=response))
    db.commit()
    db.close()

    return {"response": response}

@app.post("/voice/stt")
async def voice_stt(file: UploadFile = File(...)):
    path = f"/tmp/{uuid.uuid4()}.wav"
    with open(path, "wb") as f:
        f.write(await file.read())
    return {"text": speech_to_text(path)}

@app.post("/voice/tts")
def voice_tts(text: str):
    return FileResponse(text_to_speech(text), media_type="audio/wav")

@app.post("/rag/upload")
async def rag_upload(file: UploadFile = File(...)):
    path = f"/tmp/{file.filename}"
    with open(path, "wb") as f:
        f.write(await file.read())
    ingest_pdf(path)
    return {"status": "indexed"}

@app.post("/rag/voice")
async def rag_voice(file: UploadFile = File(...)):
    path = f"/tmp/{uuid.uuid4()}.wav"
    with open(path, "wb") as f:
        f.write(await file.read())

    question = speech_to_text(path)
    context = query_rag(question)

    payload = {
        "model": DEFAULT_MODEL,
        "prompt": f"Context:\n{context}\n\nQuestion:\n{question}",
        "stream": False
    }
    r = requests.post(f"{OLLAMA_URL}/api/generate", json=payload, timeout=300)
    answer = r.json()["response"]

    audio = text_to_speech(answer)
    return {"question": question, "answer": answer, "audio": audio}

import base64

@app.post("/vision/chat")
async def vision_chat(
    file: UploadFile = File(...),
    prompt: str = "",
    model: str = "qwen3-vl:4b"
):
    # Read image
    image_bytes = await file.read()
    image_base64 = base64.b64encode(image_bytes).decode("utf-8")

    payload = {
        "model": model,
        "prompt": prompt,
        "images": [image_base64],
        "stream": False
    }

    r = requests.post(
        f"{OLLAMA_URL}/api/generate",
        json=payload,
        timeout=600
    )
    r.raise_for_status()

    return {
        "response": r.json()["response"]
    }



@app.get("/models")
def models():
    return requests.get(f"{OLLAMA_URL}/api/tags").json()

@app.get("/history")
def history():
    db = SessionLocal()
    chats = db.query(Chat).all()
    db.close()
    return [{"id": c.id, "prompt": c.prompt, "response": c.response} for c in chats]

@app.get("/")
def root():
    return {"status": "backend running"}
