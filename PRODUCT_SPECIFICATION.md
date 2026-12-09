# ROS 2 Studio — Product specification

## Vision
Build a comprehensive desktop ROS 2 IDE, not a dashboard or proof of concept. A newcomer must be able to install ROS, learn its concepts, create workspaces and packages, write and generate nodes, build, launch, inspect, visualize, test and debug a robot within one application. Experienced engineers must have access to advanced controls without educational clutter. Support beginner, standard and advanced modes.

## Platform and architecture
- Initial target: Ubuntu 24.04, ROS 2 Jazzy, Python 3.12, Linux x86-64; ARM64 where supported. Remote Jetson and Raspberry Pi support.
- Local, remote LAN/SSH/VPN, offline workspace, offline bag and simulation modes. Provide offline learning even without ROS installed.
- Electron, React, TypeScript, Vite; Python FastAPI backend with rclpy, ROS CLI and managed subprocesses. React Flow, Monaco, Three.js/React Three Fiber, uPlot, xterm.js, Dockview, Zustand, TanStack Query where useful, Lucide icons, SQLite, REST/WebSocket, optional rosbridge and rosbag2 APIs.
- Use real runtime discovery and custom interfaces. No robot-specific hardcoding or fabricated live data. Clearly label demos and unsupported features. Prefer open-source dependencies and no mandatory cloud service.
- Typed API contracts; asynchronous ROS executors; cancellation, timeouts, reconnection, cleanup, reference-counted subscriptions, bounded buffers, throttling and backpressure. Handle missing custom interfaces gracefully.

## Compact macOS-inspired design
Native-style light/dark/system themes, inspired by Finder, Xcode and professional engineering IDEs. Neutral gray surfaces, subtle separators, restrained accents, minimal shadows, small radii, consistent icons, monospace code/numbers. Avoid oversized cards, excessive whitespace, decorative gradients and generic dashboard aesthetics.
- Activity bar 44–48 px; title bar 34–40 px; toolbar 30–36 px; status bar 22–26 px; sidebar 220–280 px; inspector 260–340 px; text 12–13 px; table rows 26–30 px; spacing 4/8/12/16 px. Adjustable density and scale.
- Title/menu bar, global toolbar, activity bar, contextual sidebar, central tabbed workspace, right inspector, bottom terminal/logs/problems/output, status bar.
- Resizable, collapsible, dockable, closable, split and maximizable panels; saved layouts, multiple tabs/documents; command palette Ctrl+Shift+P, global search, context menus and keyboard shortcuts.

## Functional modules
### 1. Welcome and onboarding
Detect OS, ROS distribution, Python, workspaces, environment variables, middleware, dependencies and development tools. Guided installation with command previews and approval. Select experience level; interactive introduction to nodes, packages and communication.
### 2. Workspace and package explorer
Create/open/import/delete with confirmation; multiple overlays; source/build/install/log trees; ament_python and ament_cmake package wizard; dependencies, package.xml, CMakeLists.txt, setup.py/cfg, executables, installed packages, rosdep, dependency graphs, sourcing diagnostics, templates and Git. Explain every wizard field.
### 3. Code editor
Monaco with Python, C++, YAML, XML, URDF, Xacro, JSON, CMake, shell and ROS interface files. Tabs, split editors, search/replace, workspace search, formatting, language servers where practical, completion, diagnostics, definitions, references, diffs, snippets and unsaved changes. Link code to live topics, types, QoS and nodes where reliably identifiable.
### 4. Visual node builder
Configure language, name, namespace, publishers/subscribers, services/clients, actions, timers, parameters, callbacks and QoS. Generate valid source with synchronized explanation. Templates for minimal pub/sub, services, actions, timers, sensor processing, differential drive and lifecycle nodes. Do not promise lossless round-trip editing of arbitrary code.
### 5. Node explorer
Live discovery, namespaces, endpoints, parameters, lifecycle, logging, QoS, communication relationships and associated processes/source where identifiable. Contextual inspection and managed process controls only.
### 6. Topic explorer
Name, type, endpoint counts, observed frequency/bandwidth, latest message, QoS and activity. Structured/raw views, field filters, history, pause, publishing/repeated publishing, generated nested forms, templates, comparison, plotting, export and equivalent commands. Support custom types; safety gate control topics.
### 7. Services and actions
Discover types and endpoints; generated request/goal forms; response, feedback, results, progress, cancellation, latency, history, errors and timeouts. Explain communication differences.
### 8. Parameters
Browse types, values, descriptors and constraints; edit single/multiple values; monitor events; YAML import/export; compare, profiles, captured value restoration, validation and read-only handling. Distinguish startup and runtime settings. Generic editor plus optional package-specific views.
### 9. Interface explorer
Search installed message/service/action definitions, nested types, examples and dependencies; create custom interfaces with validation and build configuration guidance.
### 10. Interactive ROS graph
Nodes, topics, services, actions, namespaces and directed edges. Auto/manual layout, pan/zoom, minimap, search, grouping, filters, upstream/downstream highlighting, observed rates, inspector, export, saved layouts and snapshot comparison. Beginner/full/topic/node/namespace views. Dynamic updates; observed connections do not prove internal processing dependencies.
### 11. TF explorer
Interactive tree, parent/child frames, static/dynamic transforms, translation, quaternion/Euler, rate, age, connectivity, lookup, history, 3D axes and coordinate conversion. Detect missing/stale transforms. Explain map/odom/base_link and sensor frames without assuming names.
### 12. URDF studio
URDF/Xacro processing, model rendering, links/joints, axes/origins, visual/collision geometry, inertia, joint positions/limits, validation, mesh errors, center of mass where computable, package resources, synchronized code/3D view and primitive graphical builder.
### 13. Visualization studio
RViz-like 2D/3D layers: robot models, TF, LaserScan, PointCloud2, cameras/depth, occupancy grids/maps, odometry, paths, pose arrays, markers, footprints, costmaps, IMU, joint states and goals. Fixed frame, cameras, layer/topic controls, color/size, grids, following, measurements, saved layouts. Optimize binary/high-rate streams and rendering.
### 14. Launch manager
Discover launch files/arguments, configure, launch nodes, manage process groups, stop/restart, stdout/stderr, errors, profiles, environment, namespaces, remaps and parameter files. Visual builder generating Python launch files. Do not claim arbitrary Python launch logic can be statically interpreted.
### 15. Build and test manager
Colcon workspace/package/dependency builds, options, symlink install, workers, progress, package results, error navigation, cancellation, confirmed cleanup, tests, history, equivalent commands and Problems panel.
### 16. Navigation and SLAM
Optional engineering module: Nav2 discovery/lifecycle, costmaps, paths, planner/controller parameters, localization/AMCL, SLAM Toolbox, map save/load/metadata, initial pose, goals/cancel/feedback, behavior trees where available, footprint, recoveries, failures and controlled teleop. Calculators for differential drive, RPM, encoders, velocity, odometry and turning radius. Not a robot-specific operator dashboard.
### 17. Simulation
Detect Gazebo, discover worlds, launch, spawn, manage processes, simulation time, pause/resume, sensors, use_sim_time, example projects and simulated differential drive robot. Practice communication, TF and navigation without hardware.
### 18. ROS bag studio
Record selected/all eligible topics, options, metadata, playback/pause/speed/seek where supported, timeline, messages, plots, comparison, export, storage/duration, SQLite3 and MCAP where installed. Offline analysis. Isolate playback from physical robots by default.
### 19. Plotting
Any compatible numerical field; multiple signals/synchronized plots; live/bag data, zoom/pan, time windows, pause, cursors, min/max/mean/stddev, basic filters, CSV export, saved layouts, sampling/downsampling. Configurable RPM, odometry, IMU, velocity, sensor and controller presets.
### 20. Diagnostics
Rule-based checks for missing expected publishers, inactive topics, QoS, TF, dependencies, sourcing, failed processes/builds, parameter types, simulation time, duplicate names, resource use, disconnections and configured frequency expectations. Severity, evidence, possible causes, troubleshooting, equivalent commands and links. Distinguish confirmed and suspected problems.
### 21. Hardware inspector
Serial/USB discovery, permissions, network interfaces, CPU/RAM/disk/temperature/GPU, processes, serial terminal and host information. Configurable ROS-based IMU/LiDAR/camera/encoder/GNSS/motor inspection; no unsafe automatic operations.
### 22. Network and DDS
ROS_DOMAIN_ID, RMW, interfaces, discovery settings, connection profiles, endpoints, QoS education/configuration, connectivity tests, SSH/VPN. Explain restart requirements. No untrusted network exposure by default.
### 23. Terminal and system management
Real PTY terminals, tabs/splits, sourcing, workspace context, history/search/copy/paste, SSH, process output and ROS/system logs. Show equivalent commands for GUI operations.
### 24. Git
Detect repositories, changes, diffs, stage/unstage, commit, branches, fetch/pull/push, history, conflict indicators and gitignore. Confirm destructive operations; no automatic commits/pushes.
### 25. Learning center — core product requirement
Progressive modules: ROS fundamentals; communication (messages/services/actions/parameters/QoS/namespaces/remapping); development (Python/C++, packages, dependencies, build/source/launch); robot representation (TF/URDF/Xacro/joints); sensors/hardware (LiDAR/IMU/cameras/encoders/odometry/motors); mobile robotics (kinematics/localization/SLAM/Nav2/fusion); professional workflows (bags/plots/logs/diagnostics/DDS/testing/Git).
Every lesson includes explanations, definitions, interactive diagrams, examples, exercises, commands, guided GUI operations, expected outputs, mistakes, quizzes and completion tracking. Highlight actual panels and verify steps using real runtime/workspace evidence. Provide resettable isolated learning workspaces.
First tutorial: create workspace and Python package; generate publisher/subscriber; build; launch; inspect topic and graph; modify message; verify output.
### 26. Contextual help
Hover explanations, searchable glossary, explain-this-feature actions, command/error explanations, related lessons and official ROS docs. Hide educational content in professional mode. Design localization for future Bangla support.
### 27. Optional AI assistant
Provider abstraction for local/external models. Explicitly selected context from files, code, graph, endpoints, parameters, logs, diagnostics and TF. Explain code/errors, generate nodes/launch files, suggest fixes/tests. Preview diffs/commands and require approval for modifications, execution, installation and control. No required paid API; evidence-based diagnosis.
### 28. Search, settings and extensions
Global search across files, packages, runtime entities, commands, lessons, settings and diagnostics. Configurable shortcuts and recent commands. Settings for themes/density/fonts/editor/terminal/ROS/workspaces/DDS/remote/visualization/retention/performance/safety/AI/learning/extensions. Local persistence, import/export and extension architecture.

## Safety and security
Read-only default; explicit control mode; command previews and confirmations; motion limits, dead-man controls, timeouts and safe disconnect. Never automatically publish motion on connection. Physical emergency stop remains necessary. Isolate learning/simulation/bag playback. Secure SSH credentials, localhost binding, authenticated remote access, input validation, secure IPC, Electron context isolation and disabled renderer Node integration. No unauthenticated arbitrary shell API. Audit important operations. Confirm destructive operations and distinguish physical/simulated systems.

## Performance
Hundreds of nodes/topics, large workspaces/bags, multiple panels and high-rate sensors. Virtualized tables, lazy loading, efficient graphs, selective subscriptions, downsampling, bounded memory, workers and profiling. Do not subscribe to all high-bandwidth topics. Define measurable benchmarks.

## Repository and documentation
Inspect existing repository before changing it; reuse working code. Suggested monorepo: apps/desktop; backend/{api,ros,workspace,processes,diagnostics,remote}; packages/{ui,design-system,ros-types,visualization,graph,editor,shared}; learning/{lessons,exercises,example-workspaces}; examples; tests; scripts; docs.
Maintain README.md, AGENTS.md, ARCHITECTURE.md, REQUIREMENTS.md, DESIGN_SYSTEM.md, API_REFERENCE.md, DEVELOPMENT_GUIDE.md, USER_GUIDE.md, BEGINNER_GUIDE.md, SECURITY.md, TESTING.md, ROADMAP.md, IMPLEMENTATION_STATUS.md, CHANGELOG.md and KNOWN_LIMITATIONS.md. Record architectural decisions.

## Roadmap
0. Inspect repository/environment, architecture, risks, contracts, safety, design system, acceptance criteria.
1. Desktop foundation, docking, themes, navigation, settings, backend, ROS detection.
2. Real ROS communication, graph, interfaces and inspection.
3. Workspace, packages, editor, node builder, build/launch, terminal and Git.
4. TF, URDF, visualization and plots.
5. Bags, diagnostics, hardware, DDS, navigation and simulation.
6. Complete learning experience and verified tutorials (basic onboarding/help starts earlier).
7. Optional AI, extensions and advanced builders.
8. Integration/performance/security tests, packaging, documentation and release.

## Validation and distribution
Unit, API, ROS integration, frontend, Electron E2E, workspace/package generation, build/launch, disconnection, safety and performance tests. Use real ROS demo nodes and controlled simulation; test custom types, namespaces, multiple endpoints, QoS, missing dependencies, failed builds and large graphs. Clearly distinguish real ROS tests from mocks. Provide dependency checks, startup/install scripts, desktop icon/integration, .deb or AppImage where practical, remote backend setup and uninstall instructions.

## Definition of success
A beginner can install/configure ROS, create workspace/package, generate and understand pub/sub code, build/launch, inspect communication, publish safely, configure parameters, understand TF, load robot models, visualize sensors, simulate, record/analyze bags and troubleshoot. A professional can use the same environment for complex engineering without beginner restrictions.

## Codex execution
Act as senior ROS engineer, software architect, desktop developer and UI/UX designer. Inspect the repository and environment; verify dependencies; identify reusable code and risks; define architecture and acceptance criteria; create persistent AGENTS.md rules. Begin phases 0 and 1. Implement incrementally, test and fix each milestone, review safety, update docs/status, report completed work, limitations and next steps. Never replace actual functionality with unlabeled mocks, leave fake working controls, or reduce scope to a dashboard. Do not generate large amounts of untested code merely to satisfy the list.
