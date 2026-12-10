"""Generate a minimal rclpy node in a conventional ament_python package."""
import ast
import os
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path


def atomic_replace(path, text):
    fd, temporary = tempfile.mkstemp(prefix=".studio-", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            stream.write(text)
        os.chmod(temporary, path.stat().st_mode & 0o777)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def create(package_dir, package, name):
    root = Path(package_dir)
    module = root / package
    setup_path, manifest_path = root / "setup.py", root / "package.xml"
    if module.is_symlink() or setup_path.is_symlink() or manifest_path.is_symlink():
        raise ValueError("Symbolic links in package metadata or module directory are not supported.")
    if not module.is_dir() or not (module / "__init__.py").is_file():
        raise ValueError("This operation requires a conventional ament_python package.")
    setup = setup_path.read_text(encoding="utf-8")
    manifest = manifest_path.read_text(encoding="utf-8")
    metadata = ET.fromstring(manifest)
    if metadata.findtext("name") != package or metadata.findtext("./export/build_type") != "ament_python":
        raise ValueError("Package manifest does not match an ament_python package.")
    tree = ast.parse(setup)
    scripts = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "setup":
            for keyword in node.keywords:
                if keyword.arg == "entry_points" and isinstance(keyword.value, ast.Dict):
                    for key, value in zip(keyword.value.keys, keyword.value.values):
                        if isinstance(key, ast.Constant) and key.value == "console_scripts" and isinstance(value, ast.List):
                            scripts.append(value)
    if len(scripts) != 1:
        raise ValueError("Expected a literal console_scripts list in setup.py.")
    script = scripts[0]
    values = ast.literal_eval(script)
    entry = f"{name} = {package}.{name}:main"
    if any(not isinstance(item, str) or item.split("=")[0].strip() == name for item in values):
        raise ValueError("The executable name is already registered or the entry list is unsupported.")
    lines = setup.splitlines(keepends=True)
    start = sum(len(line) for line in lines[:script.lineno - 1]) + len(lines[script.lineno - 1].encode("utf-8")[:script.col_offset].decode("utf-8"))
    end = sum(len(line) for line in lines[:script.end_lineno - 1]) + len(lines[script.end_lineno - 1].encode("utf-8")[:script.end_col_offset].decode("utf-8"))
    updated_setup = setup[:start] + repr([*values, entry]) + setup[end:]
    updated_manifest = manifest
    if not any(element.tag in ("depend", "exec_depend") and element.text == "rclpy" for element in metadata):
        if len(re.findall(r"</package\s*>", manifest)) != 1:
            raise ValueError("Cannot update package.xml safely.")
        updated_manifest = re.sub(r"</package\s*>", "  <exec_depend>rclpy</exec_depend>\n</package>", manifest, count=1)
    node_path = module / (name + ".py")
    node_source = f'''import rclpy
from rclpy.node import Node


def main(args=None):
    rclpy.init(args=args)
    node = Node("{name}")
    try:
        node.get_logger().info("Node started")
        rclpy.spin(node)
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
'''
    with node_path.open("x", encoding="utf-8") as stream:
        stream.write(node_source)
    try:
        atomic_replace(setup_path, updated_setup)
        atomic_replace(manifest_path, updated_manifest)
    except Exception:
        atomic_replace(setup_path, setup)
        atomic_replace(manifest_path, manifest)
        node_path.unlink(missing_ok=True)
        raise
    print(f"Created {node_path} and registered {name}. Build and source the workspace.")


if __name__ == "__main__":
    try:
        create(*sys.argv[1:])
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
