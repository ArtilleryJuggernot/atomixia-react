import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule } from '../../lib/three/stage';
import { pointSprite, simplex3 } from '../../lib/shaders/noise';
import { seeded } from '../../lib/three/shapes';

/*
 * Samples an image into points that carry its colors. The points arrive from a scattered
 * cloud when the visual enters the screen, crumble around the pointer, and dissolve on exit.
 */
const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uAssemble;
uniform float uSize;
uniform float uPixelRatio;
uniform float uNoiseScale;
uniform vec3 uPointer;
uniform float uPointerStrength;
uniform vec3 uTint;
attribute vec3 aScatter;
attribute vec3 aColor;
attribute vec2 aSeed;
varying vec3 vColor;
varying float vAlpha;
${simplex3}
void main() {
  float local = clamp(uAssemble * 1.6 - aSeed.x * 0.6, 0.0, 1.0);
  float k = 1.0 - pow(1.0 - local, 3.0);
  vec3 p = mix(aScatter, position, k);
  vec3 drift = snoiseVec3(position * uNoiseScale + uTime * 0.2);
  p += drift * (0.015 + (1.0 - k) * 0.4);

  vec3 away = p - uPointer;
  float dist = length(away.xy);
  float crumble = smoothstep(1.1, 0.0, dist) * uPointerStrength;
  p += normalize(away + vec3(0.0, 0.0, 0.01)) * crumble * (0.4 + aSeed.y * 0.9);
  p.z += crumble * drift.z * 1.2;

  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uSize * (0.6 + aSeed.y * 0.8) * uPixelRatio * (9.0 / -view.z);
  vColor = mix(aColor, uTint, 0.35 + crumble * 0.5) * (1.0 + crumble);
  vAlpha = (0.35 + 0.65 * k) * (0.6 + 0.4 * aSeed.y);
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export default async function createImageParticles(context: SceneContext, params: SceneParams, src: string): Promise<SceneModule> {
  const image = await loadImage(src);
  const sampleWidth = 220;
  const sampleHeight = Math.max(1, Math.round((image.naturalHeight / image.naturalWidth) * sampleWidth));
  const canvas = document.createElement('canvas');
  canvas.width = sampleWidth;
  canvas.height = sampleHeight;
  const draw = canvas.getContext('2d', { willReadFrequently: true });
  if (!draw) throw new Error('2d context unavailable');
  draw.drawImage(image, 0, 0, sampleWidth, sampleHeight);
  const pixels = draw.getImageData(0, 0, sampleWidth, sampleHeight).data;

  const candidates: number[] = [];
  for (let y = 0; y < sampleHeight; y += 1) {
    for (let x = 0; x < sampleWidth; x += 1) {
      const offset = (y * sampleWidth + x) * 4;
      const alpha = pixels[offset + 3];
      const light = (pixels[offset] + pixels[offset + 1] + pixels[offset + 2]) / 3;
      if (alpha > 90 && light > 28) candidates.push(offset);
    }
  }

  const random = seeded(17);
  const count = Math.min(params.particleCount, candidates.length * 3);
  const positions = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 2);
  const span = 5.2;
  const scale = span / sampleWidth;
  for (let index = 0; index < count; index += 1) {
    const offset = candidates[Math.floor(random() * candidates.length)];
    const pixel = offset / 4;
    const x = (pixel % sampleWidth) + random() - 0.5;
    const y = Math.floor(pixel / sampleWidth) + random() - 0.5;
    positions[index * 3] = (x - sampleWidth / 2) * scale;
    positions[index * 3 + 1] = -(y - sampleHeight / 2) * scale;
    positions[index * 3 + 2] = (random() - 0.5) * 0.12;
    const u = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = 3 + random() * 4;
    scatter[index * 3] = Math.cos(angle) * Math.sqrt(1 - u * u) * radius;
    scatter[index * 3 + 1] = u * radius * 0.7;
    scatter[index * 3 + 2] = Math.sin(angle) * Math.sqrt(1 - u * u) * radius;
    colors[index * 3] = pixels[offset] / 255;
    colors[index * 3 + 1] = pixels[offset + 1] / 255;
    colors[index * 3 + 2] = pixels[offset + 2] / 255;
    seeds[index * 2] = random();
    seeds[index * 2 + 1] = random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 2));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

  const uniforms = {
    uTime: { value: 0 },
    uAssemble: { value: context.reduced ? 1 : 0 },
    uSize: { value: params.particleSize },
    uPixelRatio: { value: context.pixelRatio },
    uNoiseScale: { value: params.noiseScale },
    uPointer: { value: new THREE.Vector3(99, 99, 0) },
    uPointerStrength: { value: 0 },
    uTint: { value: new THREE.Color(params.colorPalette[1]) },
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
  context.scene.add(points);
  context.camera.position.set(0, 0, 8);

  let burst = 0;

  return {
    resize() {
      uniforms.uPixelRatio.value = context.pixelRatio;
      const portrait = context.width / context.height < 0.9;
      points.scale.setScalar(portrait ? 0.62 : 0.9);
    },
    pulse() {
      burst = 1;
    },
    update(input) {
      uniforms.uTime.value = input.time;
      const inView = input.scroll > 0.12 && input.scroll < 0.92;
      const target = inView ? 1 : 0;
      uniforms.uAssemble.value += (target - uniforms.uAssemble.value) * Math.min(1, input.delta * (target ? 0.9 : 1.6));
      burst = Math.max(0, burst - input.delta * 0.8);
      uniforms.uPointer.value.lerp(input.pointerWorld, 0.15);
      const strength = (input.pointerInside ? params.interactionStrength : 0) + burst * 2.5;
      uniforms.uPointerStrength.value += (strength - uniforms.uPointerStrength.value) * 0.08;
      points.rotation.y = input.pointer.x * 0.25;
      points.rotation.x = -input.pointer.y * 0.15;
    },
    dispose() {
      context.scene.remove(points);
      geometry.dispose();
      material.dispose();
    },
  };
}
