from sqlalchemy.orm import Session
from models import User, Recording, BaselineRecording
from schemas import UserCreate
from auth import get_password_hash

def get_user_by_email(db: Session, email: str):
    return db.query(User).filter(User.email == email).first()

def create_user(db: Session, user: UserCreate) -> User:
    db_user = User(
        email=user.email,
        password_hash=get_password_hash(user.password),
        full_name=user.full_name,
        date_of_birth=user.date_of_birth,
        gender=user.gender,
        conditions=user.conditions
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def add_recording(db: Session, user_id: str, metrics: dict, score: float, interp: str, url: str = None) -> Recording:
    rec = Recording(user_id=user_id, audio_url=url, metrics=metrics, overall_score=score, interpretation=interp)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec

def get_user_recordings(db: Session, user_id: str, limit: int = 30):
    return db.query(Recording).filter(Recording.user_id == user_id).order_by(Recording.created_at.desc()).limit(limit).all()

def get_trend_data(db: Session, user_id: str, days: int = 30):
    recs = db.query(Recording).filter(Recording.user_id == user_id).order_by(Recording.created_at.desc()).limit(days).all()
    recs.reverse()
    return {
        "dates": [r.created_at.strftime("%Y-%m-%d") for r in recs],
        "overall_score": [r.overall_score for r in recs],
        "jitter": [r.metrics.get("jitter", 0) for r in recs],
        "shimmer": [r.metrics.get("shimmer", 0) for r in recs],
        "speech_rate": [r.metrics.get("speech_rate", 0) for r in recs]
    }
