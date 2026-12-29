from typing import List, Optional
from fastapi import APIRouter, Depends, Request, status, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.schemas.user import UserCreate, UserUpdate, UserResponse, serialize_user_response
from app.schemas.common import APIResponse
from app.services.auth_service import AuthService
from app.services.audit_service import AuditService
from app.models.employee import Employee
from app.models.user import User
from app.models.audit_log import AuditAction
from app.core.security import get_password_hash
from app.api.v1.deps import require_admin, get_client_ip

router = APIRouter(prefix="/users", tags=["Users (Admin)"])


def _assign_employee_link(db: Session, user: User, employee_id: Optional[int]) -> None:
    """Link or unlink an Employee record to a User account safely."""
    current_emp = db.query(Employee).filter(Employee.user_id == user.id).first()

    if employee_id is None:
        if current_emp:
            current_emp.user_id = None
        return

    target = db.query(Employee).filter(
        Employee.id == employee_id,
        Employee.deleted_at.is_(None),
    ).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected employee record was not found.",
        )

    if target.user_id is not None and target.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Employee {target.full_name} ({target.employee_id}) is already linked to another user account.",
        )

    if current_emp and current_emp.id != target.id:
        current_emp.user_id = None
    target.user_id = user.id


@router.get("", response_model=APIResponse[List[UserResponse]])
def list_users(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    users = db.query(User).order_by(User.id.asc()).all()
    return APIResponse(
        success=True,
        message="Users list retrieved",
        data=[serialize_user_response(u) for u in users]
    )


@router.post("", response_model=APIResponse[UserResponse], status_code=status.HTTP_201_CREATED)
def create_user(
    request: Request,
    user_in: UserCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    ip = get_client_ip(request)
    # Validate employee link BEFORE creating user so errors fail atomically
    if user_in.employee_id is not None:
        target = db.query(Employee).filter(
            Employee.id == user_in.employee_id,
            Employee.deleted_at.is_(None),
        ).first()
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected employee record was not found.")
        if target.user_id is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Employee {target.full_name} ({target.employee_id}) is already linked to another user account.",
            )

    user = AuthService.create_user(db, user_in, creator=admin, ip_address=ip)
    if user_in.employee_id is not None:
        _assign_employee_link(db, user, user_in.employee_id)
        db.commit()
        db.refresh(user)

    return APIResponse(
        success=True,
        message=f"User {user.username} created successfully",
        data=serialize_user_response(user)
    )


@router.put("/{user_id}", response_model=APIResponse[UserResponse])
def update_user(
    request: Request,
    user_id: int,
    user_in: UserUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    old_role = user.role
    was_active = user.is_active
    revoke_reason: Optional[str] = None

    if user_in.full_name:
        user.full_name = user_in.full_name
    if user_in.email:
        existing = db.query(User).filter(User.email == user_in.email.lower(), User.id != user_id).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already taken")
        user.email = user_in.email.lower()
    if user_in.role and user_in.role != old_role:
        user.role = user_in.role
        revoke_reason = "ROLE_CHANGED"
    if user_in.is_active is not None:
        user.is_active = user_in.is_active
        if was_active and not user_in.is_active:
            revoke_reason = "DEACTIVATED"
    if user_in.password:
        user.password_hash = get_password_hash(user_in.password)
        revoke_reason = revoke_reason or "ADMIN_PASSWORD_RESET"
    if "employee_id" in user_in.model_fields_set:
        _assign_employee_link(db, user, user_in.employee_id)

    if revoke_reason is not None:
        AuthService.revoke_all_user_tokens(db, user, reason=revoke_reason)

    ip = get_client_ip(request)
    if user.role != old_role:
        AuditService.log(
            db,
            action=AuditAction.ROLE_CHANGED,
            description=f"Changed role for {user.username}: {old_role} -> {user.role} (active sessions revoked)",
            user_id=admin.id,
            entity_type="User",
            entity_id=str(user.id),
            old_value={"role": old_role},
            new_value={"role": user.role},
            ip_address=ip
        )
    AuditService.log(
        db,
        action=AuditAction.USER_UPDATED,
        description=f"Updated user account {user.username}" + (f" (tokens revoked: {revoke_reason})" if revoke_reason else ""),
        user_id=admin.id,
        entity_type="User",
        entity_id=str(user.id),
        ip_address=ip
    )
    db.commit()
    db.refresh(user)
    return APIResponse(
        success=True,
        message="User updated successfully",
        data=serialize_user_response(user)
    )
