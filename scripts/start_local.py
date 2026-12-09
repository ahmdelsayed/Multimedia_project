from __future__ import annotations

"""Cross-platform local launcher for Multimedia Lab.

The launcher selects one free localhost port and prints the exact URL. It
deliberately disables Uvicorn reload to avoid multiple old server processes
fighting over the same port.
"""

import os
import socket
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def load_dotenv(path: Path = PROJECT_ROOT / ".env") -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if value and value[0:1] == value[-1: ] and value.startswith(("'", '\"')):
            value = value[1:-1]
        if key and key.replace("_", "").isalnum():
            os.environ.setdefault(key, value)


def port_is_available(host: str, port: int) -> bool:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.bind((host, port))
        return True
    except OSError:
        return False


def choose_port(host: str, preferred: int = 8000, scan_count: int = 11) -> int:
    requested = os.environ.get("MM_PORT", "").strip()
    if requested:
        try:
            port = int(requested)
        except ValueError as exc:
            raise RuntimeError("MM_PORT must be a valid port number.") from exc
        if not 1 <= port <= 65535:
            raise RuntimeError("MM_PORT must be between 1 and 65535.")
        if not port_is_available(host, port):
            raise RuntimeError(
                f"Port {port} is already in use. Stop the other app, or choose another port in .env (MM_PORT=...)."
            )
        return port

    for port in range(preferred, min(65536, preferred + scan_count)):
        if port_is_available(host, port):
            return port
    raise RuntimeError(
        f"No free port was found between {preferred} and {preferred + scan_count - 1}. "
        "Close an older Multimedia Lab server and try again."
    )


def main() -> int:
    os.chdir(PROJECT_ROOT)
    if sys.version_info < (3, 10):
        print("Python 3.10 or newer is required.", file=sys.stderr)
        return 2

    load_dotenv()
    host = os.environ.get("MM_HOST", "127.0.0.1").strip() or "127.0.0.1"
    try:
        port = choose_port(host)
    except (RuntimeError, OSError) as exc:
        print(f"Multimedia Lab could not start: {exc}", file=sys.stderr)
        return 2

    display_host = "127.0.0.1" if host in {"0.0.0.0", "::"} else host
    url = f"http://{display_host}:{port}"
    print("\nMultimedia Lab — Local Server", flush=True)
    print(f"Project folder: {PROJECT_ROOT}", flush=True)
    print(f"Open this exact address: {url}", flush=True)
    print(f"API health check: {url}/api/health", flush=True)
    print("Keep this terminal window open. Press Ctrl+C here to stop the server.", flush=True)
    if port != 8000:
        print("Note: port 8000 was busy, so this run selected the available port shown above.", flush=True)

    try:
        import uvicorn
        uvicorn.run(
            "backend.main:app", host=host, port=port, reload=False,
            log_level=os.environ.get("MM_LOG_LEVEL", "info").lower(),
        )
    except KeyboardInterrupt:
        print("\nMultimedia Lab stopped.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
