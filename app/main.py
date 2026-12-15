# app/main.py
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.models.user import User
from app.models.paper import Paper
from app.api import auth, papers, files, chat, professors, invitations, assignments, grades, submissions

app = FastAPI(
    title="ResearchPulse API",
    description="Academic paper tracking and AI summarization backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_origin_regex=r"https://.*\.trycloudflare\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Global Exception Handlers ──────────────────────────

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for error in exc.errors():
        errors.append({
            "field": " -> ".join(str(x) for x in error["loc"]),
            "message": error["msg"]
        })
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation error", "errors": errors}
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again later."}
    )

# ── Routers ────────────────────────────────────────────

app.include_router(auth.router)
app.include_router(papers.router)
app.include_router(files.router)
app.include_router(chat.router)
app.include_router(professors.router)
app.include_router(invitations.router)
app.include_router(assignments.router)
app.include_router(grades.router)
app.include_router(submissions.router)

@app.get("/")
def root():
    return {"message": "ResearchPulse API is running"}