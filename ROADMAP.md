# Roadmap

| Phase | Deliverable | Exit gate |
| --- | --- | --- |
| 0 | Environment and repository inventory, product map, architecture, safety and design decisions | Documented contracts, evidence, risks and acceptance gates |
| 1 | Local desktop, docked documents, navigation, settings, offline onboarding and real ROS environment discovery | Pass the local foundation gates and target-platform matrix in REQUIREMENTS.md |
| 2 | Live read-only graph and interfaces first, followed by node/topic/parameter/service/action workflows | Isolated real test nodes, custom types, QoS, cancellation, disconnect and safe control gates |
| 3 | Workspaces, package wizards, Monaco, node generation, builds, launch, PTYs and Git | Create, build, launch, inspect and edit an isolated example end to end |
| 4 | TF, URDF/Xacro, 2D/3D layers and live plotting | Known transforms, models and sensor samples render within measured budgets |
| 5 | Bags, diagnostic rules, hardware, DDS/remote, navigation and simulation | Exercise offline replay, remote disconnect and controlled simulated workflows |
| 6 | Full offline learning curriculum, contextual glossary and verified tutorials | Beginner completes the first tutorial with fresh workspace and runtime evidence |
| 7 | Optional provider-neutral AI, extensions, advanced node/launch/model builders | Test scoped context, preview, approval and extension boundaries |
| 8 | Integration, stress, security and distribution | Reproducible install/uninstall, Linux desktop integration, packages, target compatibility and documented measurements |

Phase 3 has begun with local workspace creation, package generation and colcon builds. Phase 2 continues with on-demand and live graph snapshots, interface lookup and service calls. Action, parameter and remote session workflows remain. The Phase 1 native Jazzy and clean no-ROS desktop acceptance runs also remain open.
