/*
 * HIGH: full scenes. MEDIUM: fewer particles, lower pixel ratio.
 * LOW: no WebGL; the CSS poster of each visual stays on screen.
 */
export type Quality = 'high' | 'medium' | 'low';

let cached: Quality | null = null;

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!context) return false;
    (context as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function detectQuality(): Quality {
  if (cached) return cached;
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('quality');
  if (forced === 'high' || forced === 'medium' || forced === 'low') {
    cached = forced;
    return cached;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (reduce || nav.connection?.saveData || !webglAvailable()) {
    cached = 'low';
    return cached;
  }

  const memory = nav.deviceMemory ?? 8;
  const cores = nav.hardwareConcurrency ?? 8;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;

  if (memory <= 2 || cores <= 2) cached = 'low';
  else if (coarse || small || memory <= 4 || cores <= 4) cached = 'medium';
  else cached = 'high';
  return cached;
}
