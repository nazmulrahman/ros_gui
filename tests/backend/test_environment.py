import asyncio
import os
import platform
import shutil
import subprocess
import sys
from datetime import datetime
from unittest.mock import patch

import httpx

from backend.api.app import app
from backend.ros.environment import inspect_environment, probe_rclpy


def by_id(inventory):
    return {c.id: c for c in inventory.checks}


def test_real_host_and_typed_api():
    async def read_api():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            result = await client.get("/api/v1/environment")
            assert result.status_code == 200
            schema = (await client.get("/openapi.json")).json()
            assert set(schema["paths"]) == {"/api/v1/environment", "/api/v1/graph", "/api/v1/interface", "/api/v1/interfaces"}
            assert (await client.post("/api/v1/environment")).status_code == 405
            return result.json()

    data = asyncio.run(read_api())
    assert data["schema_version"] == 1
    assert datetime.fromisoformat(data["observed_at"].replace("Z", "+00:00")).utcoffset() is not None
    checks = {c["id"]: c for c in data["checks"]}
    assert len(checks) == len(data["checks"]) == 14
    assert checks["arch"]["value"] == platform.machine()
    assert checks["python"]["source"] == sys.executable
    assert checks["distro"]["value"] == (os.getenv("ROS_DISTRO") or "—")
    for tool in ["ros2", "colcon", "rosdep", "cmake", "git"]:
        assert checks[tool]["value"] == (shutil.which(tool) or "—")
    assert checks["prefixes"]["value"] == (os.getenv("AMENT_PREFIX_PATH") or "—")


def test_unsourced_environment_and_missing_cli(monkeypatch, tmp_path):
    for key in ["ROS_DISTRO", "ROS_DOMAIN_ID", "RMW_IMPLEMENTATION", "AMENT_PREFIX_PATH"]:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("PATH", str(tmp_path))
    (tmp_path / "unsourced").mkdir()
    (tmp_path / "unsourced/setup.bash").touch()
    (tmp_path / "incomplete").mkdir()
    with patch("backend.ros.environment.probe_rclpy", return_value=(None, "No module named rclpy")):
        checks = by_id(inspect_environment(tmp_path))
    for key in ["distro", "domain", "rmw", "prefixes"]:
        assert checks[key].state == "unset"
    assert checks["installed"].value == "unsourced"
    assert checks["ros2"].state == checks["rclpy"].state == "unavailable"


def test_missing_install_root_and_explicit_zero(monkeypatch, tmp_path):
    monkeypatch.setenv("ROS_DOMAIN_ID", "0")
    checks = by_id(inspect_environment(tmp_path / "absent"))
    assert checks["installed"].state == "unavailable"
    assert checks["domain"].value == "0" and checks["domain"].state == "detected"


def test_failed_or_timed_out_import():
    for result, reason in [
        (subprocess.CompletedProcess([], 1, "", "ImportError: missing binding"), "missing binding"),
        (subprocess.TimeoutExpired([], 3), "time limit"),
    ]:
        with patch("subprocess.run") as run:
            if isinstance(result, Exception):
                run.side_effect = result
            else:
                run.return_value = result
            value, detail = probe_rclpy()
            assert value is None and reason in detail
            assert run.call_args.kwargs["timeout"] == 3
