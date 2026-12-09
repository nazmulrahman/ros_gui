"""One-shot graph observer. Import ROS only inside the bounded worker process."""
import os
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel


class Endpoint(BaseModel):
    node: str
    topic: str
    interface: str
    role: Literal["publisher", "subscription"]
    reliability: str
    durability: str


class Snapshot(BaseModel):
    observed_at: datetime
    domain_id: int
    nodes: list[str]
    endpoints: list[Endpoint]


def full_name(namespace, name):
    return f"{namespace.rstrip('/')}/{name}"


def observe() -> Snapshot:
    import rclpy
    from rclpy.context import Context
    from rclpy.executors import SingleThreadedExecutor

    ctx = Context()
    rclpy.init(args=[], context=ctx)
    try:
        node = rclpy.create_node(f"studio_observer_{os.getpid()}", context=ctx,
                                 start_parameter_services=False, enable_rosout=False)
        try:
            executor = SingleThreadedExecutor(context=ctx)
            try:
                executor.add_node(node)
                import time
                deadline = time.monotonic() + 1.25
                while time.monotonic() < deadline:
                    executor.spin_once(timeout_sec=max(0, deadline - time.monotonic()))
                observer = node.get_fully_qualified_name()
                names = sorted(full_name(ns, name) for name, ns in node.get_node_names_and_namespaces())
                endpoints = []
                for topic, _ in sorted(node.get_topic_names_and_types()):
                    for role, lookup in (("publisher", node.get_publishers_info_by_topic),
                                         ("subscription", node.get_subscriptions_info_by_topic)):
                        for info in lookup(topic):
                            owner = full_name(info.node_namespace, info.node_name)
                            if owner != observer:
                                endpoints.append(Endpoint(node=owner, topic=topic, interface=info.topic_type,
                                    role=role, reliability=info.qos_profile.reliability.name,
                                    durability=info.qos_profile.durability.name))
                return Snapshot(observed_at=datetime.now(timezone.utc), domain_id=ctx.get_domain_id(),
                                nodes=[n for n in names if n != observer], endpoints=endpoints)
            finally:
                executor.shutdown()
        finally:
            node.destroy_node()
    finally:
        ctx.try_shutdown()


if __name__ == "__main__":
    print(observe().model_dump_json())
