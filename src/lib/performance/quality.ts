/*
 * HIGH: full scenes. MEDIUM: fewer particles, lower pixel ratio.
 * LOW: no WebGL, or WebGL rendered on the CPU (no GPU): the CSS poster of each visual stays on screen.
 */
export type Quality = 'high' | 'medium' | 'low';

let cached: Quality | null = null;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

function hardwareWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const attributes = { failIfMajorPerformanceCaveat: true };
    const context = (canvas.getContext('webgl2', attributes) ?? canvas.getContext('webgl', attributes)) as WebGLRenderingContext | null;
    if (!context) return false;
    const info = context.getExtension('WEBGL_debug_renderer_info');
    const renderer = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return !SOFTWARE.test(renderer);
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
  if (reduce || nav.connection?.saveData || !hardwareWebgl()) {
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
