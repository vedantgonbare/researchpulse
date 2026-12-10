# app/schemas/user.py
from pydantic import BaseModel, EmailStr
from datetime import datetime
from app.models.user import UserRole

class UserCreate(BaseModel):
    """Used when user sends POST /register request"""
    email: EmailStr
    username: str
    password: str
    role: UserRole = UserRole.student

class UserLogin(BaseModel):
    """Used when user sends POST /login request"""
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    """What we send BACK to user — never expose password"""
    id: int
    email: str
    username: str
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}

class TokenResponse(BaseModel):
    """JWT token response after successful login"""
    access_token: str
    token_type: str = "bearer"

class RegisterWithInviteRequest(BaseModel):
    """
    Registration via an invite link. No `role` field — anyone using this
    endpoint is a student by definition, since only professors send invites.
    """
    email: EmailStr
    username: str
    password: str
    invite_token: str


class StudentResponse(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ProfessorResponse(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime

    model_config = {"from_attributes": True}