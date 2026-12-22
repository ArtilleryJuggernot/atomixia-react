import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule } from '../../lib/three/stage';
import { pointSprite, simplex3 } from '../../lib/shaders/noise';
import { seeded } from '../../lib/three/shapes';

export type GeometryVariant = 'orbital' | 'crystal';

/*
 * Holographic surface: thin-film iridescence on the fresnel rim, optional noise displacement,
 * and a scan band that sweeps the object (used by the crystal).
 */
const surfaceVertex = /* glsl */ `
uniform float uTime;
uniform float uDisplace;
uniform float uNoiseScale;
uniform float uSpeed;
uniform vec3 uPointer;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying float vLift;
${simplex3}
void main() {
  vec3 p = position;
  float n = snoise(normal * uNoiseScale + vec3(uTime * uSpeed));
  float n2 = snoise(normal * uNoiseScale * 2.3 - vec3(uTime * uSpeed * 1.4));
  float lift = (n * 0.75 + n2 * 0.25) * uDisplace;
  vec4 worldPre = modelMatrix * vec4(p, 1.0);
  float near = exp(-pow(length(worldPre.xy - uPointer.xy), 2.0) * 0.8);
  lift += near * uDisplace * 0.9;
  p += normal * lift;
  vLift = lift;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const surfaceFragment = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uScan;
uniform float uScanStrength;
uniform vec3 uTint;
uniform vec3 uDeep;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
varying float vLift;
void main() {
  vec3 normal = normalize(vNormal);
  if (!gl_FrontFacing) normal = -normal;
  float fresnel = pow(1.0 - max(dot(normal, vView), 0.0), 2.4);
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (fresnel * 1.3 + vLift * 2.0 + vec3(0.0, 0.33, 0.67) + uTime * 0.05));
  vec3 color = mix(uDeep, uTint, fresnel);
  color += film * fresnel * 0.9;
  float band = exp(-pow((vWorld.y - uScan) * 5.0, 2.0)) * uScanStrength;
  color += uTint * band * 1.6;
  float alpha = clamp(uOpacity + fresnel * 0.75 + band * 0.6, 0.0, 1.0);
  gl_FragColor = vec4(color, alpha);
}
`;

const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
attribute vec4 aOrbit;
varying float vAlpha;
void main() {
  float angle = aOrbit.x + uTime * aOrbit.y;
  vec3 p = vec3(cos(angle) * aOrbit.z, sin(angle * 2.0 + aOrbit.x) * 0.08, sin(angle) * aOrbit.z);
  float tilt = aOrbit.w;
  p = vec3(p.x, p.y * cos(tilt) - p.z * sin(tilt), p.y * sin(tilt) + p.z * cos(tilt));
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uSize * uPixelRatio * (8.0 / -view.z) * (0.5 + fract(aOrbit.x * 7.13));
  vAlpha = 0.35 + 0.65 * fract(aOrbit.x * 3.7);
}
`;

const dustFragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
${pointSprite}
void main() {
  float mask = pointMask(gl_PointCoord);
  if (mask < 0.01) discard;
  gl_FragColor = vec4(uColor, mask * vAlpha);
}
`;

export default function createAbstractGeometry(
  context: SceneContext,
  params: SceneParams,
  variant: GeometryVariant,
): SceneModule {
  const colors = params.colorPalette.map((value) => new THREE.Color(value));
  const [tint, accent, ice, deep] = colors;
  const crystal = variant === 'crystal';
  const group = new THREE.Group();
  const disposables: { dispose(): void }[] = [];
  const timed: { value: number }[] = [];

  const surfaceUniforms = {
    uTime: { value: 0 },
    uDisplace: { value: crystal ? 0 : params.noiseAmplitude },
    uNoiseScale: { value: params.noiseScale },
    uSpeed: { value: params.animationSpeed * 0.6 },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uOpacity: { value: crystal ? 0.06 : 0.12 },
    uScan: { value: 0 },
    uScanStrength: { value: crystal ? 1 : 0 },
    uTint: { value: tint },
    uDeep: { value: new THREE.Color(deep).multiplyScalar(0.25) },
  };
  timed.push(surfaceUniforms.uTime);

  const coreGeometry = crystal ? new THREE.OctahedronGeometry(1.25, 0) : new THREE.IcosahedronGeometry(1.35, context.tier === 'high' ? 48 : 24);
  if (crystal) coreGeometry.scale(1, 1.55, 1);
  const surfaceMaterial = new THREE.ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    uniforms: surfaceUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const core = new THREE.Mesh(coreGeometry, surfaceMaterial);
  group.add(core);
  disposables.push(coreGeometry, surfaceMaterial);

  const lineMaterial = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: crystal ? 0.85 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(lineMaterial);

  let shell: THREE.LineSegments | null = null;
  const rings: THREE.Object3D[] = [];

  if (crystal) {
    const edges = new THREE.EdgesGeometry(coreGeometry);
    group.add(new THREE.LineSegments(edges, lineMaterial));
    const shellGeometry = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.55, 1));
    const shellMaterial = new THREE.LineBasicMaterial({ color: ice, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
    shell = new THREE.LineSegments(shellGeometry, shellMaterial);
    group.add(shell);
    disposables.push(edges, shellGeometry, shellMaterial);
  } else {
    const tilts = [
      [1.2, 0.1],
      [0.35, 0.9],
      [-0.6, -0.7],
    ];
    tilts.forEach(([x, z], index) => {
      const curve = new THREE.EllipseCurve(0, 0, 2.15 + index * 0.32, 2.15 + index * 0.32, 0, Math.PI * 2);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(220));
      const material = lineMaterial.clone();
      material.opacity = 0.28 + index * 0.1;
      material.color = index === 1 ? accent : tint;
      const ring = new THREE.LineLoop(geometry, material);
      ring.rotation.set(x, 0, z);
      const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.05 + index * 0.015, 12, 12), new THREE.MeshBasicMaterial({ color: ice }));
      satellite.position.set(2.15 + index * 0.32, 0, 0);
      const pivot = new THREE.Group();
      pivot.add(satellite);
      pivot.rotation.x = Math.PI / 2;
      ring.add(pivot);
      group.add(ring);
      rings.push(pivot);
      disposables.push(geometry, material, satellite.geometry, satellite.material as THREE.Material);
    });
  }

  const random = seeded(crystal ? 9 : 3);
  const dustCount = params.particleCount;
  const orbit = new Float32Array(dustCount * 4);
  for (let index = 0; index < dustCount; index += 1) {
    orbit[index * 4] = random() * Math.PI * 2;
    orbit[index * 4 + 1] = (0.05 + random() * 0.2) * (random() < 0.5 ? -1 : 1);
    orbit[index * 4 + 2] = (crystal ? 2.9 : 2) + random() * (crystal ? 0.9 : 1.9);
    orbit[index * 4 + 3] = (random() - 0.5) * (crystal ? 3 : 1.4);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustCount * 3), 3));
  dustGeometry.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
  dustGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
  const dustUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: context.pixelRatio },
    uSize: { value: params.particleSize },
    uColor: { value: crystal ? tint : ice },
  };
  timed.push(dustUniforms.uTime);
  const dustMaterial = new THREE.ShaderMaterial({
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    uniforms: dustUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Points(dustGeometry, dustMaterial));
  disposables.push(dustGeometry, dustMaterial);

  context.scene.add(group);
  let spin = 0;

  return {
    resize() {
      dustUniforms.uPixelRatio.value = context.pixelRatio;
      const portrait = context.width / context.height < 0.9;
      group.scale.setScalar(portrait ? 0.78 : 1);
    },
    pulse() {
      spin = 2.4;
    },
    update(input) {
      for (const uniform of timed) uniform.value = input.time;
      surfaceUniforms.uPointer.value.lerp(input.pointerInside ? input.pointerWorld : new THREE.Vector3(99, 99, 0), 0.08);
      spin = Math.max(0, spin - input.delta * 1.6);
      const speed = params.animationSpeed * (1 + spin);
      group.rotation.y += input.delta * speed * 0.6;
      group.rotation.x += ((input.pointer.y * 0.35 + (input.scroll - 0.5) * 0.4) - group.rotation.x) * 0.05;
      if (!crystal) {
        surfaceUniforms.uDisplace.value = params.noiseAmplitude * (1 + Math.abs(input.scroll - 0.5) * 1.2 + spin * 0.4);
        rings.forEach((pivot, index) => {
          pivot.rotation.z += input.delta * (0.5 + index * 0.25) * (index % 2 ? -1 : 1) * (1 + spin);
        });
      } else if (shell) {
        surfaceUniforms.uScan.value = Math.sin(input.time * 0.8) * 2.2;
        shell.rotation.y -= input.delta * speed * 1.1;
        shell.rotation.x += ((input.pointer.y * 0.5) - shell.rotation.x) * 0.04;
        shell.rotation.z += ((-input.pointer.x * 0.5) - shell.rotation.z) * 0.04;
        (shell.material as THREE.LineBasicMaterial).opacity = 0.14 + (input.pointerInside ? 0.14 : 0) + spin * 0.1;
      }
    },
    dispose() {
      context.scene.remove(group);
      for (const item of disposables) item.dispose();
    },
  };
}
