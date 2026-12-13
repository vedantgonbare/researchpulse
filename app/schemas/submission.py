# app/schemas/submission.py
from pydantic import BaseModel, model_validator
from datetime import datetime
from typing import Optional
from app.models.submission import SubmissionStage


class SubmissionCreate(BaseModel):
    stage: SubmissionStage
    text_content: Optional[str] = None
    file_url: Optional[str] = None

    @model_validator(mode="after")
    def require_content(self):
        if not self.text_content and not self.file_url:
            raise ValueError("Submission must include text content or a file")
        return self


class SubmissionResponse(BaseModel):
    id: int
    assignment_id: int
    stage: SubmissionStage
    text_content: Optional[str]
    file_url: Optional[str]
    submitted_at: datetime

    model_config = {"from_attributes": True}