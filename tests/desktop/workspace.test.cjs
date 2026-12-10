const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {WorkspaceManager} = require('../../apps/desktop/electron/workspace.cjs');

test('create, generate and build a real isolated ROS workspace', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-colcon-'));
  t.after(() => fs.rm(dir,{recursive:true,force:true}));
  const workspace = new WorkspaceManager();
  const initial = await workspace.create(dir,'robot_ws');
  assert.deepEqual(initial.packages,[]);
  await assert.rejects(workspace.source(),/Build the workspace first/);
  await assert.rejects(workspace.create(dir,'robot_ws'),{code:'EEXIST'});
  await assert.rejects(workspace.generate('../escape','user@example.com','Test'),/Package names/);
  const generated = await workspace.generate('studio_example','user@example.com','Test User','ament_python','hello_node');
  assert.equal(generated.status,'success',generated.log);
  assert.deepEqual(generated.packages,['studio_example']);
  await assert.rejects(workspace.generate('studio_example','user@example.com','Test User'),/already exists/);
  const cpp = await workspace.generate('studio_cpp','user@example.com','Test User','ament_cmake');
  assert.equal(cpp.status,'success',cpp.log);
  assert.ok((await fs.stat(path.join(initial.root,'src','studio_cpp','CMakeLists.txt'))).isFile());
  const built = await workspace.build();
  assert.equal(built.status,'success',built.log);
  assert.ok((await fs.stat(path.join(initial.root,'install','studio_example','share','studio_example','package.xml'))).isFile());
  assert.ok((await fs.stat(path.join(initial.root,'install','studio_cpp','share','studio_cpp','package.xml'))).isFile());
  assert.match(built.log,/colcon build/);
  const source = path.join(initial.root,'src','studio_example');
  await fs.mkdir(path.join(source,'launch'));
  const launchFile = path.join(source,'launch','example.launch.py');
  await fs.writeFile(launchFile, [
    'from launch import LaunchDescription',
    'from launch.actions import DeclareLaunchArgument, LogInfo',
    'from launch.substitutions import LaunchConfiguration',
    'def generate_launch_description():',
    '    return LaunchDescription([DeclareLaunchArgument("greeting", default_value="default"), LogInfo(msg=LaunchConfiguration("greeting"))])',
  ].join('\n'));
  await fs.mkdir(path.join(source,'config'));
  const params = path.join(source,'config','params.yaml');
  await fs.writeFile(params, '/**:\n  ros__parameters:\n    use_sim_time: false\n');
  await workspace.source();
  const createdNode = await workspace.createNode('studio_example','worker_node');
  assert.equal(createdNode.status,'success',createdNode.log);
  const duplicate = await workspace.createNode('studio_example','worker_node');
  assert.equal(duplicate.status,'failed',duplicate.log);
  const rebuilt = await workspace.build();
  assert.equal(rebuilt.status,'success',rebuilt.log);
  await workspace.source();
  const details = await workspace.inspectPackage('studio_example');
  assert.ok(details.executables.includes('hello_node'), JSON.stringify(details));
  assert.ok(details.executables.includes('worker_node'), JSON.stringify(details));
  assert.ok(details.launches.includes(launchFile));
  assert.ok(details.parameters.includes(params));
  assert.match(await workspace.readParameters('studio_example',params), /use_sim_time: false/);
  await assert.rejects(workspace.readParameters('studio_example','/etc/passwd'),/parameter file/);
  await assert.rejects(workspace.startPackage('studio_example','run','unknown',[],''),/Executable/);
  await assert.rejects(workspace.startPackage('studio_example','run','hello_node',[],'/etc/passwd'),/parameter file/);
  const nodeRun = await workspace.startPackage('studio_example','run','hello_node',[],params);
  assert.equal(nodeRun.status,'success',nodeRun.log);
  assert.match(nodeRun.log,/hello_node/i);
  const workerRun = workspace.startPackage('studio_example','run','worker_node',[],params);
  await new Promise(resolve => setTimeout(resolve, 1500));
  assert.equal(workspace.status,'run');
  workspace.cancel();
  assert.equal((await workerRun).status,'cancelled');
  const launchArgs = await workspace.inspectLaunch('studio_example',launchFile);
  assert.equal(launchArgs.status,'success',launchArgs.log);
  assert.match(launchArgs.log,/greeting/);
  const launchRun = await workspace.startPackage('studio_example','launch',launchFile,['greeting:=studio_test'], '');
  assert.equal(launchRun.status,'success',launchRun.log);
  assert.match(launchRun.log,/studio_test/);

});

test('build errors and cancellation preserve workspace and report results', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-workspace-'));
  t.after(() => fs.rm(dir,{recursive:true,force:true}));
  const workspace = new WorkspaceManager();
  await workspace.create(dir,'robot_ws');
  const result = await workspace.run('build','/bin/sh',['-c','exit 7']);
  assert.equal(result.status,'failed');
  const pending = workspace.run('build','/bin/sleep',['30']);
  assert.equal(workspace.status,'build');
  await assert.rejects(workspace.build(),/current operation/);
  workspace.cancel();
  const cancelled = await pending;
  assert.equal(cancelled.status,'cancelled');
  assert.equal((await workspace.state()).root,path.join(dir,'robot_ws'));
});
