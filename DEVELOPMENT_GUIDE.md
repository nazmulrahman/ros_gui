# Development guide

## Prerequisites and startup

Start in the directory containing package.json and PRODUCT_SPECIFICATION.md. The supported development path uses Linux with a graphical display, Node 22.12+, npm, Python 3.10+ and venv. Jazzy development targets the system Python 3.12 ABI on Ubuntu 24.04. The .nvmrc selects the Node 22 line. Follow the [source installation](README.md).

Use the matching ROS installation's setup.bash and then desired workspace overlays before activating the Python environment. The venv uses system site packages so the distro bindings remain available. Set ROS_STUDIO_PYTHON to an absolute interpreter path when the parent shell's python3 is unsuitable. Compare the Python row and its evidence source to the interpreter you intended.

## Commands

| Command | Outcome |
| --- | --- |
| npm ci | Install exact JS versions from package-lock.json |
| npm run build | Strict TypeScript check and production Vite bundle under apps/desktop/dist |
| npm start | Rebuild and launch the desktop app |
| npm run test:backend | Run the inventory/API suite using the selected shell's python3 |
| npm run test:desktop | Rebuild, run the local transport test, and launch real Electron windows with disposable profiles |

If installation fails, check registry and Electron binary-download access. If compiling succeeds but a window fails to open, check the graphical display, Linux runtime libraries and the distribution's supported Chromium sandbox configuration. Keep renderer sandboxing enabled. A backend failure is reported inside the workbench. After fixing dependencies in the running interpreter's environment, use Refresh. Restart Studio to inherit new shell variables.

## Extend a vertical slice

Add a versioned resource and typed response first. Cover partial, absent and valid inputs. Extend the named IPC contract only as needed, verify frame identity, and keep transport parameters in main. Add a document and navigation actions only when the normal and failed paths work. Exercise real Electron with a fresh profile, then restart with the same profile to test persistence. Update the acceptance evidence before changing milestone status.

Build output, virtual environments, Python caches and node_modules are disposable. The app stores preferences under Electron's userData profile. For an independent development profile, build first and launch the local Electron executable with `--user-data-dir=/path/to/test-profile .`. Uninstalling this source build means removing the project-local installation and, if desired, its separate user profile. No system service is installed.
