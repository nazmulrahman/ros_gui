#!/usr/bin/env bash
# Install a tiny package and its dependency only inside a disposable local Jazzy container.
set -euo pipefail
project_dir=$(cd "$(dirname "$0")/.." && pwd)
node_bin=$(realpath "$(command -v node)")
mounts=()
if [[ -n "${STUDIO_SSH_DEBS:-}" ]]; then
  mounts+=(--mount "type=bind,src=$(realpath "$STUDIO_SSH_DEBS"),dst=/ssh-debs,readonly")
fi
docker run "${mounts[@]}" --rm --network none --security-opt no-new-privileges \
  --mount "type=bind,src=$node_bin,dst=/usr/local/bin/node,readonly" \
  --mount "type=bind,src=$project_dir/apps/desktop/electron/packages.cjs,dst=/test/packages.cjs,readonly" \
  ros:jazzy bash -eu -c '
    if [ -d /ssh-debs ]; then
      DEBIAN_FRONTEND=noninteractive dpkg -i /ssh-debs/*.deb
      mkdir -p /run/sshd /root/.ssh
      chmod 700 /root/.ssh
      ssh-keygen -q -t ed25519 -N "" -f /root/.ssh/id_ed25519
      cp /root/.ssh/id_ed25519.pub /root/.ssh/authorized_keys
      chmod 600 /root/.ssh/authorized_keys
      echo "Host studio-device" > /root/.ssh/config
      printf " HostName 127.0.0.1\n Port 2222\n User root\n" >> /root/.ssh/config
      printf "[127.0.0.1]:2222 " > /root/.ssh/known_hosts
      cat /etc/ssh/ssh_host_ed25519_key.pub >> /root/.ssh/known_hosts
      /usr/sbin/sshd -p 2222 -o ListenAddress=127.0.0.1 -o PasswordAuthentication=no -o HostKey=/etc/ssh/ssh_host_ed25519_key
    fi
    mkdir -p /tmp/repo
    cd /tmp/repo
    for name in studio-test-dependency ros-jazzy-studio-install-test; do
      mkdir -p "$name/DEBIAN"
      printf "Package: %s\nVersion: 1.0\nArchitecture: all\nMaintainer: Studio Test <fixture@localhost>\nDescription: disposable package test\n" "$name" > "$name/DEBIAN/control"
      if [ "$name" = ros-jazzy-studio-install-test ]; then echo "Depends: studio-test-dependency" >> "$name/DEBIAN/control"; fi
      dpkg-deb --build "$name" >/dev/null
      dpkg-deb -f "$name.deb" >> Packages
      echo "Filename: ./$name.deb" >> Packages
      echo "Size: $(stat -c %s "$name.deb")" >> Packages
      echo "SHA256: $(sha256sum "$name.deb" | cut -d" " -f1)" >> Packages
      echo >> Packages
    done
    echo "deb [trusted=yes] file:/tmp/repo ./" > /tmp/studio.list
    printf "Dir::Etc::sourcelist \"/tmp/studio.list\";\nDir::Etc::sourceparts \"-\";\n" > /etc/apt/apt.conf.d/99studio-test
    apt-get -qq update
    /usr/local/bin/node - <<"JS"
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {PackageManager} = require("/test/packages.cjs");
(async () => {
  const remote = require("node:fs").existsSync("/ssh-debs");
  const target = remote ? "studio-device" : "";
  if (remote) process.env.ROS_DISTRO = "humble";
  const manager = remote ? new PackageManager() : new PackageManager(async (_, argv, install, notify) => {
    // The isolated container already runs as root. Exercise real APT and dpkg.
    const [bin,...args] = argv[0] === "/usr/bin/pkexec" ? argv.slice(1) : argv;
    if (!install) return execFileSync(bin,args,{encoding:"utf8"});
    return new Promise((resolve,reject) => {
      const child = require("node:child_process").spawn(bin,args);
      let output = "";
      for (const stream of [child.stdout,child.stderr]) stream.on("data", chunk => {
        output += chunk.toString();
        notify(chunk.toString());
      });
      child.on("error",reject);
      child.on("close",code => code === 0 ? resolve(output) : reject(new Error("APT exit " + code)));
    });
  });
  const catalog = await manager.catalog(target);
  const name = "ros-jazzy-studio-install-test";
  assert.equal(catalog.distro,"jazzy");
  assert.ok(catalog.names.includes(name));
  assert.ok(!catalog.installed.includes(name));
  let logs = "";
  assert.match(await manager.install(target,catalog.distro,name,chunk => {logs += chunk;}), /1.0 installed/);
  assert.ok((await manager.catalog(target,catalog.distro)).installed.includes(name));
  assert.match(logs, /Setting up ros-jazzy-studio-install-test/);
  assert.match(logs, /1.0 installed/);
  assert.equal(execFileSync("dpkg-query",["-W","-f=\u0024{Status}","studio-test-dependency"],{encoding:"utf8"}),"install ok installed");
  console.log("Verified installation of package and dependency on",target || "local container");
})().catch(error=>{ console.error(error); process.exitCode=1; });
JS'
