import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';

// Runs the real scripts against a tiny fake game and stand-ins for Blender and the converters.
const has = (command: string) => !spawnSync(command, ['--version']).error;
const sounds = 'drum thunder correct wrong slice stamp place click win page ink star map'.split(' ');
const tools = join(import.meta.dirname, '../tools');

function sandbox(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'lengua-web-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const put = (path: string, text = 'new') => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  const program = (path: string, body: string) => { put(path, `#!/bin/sh\n${body}\n`); chmodSync(join(dir, path), 0o755); };
  return { dir, put, program };
}

function site(t: TestContext) {
  const box = sandbox(t);
  cpSync(tools, join(box.dir, 'site/tools'), { recursive: true });
  const art = 'game/Ene/Resources/Assets.xcassets';
  const pictures = ['island_dojo', 'borron_angry', 'ene_hero_none', 'ene_sad_none', 'ene_think_none', 'ene_happy_none', 'ene_idle_none'];
  for (const name of pictures) box.put(`${art}/${name}.imageset/${name}.png`);
  box.put(`${art}/AppIcon.appiconset/icon.png`);
  for (const name of sounds) box.put(`game/Ene/Resources/Audio/${name}.caf`);
  // The last argument of both Blender scripts is the output folder.
  box.program('bin/blender', 'for out; do :; done\ncase "$*" in\n*export_models*) echo new > "$out/dojo.glb"; echo new > "$out/ene.glb" ;;\n*) echo new > "$out/logo_body.png"; echo new > "$out/logo_tilde.png" ;;\nesac');
  box.program('bin/afconvert', 'for out; do :; done\necho new > "$out"');
  box.program('site/node_modules/.bin/gltf-transform', 'cp "$2" "$3"');
  // With 'ignore' the call returns when the script exits, even if it leaves work running.
  const run = (stdio: 'pipe' | 'ignore' = 'pipe') => spawnSync('zsh', [join(box.dir, 'site/tools/build-assets.sh'), join(box.dir, 'game')], {
    encoding: 'utf8', stdio, env: { ...process.env, PATH: `${join(box.dir, 'bin')}:${process.env.PATH}` },
  });
  return { ...box, run, list: (path: string) => readdirSync(join(box.dir, 'site', path)).sort() };
}

test('rebuilding the assets removes the ones the game no longer has', { skip: !has('zsh') }, (t) => {
  const s = site(t);
  for (const old of ['public/models/gone.glb', 'public/audio/gone.m4a', 'src/assets/islands/gone.png', 'src/assets/characters/gone.png', 'src/assets/shots/map.png']) s.put(`site/${old}`, 'old');
  const result = s.run();
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /OK\s+2 models,\s+13 sounds/);
  assert.deepEqual(s.list('public/models'), ['dojo.glb', 'ene.glb']);
  assert.deepEqual(s.list('public/audio'), sounds.map((name) => `${name}.m4a`).sort());
  assert.deepEqual(s.list('src/assets/islands'), ['dojo.png']);
  assert.ok(!s.list('src/assets/characters').includes('gone.png'));
  assert.ok(s.list('src/assets/characters').includes('logo_tilde.png'));
  assert.deepEqual(s.list('src/assets/shots'), ['map.png'], 'a skipped screenshot keeps the one already there');
});

test('a failed model conversion waits for the sounds and leaves the site as it was', { skip: !has('zsh') }, (t) => {
  const s = site(t);
  s.put('site/public/models/dojo.glb', 'old');
  s.put('site/public/audio/map.m4a', 'old');
  s.program('site/node_modules/.bin/gltf-transform', 'exit 1');
  s.program('bin/afconvert', `for out; do :; done\nsleep 0.2\necho new > "$out"\necho done >> "${s.dir}/converted"`);
  const result = s.run('ignore');
  assert.notEqual(result.status, 0);
  const converted = join(s.dir, 'converted');
  assert.equal(existsSync(converted) ? readFileSync(converted, 'utf8').trim().split('\n').length : 0, sounds.length, 'no conversion is left running');
  assert.equal(readFileSync(join(s.dir, 'site/public/models/dojo.glb'), 'utf8'), 'old');
  assert.equal(readFileSync(join(s.dir, 'site/public/audio/map.m4a'), 'utf8'), 'old');
});

for (const [name, parts, works] of [['renders both layers', ['ene_body', 'tilde'], true], ['fails without the virgulilla', ['ene_body', 'accent'], false]] as const) {
  test(`the wordmark ${name}`, { skip: !has('python3') }, (t) => {
    const s = sandbox(t);
    s.put('game/tools/blender/bpy.py', `
class Part:
    type = "MESH"
    def __init__(self, name): self.name, self.hide_render = name, False
class Parts(list):
    def __contains__(self, name): return any(p.name == name for p in self)
class data: objects = Parts(Part(n) for n in ${JSON.stringify(parts)})
`);
    s.put('game/tools/blender/characters.py', 'def ene(mood): pass\n');
    s.put('game/tools/blender/kit.py', `
import bpy
def reset(): pass
camera = light = setup_render = lambda *a, **k: None
def render(path): open(path, "w").write(",".join(p.name for p in bpy.data.objects if not p.hide_render))
`);
    const result = spawnSync('python3', [join(tools, 'render_logo.py'), '--', join(s.dir, 'game'), s.dir], { encoding: 'utf8' });
    assert.equal(result.status === 0, works, result.stderr);
    if (works) {
      assert.equal(readFileSync(join(s.dir, 'logo_body.png'), 'utf8'), 'ene_body');
      assert.equal(readFileSync(join(s.dir, 'logo_tilde.png'), 'utf8'), 'tilde');
    } else {
      assert.match(result.stderr, /tilde/);
      assert.ok(!existsSync(join(s.dir, 'logo_body.png')));
    }
  });
}
