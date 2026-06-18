import sys
import json
import os
import warnings
from sentence_transformers import SentenceTransformer


os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
warnings.filterwarnings("ignore")


try:
    
    model = SentenceTransformer('all-mpnet-base-v2')
except Exception as e:
    print(json.dumps({"error": f"Erreur de chargement du modèle: {str(e)}"}))
    sys.exit(1)

def get_embedding(file_path):
    """Lit le texte depuis le fichier temporaire et génère son vecteur."""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            text = f.read()
        
       
        embedding = model.encode(text)
        return embedding.tolist()
    except Exception as e:
       
        return {"error": f"Erreur lors de la lecture ou vectorisation: {str(e)}"}

if __name__ == "__main__":
   
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Aucun fichier fourni"}))
        sys.exit(1)
    
    file_path = sys.argv[1]
    
   
    result = get_embedding(file_path)
    print(json.dumps(result))