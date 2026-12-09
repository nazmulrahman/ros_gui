# Working on ROS 2 Studio

Read PRODUCT_SPECIFICATION.md in full as the master specification. Read ARCHITECTURE.md, ROADMAP.md and IMPLEMENTATION_STATUS.md before selecting the next milestone. Keep the 28 functional modules, offline learning, multiple experience levels and professional engineering workflows represented in REQUIREMENTS.md.

For any task involving ROS code or configuration, read and apply the ROS 2 Engineering skill at /home/arnab/.codex/skills/ros2-engineering/SKILL.md. For ROS 1 work, use the relevant guidance and respect the project’s ROS version.

- Inspect the active environment and workspace first. Keep Ubuntu 24.04, Jazzy and Python 3.12 as the primary target. Record evidence from compatibility hosts under their actual distribution and interpreter.
- Work inside this project directory. This checkout can sit inside a larger Git workspace containing unrelated projects. Scope changes, status and diffs accordingly.
- Follow DESIGN_SYSTEM.md. Implement actions end to end before adding controls. Label examples and offline content. Preserve the operator’s choice of overlays and distinguish installation, sourcing, importability and live graph evidence.
- Keep IPC narrowly typed. Keep ROS, subprocess management and filesystem authority outside the renderer. Review SECURITY.md before adding state-changing operations. Require previews, approvals and bounded execution where the specification calls for them.
- Add acceptance criteria for each increment. Test the normal entry point, failure path and recovery where applicable. Distinguish fixtures, actual host checks, simulation and hardware evidence. Record exact commands, environment and remaining gaps in IMPLEMENTATION_STATUS.md. A missing runtime or skipped check leaves the corresponding claim open.
- Maintain source setup, guides, contracts, decisions, limitations and CHANGELOG.md alongside the corresponding feature. Use CONTINUE_IMPLEMENTATION.md as the handoff entry point.
