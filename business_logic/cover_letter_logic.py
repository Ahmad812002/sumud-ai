from config.prompts import cover_letter_prompt, german_cover_letter_prompt
from clients.llm import llm_cover_letter
import exceptions, re
from utils.llm_json import parse_llm_json

GERMAN_WORDS = {"die", "der", "das", "und", "für", "sie", "wir", "mit",
                "von", "auf", "suchen", "stelle", "kenntnisse", "erfahrung"}


def run_cover_letter(profile_chunks, job_description, fit_category, matching_points=None, soft_skills=None, reasoning=""):
    if not matching_points:
        raise exceptions.InvalidInputError("A letter needs at least one strength to build on. Add documents that show related experience, then score this job again.")

    language = detect_language(job_description)

    build_prompt = german_cover_letter_prompt if language == "German" else cover_letter_prompt
    prompt = build_prompt(profile_chunks,
        fit_category,
        matching_points,
        soft_skills or [],
        reasoning,
    )

    cover_letter_response = llm_cover_letter(prompt, job_description)
    return format_cover_letter_json(cover_letter_response)


def detect_language(text: str) -> str:
    words = set(re.findall(r"\w+", text.lower())) 
    # `&` keeps only the words found in both sets
    return "German" if len(words & GERMAN_WORDS) >= 3 else "English"
# Fromating ai json response to be more readable 
def format_cover_letter_json(ai_reply):
    result = parse_llm_json(ai_reply, ["opening", "middle", "soft_skills", "closing"])
    return {
        "opening": result['opening'],
        "middle": result['middle'],
        "soft_skills": result['soft_skills'],
        "closing": result['closing']
    }