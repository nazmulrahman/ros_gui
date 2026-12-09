# Testing

Use the source setup in README.md. Run both commands from the project root.

```bash
npm run test:backend
npm run test:desktop
```

The backend suite disables third-party pytest plugin autoload for these plain Python tests. This avoids an incompatible Humble launch_testing plugin being loaded by pytest 9. Future ROS launch tests should enable their own plugins in a compatible ROS test environment.

The Electron suite needs a graphical session, Chromium sandbox support, and permission to open local sockets. Playwright opens the built desktop entry point, uses a disposable profile per scenario and closes the app. The backend lifecycle test exercises a real local server. A production build runs first. Optional STUDIO_TEST_SCREENSHOT and STUDIO_TEST_DARK_SCREENSHOT paths capture tested layouts for visual inspection.

| Behavior | Check |
| --- | --- |
| Real host and API | Compare OS architecture, interpreter, ROS distribution, tool paths and overlay order to the test process. Verify fields, timestamp, schema and method restriction. |
| Partial environments | Controlled missing install root, unsourced variables, explicit domain zero, missing PATH tools, failed import and timeout. Desktop also starts a real backend with ROS variables cleared. |
| Actual transport | Jobs coalesce; the socket parent is mode 0700; child exit permits restart; closing removes the directory and terminates the child. |
| Desktop inspection | Observe real output, refresh, filter rows, inspect source and value, collapse the tree, toggle the sidebar, search commands and select an observation. |
| Panel behavior | Drag divider, split the guide, maximize and restore, drag a tab into another group, close/reopen, persist across process restart, recover malformed layout and restore defaults. |
| Preferences and guide | Light/dark/system, scale, row height, beginner guidance, advanced navigation, local persistence, interactive concepts and guided navigation. |
| Failure handling | Unavailable interpreter produces an empty inventory and a retryable error. Guide and settings remain accessible. |
| Renderer isolation | Check effective sandbox/context isolation/Node integration preferences, absent renderer require and limited preload surface. |

## Target-platform backend check

On x86-64 Linux with Docker, provide a local ros:jazzy image and a wheelhouse with the Python 3.12 backend/test requirements and pip. To prepare and run the same matrix:

```bash
python3 -m pip download --dest /tmp/ros2-studio-jazzy-wheels --only-binary=:all: \
  --implementation cp --python-version 3.12 --abi cp312 --platform manylinux2014_x86_64 \
  -r tests/backend/requirements.txt pip
scripts/test-jazzy-backend.sh /tmp/ros2-studio-jazzy-wheels
```

The script binds only the backend, its tests and the wheelhouse read-only. It runs the API suite and asserts that a real Jazzy Python 3.12 environment resolves the ROS CLI and imports the compiled binding. Dependency installation is temporary inside the container. Networking is disabled.

## Evidence boundaries

No Phase 1 check requires a ROS graph. In Phase 2 use isolated real demo nodes in a dedicated domain, then test custom interfaces, multiple endpoints, incompatible QoS, namespace collisions, cancellation and disconnect. Keep graph results distinct from mock data, high-rate benchmarks and authorized physical tests. See IMPLEMENTATION_STATUS.md for actual runs.

The Jazzy container now also exercises Phase 2 using real namespaced publisher and subscription endpoints in a network-isolated DDS domain. The desktop suite checks the graph document end to end using a local Humble installation and a dedicated localhost domain. The graph integration fixture runs only when STUDIO_ISOLATED_GRAPH_TEST=1.

## Package manager

Run `npm run test:desktop` for real local catalog search, APT simulation and Electron cancellation, along with target validation and changed-plan tests. Run `scripts/test-package-install.sh` using Node 22 on x86-64 Linux with the local ros:jazzy image to verify a complete installation from a temporary fixture repository.

For the real SSH variant, set STUDIO_SSH_DEBS to a directory containing the Ubuntu 24.04 openssh-server .deb and its missing dependencies for that image (obtain with apt-get --download-only --no-install-recommends inside a matching image). The script starts a temporary SSH server with an ephemeral identity and pinned host key inside the network-isolated container, declares Humble on the client, and verifies the Jazzy target and dependency installation through SSH.
