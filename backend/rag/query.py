from langchain_community.vectorstores import FAISS
from langchain_community.embeddings import HuggingFaceEmbeddings

embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

DB_PATH = "rag/store"

def query_rag(question: str) -> str:
    db = FAISS.load_local(DB_PATH, embeddings)
    docs = db.similarity_search(question, k=3)
    return "\n".join(d.page_content for d in docs)
