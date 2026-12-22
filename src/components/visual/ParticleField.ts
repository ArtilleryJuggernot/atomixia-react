import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule, StageInput } from '../../lib/three/stage';
import { pointSprite, simplex3 } from '../../lib/shaders/noise';
import { seeded } from '../../lib/three/shapes';

/*
 * A tide of points seen at a grazing angle. Layered noise lifts the surface,
 * the pointer opens a crater with a ripple, scrolling pushes the camera over the swell.
 */
const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uNoiseScale;
uniform float uNoiseAmp;
uniform float uSpeed;
uniform float uScroll;
uniform vec3 uPointer;
uniform float uPointerStrength;
uniform float uPulse;
uniform vec3 uPulseOrigin;
uniform vec3 uColors[3];
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;
${simplex3}

void main() {
  vec3 p = position;
  float t = uTime * uSpeed * (0.7 + aSeed.y * 0.6);
  float swell = snoise(vec3(p.x * uNoiseScale, p.z * uNoiseScale - t, t * 0.4));
  float detail = snoise(vec3(p.x * uNoiseScale * 3.0 + t, p.z * uNoiseScale * 3.0, t)) * 0.25;
  p.y += (swell + detail) * uNoiseAmp;
  p.y += sin(p.x * 0.35 + uTime * 0.6) * 0.12;

  vec2 delta = p.xz - uPointer.xz;
  float dist = length(delta);
  float crater = exp(-dist * dist * 0.35) * uPointerStrength;
  p.y -= crater * 0.9;
  p.y += sin(dist * 3.0 - uTime * 4.0) * exp(-dist * 0.6) * 0.18 * uPointerStrength;

  float since = uTime - uPulse;
  float front = since * 6.0;
  float ring = exp(-abs(length(p.xz - uPulseOrigin.xz) - front) * 1.8) * (1.0 - smoothstep(0.0, 2.5, since));
  p.y += ring * 0.7;

  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  float size = uSize * (0.4 + aSeed.z * 1.4);
  gl_PointSize = size * uPixelRatio * (10.0 / -view.z);

  float height = clamp((p.y + uNoiseAmp) / (uNoiseAmp * 2.0), 0.0, 1.0);
  vColor = mix(uColors[0], uColors[1], height);
  vColor = mix(vColor, uColors[2], smoothstep(0.75, 1.0, height) * aSeed.w);
  vColor *= 1.0 + crater * 0.8 + ring * 1.4;
  float fog = smoothstep(-30.0, -6.0, view.z);
  vAlpha = (0.25 + 0.75 * aSeed.y) * fog;
}
`;

const fragmentShader = /* glsl */ `
uniform float uGlow;
varying vec3 vColor;
varying float vAlpha;
${pointSprite}
void main() {
  float mask = pointMask(gl_PointCoord);
  if (mask < 0.01) discard;
  gl_FragColor = vec4(vColor * uGlow, mask * vAlpha);
}
`;

export default function createParticleField(context: SceneContext, params: SceneParams): SceneModule {
  const count = params.particleCount;
  const random = seeded(5);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  const width = 26;
  const depth = 22;
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (random() - 0.5) * width;
    positions[index * 3 + 1] = 0;
    positions[index * 3 + 2] = -random() * depth + 4;
    for (let k = 0; k < 4; k += 1) seeds[index * 4 + k] = random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: params.particleSize },
    uPixelRatio: { value: context.pixelRatio },
    uNoiseScale: { value: params.noiseScale },
    uNoiseAmp: { value: params.noiseAmplitude },
    uSpeed: { value: params.animationSpeed },
    uScroll: { value: 0 },
    uPointer: { value: new THREE.Vector3(99, 0, 99) },
    uPointerStrength: { value: 0 },
    uPulse: { value: -10 },
    uPulseOrigin: { value: new THREE.Vector3() },
    uColors: { value: params.colorPalette.slice(0, 3).map((value) => new THREE.Color(value)) },
    uGlow: { value: params.glowIntensity },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  context.scene.add(points);

  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ray = new THREE.Raycaster();
  const hit = new THREE.Vector3();

  function groundPoint(input: StageInput, out: THREE.Vector3) {
    ray.setFromCamera(input.pointer, context.camera);
    return ray.ray.intersectPlane(plane, out);
  }

  return {
    resize() {
      uniforms.uPixelRatio.value = context.pixelRatio;
    },
    pulse(input) {
      if (groundPoint(input, hit)) {
        uniforms.uPulse.value = uniforms.uTime.value;
        uniforms.uPulseOrigin.value.copy(hit);
      }
    },
    update(input) {
      uniforms.uTime.value = input.time;
      const camera = context.camera;
      const lift = 2.2 - input.scroll * 1.2;
      camera.position.set(input.pointer.x * 0.6, lift + input.pointer.y * 0.3, 7 - input.scroll * 2);
      camera.lookAt(0, -0.2, -6);
      if (groundPoint(input, hit)) uniforms.uPointer.value.lerp(hit, 0.2);
      const strength = input.pointerInside ? params.interactionStrength * params.mouseInfluence * 0.5 : 0;
      uniforms.uPointerStrength.value += (strength - uniforms.uPointerStrength.value) * 0.06;
    },
    dispose() {
      context.scene.remove(points);
      geometry.dispose();
      material.dispose();
    },
  };
}
