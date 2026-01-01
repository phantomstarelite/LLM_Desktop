export default function VoiceRagButton({ onAnswer }) {
  const ask = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const media = new MediaRecorder(stream);
    let chunks = [];
    media.ondataavailable = e => chunks.push(e.data);
    media.start();
    setTimeout(() => media.stop(), 3000);

    media.onstop = async () => {
      const blob = new Blob(chunks, { type: "audio/wav" });
      const form = new FormData();
      form.append("file", blob, "voice.wav");

      const res = await fetch("http://127.0.0.1:8000/rag/voice", {
        method: "POST",
        body: form
      });
      const data = await res.json();

      // Play TTS
      const audio = new Audio(`file://${data.audio}`);
      audio.play();

      onAnswer(data.question, data.answer);
    };
  };

  return <button onClick={ask}>🎤 Ask PDF</button>;
}
