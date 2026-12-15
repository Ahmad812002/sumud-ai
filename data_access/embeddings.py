from dotenv import load_dotenv
from exceptions import VectorStoreError
from clients.supabase_client import get_supabase



load_dotenv()

# This function is to store embeddings in Supabase (chunks table).
def insert_embeddings(user_id, document_id, chunks, embeddings):

    supabase = get_supabase()

    try:
        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            rows = [{"user_id": str(user_id), 
                    "document_id": document_id, 
                    "chunk_index": i, 
                    "content": chunk, 
                    "embedding": embedding
                    }]
        supabase.table("chunks").insert(rows).execute()

    except Exception as e:
        raise VectorStoreError("Could not store the document chunks") from e
    return len(chunks)
# This function is to search the embedding in ChromaDB, it will take the query vector as input and return the top 3 closest documents.
def search_embedding(query_embedding, n_results, user_id, threshold) :

    try:
        rows = get_supabase().rpc("match_chunks",{
            "query_embedding":query_embedding,
            "match_user_id":str(user_id),
            "max_distance":threshold,
            "match_count": n_results
        }).execute()
    except Exception as e:
        raise VectorStoreError("Error occurred while searching embedding") from e

    # rephrase it same as last version result (distance, document, and metadata{})
    return  [{"distance": r["distance"], 
              "document": r["content"],
              "metadata": {"source": r["file_name"], 
                "document_id": r["document_id"],
                "chunk_index": r["chunk_index"]}
            } for r in rows.data]