import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Soepele overgang als elementen van plek wisselen (bijvoorbeeld de speelvolgorde): geef de elementen `data-flip="<vaste id>"`
 * en roep dit aan met een `sleutel` die verandert als de volgorde verandert. Bij "Minder beweging" blijft het een directe wissel.
 */
export function useFlip(ref: RefObject<HTMLElement | null>, sleutel: string) {
  const vorige = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rustig = document.documentElement.classList.contains('geen-animaties') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const nieuw = new Map<string, DOMRect>();
    for (const k of Array.from(el.querySelectorAll<HTMLElement>('[data-flip]'))) {
      const id = k.dataset.flip!;
      const r = k.getBoundingClientRect();
      nieuw.set(id, r);
      const v = vorige.current.get(id);
      if (!v || rustig) continue;
      const dx = v.left - r.left;
      const dy = v.top - r.top;
      if (dx || dy) k.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
    }
    vorige.current = nieuw;
  }, [ref, sleutel]);
}
