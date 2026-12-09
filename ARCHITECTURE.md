# Architecture

The workbench is a desktop IDE shell with several independent documents and tools. A local ROS installation, remote host, offline workspace, bag, simulation session and isolated learning workspace will each have an explicit session identity. Phase 1 implements the local environment view and bundled offline reading.

## Current execution path

```text
Sandboxed React renderer (documents, Dockview, preferences)
   │ window.studio.inspect() via context-isolated preload
Electron main (validates originating window, main frame and URL)
   │ GET /api/v1/environment over a private Unix domain socket
FastAPI synchronous route in worker thread
   ├─ OS metadata, interpreter, PATH, selected environment variables
   ├─ installation directory evidence
   └─ bounded child interpreter import of rclpy and its compiled binding
```

The desktop process creates a unique private directory, owns one backend child, coalesces in-flight requests and retries connection during startup. A later refresh can start a replacement after a child exits. Closing the desktop signals the child and removes the socket directory. An EOF watcher lets the server exit if its owner disappears unexpectedly. The renderer drops failed snapshots and retains the last 100 output entries per session.

## Source ownership

| Area | Implemented boundary | Extension point |
| --- | --- | --- |
| apps/desktop/electron | Window, local asset protocol, named IPC, backend ownership | Session and managed-process lifecycle |
| apps/desktop/src | Typed probe consumer, workspace shell, document panels, preferences and layouts | Workspace, editor, graph, 3D and learning documents |
| backend/api | Versioned FastAPI REST resource and generated OpenAPI schema | Authenticated remote transport and typed event streams |
| backend/ros | Read-only inventory of the backend process | ROS executor, interface reflection and graph adapter |
| tests | API, failure fixtures and real desktop workflows | Isolated ROS integration, simulation and packaging suites |

Introduce workspace, processes, diagnostics and remote services when their first callers exist. Shared UI tokens, ROS contracts, editor, graph and visualization libraries can be extracted around tested boundaries. ROS workspaces opened in the IDE remain distinct from the application's source tree.

## Recorded decisions

| Decision | Rationale and consequences |
| --- | --- |
| ADR-001 · Electron + React/TypeScript + Vite, FastAPI/Python | Keeps the renderer independent of the ROS Python ABI. Always use a compatible Python on the host that owns ROS. |
| ADR-002 · Versioned REST over per-instance Unix socket on Linux | Main owns transport, startup and deadlines. The renderer has named read operations for inventory and explicit graph snapshots. Remote sessions will need a separately authenticated transport. |
| ADR-003 · Inspect before graph initialization | Shell configuration, executable resolution and importability are independent evidence. Studio starts with zero graph entities or subscriptions of its own. |
| ADR-004 · Dockview documents and local versioned preferences | Tabs, groups, resizing and layout serialization are shared shell facilities. Persist layout and UI choices in the Electron profile. Reserve SQLite for workspace metadata, lesson progress, settings migrations and history requiring transactions. |
| ADR-005 · Bundle the offline learning surface | The field guide and settings are available even when the backend fails. Later lessons can attach workspace/runtime evidence to verifiable steps. |

## Planned runtime boundaries

A session-scoped ROS executor will own node and client handles, expose snapshots and timestamped diffs, and dispatch work off the HTTP/UI loops. Subscriptions will be reference counted by session, resolved name, type and QoS. Bound per-client queues, report dropped samples, and dispose resources after cancellation, disconnect and session closure. High-rate sensors will use selective binary streams and downsampling. A missing custom interface must preserve discovery metadata and explain the unavailable decoder.

Workspace edits, builds, launch groups, PTYs and Git operations will use scoped capabilities. Track owned process groups, cancellation, deadlines, audit records and any work left after unexpected termination. Remote SSH credentials belong to an OS credential store. Simulation, learning and playback need isolated sessions before they can produce ROS traffic. Each boundary has an acceptance gate in REQUIREMENTS.md.

Package administration lives in Electron main so the native approval dialog and short-lived plan belong to the same process. The renderer receives catalog and simulation data. Main owns the command arguments, local PolicyKit invocation, SSH transport and post-install status query. The ROS backend and executor are independent of these administrative operations.
