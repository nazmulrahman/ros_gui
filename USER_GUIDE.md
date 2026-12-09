# Using the workbench

Start with `npm start` after completing the source setup. Environment inspector automatically checks the local backend. Refresh repeats the check. Select a row to read its full value, evidence source, and observation time in Inspector. Use the Host, ROS, and Tools filters or the session tree. Output records inspection attempts and failures for this session.

Drag a tab onto an edge of another group to split the workspace, or onto its tab strip to dock it. Drag the divider to resize. Double-click a tab label to maximize or restore its group. Close an individual tab with its × button. Reopen documents through the sidebar or command palette. The status-bar buttons toggle Inspector and Output.

Press **Ctrl+Shift+P** or click **Search workbench**. Type a command name or the name of an environment check. Use the arrow keys and Enter to run a result. Escape dismisses the palette. **Open field guide beside environment** opens a split view for reading and inspection together.

Open Settings to choose light, dark or system appearance, compact or comfortable rows, interface scale and experience level. Beginner adds inspection guidance. Standard shows the ordinary workbench. Advanced hides educational navigation shortcuts. The guide remains searchable. Layout and preferences survive restart. **Restore default layout** returns the three initial panels and sidebar.

If the backend is unavailable, the empty inventory and Output show the failure. Check the interpreter and Python dependencies and choose **Retry inspection**. The field guide and preferences work offline. To change the inherited ROS distribution or workspace overlay, source it in a new shell and start Studio from that shell.

## Inspect the ROS graph

Open **ROS graph** in the sidebar and select **Capture snapshot**. Studio briefly joins the inherited DDS domain and lists the nodes and topic endpoints it observes. The observer excludes its own entries. Capture again to see changes. An empty result means no other matching entities were visible during that discovery window.

The connection map uses ovals for ROS nodes and boxes for typed topics. Follow arrows from a publisher to its topic and from the topic to its subscribers. Zoom and scroll to explore larger snapshots. Expand **Endpoint details** for interface and QoS values. Repeated node names share an oval; endpoint discovery alone does not establish message delivery.

## Install packages

Open **Package manager**. The initial catalog comes from this computer. To work on another machine, choose **SSH device**, enter a trusted SSH alias or user@host, and click **Connect to device**. Catalog reads, previews and installs then run on that host. Studio uses the target’s active ROS distribution or its single conventional ROS installation. Choose a distribution when several are installed. **System packages** searches the target’s ordinary APT packages.

Type part of a name, such as `nav2_bringup`. Underscores match Debian package hyphens. Select a suggestion to simulate installation and review dependencies, target and command. Click **Install** and confirm in the desktop dialog. Local installations use the system authorization prompt. Studio verifies the installed version with dpkg after APT finishes.

The target needs configured APT sources and package lists. SSH requires an already trusted host key and noninteractive SSH authentication. Remote installation also requires permission to run the displayed APT command via noninteractive sudo. Existing SSH configuration can supply the user, port and identity. Studio does not save passwords or register repository keys.
