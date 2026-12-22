import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule, StageInput } from '../../lib/three/stage';
import { pointSprite, simplex3 } from '../../lib/shaders/noise';
import { seeded } from '../../lib/three/shapes';

type MorphOptions = {
  params: SceneParams;
  shapes: Float32Array[];
  /* Scroll progress beyond which the body dissolves into the field (hero). */
  scatterOnScroll?: boolean;
  initialShape?: number;
};

const MAX_SHAPES = 4;

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uMix;
uniform float uScatter;
uniform float uSize;
uniform float uPixelRatio;
uniform float uNoiseScale;
uniform float uNoiseAmp;
uniform float uSpeed;
uniform float uPointerRadius;
uniform float uPointerStrength;
uniform float uRipple;
uniform float uPulse;
uniform vec3 uPulseOrigin;
uniform vec3 uPointer;
uniform int uFrom;
uniform int uTo;
uniform vec3 uColorA[${MAX_SHAPES}];
uniform vec3 uColorB[${MAX_SHAPES}];
attribute vec3 aT0;
attribute vec3 aT1;
attribute vec3 aT2;
attribute vec3 aT3;
attribute vec4 aSeed;
varying vec3 vColor;
varying float vAlpha;

${simplex3}

vec3 shapeAt(int index) {
  if (index == 0) return aT0;
  if (index == 1) return aT1;
  if (index == 2) return aT2;
  return aT3;
}

vec3 colorAt(int index) {
  return mix(uColorA[index], uColorB[index], aSeed.w);
}

void main() {
  float local = clamp(uMix * 1.35 - aSeed.x * 0.35, 0.0, 1.0);
  float m = local * local * (3.0 - 2.0 * local);
  vec3 p = mix(shapeAt(uFrom), shapeAt(uTo), m);

  float transit = sin(m * 3.14159);
  float t = uTime * uSpeed * (0.55 + aSeed.y * 0.9);
  vec3 drift = snoiseVec3(p * uNoiseScale + vec3(t, t * 0.6, -t * 0.4));
  p += drift * (uNoiseAmp + transit * 0.55 + uScatter * 1.6);
  p *= 1.0 + uScatter * (0.4 + aSeed.z * 2.2);

  vec4 world = modelMatrix * vec4(p, 1.0);

  vec3 away = world.xyz - uPointer;
  float dist = length(away.xy);
  float push = smoothstep(uPointerRadius, 0.0, dist) * uPointerStrength;
  world.xyz += normalize(away + vec3(0.0, 0.0, 0.001)) * push;
  world.z += sin(dist * 5.0 - uTime * 5.0) * exp(-dist * 0.9) * uRipple;

  float sinceWave = uTime - uPulse;
  float wave = 1.0 - smoothstep(0.0, 2.2, sinceWave);
  float front = sinceWave * 4.5;
  vec3 fromPulse = world.xyz - uPulseOrigin;
  float ring = exp(-abs(length(fromPulse) - front) * 2.5) * wave;
  world.xyz += normalize(fromPulse + vec3(0.001)) * ring * 0.65;

  vec4 view = viewMatrix * world;
  gl_Position = projectionMatrix * view;

  float size = uSize * (0.35 + aSeed.z * aSeed.z * 1.7);
  gl_PointSize = size * uPixelRatio * (9.0 / -view.z);

  vColor = mix(colorAt(uFrom), colorAt(uTo), m) * (1.0 + push * 0.9 + ring * 1.2 + transit * 0.25);
  float twinkle = 0.75 + 0.25 * sin(uTime * (1.0 + aSeed.y * 3.0) + aSeed.x * 40.0);
  vAlpha = (0.28 + 0.72 * aSeed.y) * twinkle * (1.0 - uScatter * 0.55);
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

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createParticleMorph(context: SceneContext, options: MorphOptions): SceneModule {
  const { params } = options;
  const count = params.particleCount;
  const shapes = options.shapes.slice(0, MAX_SHAPES);
  while (shapes.length < MAX_SHAPES) shapes.push(shapes[shapes.length - 1]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  shapes.forEach((shape, index) => geometry.setAttribute(`aT${index}`, new THREE.BufferAttribute(shape, 3)));
  const random = seeded(97);
  const seeds = new Float32Array(count * 4);
  for (let index = 0; index < seeds.length; index += 1) seeds[index] = random();
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);

  const colors = params.colorPalette.map((value) => new THREE.Color(value));
  const colorA = Array.from({ length: MAX_SHAPES }, (_, index) => colors[(index * 2) % colors.length]);
  const colorB = Array.from({ length: MAX_SHAPES }, (_, index) => colors[(index * 2 + 1) % colors.length]);

  const initial = options.initialShape ?? 0;
  const uniforms = {
    uTime: { value: 0 },
    uMix: { value: 0 },
    uScatter: { value: 0 },
    uSize: { value: params.particleSize },
    uPixelRatio: { value: context.pixelRatio },
    uNoiseScale: { value: params.noiseScale },
    uNoiseAmp: { value: params.noiseAmplitude },
    uSpeed: { value: params.animationSpeed },
    uPointerRadius: { value: 1.6 * params.mouseInfluence },
    uPointerStrength: { value: 0 },
    uRipple: { value: 0 },
    uPulse: { value: -10 },
    uPulseOrigin: { value: new THREE.Vector3() },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uFrom: { value: initial },
    uTo: { value: initial },
    uColorA: { value: colorA },
    uColorB: { value: colorB },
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
  const group = new THREE.Group();
  group.add(points);
  context.scene.add(group);

  let target = initial;
  let queued: number | null = null;
  let transition = 1;

  function start(next: number) {
    if (next === uniforms.uTo.value) return;
    uniforms.uFrom.value = uniforms.uTo.value;
    uniforms.uTo.value = next;
    transition = 0;
  }

  let offset = 0;
  let portrait = false;

  function layout() {
    portrait = context.width / context.height < 0.9;
    const scale = portrait ? 0.72 : 1;
    group.scale.setScalar(scale);
    uniforms.uPixelRatio.value = context.pixelRatio;
  }
  layout();

  return {
    resize: layout,
    set(key, value) {
      if (typeof value !== 'number') return;
      if (key === 'offset') {
        offset = value;
        if (context.reduced) group.position.x = portrait ? 0 : offset * 1.8;
        return;
      }
      if (key !== 'shape') return;
      const next = Math.max(0, Math.min(MAX_SHAPES - 1, value));
      target = next;
      if (transition < 1) queued = next;
      else start(next);
      if (context.reduced) {
        uniforms.uFrom.value = next;
        uniforms.uTo.value = next;
        transition = 1;
      }
    },
    pulse(input: StageInput) {
      uniforms.uPulse.value = uniforms.uTime.value;
      uniforms.uPulseOrigin.value.copy(input.pointerWorld);
    },
    update(input) {
      uniforms.uTime.value = input.time;
      if (transition < 1) {
        transition = Math.min(1, transition + input.delta / 1.7);
        uniforms.uMix.value = easeInOut(transition);
        if (transition >= 1) {
          uniforms.uFrom.value = uniforms.uTo.value;
          uniforms.uMix.value = 0;
          if (queued !== null && queued !== uniforms.uTo.value) start(queued);
          queued = null;
        }
      } else if (target !== uniforms.uTo.value) {
        start(target);
      }

      if (options.scatterOnScroll) {
        const leaving = Math.max(0, (input.scroll - 0.5) / 0.5);
        uniforms.uScatter.value += (leaving * leaving - uniforms.uScatter.value) * 0.12;
      }

      const strength = input.pointerInside ? params.interactionStrength : 0;
      uniforms.uPointerStrength.value += (strength - uniforms.uPointerStrength.value) * 0.08;
      uniforms.uPointer.value.copy(input.pointerWorld);
      uniforms.uRipple.value += (input.pointerEnergy * 0.35 * params.interactionStrength - uniforms.uRipple.value) * 0.1;

      group.position.x += ((portrait ? 0 : offset * 1.8) - group.position.x) * 0.045;
      group.rotation.y += input.delta * params.animationSpeed * 0.45;
      group.rotation.x += (input.pointer.y * 0.25 - group.rotation.x) * 0.04;
      group.rotation.z += (-input.pointer.x * 0.12 - group.rotation.z) * 0.04;
    },
    dispose() {
      context.scene.remove(group);
      geometry.dispose();
      material.dispose();
    },
  };
}
