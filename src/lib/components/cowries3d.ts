import {
  AmbientLight,
  Box3,
  DirectionalLight,
  Group,
  Mesh,
  OrthographicCamera,
  Scene,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import model_url from "../../assets/kaudi.glb?url";

const WIDTH = 200;
const HEIGHT = 56;
const DURATION = 1100;
const ANGLES = [-0.19, 0.13, -0.10, 0.22];

export async function create_cowries_display(canvas: HTMLCanvasElement) {
  const model = (await new GLTFLoader().loadAsync(model_url)).scene;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(WIDTH, HEIGHT, false);

  const scene = new Scene();
  scene.add(new AmbientLight(0xffffff, 2));
  const light = new DirectionalLight(0xffefd2, 3);
  light.position.set(-2, 4, 3);
  scene.add(light);

  const camera = new OrthographicCamera(-2.68, 2.68, 0.75, -0.75, 0.1, 20);
  camera.position.set(0, 5, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  // The model's narrow dimension is Y; its slit is on the +Y side.
  const bounds = new Box3().setFromObject(model);
  const center = bounds.getCenter(new Vector3());
  const scale = 1.18 / bounds.getSize(new Vector3()).z;
  const shells = Array.from({ length: 4 }, (_, index) => {
    const shell = new Group();
    shell.position.x = (index - 1.5) * 1.34;
    const copy = model.clone();
    copy.scale.setScalar(scale);
    copy.position.copy(center).multiplyScalar(-scale);
    shell.add(copy);
    scene.add(shell);
    return shell;
  });

  let current_faces: boolean[] | null = null;
  let is_rolling = false;
  let started = 0;
  let disposed = false;

  function draw(time: number) {
    if (disposed) return;
    const progress = Math.min((time - started) / DURATION, 1);
    shells.forEach((shell, index) => {
      const face = current_faces?.[index] ?? true;
      shell.rotation.set(
        is_rolling ? Math.sin(progress * Math.PI * 4 + index) * 0.35 : 0,
        ANGLES[index],
        (face ? Math.PI : 0) + (is_rolling ? progress * Math.PI * 4 : 0),
      );
    });
    renderer.render(scene, camera);
  }

  return {
    update(faces: boolean[] | null, rolling: boolean) {
      current_faces = faces;
      if (rolling && !is_rolling) {
        started = performance.now();
        renderer.setAnimationLoop(draw);
      } else if (!rolling && is_rolling) {
        renderer.setAnimationLoop(null);
      }
      is_rolling = rolling;
      if (!rolling) draw(performance.now());
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      model.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        node.geometry.dispose();
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture) value.dispose();
          }
          material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
