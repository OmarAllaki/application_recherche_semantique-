from pydantic import BaseModel


class SearchRequest(BaseModel):
    query: str
    top_k: int = 5


class AskRequest(BaseModel):
    question: str
    top_k: int = 5


class ProcessRequest(BaseModel):
    documentId: str
    filename: str