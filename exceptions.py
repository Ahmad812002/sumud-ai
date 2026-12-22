class SumudError(Exception):
    """Base class for all expected, domain-level errors.

    Every class carries a `code`: a stable, machine-readable name the frontend
    uses to choose what to show. Messages may be reworded; codes may not.
    """
    code = "REQUEST_FAILED"

    def __init__(self, message: str, details: dict | None = None):
        super().__init__(message)
        self.message = message      # safe, shown to the user
        self.details = details      # for developers, only logged


# documents (the user's file is the problem)
class DocumentError(SumudError):
    code = "DOCUMENT_UNUSABLE"
class DuplicateDocumentError(DocumentError):
    code = "DUPLICATE_DOCUMENT"
class UnsupportedFileTypeError(DocumentError):
    code = "UNSUPPORTED_FILE_TYPE"
class EmptyFileError(DocumentError):
    code = "EMPTY_FILE"
class DocumentReadError(DocumentError):
    code = "DOCUMENT_UNREADABLE"
class FileTooLargeError(DocumentError):
    code = "FILE_TOO_LARGE"
class DocumentNotFoundError(DocumentError):
    code = "DOCUMENT_NOT_FOUND"

# input and users
class InvalidInputError(SumudError):
    code = "INVALID_INPUT"
class UserAlreadyExistsError(SumudError):
    code = "USER_ALREADY_EXISTS"
class NoRelevantContextError(SumudError):    # nothing the user stored matches this job
    code = "NO_RELEVANT_DOCUMENTS"
class AuthenticationError(SumudError):    # wrong email or wrong password: we never say which
    code = "WRONG_CREDENTIALS"
class EmailNotConfirmedError(SumudError):    # right password, but the email link was not clicked yet
    code = "EMAIL_NOT_CONFIRMED"
class UserNotFoundError(SumudError):      # no account with this email (new function in supabase db)
    code = "USER_NOT_FOUND"
class InvalidTokenError(SumudError):      # missing, expired or revoked session
    code = "SESSION_EXPIRED"
class TooManyRequestsError(SumudError):
    code = "TOO_MANY_REQUESTS"

# our own infrastructure
class VectorStoreError(SumudError):
    code = "STORAGE_UNAVAILABLE"
class DatabaseError(SumudError):
    code = "STORAGE_UNAVAILABLE"

# external providers
class ExternalServiceError(SumudError):
    code = "SERVICE_UNAVAILABLE"
class EmbeddingServiceError(ExternalServiceError):
    code = "AI_UNAVAILABLE"
class LLMServiceError(ExternalServiceError):
    code = "AI_UNAVAILABLE"
class LLMResponseError(LLMServiceError):      # empty, cut off, unparsable output
    code = "AI_BAD_RESPONSE"
class LLMTimeoutError(LLMServiceError):
    code = "AI_TIMEOUT"
class LLMUnavailableError(LLMServiceError):   # rate limit or provider overload
    code = "AI_BUSY"

# configuration
class ConfigurationError(SumudError):
    code = "SERVER_MISCONFIGURED"
