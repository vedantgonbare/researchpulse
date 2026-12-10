# app/api/professors.py
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.dependencies import get_current_user, require_role
from app.models.user import User, UserRole
from app.models.invitation import Invitation, InviteStatus
from app.schemas.invitation import InvitationCreate, InvitationResponse
from app.services.email import send_invitation_email
from app.schemas.user import StudentResponse, ProfessorResponse

router = APIRouter(prefix="/professors", tags=["Professors"])


@router.get("/students", response_model=list[StudentResponse])
def list_my_students(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.professor)),
):
    """
    List the students currently linked to this professor
    (i.e. professor_id == current_user.id on the User table).
    """
    return (
        db.query(User)
        .filter(User.professor_id == current_user.id, User.role == UserRole.student)
        .all()
    )

@router.post("/invite", response_model=InvitationResponse)
def invite_student(
    invite_data: InvitationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.professor)),
):
    """
    Professor-only: invite a student by email. Generates a unique token,
    stores it as a pending Invitation, and emails the student a signup
    link containing that token.
    """
    already_assigned = (
        db.query(User)
        .filter(
            User.email == invite_data.student_email,
            User.professor_id == current_user.id,
        )
        .first()
    )
    if already_assigned:
        raise HTTPException(
            status_code=400,
            detail="This student is already assigned to you.",
        )

    # Generate a random, URL-safe token — not guessable, not sequential
    token = secrets.token_urlsafe(32)

    invitation = Invitation(
        professor_id=current_user.id,
        student_email=invite_data.student_email,
        token=token,
        status=InviteStatus.pending,
    )
    db.add(invitation)
    db.commit()
    db.refresh(invitation)

    try:
        send_invitation_email(invite_data.student_email, token)
    except Exception as e:
        print(f"Failed to send invitation email to {invite_data.student_email}: {e}")

    return invitation


@router.get(
    "/students/professor",
    response_model=ProfessorResponse,
    dependencies=[Depends(require_role(UserRole.student))],
)
def get_my_professor(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    A student's own professor info — the mirror of GET /professors/students.
    404 if the student hasn't been linked to a professor yet (hasn't
    accepted an invite), which is a real, expected state, not an error.
    """
    if current_user.professor_id is None:
        raise HTTPException(status_code=404, detail="No professor linked yet")

    professor = db.query(User).filter(User.id == current_user.professor_id).first()
    if not professor:
        raise HTTPException(status_code=404, detail="No professor linked yet")

    return professor