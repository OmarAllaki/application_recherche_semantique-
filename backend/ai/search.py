import sys
import json
from sentence_transformers import SentenceTransformer

model = SentenceTransformer('all-mpnet-base-v2')

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps([]))
        sys.exit(1)
        
    query = sys.argv[1]
    vector = model.encode(query).tolist()
    print(json.dumps(vector))