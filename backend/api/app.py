import subprocess
import sys
from threading import Lock
from fastapi import HTTPException
from backend.ros.graph import Snapshot
from fastapi import FastAPI
from backend.ros.environment import Environment, inspect_environment

app = FastAPI(title="ROS 2 Studio", version="1", docs_url=None, redoc_url=None)
graph_slot = Lock()


@app.get("/api/v1/environment", response_model=Environment)
def environment() -> Environment:
    return inspect_environment()


@app.get("/api/v1/graph", response_model=Snapshot)
def graph() -> Snapshot:
    if not graph_slot.acquire(blocking=False):
        raise HTTPException(429, "Graph inspection is already running.")
    try:
        result = subprocess.run([sys.executable, "-m", "backend.ros.graph"],
                                capture_output=True, timeout=4, check=False)
        if result.returncode:
            raise HTTPException(503, "ROS graph unavailable. Check the ROS installation, domain and middleware.")
        return Snapshot.model_validate_json(result.stdout)
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Graph discovery timed out.")
    finally:
        graph_slot.release()
