"""
auth.py  —  Multi-user authentication: signup, login, JWT, user isolation
Uses pure-Python PBKDF2-SHA256 for password hashing — no bcrypt/passlib needed.
Works on Windows, Mac, Linux with zero extra dependencies.
"""

import os, sqlite3, hashlib, secrets
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel

# ── Config ────────────────────────────────────────────────────────────────
SECRET_KEY  = os.environ.get("FINSIGHT_SECRET", "finsight-dev-secret-change-in-prod-2024")
ALGORITHM   = "HS256"
TOKEN_HOURS = 72

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH  = os.path.join(BASE_DIR, "..", "data", "expenses.db")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)

# ── Try importing jose (optional — falls back to DB-stored tokens) ─────────
try:
    from jose import JWTError, jwt as _jwt
    _JOSE_OK = True
except ImportError:
    _JOSE_OK = False


# ── Pydantic models ───────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username: str
    password: str
    email: str = ""

class UserLogin(BaseModel):
    username: str
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    created_at: str


# ── DB helpers ────────────────────────────────────────────────────────────
def _conn():
    os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), exist_ok=True)
    return sqlite3.connect(DB_PATH)


def create_user_tables():
    c = _conn()
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            username      TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            email         TEXT DEFAULT '',
            created_at    TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS user_sessions (
            token      TEXT PRIMARY KEY,
            user_id    INTEGER,
            expires_at TEXT
        )
    """)
    try:
        c.execute("ALTER TABLE transactions ADD COLUMN user_id INTEGER DEFAULT 0")
    except Exception:
        pass
    c.commit()
    c.close()


# ── Password hashing — pure Python PBKDF2-SHA256 ─────────────────────────
# No passlib, no bcrypt, no external deps. NIST-recommended 260k iterations.
def _hash_password(pwd: str) -> str:
    salt   = secrets.token_hex(32)
    digest = hashlib.pbkdf2_hmac(
        "sha256", pwd.encode("utf-8"), salt.encode("utf-8"), 260_000
    ).hex()
    return f"pbkdf2$sha256$260000${salt}${digest}"


def _verify_password(pwd: str, hashed: str) -> bool:
    # New PBKDF2 format
    if hashed.startswith("pbkdf2$"):
        try:
            _, algo, iters, salt, stored_digest = hashed.split("$")
            computed = hashlib.pbkdf2_hmac(
                algo, pwd.encode("utf-8"), salt.encode("utf-8"), int(iters)
            ).hex()
            return secrets.compare_digest(computed, stored_digest)
        except Exception:
            return False
    # Legacy sha256 fallback (old hashes with "salt:digest" format)
    if ":" in hashed:
        salt, digest = hashed.split(":", 1)
        return secrets.compare_digest(
            hashlib.sha256((salt + pwd).encode()).hexdigest(), digest
        )
    return False


# ── Token helpers ─────────────────────────────────────────────────────────
def create_token(user_id: int, username: str) -> str:
    if _JOSE_OK:
        exp = datetime.utcnow() + timedelta(hours=TOKEN_HOURS)
        return _jwt.encode(
            {"sub": str(user_id), "usr": username, "exp": exp},
            SECRET_KEY, algorithm=ALGORITHM
        )
    # Fallback: random opaque token stored in DB
    token = secrets.token_urlsafe(32)
    exp   = (datetime.utcnow() + timedelta(hours=TOKEN_HOURS)).isoformat()
    c = _conn()
    c.execute("INSERT OR REPLACE INTO user_sessions VALUES (?,?,?)", (token, user_id, exp))
    c.commit()
    c.close()
    return token


def decode_token(token: str) -> Optional[dict]:
    if _JOSE_OK:
        try:
            payload = _jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return {"user_id": int(payload["sub"]), "username": payload["usr"]}
        except Exception:
            return None
    # Fallback: DB lookup
    c = _conn()
    row = c.execute(
        "SELECT user_id, expires_at FROM user_sessions WHERE token=?", (token,)
    ).fetchone()
    c.close()
    if not row:
        return None
    try:
        if datetime.fromisoformat(row[1]) < datetime.utcnow():
            return None
    except Exception:
        return None
    return {"user_id": row[0], "username": "user"}


# ── User CRUD ─────────────────────────────────────────────────────────────
def register_user(username: str, password: str, email: str = "") -> dict:
    create_user_tables()
    if not username or not password:
        raise HTTPException(status_code=400, detail="Username and password are required")
    c = _conn()
    existing = c.execute("SELECT id FROM users WHERE username=?", (username,)).fetchone()
    if existing:
        c.close()
        raise HTTPException(status_code=400, detail="Username already taken")
    hashed = _hash_password(password)
    c.execute(
        "INSERT INTO users (username, password_hash, email) VALUES (?,?,?)",
        (username, hashed, email)
    )
    c.commit()
    user_id = c.execute("SELECT last_insert_rowid()").fetchone()[0]
    c.close()
    token = create_token(user_id, username)
    return {"token": token, "user_id": user_id, "username": username}


def login_user(username: str, password: str) -> dict:
    create_user_tables()
    c = _conn()
    row = c.execute(
        "SELECT id, password_hash FROM users WHERE username=?", (username,)
    ).fetchone()
    c.close()
    if not row or not _verify_password(password, row[1]):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_token(row[0], username)
    return {"token": token, "user_id": row[0], "username": username}


def get_all_users() -> list:
    create_user_tables()
    c = _conn()
    rows = c.execute("SELECT id, username, email, created_at FROM users").fetchall()
    c.close()
    return [{"id": r[0], "username": r[1], "email": r[2], "created_at": r[3]} for r in rows]


# ── FastAPI dependencies ──────────────────────────────────────────────────
def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return payload


def optional_user(token: str = Depends(oauth2_scheme)) -> Optional[dict]:
    if not token:
        return None
    return decode_token(token)
