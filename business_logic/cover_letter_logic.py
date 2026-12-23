import json
from config.prompts import cover_letter_prompt, german_cover_letter_prompt
from clients.llm import llm_cover_letter
import exceptions, re

GERMAN_WORDS = {"die", "der", "das", "und", "für", "sie", "wir", "mit",
                "von", "auf", "suchen", "stelle", "kenntnisse", "erfahrung"}

# du-forms are unambiguous; "Sie" is the default because "sie" also means "they"
DU_FORMS = re.compile(r"\b(du|dich|dir|dein\w*|euch|euer\w*)\b", re.IGNORECASE)

def run_cover_letter(profile_chunks, job_description, gaps, fit_category, matching_points=None, soft_skills=None, reasoning=""):
    language = detect_language(job_description)

    args = dict(
        profile_candidate=profile_chunks,
        gaps=gaps,
        fit_category=fit_category or "",
        matching_points=matching_points or [],
        soft_skills=soft_skills or [],
        reasoning=reasoning,
    )
    address = detect_address(job_description) if language == "German" else None
    if language == "German":
        prompt = german_cover_letter_prompt(**args, address=address)
    else:
        prompt = cover_letter_prompt(**args)

    cover_letter_response = llm_cover_letter(prompt, job_description)
    result = format_cover_letter_json(cover_letter_response)
    result["language"] = language   # the template picks the greeting and sign-off from these two
    result["address"] = address
    return result

def detect_address(text: str) -> str:
    return "du" if len(DU_FORMS.findall(text)) >= 2 else "Sie"


def detect_language(text: str) -> str:
    words = set(re.findall(r"\w+", text.lower())) 
    # `&` keeps only the words found in both sets
    return "German" if len(words & GERMAN_WORDS) >= 3 else "English"
# Fromating ai json response to be more readable 
def format_cover_letter_json(ai_reply):
    try:
        result = json.loads(ai_reply)
    except json.JSONDecodeError as e:
        raise exceptions.LLMResponseError("The AI response could not be parsed") from e
    return {
        "job_title": result['job_title'],
        "company_name": result['company_name'],
        "plan": result['plan'],
        "opening": result['opening'],
        "body": result['body'],
        "closing": result['closing']
    }