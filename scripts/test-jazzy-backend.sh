#!/usr/bin/env bash
# Supply the path to a wheelhouse containing pip and the Python 3.12 test requirements.
set -euo pipefail
wheelhouse=$(realpath "${1:?Usage: test-jazzy-backend.sh WHEELHOUSE}")
project_dir=$(cd "$(dirname "$0")/.." && pwd)
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges \
  --user "$(id -u):$(id -g)" --tmpfs /tmp:rw,exec,mode=1777 \
  --mount "type=bind,src=$project_dir/backend,dst=/studio/backend,readonly" \
  --mount "type=bind,src=$project_dir/tests/backend,dst=/studio/tests/backend,readonly" \
  --mount "type=bind,src=$wheelhouse,dst=/wheels,readonly" \
  --workdir /studio -e ROS_LOG_DIR=/tmp/studio-ros-log -e ROS_DOMAIN_ID=82 -e STUDIO_ISOLATED_GRAPH_TEST=1 -e PYTHONDONTWRITEBYTECODE=1 -e PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 \
  ros:jazzy bash -eu -c '
    pip_wheels=(/wheels/pip-*.whl)
    PYTHONPATH="${pip_wheels[0]}${PYTHONPATH:+:$PYTHONPATH}" python3 -m pip install \
      --disable-pip-version-check --no-cache-dir --no-index --find-links=/wheels \
      --target=/tmp/studio-deps -q -r tests/backend/requirements.txt
    export PYTHONPATH="/tmp/studio-deps${PYTHONPATH:+:$PYTHONPATH}"
    python3 -m pytest -p no:cacheprovider -q tests/backend
    python3 - <<"PY"
from backend.ros.environment import inspect_environment
checks = {row.id: row for row in inspect_environment().checks}
for key in ("os", "arch", "python", "distro", "installed", "ros2", "rclpy"):
    print(f"{key} = {checks[key].value}")
assert checks["distro"].value == "jazzy"
assert checks["python"].value.startswith("3.12.")
assert checks["ros2"].state == checks["rclpy"].state == "detected"
PY'
