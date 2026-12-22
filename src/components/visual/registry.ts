import type { SceneFactory } from '../../lib/three/stage';
import type { Tier } from '../../config/scenes';

export type VisualName = 'signature' | 'universes' | 'tide' | 'liquid-dark' | 'liquid-light' | 'network' | 'orbital' | 'crystal' | 'mark';

type Entry = {
  cameraZ?: number;
  fov?: number;
  load(tier: Tier): Promise<{ factory: SceneFactory; maxPixelRatio: number; renderScale: number }>;
};

/* Each scene is its own chunk: a page only downloads the scenes it shows. */
export const registry: Record<VisualName, Entry> = {
  signature: {
    cameraZ: 10,
    async load(tier) {
      const [{ createParticleMorph }, shapes, { sceneParams }] = await Promise.all([
        import('./ParticleMorph'),
        import('../../lib/three/shapes'),
        import('../../config/scenes'),
      ]);
      const params = sceneParams('signature', tier);
      return {
        maxPixelRatio: params.maxPixelRatio,
        renderScale: params.renderScale,
        factory: (context) =>
          createParticleMorph(context, {
            params,
            shapes: [shapes.atom(params.particleCount), shapes.cloud(params.particleCount, 1.6)],
            scatterOnScroll: true,
          }),
      };
    },
  },
  universes: {
    cameraZ: 10,
    async load(tier) {
      const [{ createParticleMorph }, shapes, { sceneParams }] = await Promise.all([
        import('./ParticleMorph'),
        import('../../lib/three/shapes'),
        import('../../config/scenes'),
      ]);
      const params = sceneParams('universes', tier);
      const n = params.particleCount;
      return {
        maxPixelRatio: params.maxPixelRatio,
        renderScale: params.renderScale,
        factory: (context) =>
          createParticleMorph(context, {
            params,
            shapes: [shapes.cloud(n), shapes.network(n), shapes.lattice(n), shapes.shield(n)],
          }),
      };
    },
  },
  tide: {
    fov: 50,
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./ParticleField'), import('../../config/scenes')]);
      const params = sceneParams('tide', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params) };
    },
  },
  'liquid-dark': {
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./LiquidShader'), import('../../config/scenes')]);
      const params = sceneParams('liquidDark', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params) };
    },
  },
  'liquid-light': {
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./LiquidShader'), import('../../config/scenes')]);
      const params = sceneParams('liquidLight', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params, true) };
    },
  },
  network: {
    cameraZ: 9,
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./NeuralNetwork'), import('../../config/scenes')]);
      const params = sceneParams('network', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params) };
    },
  },
  orbital: {
    cameraZ: 8,
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./AbstractGeometry'), import('../../config/scenes')]);
      const params = sceneParams('orbital', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params, 'orbital') };
    },
  },
  crystal: {
    cameraZ: 9,
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./AbstractGeometry'), import('../../config/scenes')]);
      const params = sceneParams('crystal', tier);
      return { maxPixelRatio: params.maxPixelRatio, renderScale: params.renderScale, factory: (context) => create(context, params, 'crystal') };
    },
  },
  mark: {
    async load(tier) {
      const [{ default: create }, { sceneParams }] = await Promise.all([import('./ImageParticles'), import('../../config/scenes')]);
      const params = sceneParams('mark', tier);
      return {
        maxPixelRatio: params.maxPixelRatio,
        renderScale: params.renderScale,
        factory: (context) => create(context, params, '/brand/mark.webp'),
      };
    },
  },
};
