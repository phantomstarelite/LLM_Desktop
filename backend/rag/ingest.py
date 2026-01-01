from langchain_community.document_loaders import PyPDFLoader
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS

embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

DB_PATH = "rag/store"

def ingest_pdf(path: str):
    docs = PyPDFLoader(path).load()
    db = FAISS.from_documents(docs, embeddings)
    db.save_local(DB_PATH)
