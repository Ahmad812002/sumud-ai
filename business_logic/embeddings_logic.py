import exceptions
from data_access.embeddings import search_embedding, insert_embeddings
from data_access import document_reader
from clients.embedding_client import embed_texts
from config.settings import THRESHOLD, DEFAULT_N_RESULTS, CHUNK_SIZE, OVERLAP_SIZE



def chunk_text(text):
    # This function applies a simple chunking strategy based on a fixed character limit.
    chunks = []
    for i in range(0, len(text), CHUNK_SIZE - OVERLAP_SIZE): # Move back by overlap_size to create overlap
        chunks.append(text[i:i+CHUNK_SIZE])
    return chunks 

def find_relevant_chunks(user_id, query_vector: list[float], n_results=DEFAULT_N_RESULTS, threshold=THRESHOLD):
    relative_chunks = search_embedding(
                            query_vector,
                            n_results,
                            user_id,
                            threshold
                        )
    return relative_chunks
    
def process_before_store_embedding(file_path, user_id, document_id, file_name):
    text_document = document_reader.read_document(file_path)
    if(text_document.strip() == ""):
        raise exceptions.EmptyFileError("No text was found in this file. If it is a scan, add a version with text you can select.")
        
    chunks = chunk_text(text_document)

    embedded_vectors = embed_texts(chunks, "document", file_name)
    # prepare chunk_id (doc_id) to be <fingerprint_chunk number> which is chunk_id

    rows = insert_embeddings(user_id, document_id, chunks, embedded_vectors)
    return rows
