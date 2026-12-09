# ROS 2 Studio

ROS 2 Studio is a local-first desktop IDE for learning, developing, and inspecting ROS 2 systems. The dockable workbench includes local environment inspection, ROS graph snapshots, an offline field guide, and a searchable APT package manager for this computer or an SSH device. The [master specification](PRODUCT_SPECIFICATION.md) defines the full product.

## Run from source on Linux

Use Node 22.12 or newer and a system-compatible Python interpreter. With `nvm`, run `nvm use` in this directory. To inspect a ROS environment, source the installation and desired overlays in the shell before starting Studio. To use the field guide, ROS is optional.

```bash
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
python -m pip install -r tests/backend/requirements.txt
npm ci
npm start
```

The launch command type-checks and builds the renderer, starts Electron, and opens the workbench. The first Electron launch may download its pinned runtime. Phase 1 uses a local Unix socket and a private desktop profile. The primary release target is Ubuntu 24.04, Jazzy, Python 3.12 on x86-64. See [tested environments and gaps](IMPLEMENTATION_STATUS.md).

## Navigate the project

- [User guide](USER_GUIDE.md) and [beginner guide](BEGINNER_GUIDE.md)
- [Architecture and decisions](ARCHITECTURE.md), [requirements](REQUIREMENTS.md), [design system](DESIGN_SYSTEM.md), and [API reference](API_REFERENCE.md)
- [Development guide](DEVELOPMENT_GUIDE.md), [agent instructions](AGENTS.md), [security boundaries](SECURITY.md), and [testing](TESTING.md)
- [Roadmap](ROADMAP.md), [implementation status](IMPLEMENTATION_STATUS.md), [known limitations](KNOWN_LIMITATIONS.md), and [changelog](CHANGELOG.md)
