/** Takes the pictures of racers and items that the menus show. Run by scripts/pictures.mjs. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ITEMS, RACER_IDS, type ItemId } from '../src/sim/config';
import { carModel } from '../src/view/cars';
import { bubbleToy, corkUp, jamJar, marble, pepper, sugar, wasp } from '../src/view/things';
import { toyMesh, type Toy } from '../src/view/Toy';

const S = Number(new URLSearchParams(location.search).get('size')) || 256, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(S, S); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), sun = new THREE.DirectionalLight(0xfff0d8, 3.2); sun.position.set(-3, 6, 5);
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75; scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xc89060, 0.7));
const out: Record<string, string> = {}, small = document.createElement('canvas'); small.width = small.height = S;
function shoot(name: string, o: THREE.Object3D, from: [number, number, number], pad = 1): void {
  scene.add(o); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2;
  cam.position.set(...from).normalize().multiplyScalar((R * pad) / Math.sin((12 * Math.PI) / 180)).add(c); cam.lookAt(c); r.render(scene, cam); scene.remove(o);
  const x = small.getContext('2d')!; x.clearRect(0, 0, S, S); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, S, S); out[name] = small.toDataURL('image/webp', 0.86);
}
for (const id of RACER_IDS) {
  const m = carModel(id); shoot(`car-${id}`, m.group, [0.75, 0.5, 1], 0.84);
  // Portrait: the head and a bit of the car.
  const g = m.group; scene.add(g); m.head.position.set(...m.neck); m.head.rotation.y = 0.12; g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(m.head), c = b.getCenter(new THREE.Vector3()), h = Math.min(1.35, b.getSize(new THREE.Vector3()).length() / 2);
  cam.position.set(0.42, 0.22, 1).normalize().multiplyScalar((h * 1.02) / Math.sin((12 * Math.PI) / 180)).add(c); cam.lookAt(c); r.render(scene, cam); scene.remove(g);
  const x = small.getContext('2d')!; x.clearRect(0, 0, S, S); x.drawImage(r.domElement, 0, 0, S, S); out[`face-${id}`] = small.toDataURL('image/webp', 0.86);
}
const toys: Record<ItemId, () => THREE.Object3D> = { sugar: () => toyMesh(sugar(1).geometry()), sugar3: () => toyMesh(sugar(3).geometry()), marble: () => toyMesh(marble().geometry()), wasp: () => toyMesh(wasp().geometry()), jam: () => toyMesh((jamJar() as Toy).geometry()), bubble: bubbleToy, pepper: () => toyMesh(pepper().geometry()), cork: () => toyMesh(corkUp().geometry()) };
for (const id of Object.keys(ITEMS) as ItemId[]) shoot(`item-${id}`, toys[id](), id === 'wasp' ? [0.9, 0.55, 0.7] : [0.35, 0.5, 1], id === 'wasp' ? 0.86 : 0.92);
(window as unknown as { pictures: typeof out }).pictures = out; document.title = 'ready';
