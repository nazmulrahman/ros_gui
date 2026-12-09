"""Private desktop transport. EOF on the owning Electron process closes the server."""
import argparse
import os
import signal
import sys
import threading

import uvicorn

from backend.api.app import app


def watch_owner() -> None:
    sys.stdin.buffer.read()
    os.kill(os.getpid(), signal.SIGTERM)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--socket", required=True)
    args = parser.parse_args()
    threading.Thread(target=watch_owner, daemon=True).start()
    uvicorn.run(app, uds=args.socket, access_log=False, log_level="warning")
