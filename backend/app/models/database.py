"""
Foresight — Database Models (SQLAlchemy ORM)
=============================================
Complete schema for: Users, Signals, Detections, Forecasts, Simulations.
Follows the Technical Bible §2.1 specification exactly.
"""

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Boolean,
    Text,
    ForeignKey,
    Index,
    Enum as SAEnum,
    JSON,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum

from app.db.database import Base


# ── Enums ────────────────────────────────────────────────────────

class SpreadStage(str, enum.Enum):
    """Signal spread lifecycle stages."""
    EMBRYONIC = "embryonic"
    EMERGING = "emerging"
    ACCELERATING = "accelerating"
    PEAKING = "peaking"
    DECLINING = "declining"


class UserRole(str, enum.Enum):
    """User access tiers."""
    FREE = "free"
    PRO = "pro"
    TEAM = "team"
    ENTERPRISE = "enterprise"
    ADMIN = "admin"


class PlatformType(str, enum.Enum):
    """Supported signal source platforms."""
    TWITTER = "twitter"
    REDDIT = "reddit"
    DISCORD = "discord"
    TIKTOK = "tiktok"
    TELEGRAM = "telegram"
    GITHUB = "github"
    YOUTUBE = "youtube"
    HACKERNEWS = "hackernews"
    SUBSTACK = "substack"
    OTHER = "other"


# ── User Model ───────────────────────────────────────────────────

class User(Base):
    """
    User account.
    Supports JWT auth with bcrypt password hashing.
    """
    __tablename__ = "users"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    role = Column(SAEnum(UserRole), default=UserRole.FREE, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)

    # Preferences
    domains = Column(JSON, default=list)  # User's tracked domains
    preferences = Column(JSON, default=dict)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )
    last_login = Column(DateTime, nullable=True)

    # Relationships
    saved_signals = relationship("SavedSignal", back_populates="user", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_users_email", "email"),
        Index("idx_users_username", "username"),
        Index("idx_users_role", "role"),
        Index("idx_users_created_at", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<User {self.username} ({self.email})>"


# ── Signal Model ─────────────────────────────────────────────────

class Signal(Base):
    """
    Raw signal ingested from external platforms.
    Represents a single data point (tweet, post, comment, etc.).
    """
    __tablename__ = "signals"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    text = Column(Text, nullable=False)
    platform = Column(SAEnum(PlatformType), nullable=False)
    author = Column(String(255), nullable=True)
    author_followers = Column(Integer, nullable=True)
    url = Column(String(500), nullable=True)
    language = Column(String(10), default="en")
    engagement = Column(JSON, default=dict)  # {likes, shares, comments, views}
    metadata_ = Column("metadata", JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    ingested_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # NLP processing columns
    sentiment = Column(String(50), nullable=True)
    category = Column(String(100), nullable=True)
    entities = Column(JSON, default=list)
    keywords = Column(JSON, default=list)
    embedding = Column(JSON, default=list)

    # Foreign keys
    trend_id = Column(
        Uuid(as_uuid=True), ForeignKey("trends.id"), nullable=True
    )

    # Relationships
    trend = relationship("Trend", back_populates="signals")

    __table_args__ = (
        Index("idx_signals_platform_created", "platform", "created_at"),
        Index("idx_signals_created_at", "created_at"),
        Index("idx_signals_trend_id", "trend_id"),
    )

    def __repr__(self) -> str:
        return f"<Signal {self.id} [{self.platform.value}]>"


# ── Trend Model ──────────────────────────────────────────────────

class Trend(Base):
    """
    Detected trend — a cluster of related signals
    identified by the NLP pipeline.
    """
    __tablename__ = "trends"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    topic = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    stage = Column(SAEnum(SpreadStage), default=SpreadStage.EMBRYONIC, nullable=False)
    confidence = Column(Float, nullable=False, default=0.0)  # 0.0 – 1.0
    signal_count = Column(Integer, default=0)
    velocity = Column(Float, default=0.0)  # signals per hour
    platforms = Column(JSON, default=list)
    communities = Column(JSON, default=list)
    keywords = Column(JSON, default=list)
    action_prompt = Column(Text, nullable=True)  # "The one thing to do right now"
    metadata_ = Column("metadata", JSON, default=dict)

    # Timestamps
    first_seen = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_updated = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Relationships
    signals = relationship("Signal", back_populates="trend")
    forecasts = relationship("Forecast", back_populates="trend", cascade="all, delete-orphan")
    propagations = relationship(
        "Propagation", back_populates="trend", cascade="all, delete-orphan"
    )
    anomalies = relationship("Anomaly", back_populates="trend", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_trends_topic", "topic"),
        Index("idx_trends_stage", "stage"),
        Index("idx_trends_confidence", "confidence"),
        Index("idx_trends_first_seen", "first_seen"),
        Index("idx_trends_velocity", "velocity"),
    )

    def __repr__(self) -> str:
        return f"<Trend '{self.topic}' [{self.stage.value}] conf={self.confidence:.2f}>"


# ── Forecast Model ───────────────────────────────────────────────

class Forecast(Base):
    """
    Time-series prediction for a detection.
    Generated by Prophet / pytorch-forecasting.
    """
    __tablename__ = "forecasts"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    trend_id = Column(
        Uuid(as_uuid=True), ForeignKey("trends.id"), nullable=False
    )
    forecast_date = Column(DateTime, nullable=False)
    predicted_mentions = Column(Integer, nullable=True)
    predicted_stage = Column(SAEnum(SpreadStage), nullable=True)
    predicted_velocity = Column(Float, nullable=True)
    confidence_lower = Column(Float, nullable=True)
    confidence_upper = Column(Float, nullable=True)
    model_version = Column(String(50), default="prophet-v1")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    trend = relationship("Trend", back_populates="forecasts")

    __table_args__ = (
        Index("idx_forecasts_trend_id", "trend_id"),
        Index("idx_forecasts_forecast_date", "forecast_date"),
    )

    def __repr__(self) -> str:
        return f"<Forecast {self.trend_id} → {self.forecast_date}>"


# ── Propagation Model ────────────────────────────────────────────

class Propagation(Base):
    """
    MiroFish multi-agent simulation result.
    Stores spread path, virality coefficient, and decay probability.
    """
    __tablename__ = "propagations"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    trend_id = Column(
        Uuid(as_uuid=True), ForeignKey("trends.id"), nullable=False
    )
    agent_count = Column(Integer, default=1000)
    monte_carlo_runs = Column(Integer, default=50)
    simulation_data = Column(JSON, default=dict)
    spread_path = Column(JSON, default=dict)
    virality_coefficient = Column(Float, nullable=True)
    decay_probability = Column(Float, nullable=True)
    mainstream_eta_hours = Column(Float, nullable=True)
    accuracy_score = Column(Float, nullable=True)  # post-hoc validation
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    trend = relationship("Trend", back_populates="propagations")

    __table_args__ = (
        Index("idx_propagations_trend_id", "trend_id"),
        Index("idx_propagations_created_at", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<Propagation {self.trend_id} agents={self.agent_count}>"


# ── SavedSignal (User ↔ Detection junction) ─────────────────────

class SavedSignal(Base):
    """User's saved/watchlisted detections."""
    __tablename__ = "saved_signals"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=False)
    trend_id = Column(
        Uuid(as_uuid=True), ForeignKey("trends.id"), nullable=False
    )
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="saved_signals")
    trend = relationship("Trend")

    __table_args__ = (
        Index("idx_saved_user_id", "user_id"),
        Index("idx_saved_trend_id", "trend_id"),
    )


# ── Anomaly Model ───────────────────────────────────────────────

class Anomaly(Base):
    __tablename__ = "anomalies"
    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    trend_id = Column(Uuid(as_uuid=True), ForeignKey("trends.id"), nullable=False)
    anomaly_type = Column(String(50), nullable=False)
    # type values: "spike" | "plateau" | "decline" | "sudden_emergence"
    detected_at = Column(DateTime(timezone=True), server_default=func.now())
    magnitude = Column(Float, nullable=False)
    # magnitude: % change that triggered the anomaly
    confidence = Column(Float, nullable=False)
    # confidence: 0.0 to 1.0
    baseline_value = Column(Float)
    observed_value = Column(Float)
    metadata_ = Column("metadata", JSON, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship back to detection/trend
    trend = relationship("Trend", back_populates="anomalies")


# ── FailedSignal Model (DLQ) ──────────────────────────────────────

class FailedSignal(Base):
    """
    Dead-Letter Queue (DLQ) for tracking signal processing failures.
    Allows inspection and reprocessing of malformed/problematic inputs.
    """
    __tablename__ = "failed_signals"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    signal_id = Column(String(100), nullable=True)
    raw_message = Column(JSON, nullable=False)
    error_message = Column(Text, nullable=False)
    failed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self) -> str:
        return f"<FailedSignal {self.id} (signal_id={self.signal_id}) error={self.error_message[:30]}>"

