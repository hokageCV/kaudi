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
const ANGLES = [-0.19, 0.13, -0.10, 0.22];
const SPACING = 1.34;

interface TossMotion {
  duration: number;
  start_z: number;
  end_z: number;
  start_y: number;
  end_y: number;
  resting_y: number;
  drift_x: number;
  drift_z: number;
  height: number;
  wobble: number;
}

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
    shell.position.x = (index - 1.5) * SPACING;
    const copy = model.clone();
    copy.scale.setScalar(scale);
    copy.position.copy(center).multiplyScalar(-scale);
    shell.add(copy);
    scene.add(shell);
    return shell;
  });

  let current_faces: boolean[] | null = null;
  let landing_faces: boolean[] | null = null;
  let is_rolling = false;
  let started = 0;
  let disposed = false;
  const settled_angles = [...ANGLES];
  let motions: TossMotion[] = [];

  function draw(time: number) {
    if (disposed) return;
    shells.forEach((shell, index) => {
      const face = (is_rolling ? landing_faces : current_faces)?.[index] ?? true;
      const motion = motions[index];
      if (is_rolling && motion) {
        const progress = Math.min(Math.max((time - started) / motion.duration, 0), 1);
        const eased = 1 - (1 - progress) ** 2.5;
        const flight = Math.sin(Math.PI * Math.min(progress / 0.78, 1));
        const bounce_progress = Math.max((progress - 0.78) / 0.22, 0);
        const bounce = Math.sin(Math.PI * bounce_progress) * (1 - bounce_progress) * 0.1;
        shell.position.set(
          (index - 1.5) * SPACING + motion.drift_x * flight,
          motion.height * flight + bounce,
          motion.drift_z * flight,
        );
        shell.rotation.set(
          motion.wobble * Math.sin(progress * Math.PI * 5) * (1 - progress),
          motion.start_y + (motion.end_y - motion.start_y) * eased,
          motion.start_z + (motion.end_z - motion.start_z) * eased,
        );
      } else {
        shell.position.set((index - 1.5) * SPACING, 0, 0);
        shell.rotation.set(0, settled_angles[index], face ? Math.PI : 0);
      }
    });
    renderer.render(scene, camera);
  }

  return {
    update(faces: boolean[] | null, target_faces: boolean[] | null, rolling: boolean) {
      current_faces = faces;
      landing_faces = target_faces;
      if (rolling && !is_rolling) {
        started = performance.now();
        motions = shells.map((shell, index) => {
          const face = target_faces?.[index] ?? true;
          const angle = (Math.random() - 0.5) * 0.6;
          const direction = Math.random() < 0.5 ? -1 : 1;
          return {
            duration: 650 + Math.random() * 400,
            start_z: shell.rotation.z,
            end_z: (face ? Math.PI : 0) + direction * Math.PI * 2 * (1 + Math.floor(Math.random() * 2)),
            start_y: shell.rotation.y,
            end_y: angle + direction * Math.PI * 2 * (1 + Math.floor(Math.random() * 2)),
            resting_y: angle,
            drift_x: (Math.random() - 0.5) * 0.34,
            drift_z: (Math.random() - 0.5) * 0.5,
            height: 0.2 + Math.random() * 0.35,
            wobble: 0.2 + Math.random() * 0.5,
          };
        });
        renderer.setAnimationLoop(draw);
      } else if (!rolling && is_rolling) {
        renderer.setAnimationLoop(null);
        motions.forEach((motion, index) => { settled_angles[index] = motion.resting_y; });
      }
      is_rolling = rolling;
      draw(performance.now());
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
