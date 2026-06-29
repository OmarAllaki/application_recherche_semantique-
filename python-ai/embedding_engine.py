import os
import ollama
import concurrent.futures
from dotenv import load_dotenv

load_dotenv()

OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "nomic-embed-text")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")

ollama_client = ollama.Client(host=OLLAMA_HOST)

def get_embedding(text):
    try:
        return ollama_client.embeddings(model=OLLAMA_MODEL, prompt=text)['embedding']
    except Exception as e:
        print(f"   ❌ Erreur embedding: {e}")
        return [0.0] * 768

def get_embeddings_batch(texts, max_workers=4):
    total = len(texts)
    print(f"   🧠 {total} embeddings avec {max_workers} threads...")
    embeddings = []
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {executor.submit(get_embedding, text): i for i, text in enumerate(texts)}
        for i, future in enumerate(concurrent.futures.as_completed(futures)):
            try:
                embeddings.append(future.result(timeout=60))
            except Exception as e:
                print(f"   ❌ Erreur chunk {i}: {e}")
                embeddings.append([0.0] * 768)
            if (i + 1) % 10 == 0 or i + 1 == total:
                print(f"   ⏳ {i+1}/{total}")
    
    return embeddings

def test_ollama():
    try:
        ollama_client.embeddings(model=OLLAMA_MODEL, prompt="test")
        print(f"✅ Ollama connecté avec {OLLAMA_MODEL}")
        return True
    except Exception as e:
        print(f"❌ Ollama: {e}")
        return False