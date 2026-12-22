const INTERACTIVE = 'a, button, [role="button"], summary, label, [data-cursor]';
const TEXT = 'input, textarea, select, [contenteditable="true"]';

export function cursor() {
  const fine = window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduce) return;

  const dot = document.createElement('div');
  dot.className = 'cursor-dot is-out';
  dot.setAttribute('aria-hidden', 'true');
  const ring = document.createElement('div');
  ring.className = 'cursor-ring is-out';
  ring.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'cursor-label';
  ring.append(label);
  document.body.append(dot, ring);
  document.documentElement.classList.add('has-cursor');

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let ringX = x;
  let ringY = y;
  let moving = false;

  const tick = () => {
    ringX += (x - ringX) * 0.18;
    ringY += (y - ringY) * 0.18;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
    if (Math.abs(x - ringX) + Math.abs(y - ringY) < 0.2) {
      moving = false;
      return;
    }
    requestAnimationFrame(tick);
  };

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      x = event.clientX;
      y = event.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      dot.classList.remove('is-out');
      ring.classList.remove('is-out');
      if (!moving) {
        moving = true;
        requestAnimationFrame(tick);
      }
    },
    { passive: true },
  );

  document.addEventListener(
    'pointerover',
    (event) => {
      const target = event.target as Element | null;
      if (!target?.closest) return;
      const text = Boolean(target.closest(TEXT));
      dot.classList.toggle('is-text', text);
      ring.classList.toggle('is-text', text);
      ring.classList.toggle('is-hover', Boolean(target.closest(INTERACTIVE)));
      const value = target.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '';
      label.textContent = value;
      ring.classList.toggle('has-label', value.length > 0);
    },
    { passive: true },
  );

  document.addEventListener('mouseout', (event) => {
    if (event.relatedTarget) return;
    dot.classList.add('is-out');
    ring.classList.add('is-out');
  });
}
