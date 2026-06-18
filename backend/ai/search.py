import sys
import json
import warnings
from sentence_transformers import SentenceTransformer


warnings.filterwarnings("ignore")


model = SentenceTransformer('all-mpnet-base-v2')

def get_query_embedding(query):
    
    embedding = model.encode(query)
    return embedding.tolist()

if __name__ == "__main__":
   
    query = sys.argv[1]
    vector = get_query_embedding(query)
    print(json.dumps(vector))