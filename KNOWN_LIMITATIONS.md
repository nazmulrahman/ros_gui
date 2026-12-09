# Known limitations

- Desktop end-to-end coverage currently comes from Ubuntu 22.04 x86-64. Ubuntu 24.04 x86-64 has backend/API and real Jazzy binding coverage. Native Jazzy desktop, a clean ROS-free desktop and ARM64 remain unverified.
- Environment detection describes the backend's inherited configuration and its interpreter. Installed distribution discovery checks /opt/ros entries containing setup.bash. Sourced prefixes can point to overlays elsewhere. Detection does not crawl disks for unsourced workspaces or prove a running node's distribution, domain, middleware or graph connectivity.
- The workbench includes environment, ROS graph snapshots, inspector, output, guide and settings panels. Named layout profiles, workspaces, an editor, terminal, continuous graph updates and other product modules are scheduled in ROADMAP.md. Command search covers current commands and observed checks.
- The field guide is introductory content. Curriculum progress tracking, guided installation, verified workspace exercises and the complete publisher/subscriber tutorial remain planned.
- Preferences and one layout are local to a desktop profile. Session output is bounded and ephemeral. Remote transport, cross-session history, credential storage and settings import/export remain planned.
- The development build uses the host Python and an Electron binary. Python dependency ranges allow compatible versions across the two tested interpreters. The JS lockfile pins the npm tree. Packaging, offline install media and native uninstall integration are release work.
- The initial JS bundle is about 684 kB minified (181 kB gzip). Vite reports its 500 kB chunk advisory. Cold-start and sustained-load performance budgets in REQUIREMENTS.md still require profiling.

Package administration uses existing APT lists on Linux. Local authorization requires pkexec and a graphical PolicyKit agent. The SSH flow uses preconfigured host trust, noninteractive login and noninteractive sudo permission for APT. Credential enrollment, interactive remote sudo prompts, repository configuration and package-index refresh are outside this increment.
