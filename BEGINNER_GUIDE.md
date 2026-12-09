# First session

1. Launch Studio using the [setup steps](README.md). Open Settings and select Beginner.
2. Open **Field guide**. Select Publisher, Topic and Subscriber to see how a typed message moves between two nodes. The diagram is an offline teaching example.
3. Choose **Inspect ROS environment**. Select **Active distribution**. Its source is ROS_DISTRO in the environment inherited at startup. If you sourced Jazzy, expect jazzy. An unset value is a useful observation.
4. Select **Installed distributions**. This check looks for conventional installation directories containing setup.bash. An installation can be present even if the startup shell never sourced it.
5. Select **Python client**. Studio imports the local ROS bindings in its backend interpreter. On failure the inspector reports the import problem. Choose **Host** and inspect the Python interpreter if the bindings seem to be missing.
6. Open the palette and choose **Open field guide beside environment**. Resize the groups to study them together. Restore the initial arrangement in Settings.

Sourcing prepares lookup paths for a process and its children. A ROS workspace normally contains source packages and may contain build, install and log directories. The full guided workflow for creating a package, launching publisher/subscriber nodes and verifying message changes is tracked in the [roadmap](ROADMAP.md).
