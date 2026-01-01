export default function FileUpload() {
  const upload = async (file) => {
    const form = new FormData();
    form.append("file", file);

    await fetch("http://127.0.0.1:8000/rag/upload", {
      method: "POST",
      body: form,
    });

    alert("Document indexed for RAG");
  };

  return (
    <input
      type="file"
      accept=".pdf"
      onChange={(e) => upload(e.target.files[0])}
    />
  );
}
