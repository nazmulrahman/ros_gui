# Implementation status

Updated 2026-12-09. Phase 0 is complete. Phase 1 has a runnable, tested foundation. The target-desktop and clean no-ROS desktop acceptance runs remain open.

## Baseline

The initial directory contained PRODUCT_SPECIFICATION.md and CONTINUE_IMPLEMENTATION.md. There was no application source, dependency manifest, test suite or local project guidance. The enclosing Git root is above this project and contains unrelated work.

| Environment | Observed configuration |
| --- | --- |
| Development desktop | Ubuntu 22.04.5 x86-64, X11, Python 3.10.12, active Humble, rclpy 3.3.22, rmw_cyclonedds_cpp override, colcon-core 0.21.3, ROS_DOMAIN_ID unset, 15 inherited ament prefixes |
| JavaScript | Initial shell Node 20.19.3; selected already-installed Node 22.16.0 for the pinned Electron 45.6.2 toolchain. Vite 7.3.8, TypeScript 5.9.3 and Dockview React 8.11.1. |
| Host backend | FastAPI 0.156.4, Pydantic 2.14.1, Uvicorn 0.54.0, pytest 9.1.1, httpx 0.28.1 |
| Target backend | Existing ros:jazzy image, Ubuntu 24.04.4 x86-64, Python 3.12.3. Actual ros2 executable under /opt/ros/jazzy and successful compiled rclpy import. |

## Delivered and verified

- Phase 0 establishes ownership boundaries, safety, contracts, design tokens, acceptance criteria and phased coverage of all 28 product modules. The master specification and continuation instructions are preserved.
- Phase 1 includes the sandboxed Electron shell, real FastAPI backend over a private local socket, 14 timestamped environment checks with evidence sources, retry and bounded session output.
- The workbench provides dockable, resizable, closable, maximizable panel groups, split documents, saved layouts and reset. Search runs commands and opens observed checks.
- Preferences cover light/dark/system, density, interface scale and three experience levels. The offline field guide has an interactive publisher/topic/subscriber example and a guided transition to ROS environment inspection.

| Execution | Result |
| --- | --- |
| npm run test:backend on the Humble desktop | 4 passed |
| npm run test:desktop on the Humble desktop | Strict type-check and production build passed. 5 tests passed covering real Electron workflows and backend lifecycle. |
| scripts/test-jazzy-backend.sh with local wheelhouse | 4 passed in the isolated Jazzy container. Additional assertions verified the distro, Python ABI version, CLI and compiled rclpy import. |
| Visual inspection | Examined real light workbench and dark settings captures. Verified panel separation, readable selected rows and inspector values, and compact geometry. |

The original Phase 1 ROS evidence was local environment inventory and binding import. Phase 1 testing did not exercise the graph or hardware. Unset/missing cases combine clearly controlled fixtures and a real unsourced process. The desktop suite also starts with a deliberately unavailable interpreter.

## Phase 2 · Read-only graph snapshots

The ROS graph document now captures namespaced nodes and topic endpoints on demand. It displays endpoint direction, interface name, reliability, durability, actual domain and observation time. A disposable observer owns its context and executor for each capture.

Six backend tests passed on isolated Jazzy, including a real namespaced publisher and subscriber and a second capture after both disappeared. Six desktop/transport tests passed on the Humble host, including a capture through the normal Electron UI. No hardware was involved.

Next implement selectable node/topic relationships and custom interface definition lookup. Dynamic graph updates, services, actions, parameter inspection and the remaining Phase 2 modules are open. The native Jazzy and clean no-ROS desktop matrix from Phase 1 remains open.

The graph now draws a directed connection map for each captured snapshot with zoom and scroll. The Humble Electron run of `npm run test:desktop` passed all six tests, including a real namespaced publisher → topic → subscriber chain checked in the rendered SVG, zoom and endpoint details. Continuous discovery remains open.

## Package manager

Local and SSH targets now expose searchable ROS and system APT catalogs. Search updates as the user types; selecting a result runs an APT simulation on that target. A target-bound preview, native confirmation and installed-version check accompany each installation.

- `npm run test:desktop` passed 10 desktop/transport/package tests on Ubuntu 22.04 with Humble. This covered real local suggestions, simulation, cancellation, failure handling and the existing workbench.
- `scripts/test-package-install.sh` installed and verified a fixture package and its dependency in a disposable Ubuntu 24.04/Jazzy container. The local test used the container's existing root privilege. The workstation PolicyKit authentication prompt was not exercised with a privileged install.
- The same script with STUDIO_SSH_DEBS ran the production SSH transport against a disposable SSH server on loopback. The client process declared Humble, detected Jazzy on the SSH target, and successfully installed and verified the Jazzy package there.

## Phase 2 · Graph selection and interface definitions

Graph nodes and typed topics can be selected with a mouse or keyboard. Their observed endpoints and QoS are listed with a definition lookup that uses the current sourced ROS environment. Missing definitions return an explicit status while graph metadata remains visible.

On Ubuntu 22.04 with Humble, `npm run test:backend` passed 6 tests with the isolated graph test skipped, and `npm run test:desktop` passed 10 tests including selection and a real std_msgs definition. The Jazzy rerun could not start because its temporary Python wheelhouse was absent. Dynamic graph updates, a searchable catalog of installed interfaces, remote sessions and remaining Phase 2 workflows remain open.

## 2026-12-10 · Graph recovery and interface catalog

On the active Ubuntu 22.04/Humble host, both the Studio observer and `ros2 node list --no-daemon` reported an empty node name from the RMW layer. The source of that malformed discovery entry remains undetermined. Graph capture now preserves visible endpoint data, identifies the snapshot as incomplete and retains the underlying middleware error. Independent failures still return their cause through IPC.

Added a searchable catalog of installed message, service and action interfaces with definition lookup. `npm run test:backend` passed 7 tests, with one isolated-graph test skipped. `npm run test:desktop` passed 11 tests, including real installed interface lookup and an isolated publisher/subscriber graph. A separate Electron test captured the actual inherited host graph successfully. This is L3 software discovery evidence for the isolated graph and partial host discovery, with no hardware tests. The Jazzy runtime and isolated full catalog remain to be verified.

Phase 2 continues with continuous graph updates, services, actions and parameter inspection. Remote session selection remains open.

## 2026-12-10 · Package installation feedback

Selecting a result now selects it without starting a simulation. Install prepares the existing dependency review and confirmation, then streams APT output and verified status into a bounded installation log. The log remains available when the panel is reopened during the session.

On Ubuntu 22.04/Humble, `npm run test:desktop` passed 13 tests, including selection, confirmation, cancellation and simulated streaming success/failure. `scripts/test-package-install.sh` installed a fixture package and dependency in a network-isolated Jazzy container, with real APT output and final installed status verified. The container ran as root and did not exercise the workstation PolicyKit prompt.

## 2026-12-10 · Direct package installation

Package selection and one-click installation now use the selected target's APT and dpkg. Installed labels come from that target's package database and refresh after installation. The existing log shows APT output and verified status. The local PolicyKit authorization prompt remains system-controlled.

The package unit tests passed for real local installed status, a simulated remote target, failure and retry. The Electron one-click workflow passed using a simulated installer. The disposable Jazzy fixture test performed a real installation and verified that the package and dependency were installed and the catalog label updated. The workstation PolicyKit prompt was not exercised.

## 2026-12-10 · Live graph updates

The graph can now refresh automatically using serial, bounded snapshot requests. Selection stays open while its node or typed topic remains present. A failure retains and identifies the last successful snapshot. Pausing or closing the document stops subsequent scheduled refreshes.

On Ubuntu 22.04/Humble, an Electron test in localhost-only domain 79 observed a real publisher and topic appear, preserved a selected topic across refresh, and observed its removal after the node exited. Two additional Electron tests used controlled responses to verify failed-refresh feedback and stopping requests on close. The production renderer built and type-checked. Jazzy desktop verification remains open.

Phase 2 remains in progress. Service, action and parameter workflows, remote sessions, continuous high-rate subscriptions and the remaining acceptance matrix are outstanding.

The graph viewport supports pointer dragging to pan over overflowing content. An Electron test verified vertical panning, node selection and zoom on a synthetic large graph. The production renderer built and type-checked on Ubuntu 22.04.

## 2026-12-10 · Service discovery

Graph snapshots now include discovered service names, types and identifiable server node names. The graph's Services section displays this data and can load service definitions. Discovery is read-only and updates with the snapshot.

On Ubuntu 22.04/Humble, the isolated graph suite passed 3 tests with a real namespaced std_srvs/Trigger server, publisher and subscriber, including removal after shutdown. An Electron test verified the service name, type, server and definition through the normal desktop flow. A separate host graph capture discovered services without invoking them. This is L3 isolated ROS discovery evidence. Service calls, request forms, action and parameter workflows, and native Jazzy verification remain open.

## 2026-12-10 · Service calls

Added a service action to discovered services. Studio loads a request template from the installed interface, accepts JSON fields, requires an explicit per-service control toggle and native request confirmation, sends one asynchronous request, and displays the response or failure. The process uses a three-second availability wait and a five-second response deadline. Service and interface validation happens before dispatch.

The Ubuntu 22.04/Humble desktop suite passed 18 tests. A real isolated SetBool server verified cancellation sent no request and confirmation delivered the requested value and response. Tests also covered invalid input and an unavailable service. This is L3 isolated software evidence. Custom interface variants, actual physical service effects, remote session calls and Jazzy remain unverified.

## 2026-12-10 · Phase 3 workspace foundation

Added a Workspace document with native directory selection, creation of a new workspace with src, opening an existing workspace, listing directly contained packages, generating ament_python and ament_cmake packages through the installed ROS CLI, and managed colcon builds with bounded output and process-group cancellation. The generated package license is Apache-2.0. Package generation and builds use the inherited ROS environment.

On Ubuntu 22.04/Humble, `node --test tests/desktop/workspace.test.cjs` passed both tests. They generated and built real Python and CMake packages in a temporary workspace, verified installed manifests, rejected invalid and duplicate names, and checked build failure and cancellation. The Electron workspace test created and built a Python package through the normal UI. Jazzy, ARM64 and a clean no-ROS desktop remain unverified.

Phase 3 is in progress. Monaco editing, nested/multiple workspaces, executable templates and node generation, managed launch, PTY, Git, dependency management, package deletion, full build controls and the verified first tutorial remain open.

The full `npm run test:desktop` regression run passed 21 tests on the Humble host after this increment.

## 2026-12-10 · Workspace package actions and service layout

Service call and definition controls now appear inside their selected service row.

The Workspace panel can source a built workspace for its managed commands, inspect directly contained packages, show resolved package prefix, installed executables, source launch files and source YAML files, create a minimal node in a conventional ament_python package, and run nodes or launch files. Node arguments, a selected YAML parameter file, launch arguments, launch-argument inspection, output and process-group stopping are available. A generated package can also include an initial node. After building, source the workspace again to refresh package resolution.

On Ubuntu 22.04/Humble, `node --test tests/desktop/workspace.test.cjs` passed both tests using generated packages, sourcing, node creation/build/execution/cancellation, parameter-file selection and a harmless launch with arguments. The targeted Electron tests passed for service placement, a real isolated service call, and workspace generation, sourcing, package selection, node execution, parameter file, launch arguments, launch execution and Python node creation.

Workspace sourcing currently applies to workspace-managed processes, not the separate graph and service backend. Package inspection covers packages directly inside src, installed executables, and source launch/YAML files. It does not enumerate live node parameters. The node generator supports conventional ament_python setup.py console_scripts lists. Jazzy desktop, hardware effects, arbitrary package layouts and long-running production launch files remain unverified.

Parameter file contents are viewable in the workspace panel. The workspace tests also verify file contents and reject parameter paths outside the selected package. Service call and definition sections scroll into view beside their service.

## 2026-12-10 · Compact workbench layouts

Reorganized the workspace into a package list, package resources and collapsible output, with dialogs for workspace/package/node creation, parameters and run/launch settings. The graph now keeps the canvas and inspection/services column side by side, and opens calls and definitions in dialogs. Interface and package catalogs use side-by-side lists and details.

On Ubuntu 22.04/Humble, targeted Electron tests exercised the existing workspace, ROS service, graph panning, package installation selection and interface lookup workflows. A 900×600 window test verified the graph and catalog columns fit their panels and that Escape closes a definition dialog. Visual inspection used an Electron screenshot with fixture graph data. Native Jazzy desktop and smaller-than-minimum windows remain unverified.

The full desktop regression run passed 22 tests. After the final dialog adjustment, targeted service-call and compact-layout tests also passed. The layout was visually inspected at 900×600 and at the default desktop size.
