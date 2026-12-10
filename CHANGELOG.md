# Changelog

## 2026-12-09 · First development milestone

- Established the project architecture, acceptance criteria, compact design system, safety boundaries, runbooks, contributor guidance and roadmap for the full ROS 2 IDE.
- Added the Electron/React/TypeScript workbench, FastAPI inventory service, source-aware ROS and toolchain inspection, docked documents, local preferences, command search and offline field guide.
- Added API, transport and real desktop regression tests, including failure recovery and persisted layouts. Exercised the backend on Humble and Jazzy. Detailed evidence and platform gaps are in [implementation status](IMPLEMENTATION_STATUS.md).

## Phase 2 · Graph discovery

Added explicit, timestamped graph snapshots with node namespaces, endpoint direction, interface names and endpoint QoS. Verified discovery and disappearance on isolated Jazzy and exercised desktop capture on Humble.

Graph snapshots now open as directed node/topic diagrams with zoom and scroll. Detailed endpoint records remain available below the diagram.

Added an APT package manager with incremental package suggestions, target-aware ROS and system catalogs, dependency previews, native install confirmation, and local or SSH execution.

Added selectable graph elements, endpoint inspection and sourced ROS interface definition lookup.

Graph capture now reports partial results when ROS node enumeration fails. Added a searchable interface explorer for installed messages, services and actions.

Package selection now has a separate Install action. The package manager displays streaming installation output and verified success or failure.

Package installation now starts from the first Install click, with APT output shown in the log. Search results identify installed packages using the selected target's dpkg database.

Added optional live graph refresh, selection preservation, pause, and last-successful-snapshot feedback on discovery failure.

Added drag-to-pan to the graph viewport.

Added read-only service discovery and service definition lookup to graph snapshots.

Added an interactive ROS service caller with generated request templates, explicit control and confirmation, bounded calls and visible responses.

Started Phase 3 with local workspace creation/opening, Python and CMake package generation, and managed colcon builds with output and cancellation.

Moved service calls and definitions next to the selected service. Added workspace sourcing, package inspection, Python node generation, managed node and launch execution, arguments and parameter-file selection.

Reorganized workspace, graph, interface explorer and package manager into compact split panels, with dialogs for service calls, definitions, workspace creation and run settings.
