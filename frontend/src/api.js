const BASE_URL = "http://127.0.0.1:8000";

// ---------- MODELS ----------
export async function fetchModels() {
  const res = await fetch(`${BASE_URL}/models`);
  return res.json();
}

// ---------- STREAMING CHAT (FIXED) ----------
export async function streamChat(prompt, model, onToken) {
  const res = await fetch(`${BASE_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, model }),
  });

  if (!res.body) {
    throw new Error("No response body from backend");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    // 🔥 THIS IS THE FIX
    const chunk = decoder.decode(value, { stream: true });
    if (chunk) onToken(chunk);
  }
}

// ---------- VOICE STT ----------
export async function speechToText(blob) {
  const form = new FormData();
  form.append("file", blob, "voice.wav");

  const res = await fetch(`${BASE_URL}/voice/stt`, {
    method: "POST",
    body: form,
  });

  const data = await res.json();
  return data.text;
}

// ---------- VOICE TTS ----------
export async function textToSpeech(text) {
  const res = await fetch(
    `${BASE_URL}/voice/tts?text=${encodeURIComponent(text)}`,
    { method: "POST" }
  );

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// --------------VISION CHAT----------
export async function visionChat(prompt, image, model) {
  const form = new FormData();
  form.append("file", image);
  form.append("prompt", prompt);
  form.append("model", model);

  const res = await fetch("http://127.0.0.1:8000/vision/chat", {
    method: "POST",
    body: form,
  });

  if (!res.ok) throw new Error("Vision failed");

  return await res.json();
}
