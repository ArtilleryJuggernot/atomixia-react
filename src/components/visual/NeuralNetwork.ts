import * as THREE from 'three';
import type { SceneParams } from '../../config/scenes';
import type { SceneContext, SceneModule } from '../../lib/three/stage';
import { pointSprite } from '../../lib/shaders/noise';
import { seeded } from '../../lib/three/shapes';

/*
 * Nodes drift; links appear and fade with distance; signals travel along live links
 * and hop to the next node on arrival. The pointer is a node of its own.
 */
const pointVertex = /* glsl */ `
uniform float uPixelRatio;
attribute float aSize;
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = aSize * uPixelRatio * (9.0 / -view.z);
  vColor = aColor;
}
`;

const pointFragment = /* glsl */ `
varying vec3 vColor;
${pointSprite}
void main() {
  float mask = pointMask(gl_PointCoord);
  if (mask < 0.01) discard;
  gl_FragColor = vec4(vColor, mask);
}
`;

type Signal = { from: number; to: number; t: number; speed: number };

export default function createNeuralNetwork(context: SceneContext, params: SceneParams): SceneModule {
  const random = seeded(71);
  const count = params.particleCount;
  const pointerIndex = count;
  const total = count + 1;
  const maxLinks = total * 8;
  const signalCount = Math.round(count / 6);
  const linkDistance = 1.55;

  const palette = params.colorPalette.map((value) => new THREE.Color(value));
  const [ion, blue, ice] = palette;

  const home = new Float32Array(total * 3);
  const phase = new Float32Array(total * 3);
  for (let index = 0; index < count; index += 1) {
    const u = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = Math.cbrt(random()) * 3.1;
    const ring = Math.sqrt(1 - u * u);
    home[index * 3] = Math.cos(angle) * ring * radius * 1.45;
    home[index * 3 + 1] = u * radius * 0.85;
    home[index * 3 + 2] = Math.sin(angle) * ring * radius * 0.9;
    phase[index * 3] = random() * 10;
    phase[index * 3 + 1] = random() * 10;
    phase[index * 3 + 2] = 0.5 + random();
  }

  const nodePositions = new Float32Array(total * 3);
  const nodeSizes = new Float32Array(total);
  const nodeColors = new Float32Array(total * 3);
  const glow = new Float32Array(total);
  for (let index = 0; index < total; index += 1) {
    nodeSizes[index] = params.particleSize * (0.45 + random() * 0.8);
    const color = random() < 0.7 ? ion : blue;
    color.toArray(nodeColors, index * 3);
  }
  nodeSizes[pointerIndex] = 0;

  const nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3).setUsage(THREE.DynamicDrawUsage));
  nodeGeometry.setAttribute('aSize', new THREE.BufferAttribute(nodeSizes, 1).setUsage(THREE.DynamicDrawUsage));
  nodeGeometry.setAttribute('aColor', new THREE.BufferAttribute(nodeColors, 3).setUsage(THREE.DynamicDrawUsage));
  nodeGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  const pointUniforms = { uPixelRatio: { value: context.pixelRatio } };
  const nodeMaterial = new THREE.ShaderMaterial({
    vertexShader: pointVertex,
    fragmentShader: pointFragment,
    uniforms: pointUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const nodes = new THREE.Points(nodeGeometry, nodeMaterial);

  const linkPositions = new Float32Array(maxLinks * 6);
  const linkColors = new Float32Array(maxLinks * 6);
  const linkGeometry = new THREE.BufferGeometry();
  linkGeometry.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3).setUsage(THREE.DynamicDrawUsage));
  linkGeometry.setAttribute('color', new THREE.BufferAttribute(linkColors, 3).setUsage(THREE.DynamicDrawUsage));
  linkGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  const linkMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const links = new THREE.LineSegments(linkGeometry, linkMaterial);

  const signalPositions = new Float32Array(signalCount * 3);
  const signalSizes = new Float32Array(signalCount).fill(params.particleSize * 1.5);
  const signalColors = new Float32Array(signalCount * 3);
  for (let index = 0; index < signalCount; index += 1) ice.toArray(signalColors, index * 3);
  const signalGeometry = new THREE.BufferGeometry();
  signalGeometry.setAttribute('position', new THREE.BufferAttribute(signalPositions, 3).setUsage(THREE.DynamicDrawUsage));
  signalGeometry.setAttribute('aSize', new THREE.BufferAttribute(signalSizes, 1));
  signalGeometry.setAttribute('aColor', new THREE.BufferAttribute(signalColors, 3));
  signalGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
  const signalMaterial = nodeMaterial.clone();
  signalMaterial.uniforms = pointUniforms;
  const signalPoints = new THREE.Points(signalGeometry, signalMaterial);

  const group = new THREE.Group();
  group.add(links, nodes, signalPoints);
  context.scene.add(group);

  const neighbours: number[][] = Array.from({ length: total }, () => []);
  const signals: Signal[] = Array.from({ length: signalCount }, () => {
    const from = Math.floor(random() * count);
    return { from, to: from, t: 1, speed: 0.6 + random() * 0.9 };
  });

  const local = new THREE.Vector3();
  const inverse = new THREE.Matrix4();
  const linkScratch = new THREE.Color();

  function hop(signal: Signal) {
    const options = neighbours[signal.to];
    signal.from = signal.to;
    if (!options.length) {
      signal.to = Math.floor(random() * count);
      signal.from = signal.to;
      signal.t = 1;
      return;
    }
    signal.to = options[Math.floor(random() * options.length)];
    signal.t = 0;
    glow[signal.from] = 1;
  }

  return {
    resize() {
      pointUniforms.uPixelRatio.value = context.pixelRatio;
      const portrait = context.width / context.height < 0.9;
      group.scale.setScalar(portrait ? 0.7 : 1);
    },
    pulse() {
      for (const signal of signals) {
        signal.to = pointerIndex;
        hop(signal);
      }
      glow[pointerIndex] = 1;
    },
    update(input) {
      const time = input.time * params.animationSpeed * 4;
      group.rotation.y += input.delta * params.animationSpeed * 0.35;
      group.rotation.x += (input.pointer.y * 0.2 - group.rotation.x) * 0.05;
      group.updateMatrixWorld();
      inverse.copy(group.matrixWorld).invert();
      local.copy(input.pointerWorld).applyMatrix4(inverse);

      for (let index = 0; index < count; index += 1) {
        const i3 = index * 3;
        const speed = phase[i3 + 2];
        let x = home[i3] + Math.sin(time * 0.31 * speed + phase[i3]) * params.noiseAmplitude;
        let y = home[i3 + 1] + Math.cos(time * 0.27 * speed + phase[i3 + 1]) * params.noiseAmplitude;
        let z = home[i3 + 2] + Math.sin(time * 0.22 * speed + phase[i3 + 1]) * params.noiseAmplitude;
        if (input.pointerInside) {
          const dx = local.x - x;
          const dy = local.y - y;
          const dz = local.z - z;
          const distance = Math.hypot(dx, dy, dz);
          const pull = Math.max(0, 1 - distance / (params.mouseInfluence * 1.4)) * 0.35;
          x += dx * pull;
          y += dy * pull;
          z += dz * pull;
        }
        nodePositions[i3] = x;
        nodePositions[i3 + 1] = y;
        nodePositions[i3 + 2] = z;
      }
      local.toArray(nodePositions, pointerIndex * 3);
      nodeSizes[pointerIndex] = input.pointerInside ? params.particleSize * 1.4 : 0;

      let linkCount = 0;
      for (let index = 0; index < total; index += 1) neighbours[index].length = 0;
      for (let a = 0; a < total; a += 1) {
        if (a === pointerIndex && !input.pointerInside) continue;
        const reach = a === pointerIndex ? linkDistance * 1.5 : linkDistance;
        for (let b = a + 1; b < total; b += 1) {
          if (b === pointerIndex && !input.pointerInside) continue;
          const dx = nodePositions[a * 3] - nodePositions[b * 3];
          const dy = nodePositions[a * 3 + 1] - nodePositions[b * 3 + 1];
          const dz = nodePositions[a * 3 + 2] - nodePositions[b * 3 + 2];
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const limit = b === pointerIndex ? linkDistance * 1.5 : reach;
          if (distance > limit || linkCount >= maxLinks) continue;
          neighbours[a].push(b);
          neighbours[b].push(a);
          const strength = Math.pow(1 - distance / limit, 1.6);
          const energy = Math.max(glow[a], glow[b]);
          linkScratch.copy(blue).lerp(ion, strength).lerp(ice, energy * 0.8).multiplyScalar(strength * (0.55 + energy));
          const o = linkCount * 6;
          linkPositions[o] = nodePositions[a * 3];
          linkPositions[o + 1] = nodePositions[a * 3 + 1];
          linkPositions[o + 2] = nodePositions[a * 3 + 2];
          linkPositions[o + 3] = nodePositions[b * 3];
          linkPositions[o + 4] = nodePositions[b * 3 + 1];
          linkPositions[o + 5] = nodePositions[b * 3 + 2];
          linkScratch.toArray(linkColors, o);
          linkScratch.toArray(linkColors, o + 3);
          linkCount += 1;
        }
      }
      linkGeometry.setDrawRange(0, linkCount * 2);

      for (let index = 0; index < signalCount; index += 1) {
        const signal = signals[index];
        if (signal.t >= 1) hop(signal);
        else signal.t = Math.min(1, signal.t + input.delta * signal.speed * 1.4);
        const from = signal.from * 3;
        const to = signal.to * 3;
        const t = signal.t;
        signalPositions[index * 3] = nodePositions[from] + (nodePositions[to] - nodePositions[from]) * t;
        signalPositions[index * 3 + 1] = nodePositions[from + 1] + (nodePositions[to + 1] - nodePositions[from + 1]) * t;
        signalPositions[index * 3 + 2] = nodePositions[from + 2] + (nodePositions[to + 2] - nodePositions[from + 2]) * t;
      }

      for (let index = 0; index < total; index += 1) {
        glow[index] = Math.max(0, glow[index] - input.delta * 1.2);
        const base = index === pointerIndex ? ice : index % 3 === 0 ? blue : ion;
        linkScratch.copy(base).lerp(ice, glow[index]).multiplyScalar(1 + glow[index] * 1.5);
        linkScratch.toArray(nodeColors, index * 3);
      }

      (nodeGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (nodeGeometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
      (nodeGeometry.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
      (linkGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (linkGeometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      (signalGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    dispose() {
      context.scene.remove(group);
      nodeGeometry.dispose();
      linkGeometry.dispose();
      signalGeometry.dispose();
      nodeMaterial.dispose();
      signalMaterial.dispose();
      linkMaterial.dispose();
    },
  };
}
