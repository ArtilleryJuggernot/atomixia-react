import * as THREE from 'three';
import type { Tier } from '../../config/scenes';

export type StageInput = {
  /* Pointer in normalized device coordinates, eased. */
  pointer: THREE.Vector2;
  /* Pointer projected on the z = 0 plane, in world units. */
  pointerWorld: THREE.Vector3;
  /* 0..1, how much the pointer moved recently. */
  pointerEnergy: number;
  pointerInside: boolean;
  /* 0 when the element enters from below, 0.5 centered, 1 when it leaves above. */
  scroll: number;
  time: number;
  delta: number;
};

export type SceneContext = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tier: Tier;
  pixelRatio: number;
  width: number;
  height: number;
  reduced: boolean;
};

export type SceneModule = {
  update(input: StageInput, context: SceneContext): void;
  resize?(context: SceneContext): void;
  set?(key: string, value: unknown): void;
  /* Fired on click or tap inside the visual. */
  pulse?(input: StageInput): void;
  dispose?(): void;
};

export type SceneFactory = (context: SceneContext) => SceneModule | Promise<SceneModule>;

type StageOptions = {
  container: HTMLElement;
  tier: Tier;
  maxPixelRatio: number;
  renderScale?: number;
  fov?: number;
  cameraZ?: number;
  factory: SceneFactory;
  onReady?: () => void;
};

export type Stage = {
  set(key: string, value: unknown): void;
  dispose(): void;
};

export function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const materials = Array.isArray(material) ? material : material ? [material] : [];
    for (const item of materials) {
      for (const value of Object.values(item)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      const uniforms = (item as THREE.ShaderMaterial).uniforms;
      if (uniforms) {
        for (const uniform of Object.values(uniforms)) {
          if (uniform.value instanceof THREE.Texture) uniform.value.dispose();
        }
      }
      item.dispose();
    }
  });
}

export function createStage(options: StageOptions): Stage {
  const { container, tier, factory } = options;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'visual-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: tier === 'high' ? 'high-performance' : 'low-power',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 40, 1, 0.1, 100);
  camera.position.set(0, 0, options.cameraZ ?? 9);

  const context: SceneContext = {
    renderer,
    scene,
    camera,
    tier,
    pixelRatio: 1,
    width: 1,
    height: 1,
    reduced,
  };

  const input: StageInput = {
    pointer: new THREE.Vector2(0, 0),
    pointerWorld: new THREE.Vector3(99, 99, 0),
    pointerEnergy: 0,
    pointerInside: false,
    scroll: 0.5,
    time: 0,
    delta: 0,
  };
  const targetPointer = new THREE.Vector2(0, 0);
  const ndc = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const pending = new Map<string, unknown>();

  let module: SceneModule | null = null;
  let frame = 0;
  let visible = false;
  let pageVisible = !document.hidden;
  let disposed = false;
  let lost = false;
  let lastMove = 0;
  const clock = new THREE.Clock(false);

  function resize() {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const ratio = Math.min(window.devicePixelRatio || 1, options.maxPixelRatio) * (options.renderScale ?? 1);
    context.width = width;
    context.height = height;
    context.pixelRatio = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    module?.resize?.(context);
    if (!frame) renderOnce();
  }

  function readScroll() {
    const rect = container.getBoundingClientRect();
    const view = window.innerHeight || 1;
    const progress = (view - rect.top) / (view + rect.height);
    input.scroll = Math.min(1, Math.max(0, progress));
  }

  function projectPointer() {
    ndc.set(input.pointer.x, input.pointer.y, 0.5).unproject(camera);
    direction.copy(ndc).sub(camera.position).normalize();
    const distance = -camera.position.z / direction.z;
    input.pointerWorld.copy(camera.position).addScaledVector(direction, distance);
  }

  function step() {
    frame = 0;
    if (!module || lost) return;
    const delta = Math.min(clock.getDelta(), 1 / 20);
    input.delta = delta;
    input.time += delta;
    const ease = 1 - Math.pow(0.0015, delta);
    input.pointer.lerp(targetPointer, ease);
    input.pointerEnergy = Math.max(0, input.pointerEnergy - delta * 0.9);
    if (performance.now() - lastMove > 2500) input.pointerInside = false;
    projectPointer();
    readScroll();
    module.update(input, context);
    renderer.render(scene, camera);
    if (running()) frame = requestAnimationFrame(step);
  }

  function renderOnce() {
    if (!module || lost) return;
    readScroll();
    projectPointer();
    module.update(input, context);
    renderer.render(scene, camera);
  }

  function running() {
    return visible && pageVisible && !disposed && !reduced;
  }

  function sync() {
    if (running()) {
      if (!frame) {
        clock.start();
        clock.getDelta();
        frame = requestAnimationFrame(step);
      }
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      clock.stop();
    }
  }

  function onPointerMove(event: PointerEvent) {
    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    const inside = x >= -1.1 && x <= 1.1 && y >= -1.1 && y <= 1.1;
    if (!inside && !input.pointerInside) return;
    const moved = Math.hypot(x - targetPointer.x, y - targetPointer.y);
    targetPointer.set(x, y);
    input.pointerInside = inside;
    input.pointerEnergy = Math.min(1, input.pointerEnergy + moved * 1.6);
    lastMove = performance.now();
  }

  function onPointerDown(event: PointerEvent) {
    onPointerMove(event);
    if (!input.pointerInside || !module?.pulse) return;
    projectPointer();
    module.pulse(input);
  }

  function onVisibility() {
    pageVisible = !document.hidden;
    sync();
  }

  function onLost(event: Event) {
    event.preventDefault();
    lost = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    container.dataset.state = 'static';
  }

  async function mount() {
    const created = await factory(context);
    if (disposed) {
      created.dispose?.();
      return;
    }
    module = created;
    for (const [key, value] of pending) module.set?.(key, value);
    resize();
    renderOnce();
    options.onReady?.();
    sync();
  }

  function onRestored() {
    lost = false;
    module?.dispose?.();
    disposeObject(scene);
    scene.clear();
    module = null;
    container.dataset.state = 'live';
    void mount();
  }

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(container);
  const intersection = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      sync();
    },
    { rootMargin: '120px 0px' },
  );
  intersection.observe(container);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  void mount();

  return {
    set(key, value) {
      pending.set(key, value);
      module?.set?.(key, value);
      if (!frame) renderOnce();
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      module?.dispose?.();
      disposeObject(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
