import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drownable, inkUniforms, type InkUniforms } from './ink.ts';
import { easeInOut, inkLevel, PLACES, sideOf, smooth, stopPosition } from './path.ts';
import { clouds, glyphs, route, Splash } from './scenery.ts';

/** Stops of the page: hero, story, nine islands, lair. The first two happen at home. */
const HERO = 0, STORY = 1, LAIR = 11;
const placeOf = (stop: number) => Math.max(stop - 1, 0);

interface Shot { target: Vector3; direction: Vector3; zoom: number; side: number }
interface Mover { node: Object3D; kind: 'spin' | 'yaw' | 'bob' | 'flash'; speed: number; angle: number; y: number }
interface Place { root: Group; ink: InkUniforms; movers: Mover[]; restored: boolean; shown: number; origin: Vector3 }

/** sRGB, 0-255: the same numbers paint the CSS sky. */
export type RGB = [number, number, number];
export interface Frame { position: number; hold: number; skyTop: RGB; skyBottom: RGB; dark: number }

export class World {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(34, 1, 0.3, 160);
  private sun = new DirectionalLight('#fff2db', 3.1);
  private sky = new HemisphereLight('#dcecff', '#8d78a8', 1.25);
  private places: (Place | undefined)[] = [];
  private shots: Shot[] = [];
  private ene = new Group();
  private eneParts: Record<string, Object3D> = {};
  private outfits: Object3D[] = [];
  private borron = new Group();
  private glyphs: Group[] = [];
  private clouds = clouds();
  private route = route();
  private splash = new Splash();
  private position = 0;
  private hold = 0;
  private time = 0;
  private cheer = 0;
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  private wide = true;
  /** On phones, the free strip above each stop's text: [top, bottom] as shares of the screen. */
  private rooms: [number, number][] = [];
  private slowFrames = 0;

  constructor(private canvas: HTMLCanvasElement, private still: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scene.fog = new Fog('#ffffff', 20, 90);

    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    generator.dispose();

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(1536);
    Object.assign(this.sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, this.sky, this.clouds.mesh, this.route.mesh, this.splash.mesh, this.ene, this.borron);
    this.ene.visible = false;
    this.borron.visible = false;

    for (let stop = 0; stop <= LAIR; stop++) {
      const at = stopPosition(placeOf(stop));
      const base: Shot = { target: new Vector3(at.x, at.y, at.z), direction: new Vector3(0.12, 0.42, 1), zoom: 1, side: sideOf(placeOf(stop)) };
      if (stop === HERO) Object.assign(base, { direction: new Vector3(-0.2, 0.36, 1), zoom: 1.12 });
      if (stop === STORY) Object.assign(base, { direction: new Vector3(0.05, 0.16, 1), zoom: 1.7 });
      if (stop === LAIR) Object.assign(base, { direction: new Vector3(0, 0.3, 1), zoom: 1.05 });
      this.shots.push({ ...base, direction: base.direction.normalize() });
    }
    this.resize();
    if (matchMedia('(pointer: fine)').matches && !still) {
      addEventListener('pointermove', (e) => {
        this.pointer.x = e.clientX / innerWidth - 0.5;
        this.pointer.y = e.clientY / innerHeight - 0.5;
      }, { passive: true });
    }
  }

  /** Resolves when the first scene can be shown; the far islands keep loading. */
  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const get = async (name: string) => (await loader.loadAsync(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/models/${name}.glb`)).scene;
    const add = async (index: number) => this.addPlace(await get(PLACES[index]), index);
    await Promise.all([add(0), add(1), add(2)]);
    void Promise.all([
      get('ene').then((model) => this.addEne(model)),
      get('borron').then((model) => this.addBorron(model)),
      glyphs().then((groups) => { this.glyphs = groups; this.scene.add(...groups); }),
      ...PLACES.map((_, i) => i).slice(3).map(add),
    ]).catch((error) => console.warn('Part of the archipelago could not be loaded', error));
  }

  private addPlace(model: Group, index: number) {
    const at = stopPosition(index);
    const ink = inkUniforms();
    const movers: Mover[] = [];
    model.traverse((node) => {
      const speeds: Record<string, number> = { spin_gear1: 0.8, spin_gear2: -1.03, spin_hour: -0.08, spin_minute: -0.96, yaw_beam: 0.7 };
      const kind = /^(spin|yaw|bob|flash)_/.exec(node.name)?.[1] as Mover['kind'] | undefined;
      if (kind && !node.name.endsWith('_mesh')) movers.push({ node, kind, speed: speeds[node.name] ?? 1, angle: kind === 'yaw' ? node.rotation.y : node.rotation.z, y: node.position.y });
      if (!(node instanceof Mesh)) return;
      node.castShadow = node.receiveShadow = true;
      if (node.material instanceof MeshStandardMaterial) drownable(node.material, ink);
    });
    const root = new Group().add(model);
    root.position.set(at.x, at.y, at.z);
    this.scene.add(root);
    this.places[index] = { root, ink, movers, restored: index === 0 || index === PLACES.length - 1, shown: 1, origin: this.standing(index) };
    ink.uOrigin.value.copy(this.places[index]!.origin);
  }

  private addEne(model: Group) {
    model.scale.setScalar(0.56);
    model.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = true;
      if (['tilde', 'arm_l', 'arm_r'].includes(node.name) && !this.eneParts[node.name]) {
        node.userData.rest = { y: node.position.y, z: node.rotation.z };
        this.eneParts[node.name] = node;
      }
      if (node.name.startsWith('outfit_') && !node.name.endsWith('_mesh')) { node.visible = false; this.outfits.push(node); }
    });
    this.ene.add(model);
  }

  private addBorron(model: Group) {
    model.scale.setScalar(2.7);
    this.borron.add(model);
  }

  wear(outfit: string | null) {
    for (const node of this.outfits) node.visible = node.name === `outfit_${outfit}`;
  }

  /** Gives an island its colour back. `won` adds the celebration. */
  restore(index: number, won = false) {
    const place = this.places[index];
    if (!place) return;
    place.restored = true;
    if (won && !this.still) {
      this.splash.burst(place.origin.clone().add(new Vector3(0, 1.2, 0)));
      this.cheer = 1;
    }
  }

  resize(rooms = this.rooms) {
    this.rooms = rooms;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    this.wide = innerWidth > innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.wide ? 1.75 : 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = this.wide ? 34 : 46;
    this.camera.updateProjectionMatrix();
  }

  render(frame: Frame, delta: number) {
    const dt = Math.min(delta, 0.05);
    if (!this.still) this.time += dt;
    const follow = this.still ? 1 : 1 - Math.exp(-7 * dt);
    this.position += (frame.position - this.position) * follow;
    this.hold += (frame.hold - this.hold) * follow;
    this.saveEffort(delta);

    const stop = Math.min(Math.floor(this.position + 1e-4), LAIR);
    const travel = MathUtils.clamp(this.position - stop, 0, 1);
    this.moveCamera(stop, travel, follow);
    this.moveEne(stop, travel, dt);
    this.moveBorron(stop, travel);
    this.paint(stop, travel, dt);
    this.splash.update(dt);
    this.route.update(this.sun.target.position.z);
    this.light(frame);
    this.renderer.render(this.scene, this.camera);
  }

  /** Old devices get fewer pixels rather than fewer frames. */
  private saveEffort(delta: number) {
    this.slowFrames = delta > 0.03 && delta < 0.2 ? this.slowFrames + 1 : Math.max(this.slowFrames - 0.5, 0);
    if (this.slowFrames < 45 || this.renderer.getPixelRatio() <= 1) return;
    this.renderer.setPixelRatio(Math.max(this.renderer.getPixelRatio() - 0.35, 1));
    this.slowFrames = 0;
  }

  private moveCamera(stop: number, travel: number, follow: number) {
    const a = this.shots[stop], b = this.shots[Math.min(stop + 1, LAIR)];
    const t = easeInOut(travel);
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const share = this.wide ? 0.54 : 0.98;
    const [roomA, roomB] = [this.rooms[stop] ?? [0.1, 0.5], this.rooms[Math.min(stop + 1, LAIR)] ?? [0.1, 0.5]];
    const [roomTop, roomBottom] = [MathUtils.lerp(roomA[0], roomB[0], t), MathUtils.lerp(roomA[1], roomB[1], t)];
    const across = 6.2 / (2 * half * this.camera.aspect * share);
    const fit = this.wide ? Math.max(across, 11) : Math.max(across, 5.4 / (2 * half * Math.max(roomBottom - roomTop, 0.15)));
    const distance = fit * MathUtils.lerp(a.zoom, b.zoom, t);
    const target = a.target.clone().lerp(b.target, t);
    target.y += 0.75 + (placeOf(stop) === placeOf(stop + 1) ? 0 : Math.sin(t * Math.PI) * 1.7);
    const direction = a.direction.clone().lerp(b.direction, t).normalize();
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * follow * 0.5;
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * follow * 0.5;
    this.camera.position.copy(target).addScaledVector(direction, distance);
    this.camera.position.x += this.pointer.sx * 1.4;
    this.camera.position.y -= this.pointer.sy * 0.7;
    this.camera.lookAt(target);

    // The island leaves room for the text: beside it on wide screens, above it on phones.
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const side = MathUtils.lerp(a.side, b.side, t);
    if (this.wide) this.camera.setViewOffset(w, h, -side * w * 0.215, 0, w, h);
    else this.camera.setViewOffset(w, h, 0, h * (0.5 - (roomTop + roomBottom) / 2), w, h);

    this.sun.target.position.copy(target);
    this.sun.position.copy(target).add(new Vector3(-6, 13, 9));
  }

  private standing(index: number) {
    const at = stopPosition(index);
    return new Vector3(at.x + 1.55, at.y - 0.34, at.z + 1.3);
  }

  private moveEne(stop: number, travel: number, dt: number) {
    this.ene.visible = this.position > 0.05 && Object.keys(this.eneParts).length > 0;
    const to = this.standing(placeOf(Math.min(stop + 1, LAIR)));
    // On the way out of the hero he jumps from the title into the world.
    const from = stop === HERO ? to.clone().add(new Vector3(-6, 5, 5)) : this.standing(placeOf(stop));
    const t = smooth(travel * 1.15);
    const flying = Math.sin(t * Math.PI);
    this.cheer = Math.max(this.cheer - dt / 1.1, 0);
    const jump = Math.abs(Math.sin(this.cheer * Math.PI * 2)) * 0.9 * (this.cheer > 0 ? 1 : 0);
    this.ene.position.copy(from).lerp(to, t);
    const floating = this.places[placeOf(stop)]?.root.position.y ?? 0;
    this.ene.position.y += flying * 3.4 + jump + (travel === 0 ? floating - stopPosition(placeOf(stop)).y : 0);
    this.ene.rotation.set(-flying * 0.35, -0.25 + Math.sin(this.time * 0.6) * 0.12 + t * Math.PI * 2 * (stop === HERO ? 1 : 2), 0);
    this.ene.scale.set(1, 1 + Math.sin(this.time * 2.6) * 0.018, 1);
    const lifted = Math.max(flying, jump);
    this.pose('tilde', Math.sin(this.time * 2.6) * 0.05 + lifted * 0.25, Math.sin(this.time * 1.8) * 0.12);
    this.pose('arm_l', 0, -(Math.sin(this.time * 2.6) * 0.12 + lifted * 1.6));
    this.pose('arm_r', 0, Math.sin(this.time * 2.6) * 0.12 + lifted * 1.6);
  }

  private pose(name: string, lift: number, roll: number) {
    const part = this.eneParts[name];
    if (!part) return;
    part.position.y = part.userData.rest.y + lift;
    part.rotation.z = part.userData.rest.z + roll;
  }

  /** The villain rises behind the house during the story and sinks when the voyage begins. */
  private moveBorron(stop: number, travel: number) {
    let height = 0;
    if (stop === HERO) height = smooth((travel - 0.55) / 0.45) * 0.18;
    if (stop === STORY) height = travel > 0 ? 1 - smooth(travel * 1.6) : 0.18 + smooth(this.hold * 2.2) * 0.82;
    this.borron.visible = height > 0.01;
    const breath = Math.sin(this.time * 1.6) * 0.025;
    this.borron.position.set(stopPosition(0).x + (this.wide ? 1.4 : 0.3), -15 + height * 13.2, -11);
    this.borron.scale.set(1 - breath, 1 + breath, 1 - breath);
    this.borron.rotation.set(0.06, Math.sin(this.time * 0.5) * 0.12, Math.sin(this.time * 0.8) * 0.03);
  }

  private paint(stop: number, travel: number, dt: number) {
    const flood = stop === HERO ? 0 : stop === STORY ? (travel > 0 ? 1 : smooth(this.hold * 1.35)) : 1;
    const focus = this.sun.target.position.z;
    const reach = Math.min(this.camera.position.z - focus, 16);
    this.places.forEach((place, index) => {
      if (!place) return;
      const rest = stopPosition(index);
      const distance = this.camera.position.z - rest.z;
      // Passed islands shrink away before they come between the reader and the next one.
      const passed = smooth((rest.z - focus - reach * 0.62) / (reach * 0.3));
      place.root.visible = distance > 2.5 && distance < 105 && passed < 1;
      if (!place.root.visible) return;
      place.root.scale.setScalar(1 - passed);
      const goal = place.restored ? 1 : 1 - inkLevel(index, flood);
      const step = this.still ? 1 : dt * (stop <= STORY ? 3 : 0.62);
      place.shown += MathUtils.clamp(goal - place.shown, -step, step);
      place.ink.uColor.value = place.shown;
      if (this.still) return;
      place.root.position.y = rest.y + Math.sin(this.time * 0.9 + rest.z) * 0.07;
      for (const mover of place.movers) {
        const { node, speed } = mover;
        if (mover.kind === 'spin') node.rotation.z = mover.angle + this.time * speed;
        if (mover.kind === 'yaw') node.rotation.y = mover.angle + this.time * speed;
        if (mover.kind === 'bob') node.position.y = mover.y + Math.sin(this.time * 1.7) * 0.06;
        if (mover.kind === 'flash') node.visible = Math.sin(this.time * 2.1) + Math.sin(this.time * 5.3) > 0.9 || this.cheer > 0;
      }
    });
    this.glyphs.forEach((group) => {
      const distance = this.camera.position.z - group.position.z;
      group.visible = distance > 6 && distance < 40 && group.position.z < focus + 8;
      if (!group.visible) return;
      const near = smooth((40 - distance) / 12) * smooth((focus + 8 - group.position.z) / 5);
      for (const sprite of group.children as (Object3D & { material: { opacity: number } })[]) {
        sprite.position.y = sprite.userData.y + Math.sin(this.time * 0.7 + sprite.userData.phase) * 0.25;
        sprite.material.opacity = near * group.userData.opacity;
      }
    });
  }

  private light(frame: Frame) {
    const { dark } = frame;
    const [skyTop, skyBottom] = [frame.skyTop, frame.skyBottom].map(([r, g, b]) => new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace));
    const fog = this.scene.fog as Fog;
    fog.color.copy(skyTop).lerp(skyBottom, 0.45);
    const distance = this.camera.position.distanceTo(this.sun.target.position);
    fog.near = distance + 7;
    fog.far = distance + 78;
    this.sun.intensity = 3.1 - dark * 0.7;
    this.sky.intensity = 1.25 - dark * 0.25;
    this.clouds.material.color.set('#ffffff').lerp(skyTop, dark * 0.84);
    this.clouds.material.emissive.copy(this.clouds.material.color);
    this.clouds.material.emissiveIntensity = 0.35 - dark * 0.1;
  }
}
