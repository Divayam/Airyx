import os, shutil, uuid
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import engine, get_db, Base
from models import User, Alert
from schemas import UserCreate, UserResponse, AnalysisResult, TrendResponse, LoginRequest
from crud import get_user_by_email, create_user, add_recording, get_user_recordings, get_trend_data
from auth import verify_password, create_access_token, decode_token
from ml.features import extract_features
from ml.model import analyze_metrics
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

Base.metadata.create_all(bind=engine)

limiter = Limiter(key_func=get_remote_address, default_limits=[])
app = FastAPI(title="AIRYX Voice Health API", version="1.0.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, lambda req, exc: __import__('fastapi').responses.JSONResponse(
    status_code=429, content={"detail": "Too many requests. Please wait before trying again."}
))
app.add_middleware(SlowAPIMiddleware)

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    allow_credentials=True,
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def get_current_user(authorization: str = Header(...), db: Session = Depends(get_db)) -> User:
    token = authorization.split(" ")[-1]
    payload = decode_token(token)
    if not payload:
        raise HTTPException(401, "Invalid or expired token")
    user = db.query(User).filter(User.id == payload.get("sub")).first()
    if not user:
        raise HTTPException(404, "User not found")
    return user


@app.post("/auth/register", response_model=UserResponse)
def register(user: UserCreate, db: Session = Depends(get_db)):
    if get_user_by_email(db, user.email):
        raise HTTPException(400, "Email already registered")
    return create_user(db, user)


@app.post("/auth/login")
@limiter.limit("5/minute")
def login(request: Request, req: LoginRequest, db: Session = Depends(get_db)):
    db_user = get_user_by_email(db, req.email)
    if not db_user or not verify_password(req.password, db_user.password_hash):
        raise HTTPException(400, "Invalid credentials")
    token = create_access_token({"sub": str(db_user.id)})
    return {"access_token": token, "token_type": "bearer"}


@app.get("/auth/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user)):
    return user


@app.post("/recordings/upload")
async def upload_recording(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}.wav")
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        metrics = extract_features(file_path)
        if not metrics:
            raise HTTPException(500, "Feature extraction failed")
        score, interp = analyze_metrics(metrics, user.conditions[0] if user.conditions else "general")
        rec = add_recording(db, str(user.id), metrics, score, interp, file_path)

        # Create alert if score is critically low
        if score < 65:
            alert = Alert(
                user_id=user.id,
                recording_id=rec.id,
                alert_type="low_score",
                message=f"Health score dropped to {score}. {interp}"
            )
            db.add(alert)
            db.commit()

        return {"id": str(rec.id), "metrics": metrics, "overall_score": score, "interpretation": interp}
    except HTTPException:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise
    except Exception as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(500, f"Processing failed: {str(e)}")


@app.get("/recordings")
def get_recordings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_user_recordings(db, str(user.id))


@app.get("/recordings/latest")
def get_latest(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    recs = get_user_recordings(db, str(user.id), limit=1)
    return recs[0] if recs else None


@app.get("/analytics/trends")
def get_trends(user: User = Depends(get_current_user), days: int = 30, db: Session = Depends(get_db)):
    return get_trend_data(db, str(user.id), days)


@app.get("/alerts")
def get_alerts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Alert).filter(
        Alert.user_id == user.id,
        Alert.is_read == False
    ).order_by(Alert.created_at.desc()).all()


@app.put("/alerts/{alert_id}/read")
def mark_alert_read(alert_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == user.id).first()
    if not alert:
        raise HTTPException(404, "Alert not found")
    alert.is_read = True
    db.commit()
    return {"ok": True}
