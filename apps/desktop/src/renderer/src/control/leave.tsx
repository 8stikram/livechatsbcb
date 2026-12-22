import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { isCalm } from './glide';

const FADE_MS = 160;
const SETTLE_MS = 260;

type Leaving = { by?: Keyframe; followersGlide?: boolean };

const followersOf = (element: HTMLElement): HTMLElement[] => {
  const found: HTMLElement[] = [];
  for (let next = element.nextElementSibling; next; next = next.nextElementSibling) {
    if (next instanceof HTMLElement && next.offsetParent !== null) found.push(next);
  }
  return found;
};

// What was under it moves to its new place instead of jumping there, which could put another button under the cursor.
const glideFrom = (tops: Map<HTMLElement, number>): void => {
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--spring');
  for (const [element, top] of tops) {
    if (!element.isConnected) continue;
    const by = top - element.getBoundingClientRect().top;
    if (Math.abs(by) > 0.5) element.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: SETTLE_MS, easing });
  }
};

// What goes away is drawn once more where it was, out of reach, while it fades: nothing vanishes in one frame.
export const useLeave = <T extends HTMLElement>({ by = { opacity: 0, transform: 'scale(0.97)' }, followersGlide = false }: Leaving = {}): RefObject<T | null> => {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    return () => {
      const box = element.getBoundingClientRect();
      if (box.width === 0 || document.hidden || isCalm()) return;
      if (followersGlide) {
        const tops = new Map(followersOf(element).map((next) => [next, next.getBoundingClientRect().top]));
        queueMicrotask(() => glideFrom(tops));
      }
      const ghost = element.cloneNode(true) as HTMLElement;
      for (const part of [ghost, ...ghost.querySelectorAll<HTMLElement>('[data-testid], [id], [role]')]) {
        part.removeAttribute('data-testid');
        part.removeAttribute('id');
        part.removeAttribute('role');
      }
      for (const media of ghost.querySelectorAll('video, audio')) media.remove();
      ghost.classList.add('is-ghost');
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      Object.assign(ghost.style, {
        position: 'fixed',
        inset: 'auto',
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        margin: '0',
      });
      document.body.append(ghost);
      ghost.animate([{ opacity: 1, transform: 'none' }, by], { duration: FADE_MS, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
    };
  }, []);
  return ref;
};

export const Banner = ({ className = '', alert = false, testId, children }: { className?: string; alert?: boolean; testId?: string; children: ReactNode }) => {
  const ref = useLeave<HTMLDivElement>({ by: { opacity: 0, transform: 'translateY(-8px)' }, followersGlide: true });
  return (
    <div ref={ref} className={`banner ${className}`.trim()} role={alert ? 'alert' : 'status'} data-testid={testId}>
      {children}
    </div>
  );
};
