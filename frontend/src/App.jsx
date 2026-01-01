import { useState } from "react";
import Chat from "./components/Chat";
import ModelSelector from "./components/ModelSelector";

export default function App() {
  const [model, setModel] = useState("llama3.1:latest");
  const [sessions, setSessions] = useState({});
  const [current, setCurrent] = useState(null);

  const newChat = () => {
    const id = crypto.randomUUID();
    setSessions((s) => ({ ...s, [id]: [] }));
    setCurrent(id);
  };

  // ✅ SAFE message setter
  const setCurrentMessages = (updater) => {
    setSessions((prev) => {
      const currentMessages = prev[current] || [];

      const nextMessages =
        typeof updater === "function"
          ? updater(currentMessages)
          : updater;

      return {
        ...prev,
        [current]: nextMessages,
      };
    });
  };

  return (
    <div className="app">
      <header>
        <button onClick={newChat}>➕ New Chat</button>
        <ModelSelector onChange={setModel} />
      </header>

      {current ? (
        <Chat
          model={model}
          messages={sessions[current] || []}
          setMessages={setCurrentMessages}
        />
      ) : (
        <p style={{ padding: 20 }}>Start a new chat</p>
      )}
    </div>
  );
}
