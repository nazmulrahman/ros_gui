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

The preload exposes packages.catalog(host, distro?), packages.install(host, distro, name), packages.log() and packages.onOutput(callback). An empty host selects this computer. Catalogs return target, available package names and installed package names from dpkg. The @system selector lists non-ROS packages. Install validates the selected target and package, invokes APT, streams output and verifies the installed version.

Graph snapshots include services, each with name, interfaces and observed server names. Server attribution comes from ROS per-node discovery and may be incomplete when node discovery reports a warning. The endpoint is read-only.

The desktop preload provides serviceTemplate(name, type) and callService(name, type, request). The main process validates names and JSON, confirms the target and request, then runs a bounded ROS worker. The worker resolves the installed service interface, validates request fields and sends one asynchronous request. A timeout after dispatch reports an unknown outcome.

The desktop workspace capability exposes a native directory chooser, create/open, state, package generation, build and cancellation through named IPC operations. The main process owns the selected workspace path and permits one managed process at a time. State contains the current path, directly contained packages, a bounded output log and operation status. Package generation uses `ros2 pkg create` with the requested ament build type and Apache-2.0 license. Build invokes `colcon build --symlink-install --event-handlers console_direct+` in the selected workspace.

Workspace IPC also provides source(), inspectPackage(name), createNode(packageName, nodeName), inspectLaunch(name, path), and startPackage(name, kind, target, args, parameterFile). Sourcing captures a child shell environment for workspace-managed commands. Package inspection reports the resolved prefix, executables, and source launch/YAML files. Execution uses argument arrays and the existing managed process group. A build invalidates the captured overlay until it is sourced again.

Workspace readParameters(name, filename) reads a selected package's discovered YAML file with a 256 KB limit. Launch argument inspection invokes the ROS launch CLI against the selected source launch file. Workspace-managed run and launch commands use the captured overlay and a fixed argument array.
