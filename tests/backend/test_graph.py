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
    from std_srvs.srv import Trigger

    rclpy.init(args=[])
    node = rclpy.create_node("sample", namespace="/studio_test")
    try:
        node.create_service(Trigger, "reset", lambda request, response: response)
        node.create_publisher(String, "events", 5)
        node.create_subscription(String, "events", lambda _: None, 5)
        snapshot = graph()
        assert snapshot.nodes == ["/studio_test/sample"]
        service = next(s for s in snapshot.services if s.name == "/studio_test/reset")
        assert service.interfaces == ["std_srvs/srv/Trigger"]
        assert service.servers == ["/studio_test/sample"]
        endpoints = [e for e in snapshot.endpoints if e.topic == "/studio_test/events"]
        assert {e.role for e in endpoints} == {"publisher", "subscription"}
        assert all(e.interface == "std_msgs/msg/String" and e.reliability == "RELIABLE" for e in endpoints)
    finally:
        node.destroy_node()
        rclpy.shutdown()
    after = graph()
    assert not after.nodes
    assert not any(s.name == "/studio_test/reset" for s in after.services)


def test_invalid_discovered_node_name_preserves_observed_endpoints():
    from unittest.mock import patch
    from rclpy.impl.implementation_singleton import rclpy_implementation
    from rclpy.node import Node
    from backend.ros.graph import observe

    error = rclpy_implementation.RCLError("empty node name returned by the RMW layer")
    with patch.object(Node, "get_node_names_and_namespaces", side_effect=error):
        snapshot = observe()
    assert "empty node name" in snapshot.warnings[0]
    assert "inferred" in snapshot.warnings[0]
