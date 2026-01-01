import { useEffect, useState } from "react";
import { fetchModels } from "../api";

export default function ModelSelector({ onChange }) {
  const [models, setModels] = useState([]);

  useEffect(() => {
    fetchModels().then((data) => {
      setModels(data.models || []);
    });
  }, []);

  return (
    <select
      onChange={(e) => onChange(e.target.value)}
      style={{
        padding: "6px",
        background: "#111",
        color: "#fff",
        border: "1px solid #333",
      }}
    >
      {models.map((m) => (
        <option key={m.name} value={m.name}>
          {m.name}
        </option>
      ))}
    </select>
  );
}
