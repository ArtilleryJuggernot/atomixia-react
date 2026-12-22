import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule } from '../../lib/three/stage';
import { simplex3 } from '../../lib/shaders/noise';

/*
 * Liquid glass: domain-warped noise plus metaballs, shaded from the field gradient
 * (refraction-like highlights) and split per channel (chromatic aberration).
 * The pointer adds a ball that drags the fluid; scroll shifts the flow.
 */
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uSpeed;
uniform float uScale;
uniform float uWarp;
uniform float uAspect;
uniform float uScroll;
uniform float uLight;
uniform float uGlow;
uniform vec2 uPointer;
uniform float uPointerStrength;
uniform float uPointerRadius;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
varying vec2 vUv;
${simplex3}

float field(vec2 p) {
  float t = uTime * uSpeed;
  vec2 q = p * uScale;
  vec2 warp = vec2(snoise(vec3(q, t)), snoise(vec3(q + 7.3, t * 1.1)));
  q += warp * uWarp * 2.0;
  float n = snoise(vec3(q * 0.8, t * 0.7 + uScroll * 1.5)) * 0.5 + 0.5;

  float balls = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * (0.9 + fi * 0.3) + fi * 2.1) * 0.55, cos(t * (0.7 + fi * 0.25) + fi * 1.3) * 0.32);
    c.x *= uAspect * 0.8;
    float r = 0.16 + 0.05 * sin(t + fi);
    balls += r * r / max(dot(p - c, p - c), 1e-4);
  }
  vec2 m = uPointer;
  balls += uPointerStrength * uPointerRadius * uPointerRadius / max(dot(p - m, p - m), 1e-4);
  return n * 0.55 + (1.0 - exp(-balls * 0.45)) * 0.6;
}

vec3 shade(float v) {
  vec3 col = mix(uC0, uC1, smoothstep(0.15, 0.55, v));
  col = mix(col, uC2, smoothstep(0.5, 0.85, v));
  col = mix(col, uC3, smoothstep(0.82, 1.15, v));
  return col;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 2.0;
  vec2 toPointer = p - uPointer;
  p -= toPointer * uPointerStrength * 0.12 * exp(-dot(toPointer, toPointer) * 3.0);

  float e = 0.006;
  float v = field(p);
  vec2 grad = vec2(field(p + vec2(e, 0.0)) - v, field(p + vec2(0.0, e)) - v) / e;
  vec3 normal = normalize(vec3(-grad * 0.08, 1.0));

  vec2 split = normal.xy * 0.035;
  float r = field(p + split);
  float b = field(p - split);
  vec3 col = vec3(shade(r).r, shade(v).g, shade(b).b);

  vec3 lightDir = normalize(vec3(-0.4, 0.6, 0.7));
  float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
  float rim = pow(1.0 - normal.z, 2.0);
  vec3 iridescence = 0.5 + 0.5 * cos(6.2831 * (rim * 1.6 + vec3(0.0, 0.33, 0.67) + uTime * uSpeed * 0.3));
  col += spec * mix(vec3(0.9, 0.95, 1.0), iridescence, 0.4) * 0.8 * uGlow;
  col += rim * iridescence * 0.25 * uGlow;

  float vignette = smoothstep(1.55, 0.35, length((vUv - 0.5) * vec2(1.2, 1.6)));
  if (uLight > 0.5) {
    col = mix(uC0, col, smoothstep(0.35, 0.95, v) * vignette * 0.72);
  } else {
    col = mix(uC0, col, smoothstep(0.26, 0.92, v));
    col *= mix(0.4, 1.0, vignette);
  }
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5;
  col += grain * 0.025;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default function createLiquidShader(context: SceneContext, params: SceneParams, light = false): SceneModule {
  const colors = params.colorPalette.map((value) => new THREE.Color(value));
  const uniforms = {
    uTime: { value: 0 },
    uSpeed: { value: params.animationSpeed },
    uScale: { value: params.noiseScale },
    uWarp: { value: params.noiseAmplitude },
    uAspect: { value: 1 },
    uScroll: { value: 0 },
    uLight: { value: light ? 1 : 0 },
    uGlow: { value: params.glowIntensity },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uPointerStrength: { value: 0 },
    uPointerRadius: { value: params.mouseInfluence },
    uC0: { value: colors[0] },
    uC1: { value: colors[1] },
    uC2: { value: colors[2] },
    uC3: { value: colors[3] },
  };
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(geometry, material);
  quad.frustumCulled = false;
  context.scene.add(quad);

  const resize = () => {
    uniforms.uAspect.value = context.width / context.height;
  };
  resize();

  return {
    resize,
    update(input) {
      uniforms.uTime.value = input.time + 12;
      uniforms.uScroll.value += (input.scroll - uniforms.uScroll.value) * 0.08;
      const aspect = uniforms.uAspect.value;
      const target = new THREE.Vector2(input.pointer.x * aspect, input.pointer.y);
      uniforms.uPointer.value.lerp(target, 0.12);
      const strength = input.pointerInside ? params.interactionStrength : 0;
      uniforms.uPointerStrength.value += (strength - uniforms.uPointerStrength.value) * 0.05;
    },
    dispose() {
      context.scene.remove(quad);
      geometry.dispose();
      material.dispose();
    },
  };
}
