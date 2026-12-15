from config.prompts import chat_prompt
from clients.embedding_client import embed_texts
from config.settings import CHAT_THRESHOLD, DEFAULT_N_RESULTS
from business_logic.embeddings_logic import find_relevant_chunks
from clients.llm import llm_chat, llm_chat_stream

# This function is to process the chat message, it will take the message as input and chunk it and search for relevant information to generate the response from the LLM.
def process_chat(message, user_id):

    # getting embedding of the message to search for relevant information in the vector database.
    embedded_vector = embed_texts([message], "query")[0]
    relative_chat_chunks = find_relevant_chunks(user_id, embedded_vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)
            
    prompt = chat_prompt(relative_chat_chunks, message)
    reply = llm_chat(prompt, message)
    
    return { "ai_answer": reply }

def process_chat_stream(message, user_id):
    embedded_vector = embed_texts([message], "query")[0]
    vector_embedding_result = find_relevant_chunks(user_id, embedded_vector, DEFAULT_N_RESULTS, CHAT_THRESHOLD)

    prompt = chat_prompt(vector_embedding_result, message)
    yield from llm_chat_stream(prompt, message)
    