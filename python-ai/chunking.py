import re

def chunk_document(text, max_chunk_size=2000, overlap=200):
    """
    Divise un texte en chunks avec chevauchement.
    """
    if not text:
        print("   ⚠️ Texte vide, aucun chunk généré")
        return []
    
    # Nettoyer le texte
    text = re.sub(r'\s+', ' ', text).strip()
    
    if len(text) < 50:
        print(f"   ⚠️ Texte trop court: {len(text)} caractères")
        return [text] if text else []
    
    chunks = []
    start = 0
    text_len = len(text)
    
    print(f"   📏 Texte: {text_len} caractères, chunk_size: {max_chunk_size}")
    
    while start < text_len:
        end = min(start + max_chunk_size, text_len)
        
        # Couper à la fin d'une phrase si possible
        if end < text_len:
            # Chercher la fin d'une phrase (. ! ?)
            search_positions = [
                text.rfind('. ', start, end),
                text.rfind('! ', start, end),
                text.rfind('? ', start, end),
                text.rfind('\n', start, end)
            ]
            best_pos = max(search_positions)
            if best_pos != -1 and best_pos > start + 50:
                end = best_pos + 1
        
        chunk = text[start:end].strip()
        
        if chunk and len(chunk) > 20:
            chunks.append(chunk)
            print(f"   ✅ Chunk {len(chunks)}: {len(chunk)} caractères")
        
        # Avancer avec chevauchement
        if end >= text_len:
            break
        start = end - overlap if end - overlap > start else end
        
        # Sécurité anti-boucle infinie
        if start <= 0:
            break
    
    # Si aucun chunk n'a été créé, prendre le texte entier
    if not chunks and text:
        print("   ⚠️ Aucun chunk valide, prise du texte entier")
        chunks = [text[:2000]]
    
    print(f"   📊 {len(chunks)} chunks générés")
    return chunks