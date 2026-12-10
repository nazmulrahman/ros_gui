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

Type part of a name, such as `nav2_bringup`. Underscores match Debian package hyphens. Select a suggestion, then click **Install** to start APT. Packages already installed on the selected target are labeled **Installed**. The installation log shows output as it arrives, followed by the verified installed version or an error. Local installations use the system authorization prompt.

The target needs configured APT sources and package lists. SSH requires an already trusted host key and noninteractive SSH authentication. Remote installation also requires permission to run the displayed APT command via noninteractive sudo. Existing SSH configuration can supply the user, port and identity. Studio does not save passwords or register repository keys.

Select a node or typed topic in the graph to inspect its endpoints and QoS. Choose **Show definition** to read the interface from the Studio backend's sourced ROS environment. A missing custom interface leaves the observed endpoint visible.

If ROS reports an error while enumerating nodes, the graph can still display endpoints ROS returned. A warning identifies the incomplete snapshot. Nodes inferred from endpoints cannot include nodes with no visible endpoints.

Open **Interface explorer** from ROS Tools to search installed message, service and action definitions. Select a name to view its definition. Refresh after sourcing changes and restarting Studio.

Choose **Start live updates** in ROS graph to refresh the snapshot automatically. Each new capture starts three seconds after the previous one finishes. **Pause live updates** stops the schedule, and closing the graph stops it as well. If a refresh fails, the last successful snapshot remains visible with an error and its observation time.

Drag the graph background to pan around a graph that extends beyond the visible area. Click a node or topic to inspect it. The zoom control and scrollbars remain available.

Expand **Services** under a graph snapshot to inspect discovered service names, types and identifiable servers. Select **Show definition** to view an installed service interface. Capture or refresh the graph to update the list.

## Call a service

Capture the ROS graph and expand **Services**. Select **Call** beside a service type. Studio loads the installed request fields as JSON. Edit the request, enable control for that service, and select **Call service**. Review the target, type and request in the confirmation dialog. The result appears in the panel.

The call uses the local Studio ROS domain and sourced interfaces. A timeout after sending leaves the outcome unknown because the server may have processed the request. The caller sends one request per confirmation.

## Create and build a workspace

Open **Workspace** under ROS Tools. Choose **New workspace**, select an existing parent directory, enter a workspace name in the dialog and create it. To use an existing workspace, choose **Open workspace** and select a directory containing `src`.

Use the plus button beside **Packages**, then choose `ament_python` or `ament_cmake`, enter the package name and maintainer details, then select **Generate package**. Select **Build workspace** to run the displayed colcon command. Output and the final status appear in the collapsible output pane. **Cancel** interrupts the managed process group. Studio uses the ROS environment inherited when it started, so source the desired underlays and overlays before launch.

After building, choose **Source workspace**. This applies the workspace overlay to commands started from the Workspace panel. Select a package to see its resolved installation prefix, executables, source launch files and YAML parameter files. Select an executable or launch file to enter arguments, review the command and start it. Node arguments are one per line. For launch files, use one `name:=value` argument per line. **Show launch arguments** loads the launch description and prints its declared arguments. Use **Stop process** to interrupt a running node or launch group.

You can enter an optional node name when creating a package. For a conventional `ament_python` package, select it and use **Create Python node** to add a minimal spinning node and its console entry point. Build and source again before running it.

Select a listed YAML parameter file to view its contents in a dialog. These are package files, and runtime parameter inspection is a separate workflow.
