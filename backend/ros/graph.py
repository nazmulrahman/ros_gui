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


class Service(BaseModel):
    name: str
    interfaces: list[str]
    servers: list[str]


class Snapshot(BaseModel):
    observed_at: datetime
    domain_id: int
    nodes: list[str]
    endpoints: list[Endpoint]
    warnings: list[str] = []
    services: list[Service] = []


def full_name(namespace, name):
    return f"{namespace.rstrip('/')}/{name}"


def observe() -> Snapshot:
    import rclpy
    from rclpy.context import Context
    from rclpy.executors import SingleThreadedExecutor
    from rclpy.impl.implementation_singleton import rclpy_implementation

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
                warnings = []
                try:
                    names = sorted(full_name(ns, name) for name, ns in node.get_node_names_and_namespaces())
                except Exception as error:
                    if not isinstance(error, rclpy_implementation.RCLError):
                        raise
                    warnings.append("Node enumeration failed: " + str(error)[:500] +
                                    ". Nodes below are inferred from visible topic endpoints; nodes without endpoints may be missing.")
                    names = []
                endpoints = []
                for topic, _ in sorted(node.get_topic_names_and_types()):
                    for role, lookup in (("publisher", node.get_publishers_info_by_topic),
                                         ("subscription", node.get_subscriptions_info_by_topic)):
                        try:
                            infos = lookup(topic)
                        except Exception as error:
                            if not isinstance(error, rclpy_implementation.RCLError):
                                raise
                            warnings.append(f"Endpoint discovery failed for {topic} ({role}): {str(error)[:300]}")
                            continue
                        for info in infos:
                            owner = full_name(info.node_namespace, info.node_name)
                            if owner != observer:
                                endpoints.append(Endpoint(node=owner, topic=topic, interface=info.topic_type,
                                    role=role, reliability=info.qos_profile.reliability.name,
                                    durability=info.qos_profile.durability.name))
                if warnings:
                    names = sorted(set(names) | {endpoint.node for endpoint in endpoints if endpoint.node != "/"})
                services = {}
                try:
                    for service_name, types in node.get_service_names_and_types():
                        services[service_name] = Service(name=service_name, interfaces=sorted(types), servers=[])
                except rclpy_implementation.RCLError as error:
                    warnings.append("Service discovery failed: " + str(error)[:300])
                for owner in names:
                    namespace, _, node_name = owner.rpartition("/")
                    if not node_name or not owner.startswith("/"):
                        continue
                    try:
                        advertised = node.get_service_names_and_types_by_node(node_name, namespace or "/")
                    except rclpy_implementation.RCLError as error:
                        warnings.append(f"Service server discovery failed for {owner}: {str(error)[:300]}")
                        continue
                    for service_name, types in advertised:
                        entry = services.setdefault(service_name, Service(name=service_name, interfaces=sorted(types), servers=[]))
                        entry.interfaces = sorted(set(entry.interfaces) | set(types))
                        if owner not in entry.servers:
                            entry.servers.append(owner)
                return Snapshot(services=sorted(services.values(), key=lambda item: item.name), warnings=warnings, observed_at=datetime.now(timezone.utc), domain_id=ctx.get_domain_id(),
                                nodes=[n for n in names if n != observer], endpoints=endpoints)
            finally:
                executor.shutdown()
        finally:
            node.destroy_node()
    finally:
        ctx.try_shutdown()


if __name__ == "__main__":
    print(observe().model_dump_json())
