from exceptions import ConfigurationError, VectorStoreError
from clients.supabase_client import get_supabase

INSERT_BATCH_SIZE = 100     # each row carries 1536 numbers, so one request for a long document gets too big

# This function is to store embeddings in Supabase (chunks table).
def insert_embeddings(user_id, document_id, chunks, embeddings):

    rows = [{
            "user_id": str(user_id),
            "document_id": document_id,
            "chunk_index": i,
            "content": chunk,
            "embedding": embedding}
            for i, (chunk, embedding) in enumerate(zip(chunks, embeddings))]        

    try:
        # If a later batch fails the document never becomes 'ready', and match_chunks only reads ready ones.
        for start in range(0, len(rows), INSERT_BATCH_SIZE):
            get_supabase().table("chunks").insert(rows[start: start + INSERT_BATCH_SIZE]).execute()
    except ConfigurationError:
        raise
    except Exception as e:
        raise VectorStoreError("The document could not be saved right now. Please try again in a moment.") from e
    return len(chunks)
# This function is to search the embedding in Supabase, it will take the query vector as input and return the top (n_results) closest documents.
def search_embedding(query_embedding, n_results, user_id, threshold) :

    try:
        rows = get_supabase().rpc("match_chunks",{
            "query_embedding":query_embedding,
            "match_user_id":str(user_id),
            "max_distance":threshold,
            "match_count": n_results
        }).execute()
    except ConfigurationError:
        raise
    except Exception as e:
        raise VectorStoreError("Your documents could not be searched right now. Please try again in a moment.") from e

    # rephrase it same as last version result (distance, document, and metadata{})
    return  [{"distance": r["distance"], 
              "document": r["content"],
              "metadata": {"source": r["file_name"], 
                "document_id": r["document_id"],
                "chunk_index": r["chunk_index"]}
            } for r in rows.data]
