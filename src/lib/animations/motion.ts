import { cursor } from './cursor';

/*
 * Page motion: one module, small independent behaviours, each opt-in through a data attribute.
 * Nothing here hides content without JavaScript, and reduced motion keeps everything static.
 */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;

function reveals() {
  const nodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    nodes.forEach((node) => node.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.15, rootMargin: '0px 0px -5% 0px' },
  );
  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9 && node.dataset.reveal !== 'late') {
      requestAnimationFrame(() => node.classList.add('is-in'));
      return;
    }
    node.classList.add('reveal-wait');
    observer.observe(node);
  });
}

function header() {
  const bar = document.querySelector<HTMLElement>('.site-header');
  if (!bar) return;
  let last = window.scrollY;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    bar.classList.toggle('is-scrolled', y > 24);
    const menuOpen = document.querySelector('.menu-dialog[open]');
    bar.classList.toggle('is-hidden', !menuOpen && y > 480 && y > last + 4);
    if (y < last - 4 || y < 480) bar.classList.remove('is-hidden');
    last = y;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));
  update();
}

function menu() {
  const dialog = document.querySelector<HTMLDialogElement>('.menu-dialog');
  const open = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!dialog || !open) return;
  open.addEventListener('click', () => {
    dialog.showModal();
    open.setAttribute('aria-expanded', 'true');
  });
  dialog.addEventListener('close', () => {
    open.setAttribute('aria-expanded', 'false');
    open.focus();
  });
  dialog.querySelectorAll('[data-menu-close], a').forEach((element) => {
    element.addEventListener('click', () => dialog.close());
  });
}

function magnetic() {
  if (reduce || !finePointer) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((element) => {
    const strength = Number(element.dataset.magnetic) || 0.28;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      element.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : '';
    };
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      x = (event.clientX - rect.left - rect.width / 2) * strength;
      y = (event.clientY - rect.top - rect.height / 2) * strength;
      if (!frame) frame = requestAnimationFrame(apply);
    });
    element.addEventListener('pointerleave', () => {
      x = 0;
      y = 0;
      element.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
      apply();
      window.setTimeout(() => {
        element.style.transition = '';
      }, 600);
    });
  });
}

function splitWords(root: HTMLElement): HTMLElement[] {
  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = (child.textContent ?? '').split(/(\s+)/);
        const fragment = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            fragment.append(document.createTextNode(part));
            continue;
          }
          const span = document.createElement('span');
          span.className = 'split-word';
          span.textContent = part;
          words.push(span);
          fragment.append(span);
        }
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };
  walk(root);
  return words;
}

function scrollWords() {
  if (reduce) return;
  document.querySelectorAll<HTMLElement>('[data-scroll-words]').forEach((root) => {
    const words = splitWords(root);
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = root.getBoundingClientRect();
      const view = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (view * 0.85 - rect.top) / (rect.height + view * 0.35)));
      const lit = Math.round(progress * words.length);
      words.forEach((word, index) => word.classList.toggle('is-lit', index < lit));
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) window.addEventListener('scroll', onScroll, { passive: true });
      else window.removeEventListener('scroll', onScroll);
      update();
    }).observe(root);
  });
}

function sheen() {
  if (!finePointer) return;
  document.querySelectorAll<HTMLElement>('[data-sheen]').forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      element.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    });
  });
}

type VisualHost = HTMLElement & { set?: (key: string, value: unknown) => void };

function universes() {
  const section = document.querySelector<HTMLElement>('[data-universes]');
  if (!section) return;
  const panels = [...section.querySelectorAll<HTMLElement>('[data-universe]')];
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('[data-universe-target]')];
  const visual = section.querySelector<VisualHost>('atomixia-visual');
  const tones = panels.map((panel) => panel.dataset.tone ?? '');
  let active = -1;

  const activate = (index: number) => {
    if (index === active) return;
    active = index;
    buttons.forEach((button, buttonIndex) => button.setAttribute('aria-current', String(buttonIndex === index)));
    tones.forEach((tone) => tone && section.classList.remove(tone));
    if (index >= 0 && tones[index]) section.classList.add(tones[index]);
    visual?.set?.('shape', index + 1);
    const side = panels[index]?.dataset.side;
    visual?.set?.('offset', side === 'right' ? -1 : side === 'left' ? 1 : 0);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activate(panels.indexOf(entry.target as HTMLElement));
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  panels.forEach((panel) => observer.observe(panel));

  new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      if (entry && !entry.isIntersecting && entry.boundingClientRect.top > 0) activate(-1);
    },
    { threshold: 0 },
  ).observe(panels[0]);

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      panels[index]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      activate(index);
    });
  });
}

function approach() {
  const track = document.querySelector<HTMLElement>('[data-approach]');
  if (!track) return;
  const svg = track.querySelector<SVGSVGElement>('.approach__svg');
  const base = track.querySelector<SVGPathElement>('.approach__path-base');
  const line = track.querySelector<SVGPathElement>('.approach__path');
  const steps = [...track.querySelectorAll<HTMLElement>('.approach__step')];
  if (!svg || !base || !line) return;

  const draw = () => {
    const box = track.getBoundingClientRect();
    const points = steps.map((step) => {
      const node = step.querySelector<HTMLElement>('.approach__node');
      const rect = (node ?? step).getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - box.left, y: rect.top + rect.height / 2 - box.top };
    });
    if (!points.length) return;
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1];
      const b = points[index];
      const horizontal = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
      if (horizontal) {
        const mid = (a.x + b.x) / 2;
        d += ` C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`;
      } else {
        d += ` L ${b.x} ${b.y}`;
      }
    }
    base.setAttribute('d', d);
    line.setAttribute('d', d);
    const length = line.getTotalLength();
    line.style.strokeDasharray = `${length}`;
    line.dataset.length = String(length);
    return length;
  };

  let length = draw() ?? 0;
  const setProgress = (progress: number) => {
    line.style.strokeDashoffset = String(length * (1 - progress));
    steps.forEach((step, index) => step.classList.toggle('is-active', progress >= index / Math.max(1, steps.length - 1) - 0.02));
  };

  if (reduce) {
    setProgress(1);
    new ResizeObserver(() => {
      length = draw() ?? 0;
      setProgress(1);
    }).observe(track);
    return;
  }

  setProgress(0);
  let current = 0;
  let target = 0;
  let frame = 0;
  const measure = () => {
    const rect = track.getBoundingClientRect();
    const view = window.innerHeight;
    const startAt = view * 0.75;
    const endAt = view * 0.55;
    target = Math.min(1, Math.max(0, (startAt - rect.top) / (rect.height + startAt - endAt)));
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const tick = () => {
    current += (target - current) * 0.12;
    if (Math.abs(target - current) < 0.001) current = target;
    setProgress(current);
    frame = current === target ? 0 : requestAnimationFrame(tick);
  };
  let listening = false;
  new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting && !listening) {
        listening = true;
        window.addEventListener('scroll', measure, { passive: true });
        measure();
      } else if (!entry?.isIntersecting && listening) {
        listening = false;
        window.removeEventListener('scroll', measure);
        measure();
      }
    },
    { rootMargin: '20% 0px' },
  ).observe(track);
  new ResizeObserver(() => {
    length = draw() ?? 0;
    setProgress(current);
  }).observe(track);
}

reveals();
cursor();
header();
menu();
magnetic();
scrollWords();
sheen();
universes();
approach();
