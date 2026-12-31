import {
  CanvasTexture, Color, Group, InstancedMesh, LinearFilter, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, Quaternion, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { islands } from '../../data/islands.ts';
import { PLACES, sideOf, smooth, stopPosition } from './path.ts';

const place = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion(), new Vector3(sx, sy, sz));
/** Repeatable "random" numbers: the sky looks the same on every visit. */
const wobble = (n: number, range: number) => (Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1) * range;

export function clouds() {
  const puffs = [[-0.6, 0, 0.8], [0, 0.14, 1.15], [0.6, 0.02, 0.85], [1.05, -0.06, 0.55]];
  const count = 46;
  const material = new MeshStandardMaterial({ roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.3 });
  const mesh = new InstancedMesh(new SphereGeometry(0.5, 20, 14), material, count * puffs.length);
  for (let i = 0; i < count; i++) {
    const z = 2 - i * 4.4;
    // In front of an island, clouds keep to its own side: the text lives on the other one.
    const next = Math.ceil(-z / 17);
    const inFront = next * 17 + z < 13 && next * 17 + z > 0;
    const side = inFront && next > 0 ? sideOf(Math.min(next, PLACES.length - 1)) : i % 2 ? -1 : 1;
    const scale = 1.2 + wobble(i + 1, inFront ? 0.8 : 1.8);
    const [x, y] = [side * (7.5 + wobble(i + 7, 9)), -4.5 + wobble(i + 3, 4.5)];
    puffs.forEach(([px, py, s], k) => mesh.setMatrixAt(i * puffs.length + k, place(x + px * scale, y + py * scale, z, s * scale, s * scale * 0.72, s * scale * 0.8)));
  }
  mesh.frustumCulled = false;
  return { mesh, material };
}

/** The dotted route between stops, as in the game's map. Only the way ahead is shown: dots already passed would cross the text. */
export function route() {
  const steps = 13;
  const mesh = new InstancedMesh(new SphereGeometry(0.1, 12, 8), new MeshBasicMaterial({ color: '#ffffff' }), (PLACES.length - 1) * steps);
  const dots: Vector3[] = [];
  for (let i = 0; i < PLACES.length - 1; i++) {
    const [a, b] = [stopPosition(i), stopPosition(i + 1)];
    for (let k = 0; k < steps; k++) {
      const t = (k + 2.5) / (steps + 4);
      dots.push(new Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 0.55 + Math.sin(t * Math.PI) * 0.9, a.z + (b.z - a.z) * t));
    }
  }
  mesh.frustumCulled = false;
  const update = (focusZ: number) => {
    dots.forEach((dot, i) => mesh.setMatrixAt(i, place(dot.x, dot.y, dot.z, smooth((focusZ - dot.z + 1) / 3))));
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update };
}

/** Letters and signs that drift around each island. */
export async function glyphs() {
  await document.fonts.load('96px "Bagel Fat One"', 'ñ').catch(() => undefined);
  const textures = new Map<string, CanvasTexture>();
  const draw = (glyph: string) => {
    const known = textures.get(glyph);
    if (known) return known;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const context = canvas.getContext('2d')!;
    context.font = '96px "Bagel Fat One"';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    context.fillText(glyph, 128, 66);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearFilter;
    texture.generateMipmaps = false;
    textures.set(glyph, texture);
    return texture;
  };
  return islands.map((island, index) => {
    const group = new Group();
    const centre = stopPosition(index + 1);
    group.position.set(centre.x, centre.y, centre.z);
    group.userData.opacity = island.sky.text === 'light' ? 0.2 : 0.55;
    for (let i = 0; i < 12; i++) {
      const sprite = new Sprite(new SpriteMaterial({ map: draw(island.glyphs[i % island.glyphs.length]), transparent: true, opacity: 0.3, depthWrite: false }));
      const seed = index * 20 + i;
      const size = 1 + wobble(seed + 2, 1.5);
      sprite.scale.set(size * 2, size, 1);
      // Most letters surround the island; the few on the text's side stay far behind it.
      const beside = i % 4 !== 3;
      const side = sideOf(index + 1) * (beside ? 1 : -1);
      sprite.position.set(side * (beside ? wobble(seed, 7) - 1.5 : 4 + wobble(seed, 5)), -0.5 + wobble(seed + 5, 6), (beside ? -4 : -13) - wobble(seed + 9, 4));
      sprite.material.rotation = wobble(seed + 4, 0.8) - 0.4;
      sprite.userData = { y: sprite.position.y, phase: wobble(seed, 6) };
      group.add(sprite);
    }
    return group;
  });
}

/** A burst of golden ink when an island is won. */
export class Splash {
  readonly mesh: InstancedMesh;
  private drops: { at: Vector3; speed: Vector3; size: number }[] = [];
  private age = Infinity;
  private helper = new Object3D();

  constructor(private count = 90) {
    this.mesh = new InstancedMesh(new SphereGeometry(0.095, 10, 8), new MeshStandardMaterial({ roughness: 0.25, emissive: '#ffb627', emissiveIntensity: 0.25 }), count);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    const colors = ['#FFCF4A', '#FFB627', '#FF5A4E', '#1FB6A6', '#8D6BE8'].map((c) => new Color(c));
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, colors[i % colors.length]);
  }

  burst(origin: Vector3) {
    this.age = 0;
    this.mesh.visible = true;
    this.drops = Array.from({ length: this.count }, (_, i) => {
      const angle = (i / this.count) * Math.PI * 2 * 7;
      const reach = 1.2 + Math.random() * 3.6;
      return { at: origin.clone(), speed: new Vector3(Math.cos(angle) * reach, 4 + Math.random() * 5.5, Math.sin(angle) * reach), size: 0.5 + Math.random() * 1.3 };
    });
  }

  update(dt: number) {
    if (this.age > 2) { this.mesh.visible = false; return; }
    this.age += dt;
    this.drops.forEach((drop, i) => {
      drop.speed.y -= 11 * dt;
      drop.at.addScaledVector(drop.speed, dt);
      this.helper.position.copy(drop.at);
      this.helper.scale.setScalar(drop.size * Math.max(0, 1 - this.age / 2));
      this.helper.updateMatrix();
      this.mesh.setMatrixAt(i, this.helper.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
