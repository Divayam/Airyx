from pydantic import BaseModel, EmailStr, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime
import uuid

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    conditions: List[str]

    @field_validator('password')
    @classmethod
    def password_min_length(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str
    conditions: List[str]
    created_at: datetime

    model_config = {"from_attributes": True}

class AnalysisResult(BaseModel):
    id: str
    metrics: Dict[str, Any]
    overall_score: float
    interpretation: str

class TrendResponse(BaseModel):
    dates: List[str]
    overall_score: List[float]
    jitter: List[float]
    shimmer: List[float]
    speech_rate: List[float]
