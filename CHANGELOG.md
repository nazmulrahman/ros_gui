# Changelog

## 2026-12-09 · First development milestone

- Established the project architecture, acceptance criteria, compact design system, safety boundaries, runbooks, contributor guidance and roadmap for the full ROS 2 IDE.
- Added the Electron/React/TypeScript workbench, FastAPI inventory service, source-aware ROS and toolchain inspection, docked documents, local preferences, command search and offline field guide.
- Added API, transport and real desktop regression tests, including failure recovery and persisted layouts. Exercised the backend on Humble and Jazzy. Detailed evidence and platform gaps are in [implementation status](IMPLEMENTATION_STATUS.md).

## Phase 2 · Graph discovery

Added explicit, timestamped graph snapshots with node namespaces, endpoint direction, interface names and endpoint QoS. Verified discovery and disappearance on isolated Jazzy and exercised desktop capture on Humble.

Graph snapshots now open as directed node/topic diagrams with zoom and scroll. Detailed endpoint records remain available below the diagram.

Added an APT package manager with incremental package suggestions, target-aware ROS and system catalogs, dependency previews, native install confirmation, and local or SSH execution.
