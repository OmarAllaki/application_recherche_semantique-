import os
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed
from dotenv import load_dotenv

load_dotenv()

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
MODEL = os.getenv("OLLAMA_MODEL", "nomic-embed-text")

class EmbeddingEngine:
    def __init__(self):
        self.url = f"{OLLAMA_HOST}/api/embeddings"
        self.model = MODEL
        self.expected_dimension = None

    def embed(self, text):
        try:
            response = requests.post(
                self.url,
                json={"model": self.model, "prompt": text},
                timeout=30
            )
            response.raise_for_status()
            data = response.json()
            embedding = data.get("embedding")
            if not embedding:
                raise ValueError("Aucun vecteur retourné")
            if self.expected_dimension is None:
                self.expected_dimension = len(embedding)
                print(f"🔍 Dimension du vecteur : {self.expected_dimension}")
            return embedding
        except requests.exceptions.Timeout:
            print(f"⚠️ Timeout Ollama, utilisation de vecteur vide")
            return None
        except requests.exceptions.ConnectionError:
            print(f"⚠️ Ollama non disponible, utilisation de vecteur vide")
            return None
        except Exception as e:
            print(f"⚠️ Erreur embedding: {e}")
            return None

    def embed_batch(self, texts, batch_size=100, max_workers=32):
        """Génère des embeddings en lot avec traitement parallèle pour accélérer"""
        embeddings = [None] * len(texts)
        total = len(texts)
        
        def process_chunk(index_text):
            index, text = index_text
            try:
                return index, self.embed(text)
            except Exception as e:
                print(f"⚠️ Erreur embedding pour chunk {index}: {e}")
                return index, None
        
        # Traitement parallèle des chunks avec plus de workers pour la vitesse
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = []
            for i in range(0, total, batch_size):
                batch = texts[i:i + batch_size]
                batch_indices = list(range(i, min(i + batch_size, total)))
                batch_pairs = list(zip(batch_indices, batch))
                
                batch_futures = executor.map(process_chunk, batch_pairs)
                futures.extend(batch_futures)
                
                # Afficher la progression
                if (i + batch_size) % 50 == 0 or (i + batch_size) >= total:
                    print(f"   📊 {min(i + batch_size, total)}/{total} chunks traités")
            
            # Collecter les résultats
            for index, embedding in futures:
                if index < len(embeddings):
                    embeddings[index] = embedding
        
        return embeddings

embedding_engine = EmbeddingEngine()

def test_ollama():
    try:
        vec = embedding_engine.embed("health check")
        print(f"✅ Ollama embeddings OK (dimension {len(vec)})")
    except Exception as exc:
        print(f"⚠️ Ollama indisponible : {exc}")