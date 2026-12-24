import logging
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("jam_analyzer")


def normalize_database_url(raw_url: str) -> str:
    """
    Normalizes PostgreSQL URLs (e.g., Neon connection strings) for SQLAlchemy 2.0:
    - Converts legacy 'postgres://' scheme to 'postgresql://'
    - Ensures 'sslmode=require' is set when targeting *.neon.tech without an explicit sslmode
    """
    url = (raw_url or "").strip().strip('"').strip("'")
    if not url:
        return "sqlite:///./jam_analyzer.db"
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]

    if url.startswith("postgresql") and "neon.tech" in url.lower():
        parsed = urlparse(url)
        query_params = dict(parse_qsl(parsed.query, keep_blank_values=True))
        if "sslmode" not in query_params:
            query_params["sslmode"] = "require"
            parsed = parsed._replace(query=urlencode(query_params))
            url = urlunparse(parsed)
    return url


connect_args = {}
db_url = normalize_database_url(settings.DATABASE_URL)

if db_url.startswith("sqlite"):
    logger.info(f"Connecting to local SQLite database: {db_url}")
    connect_args = {"check_same_thread": False}
    engine = create_engine(db_url, connect_args=connect_args)
else:
    try:
        logger.info("Attempting connection to primary PostgreSQL database...")
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            pool_recycle=240,
            pool_size=5,
            max_overflow=10,
            connect_args={"connect_timeout": 15},
        )
        # Verify connection immediately (and allow Neon scale-to-zero cold start)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Successfully connected to PostgreSQL database.")
    except Exception as e:
        logger.warning(f"Database connection to PostgreSQL failed: {e}")
        logger.warning("Falling back to local SQLite database: 'sqlite:///./jam_analyzer.db'")
        db_url = "sqlite:///./jam_analyzer.db"
        connect_args = {"check_same_thread": False}
        engine = create_engine(db_url, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
