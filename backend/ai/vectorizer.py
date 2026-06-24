import sys, json
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-mpnet-base-v2')

if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(1)
    file_path = sys.argv[1]
    
    with open(file_path, 'r', encoding='utf-8') as f:
        text = f.read()
    
    # Correction : assurer que le vecteur est une liste pure
    vector = model.encode(text).tolist()
    print(json.dumps(vector))