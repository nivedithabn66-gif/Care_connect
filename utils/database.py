"""
Shared database connection helper used by route blueprints.
Returns a fresh connection each call to avoid stale cursor issues.
"""
import mysql.connector

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "nivenisu@2026",
    "database": "hospital_tracker",
    # fail fast on connect attempts during development
    "connection_timeout": 5,
}


def get_db_connection():
    """Return a new MySQL connection (dictionary cursor ready)."""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        # Raise a clear error so callers can decide to continue without DB
        raise RuntimeError(f"Failed to connect to MySQL ({DB_CONFIG.get('host')}): {e}") from e
