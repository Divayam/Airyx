from sqlalchemy import Column, String, Float, DateTime, Integer, Boolean, Text, ARRAY, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from database import Base
import uuid

class User(Base):
    __tablename__ = "users"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String)
    date_of_birth = Column(DateTime)
    gender = Column(String)
    conditions = Column(ARRAY(String))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Recording(Base):
    __tablename__ = "recordings"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    audio_url = Column(String)
    metrics = Column(JSONB)
    overall_score = Column(Float)
    interpretation = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class BaselineRecording(Base):
    __tablename__ = "baseline_recordings"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    recording_index = Column(Integer)
    audio_url = Column(String)
    feature_vector = Column(JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    recording_id = Column(UUID(as_uuid=True), ForeignKey("recordings.id"))
    alert_type = Column(String)
    message = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

