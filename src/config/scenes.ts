/*
 * Every tunable value of the generative scenes lives here.
 * A scene receives the merged preset for the current quality tier and never hardcodes these numbers.
 */

export const palette = {
  ink: '#080B14',
  ink2: '#111B2B',
  blue: '#255BFF',
  ion: '#63C8FF',
  lilac: '#B6A1FF',
  ice: '#E8F0FF',
  aurora: '#7CF2C9',
} as const;

export type Tier = 'high' | 'medium';

export type SceneParams = {
  particleCount: number;
  particleSize: number;
  interactionStrength: number;
  noiseScale: number;
  noiseAmplitude: number;
  animationSpeed: number;
  glowIntensity: number;
  mouseInfluence: number;
  colorPalette: string[];
  maxPixelRatio: number;
  renderScale: number;
};

type Preset = { base: SceneParams; medium?: Partial<SceneParams> };

const presets = {
  /* Hero: the Atomixia atom, which disperses into a cloud as the page scrolls. */
  signature: {
    base: {
      particleCount: 38000,
      particleSize: 2.1,
      interactionStrength: 0.9,
      noiseScale: 0.55,
      noiseAmplitude: 0.07,
      animationSpeed: 0.22,
      glowIntensity: 1.15,
      mouseInfluence: 1.6,
      colorPalette: [palette.ion, palette.lilac, palette.ice, palette.blue],
      maxPixelRatio: 1.75,
      renderScale: 1,
    },
    medium: { particleCount: 14000, particleSize: 2.6, maxPixelRatio: 1.25 },
  },
  /* Home expertises: one particle body that changes shape with the active universe. */
  universes: {
    base: {
      particleCount: 26000,
      particleSize: 2,
      interactionStrength: 0.7,
      noiseScale: 0.6,
      noiseAmplitude: 0.05,
      animationSpeed: 0.2,
      glowIntensity: 1.05,
      mouseInfluence: 1.3,
      colorPalette: [palette.ion, palette.lilac, palette.ion, palette.blue, palette.lilac, palette.ice, palette.aurora, palette.ion],
      maxPixelRatio: 1.6,
      renderScale: 1,
    },
    medium: { particleCount: 10000, particleSize: 2.5, maxPixelRatio: 1.25 },
  },
  /* Secondary page headers: an undulating tide of points. */
  tide: {
    base: {
      particleCount: 22000,
      particleSize: 1.6,
      interactionStrength: 1,
      noiseScale: 0.16,
      noiseAmplitude: 0.9,
      animationSpeed: 0.18,
      glowIntensity: 1,
      mouseInfluence: 2.4,
      colorPalette: [palette.blue, palette.ion, palette.lilac],
      maxPixelRatio: 1.5,
      renderScale: 1,
    },
    medium: { particleCount: 9000, particleSize: 2, maxPixelRatio: 1.2 },
  },
  /* Contact: dark liquid glass. */
  liquidDark: {
    base: {
      particleCount: 0,
      particleSize: 0,
      interactionStrength: 1,
      noiseScale: 1.4,
      noiseAmplitude: 0.35,
      animationSpeed: 0.08,
      glowIntensity: 0.8,
      mouseInfluence: 0.12,
      colorPalette: [palette.ink, palette.blue, palette.ion, palette.lilac],
      maxPixelRatio: 1,
      renderScale: 0.5,
    },
    medium: { renderScale: 0.35 },
  },
  /* Manifesto on light ground: iridescent liquid in negative space. */
  liquidLight: {
    base: {
      particleCount: 0,
      particleSize: 0,
      interactionStrength: 0.8,
      noiseScale: 1.1,
      noiseAmplitude: 0.3,
      animationSpeed: 0.06,
      glowIntensity: 0.9,
      mouseInfluence: 0.14,
      colorPalette: [palette.ice, palette.ion, palette.lilac, palette.blue],
      maxPixelRatio: 1,
      renderScale: 0.5,
    },
    medium: { renderScale: 0.35 },
  },
  /* Intelligence & Automation: connections that appear, vanish and carry signals. */
  network: {
    base: {
      particleCount: 150,
      particleSize: 7,
      interactionStrength: 1,
      noiseScale: 0.35,
      noiseAmplitude: 0.6,
      animationSpeed: 0.25,
      glowIntensity: 1,
      mouseInfluence: 1.6,
      colorPalette: [palette.ion, palette.blue, palette.ice],
      maxPixelRatio: 1.75,
      renderScale: 1,
    },
    medium: { particleCount: 80, maxPixelRatio: 1.25 },
  },
  /* Software Engineering: holographic deformed sphere with orbital rings. */
  orbital: {
    base: {
      particleCount: 900,
      particleSize: 2.4,
      interactionStrength: 1,
      noiseScale: 1.25,
      noiseAmplitude: 0.22,
      animationSpeed: 0.3,
      glowIntensity: 1,
      mouseInfluence: 0.5,
      colorPalette: [palette.lilac, palette.ion, palette.ice, palette.blue],
      maxPixelRatio: 1.75,
      renderScale: 1,
    },
    medium: { particleCount: 400, maxPixelRatio: 1.25 },
  },
  /* Cybersecurity: faceted core inside a scanning shield. */
  crystal: {
    base: {
      particleCount: 700,
      particleSize: 2.2,
      interactionStrength: 1,
      noiseScale: 0.8,
      noiseAmplitude: 0.05,
      animationSpeed: 0.25,
      glowIntensity: 1,
      mouseInfluence: 0.6,
      colorPalette: [palette.aurora, palette.ion, palette.ice, palette.blue],
      maxPixelRatio: 1.75,
      renderScale: 1,
    },
    medium: { particleCount: 300, maxPixelRatio: 1.25 },
  },
  /* About: the Atomixia mark assembled from its own pixels. */
  mark: {
    base: {
      particleCount: 9000,
      particleSize: 2.4,
      interactionStrength: 1,
      noiseScale: 1.8,
      noiseAmplitude: 0.02,
      animationSpeed: 0.3,
      glowIntensity: 1.1,
      mouseInfluence: 0.9,
      colorPalette: [palette.ice, palette.ion, palette.lilac],
      maxPixelRatio: 1.75,
      renderScale: 1,
    },
    medium: { particleCount: 4500, particleSize: 3, maxPixelRatio: 1.25 },
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof presets;

export function sceneParams(name: PresetName, tier: Tier): SceneParams {
  const preset: Preset = presets[name];
  return tier === 'medium' ? { ...preset.base, ...preset.medium } : { ...preset.base };
}

/* Shape order of the `universes` morph, shared with the expertise section script. */
export const universeShapes = ['cloud', 'network', 'lattice', 'shield'] as const;
