# API reference

Electron's preload exposes the environment operation, `window.studio.inspect(): Promise<Inventory>`. Main sends a fixed GET request to the private backend. The renderer supplies no path, host, command or parameters.

## GET /api/v1/environment

Returns HTTP 200 and a fresh inventory. Pydantic models in backend/ros/environment.py define the wire contract. GET /openapi.json describes it at runtime. apps/desktop/src/model.ts types the renderer boundary.

| Field | Meaning |
| --- | --- |
| schema_version | Integer literal 1 |
| observed_at | UTC ISO 8601 time when this inspection finished |
| checks | Ordered array of records with stable id, group, name, value, state, source and detail |
| group | Host, ROS environment or Development tools |
| state | detected, unset or unavailable |
| value | Display string. A missing value uses an em dash and an explicit state. |
| source / detail | Evidence location or method, plus its interpretation or import error |

IDs in version 1 are os, arch, python, distro, rmw, domain, prefixes, installed, rclpy, ros2, colcon, rosdep, cmake and git. The domain and middleware values report overrides. A compiled rclpy import runs with a three-second timeout. Prefixes retain search order. Installed distributions are conventional /opt/ros entries with setup.bash.

A partial environment is a successful result with per-check availability. Transport failure, backend failure or an unsupported schema leaves the inventory unavailable in the UI. A refresh retries the operation. Main caps responses at 256 KiB, waits up to five seconds for a socket to become reachable and applies a five-second socket inactivity timeout. Local endpoints accept no write operations.

## GET /api/v1/graph

The named preload operation is `window.studio.graph()`. Each request uses a fresh backend-owned observer process with a four-second timeout, including a 1.25-second discovery window. The response contains observed_at, domain_id, fully qualified nodes and topic endpoints. Each endpoint identifies its node, topic, interface, role, reliability and durability. Multiple entries may share names. HTTP 429 indicates another capture is active, 503 indicates ROS initialization or inspection failed, and 504 indicates timeout. Discovery is asynchronous and a snapshot may be partial.

## Desktop package administration

The named preload operations are packages.catalog(host, distro?), packages.preview(host, distro, name) and packages.install(previewId). An empty host selects this computer. Catalogs return host, detected distro, selectable distros and package names. The system catalog uses the reserved selector @system. A preview returns a short-lived ID, simulated APT output and the command for review. Installation requires a native confirmation and returns verified status. This capability lives in Electron main and shares the main-frame origin check.
