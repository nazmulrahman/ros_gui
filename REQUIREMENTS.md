# Requirements and acceptance

PRODUCT_SPECIFICATION.md governs feature detail and distribution scope. The following map ties each numbered module to its first delivery phase and an observable acceptance outcome. Future entries are commitments in the roadmap.

| Module | Phase | Acceptance evidence |
| --- | --- | --- |
| 1 · Onboarding | 1, 3, 6 | Detect the local toolchain and unsourced state. Later preview installation commands, select experience and verify a first workspace. |
| 2 · Workspace and packages | 3 | Generate both ament package types in an isolated workspace, resolve overlays, build and import them. Confirm deletion. |
| 3 · Editor | 3 | Open multiple supported file types, edit, search, save and protect dirty buffers. Verify diagnostic source locations. |
| 4 · Visual node builder | 3, 7 | Generate buildable Python/C++ examples with correct interfaces and QoS. Verify generated behavior and preview diffs. |
| 5 · Nodes | 2 | Discover real namespaced and duplicate names, endpoints and capabilities. Identify process/source only with evidence. |
| 6 · Topics | 2 | Reflect real and custom types, counts, QoS and observed samples. Gate publication and clean up subscriptions. |
| 7 · Services and actions | 2 | Exercise request, goal, feedback, result, timeout and cancellation using real test servers. |
| 8 · Parameters | 2 | Respect descriptors and read-only values, report per-value outcomes, capture and restore tested values. |
| 9 · Interfaces | 2, 3 | Resolve nested definitions. Retain endpoint metadata when an interface is missing. Build a generated custom interface. |
| 10 · Graph | 2 | Render changing typed endpoints and namespaces, filter and inspect relationships, save layouts and compare snapshots. |
| 11 · TF | 4 | Verify lookup, timing and connectivity against known static/dynamic fixtures; expose missing and stale frames. |
| 12 · URDF studio | 4 | Resolve resources and xacro; render links, origins, joints and limits and explain mesh/validation failures. |
| 13 · Visualization | 4 | Select real compatible layers and fixed frames. Measure delivery and render cost under load. |
| 14 · Launch | 3, 7 | Preview arguments, supervise owned processes, capture output and stop their groups. Test generated launch files. |
| 15 · Build and test | 3 | Build and test selected packages with colcon. Navigate errors, cancel, show commands and confirm cleanup. |
| 16 · Navigation and SLAM | 5 | Validate Nav2, SLAM, localization, maps, calculators, goals and cancellation in controlled simulation. |
| 17 · Simulation | 5 | Discover Gazebo, isolate a practice world, verify simulation time and clean shutdown. |
| 18 · Bags | 5 | Verify storage plugins, metadata, selected recording and offline inspection. Isolate playback before sending traffic. |
| 19 · Plotting | 4, 5 | Plot numerical live and bag fields against timestamps, verify statistics, downsampling and CSV. |
| 20 · Diagnostics | 5 | Test rules against positive and negative controls. Show source evidence and distinguish suspected faults. |
| 21 · Hardware inspector | 5 | Report observed devices, permissions and host metrics. Require explicit selection and authority to interact. |
| 22 · Network and DDS | 1, 5 | Distinguish environment overrides, resolved middleware and connectivity. Verify remote identity and reconnection. |
| 23 · Terminals | 3, 5 | Verify PTY input, resize, exit, sourcing and managed local/SSH session cleanup. |
| 24 · Git | 3 | Verify changes, diff, staging and history in a disposable repo. Require explicit write and network actions. |
| 25 · Learning center | 1, 6 | Offline foundations first. Complete the create/build/launch/inspect/modify tutorial in a resettable workspace with real step evidence. |
| 26 · Contextual help | 1, 6 | Expose relevant explanations and guided operations; verify beginner and professional presentation and glossary search. |
| 27 · Optional AI | 7 | Default to selected context only. Preview proposed changes and commands and test approval boundaries. |
| 28 · Search, settings and extensions | 1, 7 | Persist appearance and workspace layout, search enabled entities and commands, then verify extension and settings contracts. |

## Foundation acceptance criteria

| Gate | Evidence required |
| --- | --- |
| P0 · Baseline | Inventory supplied files and actual OS, ROS, Python and JS toolchains. Preserve the target platform, all modules, architecture, safety boundaries, risks, APIs and measurable acceptance criteria. |
| P1 · Local workbench | Launch via the built desktop entry point. Inspect real data, select a row, identify its source, split/resize/close/reopen panels, restore defaults and recover layout after restart. |
| P1 · Appearance and modes | Exercise light/dark/system, density, scale and three experience levels. Keep controls keyboard accessible and preferences persistent. |
| P1 · Degradation | Test missing ROS settings, executable/binding failure, missing backend, retry and owner shutdown. Offline guide and settings remain usable. |
| P1 · Platform | Repeat desktop tests with Ubuntu 24.04, system Python 3.12 and sourced Jazzy, plus a clean no-ROS environment. Record ARM64 separately where supported. |

## Performance acceptance targets

These are initial engineering budgets to measure, not observed performance. Record host, session type, sample size and tool versions in benchmark results.

- On the reference x86-64 workstation measure 30 warm environment refreshes. Target p95 below one second once Python is running. Measure cold start separately.
- With 500 nodes and 2,000 topics, target p95 below 100 ms for local filter/selection. Profile graph layout separately. Subscribe only to selected data.
- Under a ten-minute high-rate fixture, verify each configured queue bound and drop counter, then verify subscription count returns to baseline on panel close. Report peak and post-close RSS.
- For large workspaces and bags, measure opening metadata and first visible results independently of indexing. Record corpus sizes, cache state and time to cancel.
