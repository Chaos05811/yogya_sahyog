"""Tiny static server for the dummy frontend. Prefer `python -m main`."""

from __future__ import annotations

import argparse
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default=os.getenv("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.getenv("FRONTEND_PORT", "8080")))
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(HERE))
    httpd = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"dummy frontend http://{args.host}:{args.port}")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
