from config.prompts import job_scorer_prompt
from clients import llm
from config.settings import DEFAULT_N_RESULTS, THRESHOLD, MIN_JOB_DESCRIPTION_CHARS
import exceptions
from business_logic.embeddings_logic import  find_relevant_chunks
from business_logic.preferences_logic import collecting_preferences
from clients.embedding_client import get_embeddings
from utils.llm_json import parse_llm_json


# It will get the embedding of the entire job description and search for similar documents in the database.
def process_job_description(job_description):
    # for multilingual search_query returns null the main casue is nomic-embed-text-v1.5. 
    query_vector = get_embeddings([job_description], "search_query")
    profile_chunks = find_relevant_chunks(query_vector, DEFAULT_N_RESULTS, THRESHOLD)
    if not profile_chunks:
        raise exceptions.NoRelevantDocumentsError(
            "Nothing in your documents relates to this job yet. Add your CV or a project write-up, then score it again."
        )
    return profile_chunks


def format_scorer_result_json(ai_reply):
    result = parse_llm_json(ai_reply, ["fit_score", "fit_category", "matching_points", "gaps", "soft_skills", "reasoning"])
    try:
        # the model answers "87", 87 or 87.0; everyone after this point gets an int from 0 to 100
        fit_score = min(100, max(0, round(float(result["fit_score"]))))
    except (TypeError, ValueError) as e:
        raise exceptions.LLMResponseError("The AI did not return a usable score. Please try again.") from e
    return {
        "fit_score": fit_score,
        "fit_category": result['fit_category'],
        "matching_points": result['matching_points'] or [],
        "gaps": result['gaps'] or [],
        "soft_skills": result['soft_skills'] or [],
        "reasoning": result['reasoning']
    }


def run_scorer(user_id: str, job_description: str) -> dict:
    job_description = job_description.strip()
    if len(job_description) < MIN_JOB_DESCRIPTION_CHARS:
        raise exceptions.InvalidInputError("This job post is too short to score. Paste the full text, including the requirements.")

    preferences = collecting_preferences(user_id)["preferences"]
    profile_chunks = process_job_description(job_description)
    prompt = job_scorer_prompt(profile_chunks, preferences or "none given")
    result = format_scorer_result_json(llm.llm_scorer(prompt, job_description))

    return {**result, "profile_chunks": profile_chunks}
