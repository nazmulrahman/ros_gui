"""Read-only evidence about the backend process. Never initialize a ROS context."""
import os
import platform
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from pydantic import BaseModel


class Check(BaseModel):
    id: str
    group: Literal["Host", "ROS environment", "Development tools"]
    name: str
    value: str
    state: Literal["detected", "unset", "unavailable"]
    source: str
    detail: str


class Environment(BaseModel):
    schema_version: Literal[1] = 1
    observed_at: datetime
    checks: list[Check]


def installed_distributions(root: Path) -> list[str]:
    try:
        return sorted(p.name for p in root.iterdir() if (p / "setup.bash").is_file())
    except OSError:
        return []


def probe_rclpy() -> tuple[str | None, str]:
    # Use the same interpreter and inherited overlays. Importing the compiled
    # binding catches Python ABI and missing shared-library mismatches.
    try:
        result = subprocess.run(
            [sys.executable, "-c", "import rclpy; from rclpy.impl.implementation_singleton "
             "import rclpy_implementation; print(rclpy.__file__)"],
            capture_output=True, text=True, timeout=3, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None, "The client library probe could not finish within its time limit."
    if result.returncode != 0:
        lines = result.stderr.strip().splitlines()
        return None, (lines[-1][:350] if lines else "The Python import failed.")
    return "Importable", result.stdout.strip()[:500]


def inspect_environment(ros_root: Path = Path("/opt/ros")) -> Environment:
    checks: list[Check] = []

    def add(key, group, name, value, source, detail, missing="unavailable"):
        checks.append(Check(id=key, group=group, name=name, value=value or "—",
                            state="detected" if value else missing, source=source, detail=detail))

    try:
        os_name = platform.freedesktop_os_release().get("PRETTY_NAME")
    except OSError:
        os_name = platform.system()
    add("os", "Host", "Operating system", os_name, "/etc/os-release", "Operating system of the local backend.")
    add("arch", "Host", "Architecture", platform.machine(), "platform.machine()", "Machine architecture reported by the kernel.")
    add("python", "Host", "Python", platform.python_version(), sys.executable, "Interpreter running the environment probe.")
    for key, label, variable, detail in [
        ("distro", "Active distribution", "ROS_DISTRO", "Distribution declared by the inherited shell."),
        ("rmw", "Middleware override", "RMW_IMPLEMENTATION", "Requested RMW implementation. When unset, ROS chooses its default."),
        ("domain", "Domain override", "ROS_DOMAIN_ID", "Requested discovery domain. An unset override normally uses domain 0."),
        ("prefixes", "Sourced prefixes", "AMENT_PREFIX_PATH", "Ordered package search prefixes inherited by this process."),
    ]:
        add(key, "ROS environment", label, os.environ.get(variable), variable, detail, "unset")
    add("installed", "ROS environment", "Installed distributions",
        ", ".join(installed_distributions(ros_root)), str(ros_root), "Directories here containing setup.bash. Custom install locations may also exist.")
    value, detail = probe_rclpy()
    add("rclpy", "ROS environment", "Python client", value, "Python import · rclpy", detail)
    for tool, detail in [
        ("ros2", "ROS command-line entry point."), ("colcon", "ROS workspace build tool."),
        ("rosdep", "System dependency resolver."), ("cmake", "CMake build system."), ("git", "Version control client."),
    ]:
        add(tool, "Development tools", tool, shutil.which(tool), "PATH", detail)
    return Environment(observed_at=datetime.now(timezone.utc), checks=checks)
