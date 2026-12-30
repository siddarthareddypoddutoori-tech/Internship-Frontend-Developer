"""Consistency.AI Enrollment & Course API (Python Standard Library).

Runs locally and on Render with zero third-party dependency install overhead.
Start locally:
    python app.py
"""

from __future__ import annotations

import json
import os
import re
import threading
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
ENROLLMENTS_FILE = DATA_DIR / "enrollments.json"

PORT = int(os.environ.get("PORT", "8000"))
HOST = os.environ.get("HOST", "0.0.0.0")
ALLOWED_ORIGIN_RAW = os.environ.get("ALLOWED_ORIGIN", "*").strip()
ALLOWED_ORIGINS = [item.strip() for item in ALLOWED_ORIGIN_RAW.split(",") if item.strip()]
ADMIN_KEY = os.environ.get("ADMIN_KEY", "").strip()
MAX_BODY_BYTES = 64 * 1024

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
PHONE_CHARS_RE = re.compile(r"^[\d\s+\-()]+$")

_storage_lock = threading.Lock()

COURSE_OVERVIEW = {
    "brand": "Consistency.AI",
    "palette": {
        "deep_blue": "#2563EB",
        "sky": "#4FB3F0",
        "ink": "#0B1220",
        "background": "#F2F5FD",
    },
    "curriculum": [
        {
            "phase": "python",
            "title": "12-Week Python Block",
            "range": "Days 1–84 (Weeks 1–12)",
            "modules": [
                "Weeks 1–3: Python Foundations (Days 1–21)",
                "Weeks 4–6: Data Collections & Logic (Days 22–42)",
                "Weeks 7–9: OOP & Real Projects (Days 43–63)",
                "Weeks 10–12: Problem-Solving Bridge (Days 64–84)",
            ],
        },
        {
            "phase": "dsa",
            "title": "Data Structures & Algorithms",
            "range": "From Week 13 Onwards",
            "modules": [
                "Arrays, Two Pointers & Sliding Window",
                "Hashing, Stacks & Queues",
                "Linked Lists, Binary Search & Trees",
                "Graphs, Backtracking & Dynamic Programming",
            ],
        },
    ],
    "weekly_rhythm": [
        {"days": "Monday–Friday", "focus": "Learning & Practice"},
        {"days": "Saturday", "focus": "Interview Day"},
        {"days": "Sunday", "focus": "Aptitude"},
    ],
}


def ensure_storage() -> None:
    """Create the data directory and JSON file if they do not exist."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not ENROLLMENTS_FILE.exists():
        ENROLLMENTS_FILE.write_text("[]", encoding="utf-8")


def load_enrollments() -> list[dict[str, Any]]:
    ensure_storage()
    try:
        data = json.loads(ENROLLMENTS_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []


def save_enrollments(records: list[dict[str, Any]]) -> None:
    ensure_storage()
    tmp_path = ENROLLMENTS_FILE.with_suffix(".tmp")
    tmp_path.write_text(json.dumps(records, indent=2), encoding="utf-8")
    tmp_path.replace(ENROLLMENTS_FILE)


def validate_enrollment_payload(payload: Any) -> tuple[dict[str, str], dict[str, str]]:
    """Validate name, email, and phone fields and return (cleaned, errors)."""
    if not isinstance(payload, dict):
        return {}, {"body": "Request body must be a JSON object."}

    name = str(payload.get("name", "")).strip()
    email = str(payload.get("email", "")).strip().lower()
    phone = str(payload.get("phone", "")).strip()
    errors: dict[str, str] = {}

    if not name:
        errors["name"] = "Please enter your full name."
    elif len(name) < 2 or len(name) > 120:
        errors["name"] = "Name must be between 2 and 120 characters."

    if not email:
        errors["email"] = "Please enter your email address."
    elif not EMAIL_RE.match(email):
        errors["email"] = "Please enter a valid email address."

    digits_only = re.sub(r"\D", "", phone)
    if not phone:
        errors["phone"] = "Please enter your phone number."
    elif not PHONE_CHARS_RE.match(phone) or not (10 <= len(digits_only) <= 15):
        errors["phone"] = "Please enter a valid 10–15 digit phone number."

    return {"name": name, "email": email, "phone": phone}, errors


class ConsistencyHandler(BaseHTTPRequestHandler):
    """HTTP request handler with clean JSON responses and CORS support."""

    server_version = "ConsistencyAI/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:  # noqa: A003
        timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        print(f"[{timestamp}] {self.address_string()} - {fmt % args}", flush=True)

    def _resolve_cors_origin(self) -> str:
        request_origin = self.headers.get("Origin", "")
        if "*" in ALLOWED_ORIGINS:
            return "*"
        if request_origin and request_origin in ALLOWED_ORIGINS:
            return request_origin
        return ALLOWED_ORIGINS[0] if ALLOWED_ORIGINS else ""

    def _send_cors_headers(self) -> None:
        origin = self._resolve_cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Admin-Key")

    def _send_json(self, status_code: int, body: dict[str, Any]) -> None:
        encoded = json.dumps(body).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(encoded)

    def _read_json_body(self) -> tuple[Any | None, int | None, str | None]:
        raw_length = self.headers.get("Content-Length", "0")
        try:
            content_length = int(raw_length)
        except ValueError:
            return None, 400, "Invalid Content-Length header."

        if content_length <= 0:
            return None, 400, "Request body cannot be empty."
        if content_length > MAX_BODY_BYTES:
            return None, 413, "Request body exceeds maximum allowed size."

        raw = self.rfile.read(content_length)
        try:
            return json.loads(raw.decode("utf-8")), None, None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None, 400, "Invalid JSON payload."

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path.rstrip("/") or "/"

        if path == "/":
            self._send_json(
                200,
                {
                    "service": "Consistency.AI API",
                    "status": "running",
                    "endpoints": [
                        "GET /api/health",
                        "GET /api/course",
                        "POST /api/enroll",
                        "GET /api/enrollments",
                    ],
                },
            )
            return

        if path == "/api/health":
            self._send_json(
                200,
                {
                    "status": "ok",
                    "service": "consistency-ai-backend",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                },
            )
            return

        if path == "/api/course":
            self._send_json(200, COURSE_OVERVIEW)
            return

        if path == "/api/enrollments":
            with _storage_lock:
                records = load_enrollments()

            provided_key = self.headers.get("X-Admin-Key", "").strip()
            if ADMIN_KEY and provided_key == ADMIN_KEY:
                self._send_json(200, {"count": len(records), "enrollments": records})
            else:
                self._send_json(
                    200,
                    {
                        "count": len(records),
                        "message": "Set ADMIN_KEY and pass X-Admin-Key header to view records.",
                    },
                )
            return

        self._send_json(404, {"error": "Not found", "path": path})

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path.rstrip("/")

        if path != "/api/enroll":
            self._send_json(404, {"error": "Not found", "path": path})
            return

        payload, err_status, err_message = self._read_json_body()
        if err_status is not None:
            self._send_json(err_status, {"error": err_message})
            return

        cleaned, errors = validate_enrollment_payload(payload)
        if errors:
            self._send_json(
                400,
                {
                    "error": "Validation failed",
                    "message": "Please check the highlighted fields.",
                    "fields": errors,
                },
            )
            return

        enrollment = {
            "id": f"CAI-{uuid.uuid4().hex[:8].upper()}",
            "name": cleaned["name"],
            "email": cleaned["email"],
            "phone": cleaned["phone"],
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }

        with _storage_lock:
            records = load_enrollments()
            records.append(enrollment)
            save_enrollments(records)

        self._send_json(
            201,
            {
                "status": "confirmed",
                "message": f"Welcome, {enrollment['name']}! Your spot is reserved.",
                "enrollment": {
                    "id": enrollment["id"],
                    "name": enrollment["name"],
                    "createdAt": enrollment["createdAt"],
                },
            },
        )


def run() -> None:
    ensure_storage()
    server = ThreadingHTTPServer((HOST, PORT), ConsistencyHandler)
    print(f"Consistency.AI backend listening on http://{HOST}:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    run()
