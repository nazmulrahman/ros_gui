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
            detail = result.stderr.decode("utf-8", errors="replace").strip().splitlines()
            explanation = detail[-1][:500] if detail else "The ROS observer exited without diagnostics."
            raise HTTPException(503, "ROS graph unavailable: " + explanation)
        return Snapshot.model_validate_json(result.stdout)
    except subprocess.TimeoutExpired:
        raise HTTPException(504, "Graph discovery timed out.")
    finally:
        graph_slot.release()


@app.get("/api/v1/interface")
def interface(name: str):
    import re
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*/(?:msg|srv|action)/[A-Za-z][A-Za-z0-9_]*", name) or len(name) > 255:
        raise HTTPException(422, "Invalid ROS interface name.")
    try:
        result = subprocess.run(["ros2", "interface", "show", name], capture_output=True,
                                text=True, timeout=5, check=False)
    except (OSError, subprocess.TimeoutExpired):
        return {"name": name, "definition": None, "error": "ROS interface lookup is unavailable or timed out."}
    if result.returncode:
        return {"name": name, "definition": None, "error": "Definition unavailable in this sourced environment."}
    return {"name": name, "definition": result.stdout[:200000], "error": None}


@app.get("/api/v1/interfaces")
def interfaces():
    try:
        result = subprocess.run(["ros2", "interface", "list"], capture_output=True,
                                text=True, timeout=8, check=False)
    except (OSError, subprocess.TimeoutExpired):
        raise HTTPException(503, "ROS interface catalog is unavailable or timed out.")
    if result.returncode:
        raise HTTPException(503, "Could not read the installed ROS interface catalog.")
    import re
    names = sorted(set(line.strip() for line in result.stdout.splitlines()
                       if re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*/(?:msg|srv|action)/[A-Za-z][A-Za-z0-9_]*", line.strip())))
    return {"interfaces": names}
