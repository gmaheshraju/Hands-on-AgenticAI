import { useLayoutEffect, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// useLayoutEffect warns during the prerender pass; there is no scroll position there anyway.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// New page renders immediately and eases in. There is deliberately no exit
// animation: holding the old page on screen for a fade-out made every click
// wait ~180ms before anything changed, which reads as slow, not smooth.
export default function PageTransition({ children }) {
  const { pathname, hash } = useLocation();

  // Start each new page at the top, before paint. 'instant' overrides the
  // global smooth scrolling, which would otherwise visibly scroll up the old height.
  useIsoLayoutEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); return undefined; }
    // A link to a section on another page: that page loads lazily, so wait for the section.
    let tries = 0;
    const id = decodeURIComponent(hash.slice(1));
    const t = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
      if (el || ++tries > 40) window.clearInterval(t);
    }, 50);
    return () => window.clearInterval(t);
  }, [pathname, hash]);

  return (
    <div key={pathname} className="page-transition">
      {children}
    </div>
  );
}
