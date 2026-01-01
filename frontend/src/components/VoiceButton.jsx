import { speechToText } from "../api";

export default function VoiceButton({ onText }) {
  const record = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      let chunks = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.start();

      setTimeout(() => recorder.stop(), 4000);

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const text = await speechToText(blob);
        onText(text);
        stream.getTracks().forEach((t) => t.stop());
      };
    } catch (err) {
      alert("Microphone permission denied");
      console.error(err);
    }
  };

  return <button onClick={record}>🎤</button>;
}
