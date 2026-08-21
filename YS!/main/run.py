"""Start CNN, RAG, prediction, brain, and LLM together from the YS root.

    python -m main
    python main/run.py
    python main/run.py --only llm
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

YS_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(YS_ROOT))

from main.config import (  # noqa: E402
    BRAIN_PORT,
    CNN_PORT,
    FRONTEND_PORT,
    HOST,
    LLM_PORT,
    PLANNING_PORT,
    PREDICTION_PORT,
    PREDICTION_ROOT,
    RAG_PORT,
)

SERVICES = {
    "rag": ("rag", RAG_PORT),
    "cnn": ("cnn", CNN_PORT),
    "prediction": (str(PREDICTION_ROOT.name), PREDICTION_PORT),
    "brain": ("brain", BRAIN_PORT),
    "llm": ("llm", LLM_PORT),
    "planning": ("planning", PLANNING_PORT),
    "frontend": ("frontend", FRONTEND_PORT),
}

START_ORDER = ("rag", "cnn", "prediction", "brain", "llm", "planning", "frontend")


def port_in_use(port: int) -> bool:
    """Return True if something is already listening on HOST:port (Windows-safe)."""
    import socket

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.4)
        return sock.connect_ex((HOST, port)) == 0


def spawn(name: str, app_dir: str, port: int) -> subprocess.Popen:
    if port_in_use(port):
        raise SystemExit(
            f"{name} cannot start: port {port} is already in use.\n"
            f"Stop the old process (Task Manager / kill the python or node on that port), "
            f"then run again:\n"
            f"  python -m main\n"
            f"Or free the port, e.g. PowerShell:\n"
            f"  Get-NetTCPConnection -LocalPort {port} -State Listen | "
            f"% {{ Stop-Process -Id $_.OwningProcess -Force }}"
        )
    env = os.environ.copy()
    existing = env.get("PYTHONPATH", "")
    env["PYTHONPATH"] = str(YS_ROOT) + (os.pathsep + existing if existing else "")
    if name == "frontend":
        cmd = [
            sys.executable,
            str(YS_ROOT / "frontend" / "serve.py"),
            "--host",
            HOST,
            "--port",
            str(port),
        ]
    else:
        cmd = [
            sys.executable,
            "-m",
            "uvicorn",
            "src.api:app",
            "--app-dir",
            str(YS_ROOT / app_dir),
            "--host",
            HOST,
            "--port",
            str(port),
        ]
    print(f"starting {name:12} http://{HOST}:{port}  ({app_dir})")
    return subprocess.Popen(cmd, cwd=str(YS_ROOT), env=env)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the farm fusion stack.")
    parser.add_argument(
        "--only",
        nargs="*",
        choices=list(SERVICES),
        help="Start only these services (default: all).",
    )
    args = parser.parse_args()
    names = args.only or list(START_ORDER)

    procs: list[tuple[str, subprocess.Popen]] = []
    try:
        for name in START_ORDER:
            if name not in names:
                continue
            app_dir, port = SERVICES[name]
            procs.append((name, spawn(name, app_dir, port)))
            time.sleep(0.4)
        print("\nDummy frontend:")
        print(f"  http://{HOST}:{FRONTEND_PORT}")
        print("Frontend talks to LLM:")
        print(f"  POST http://{HOST}:{LLM_PORT}/chat")
        print(f"  POST http://{HOST}:{LLM_PORT}/chat-image")
        print("Brain fusion JSON:")
        print(f"  POST http://{HOST}:{BRAIN_PORT}/fuse")
        print("Planning pipeline:")
        print(f"  POST http://{HOST}:{PLANNING_PORT}/plan-from-context")
        print("Ctrl+C stops every service.\n")
        while True:
            for name, proc in procs:
                code = proc.poll()
                if code is not None:
                    raise SystemExit(f"{name} exited with code {code}")
            time.sleep(1)
    except KeyboardInterrupt:
        print("\nstopping services...")
    finally:
        for _name, proc in reversed(procs):
            if proc.poll() is None:
                proc.terminate()
        deadline = time.time() + 8
        for name, proc in procs:
            remaining = max(0.1, deadline - time.time())
            try:
                proc.wait(timeout=remaining)
            except subprocess.TimeoutExpired:
                proc.kill()
                print(f"killed {name}")


if __name__ == "__main__":
    main()
