import { useState } from "react";
import { streamChat, textToSpeech, visionChat } from "../api";

import Message from "./Message";
import VoiceButton from "./VoiceButton";

export default function Chat({ model, messages, setMessages }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);

  const send = async () => {
    if (!prompt.trim() && !image) return;

    // USER MESSAGE
    setMessages((prev) => [
      ...prev,
      { role: "user", text: image ? `${prompt} 🖼` : prompt },
    ]);

    setPrompt("");
    setLoading(true);

    // =========================
    // 🧠 VISION MODE
    // =========================
    if (image) {
      try {
        const res = await visionChat(prompt, image, model);

        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: res.response },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: "❌ Vision failed" },
        ]);
      }

      setImage(null);
      setLoading(false);
      return;
    }

    // =========================
    // 💬 STREAMING TEXT CHAT
    // =========================
    let response = "";

    setMessages((prev) => [...prev, { role: "assistant", text: "" }]);

    await streamChat(prompt, model, (token) => {
      response += token;
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: "assistant",
          text: response,
        };
        return copy;
      });
    });

    setLoading(false);

    // =========================
    // 🔊 AUTO TTS
    // =========================
    try {
      const audioUrl = await textToSpeech(response);
      new Audio(audioUrl).play();
    } catch {
      console.warn("TTS failed");
    }
  };

  return (
    <div className="chat">
      {/* Messages */}
      <div className="messages">
        {messages.map((m, i) => (
          <Message key={i} role={m.role} text={m.text} />
        ))}
        {loading && <p>Thinking…</p>}
      </div>

      {/* Input */}
      <div className="input">
        <VoiceButton onText={(t) => setPrompt(t)} />

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files[0])}
        />

        {image && <span>🖼 {image.name}</span>}

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask anything…"
        />

        <button onClick={send}>Send</button>
      </div>
    </div>
  );
}
