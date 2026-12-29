from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, ConfigDict

AllowedRole = Literal["ADMIN", "MANAGER", "EMPLOYEE"]


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=120)
    role: AllowedRole = "MANAGER"
    is_active: bool = True


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)
    employee_id: Optional[int] = Field(None, description="Optional employee record ID to link to this login")


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    email: Optional[str] = Field(None, max_length=120)
    role: Optional[AllowedRole] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(None, min_length=8, max_length=100)
    employee_id: Optional[int] = Field(None, description="Employee ID to link; send null explicitly to unlink")


class UserResponse(BaseModel):
    id: int
    username: str
    full_name: str
    email: str
    role: str
    is_active: bool
    is_email_verified: bool
    linked_employee_id: Optional[int] = None
    linked_employee_code: Optional[str] = None
    linked_employee_name: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


def serialize_user_response(user) -> UserResponse:
    """Build UserResponse including linked employee metadata if present."""
    emp = getattr(user, "employee", None)
    if emp is not None and getattr(emp, "deleted_at", None) is not None:
        emp = None
    return UserResponse(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        is_email_verified=user.is_email_verified,
        linked_employee_id=emp.id if emp else None,
        linked_employee_code=emp.employee_id if emp else None,
        linked_employee_name=emp.full_name if emp else None,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )
