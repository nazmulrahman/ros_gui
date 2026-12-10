"""Bounded, single-request ROS service worker, controlled by the desktop process."""
import json
import sys
import time

from rosidl_runtime_py.convert import message_to_ordereddict
from rosidl_runtime_py.set_message import set_message_fields
from rosidl_runtime_py.utilities import get_service


def run(data):
    import rclpy
    from rclpy.context import Context
    from rclpy.executors import SingleThreadedExecutor
    from rclpy.validate_full_topic_name import validate_full_topic_name

    name, interface = data["name"], data["interface"]
    validate_full_topic_name(name, is_service=True)
    service_type = get_service(interface)
    request = service_type.Request()
    if data["operation"] == "template":
        return {"request": message_to_ordereddict(request)}
    set_message_fields(request, data["request"])
    ctx = Context()
    rclpy.init(args=[], context=ctx)
    try:
        node = rclpy.create_node("studio_service_client", context=ctx,
                                 enable_rosout=False, start_parameter_services=False)
        try:
            client = node.create_client(service_type, name)
            try:
                if not client.wait_for_service(timeout_sec=3.0):
                    return {"error": "Service unavailable; no request was sent."}
                executor = SingleThreadedExecutor(context=ctx)
                try:
                    executor.add_node(node)
                    future = client.call_async(request)
                    deadline = time.monotonic() + 5.0
                    while not future.done() and time.monotonic() < deadline:
                        executor.spin_once(timeout_sec=max(0, deadline - time.monotonic()))
                    if not future.done():
                        return {"error": "Response timed out. The server may still have processed the request."}
                    if future.exception():
                        return {"error": str(future.exception())}
                    return {"response": message_to_ordereddict(future.result())}
                finally:
                    executor.shutdown()
            finally:
                node.destroy_client(client)
        finally:
            node.destroy_node()
    finally:
        ctx.try_shutdown()


if __name__ == "__main__":
    try:
        data = json.loads(sys.stdin.read(65537))
        print(json.dumps(run(data), allow_nan=False))
    except Exception as error:
        print(json.dumps({"error": f"{type(error).__name__}: {error}"}))
