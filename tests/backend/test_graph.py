import os
import subprocess
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from backend.api.app import graph


def test_graph_failure_and_retry():
    with patch("backend.api.app.subprocess.run", return_value=subprocess.CompletedProcess([], 1, b"", b"")):
        with pytest.raises(HTTPException) as failed:
            graph()
        assert failed.value.status_code == 503
    with patch("backend.api.app.subprocess.run", side_effect=subprocess.TimeoutExpired([], 4)):
        with pytest.raises(HTTPException) as failed:
            graph()
        assert failed.value.status_code == 504


@pytest.mark.skipif(os.getenv("STUDIO_ISOLATED_GRAPH_TEST") != "1", reason="Requires isolated DDS domain")
def test_real_namespaced_endpoints():
    import rclpy
    from std_msgs.msg import String

    rclpy.init(args=[])
    node = rclpy.create_node("sample", namespace="/studio_test")
    try:
        node.create_publisher(String, "events", 5)
        node.create_subscription(String, "events", lambda _: None, 5)
        snapshot = graph()
        assert snapshot.nodes == ["/studio_test/sample"]
        endpoints = [e for e in snapshot.endpoints if e.topic == "/studio_test/events"]
        assert {e.role for e in endpoints} == {"publisher", "subscription"}
        assert all(e.interface == "std_msgs/msg/String" and e.reliability == "RELIABLE" for e in endpoints)
    finally:
        node.destroy_node()
        rclpy.shutdown()
    assert not graph().nodes
