"""Minimal loopback-only HTTP adapter for the local JobPilot ranking baseline."""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from ranking import MODEL_VERSION, rank

MAX_BODY_BYTES = 1_500_000
MAX_JOBS = 100
MAX_TEXT_LENGTH = 30_000


class Handler(BaseHTTPRequestHandler):
    server_version = "JobPilotML/1.0"

    def _json(self, status: int, body: dict[str, Any]) -> None:
        encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._json(200, {"ok": True, "modelVersion": MODEL_VERSION})
            return
        self._json(404, {"error": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/rank":
            self._json(404, {"error": "Not found"})
            return
        if not self.headers.get("Content-Type", "").lower().startswith("application/json"):
            self._json(415, {"error": "Expected JSON"})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._json(400, {"error": "Invalid content length"})
            return
        if size <= 0 or size > MAX_BODY_BYTES:
            self._json(413, {"error": "Request body size is invalid"})
            return
        try:
            payload = json.loads(self.rfile.read(size))
            candidate = payload["candidateText"]
            jobs = payload["jobs"]
            if not isinstance(candidate, str) or len(candidate) > MAX_TEXT_LENGTH:
                raise ValueError("Invalid candidate text")
            if not isinstance(jobs, list) or len(jobs) > MAX_JOBS:
                raise ValueError("Invalid job list")
            if any(not isinstance(job, dict) or not isinstance(job.get("id"), str) for job in jobs):
                raise ValueError("Invalid job record")
            self._json(200, rank(candidate, jobs))
        except (KeyError, TypeError, ValueError, json.JSONDecodeError):
            self._json(400, {"error": "Invalid rank request"})
        except Exception:
            self._json(500, {"error": "Ranking failed"})

    def log_message(self, fmt: str, *args: object) -> None:
        # Do not log request bodies or candidate resume text.
        print(f"[ml] {self.address_string()} {fmt % args}")


def main() -> None:
    host = os.getenv("ML_ENGINE_HOST", "127.0.0.1")
    if host not in {"127.0.0.1", "localhost", "::1"}:
        raise SystemExit("The unauthenticated ML adapter must bind to loopback only.")
    port = int(os.getenv("ML_ENGINE_PORT", "8020"))
    print(f"JobPilot ML engine listening on http://{host}:{port} (loopback only)")
    ThreadingHTTPServer((host, port), Handler).serve_forever()


if __name__ == "__main__":
    main()
