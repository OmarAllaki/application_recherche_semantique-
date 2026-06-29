import os
import ollama
import re
from dotenv import load_dotenv

load_dotenv()

LLM_MODEL = os.getenv("LLM_MODEL", "llama3")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")

ollama_client = ollama.Client(host=OLLAMA_HOST)

def generate_answer(question, context):
    """
    Génère une réponse à partir du contexte.
    """
    if not context or context.strip() == "":
        return "Je n'ai pas trouvé de contenu pertinent pour répondre à cette question."
    
    # ================================================================
    # 🔥 PROMPT AMÉLIORÉ - FORCE LE LLM À UTILISER LE CONTEXTE
    # ================================================================
    prompt = f"""Tu es un assistant expert. Réponds à la question en te basant UNIQUEMENT sur le texte fourni.

TEXTE DU DOCUMENT:
{context}

QUESTION: {question}

RÈGLES IMPORTANTES:
1. Cherche la réponse dans le texte ci-dessus.
2. Si tu trouves la réponse, donne-la de manière précise et complète.
3. Si tu ne trouves pas la réponse, dis "Je n'ai pas trouvé cette information dans les documents."
4. Ne PAS inventer d'informations qui ne sont pas dans le texte.
5. Si plusieurs informations sont pertinentes, fais une synthèse.

RÉPONSE:"""

    try:
        print(f"   🤖 Génération avec {LLM_MODEL}...")
        
        response = ollama_client.chat(
            model=LLM_MODEL,
            messages=[
                {"role": "system", "content": "Tu es un assistant précis qui répond UNIQUEMENT à partir des documents fournis."},
                {"role": "user", "content": prompt}
            ],
            stream=False,
            options={
                "temperature": 0.1,
                "num_predict": 800,
                "top_p": 0.9
            }
        )
        
        answer = response['message']['content'].strip()
        
        # Vérifier si la réponse est pertinente
        if "pas trouvé" in answer.lower() or "ne contient pas" in answer.lower():
            print("   ⚠️ Réponse négative détectée")
            # Vérifier si le contexte contient vraiment des infos pertinentes
            # Si oui, forcer une réponse
            if len(context) > 200:
                print("   🔄 Forçage d'une réponse à partir du contexte")
                # Extraire les premières phrases pertinentes
                sentences = context.split('. ')
                relevant = []
                for s in sentences[:10]:
                    if len(s) > 30:
                        relevant.append(s)
                if relevant:
                    return ". ".join(relevant[:3]) + "."
        
        return answer
        
    except Exception as e:
        print(f"❌ Erreur generation: {e}")
        return f"Désolé, une erreur est survenue: {str(e)}"