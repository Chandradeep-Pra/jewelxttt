import { useCallback, useEffect, useRef, useState } from 'react';

export function useCompactHeader(locked) {
  const [compact, setCompact] = useState(() => window.scrollY > 64);
  const isLocked = useRef(locked);
  const current = useRef(compact);
  isLocked.current = locked;
  const sync = useCallback(() => {
    if (isLocked.current) return;
    const next = window.scrollY > (current.current ? 16 : 64);
    if (next === current.current) return;
    if (next && document.activeElement?.closest('.desktop-category-region')) {
      document.querySelector('.header-search')?.focus({ preventScroll: true });
    }
    current.current = next;
    setCompact(next);
  }, []);
  useEffect(() => {
    let frame;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        sync();
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sync]);
  useEffect(() => {
    if (!locked) sync();
  }, [locked, sync]);
  return compact;
}
