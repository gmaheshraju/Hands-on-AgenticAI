import { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';

// A picture, full screen, at a size where its smallest words can be read. Touch scrolls it
// natively; a mouse can drag it. open(at, readable) puts the point `at`, in the picture's own
// units, in the middle, at `readable` screen pixels per unit. Without `at` it starts top left.
const STEPS = [0.45, 0.7, 1, 1.4, 1.85];

export default function Viewer({ ref, width, label, lazy = false, children }) {
  const dialog = useRef(null);
  const pane = useRef(null);
  const sheet = useRef(null);
  const drag = useRef(null);
  const hold = useRef(null); // what to keep in the middle once the new size is drawn
  const [view, setView] = useState({ open: false, readable: 1, step: 2 });
  const scale = view.readable * STEPS[view.step];

  useLayoutEffect(() => {
    if (!view.open) return;
    const p = pane.current;
    p.scrollLeft = hold.current ? hold.current.x * scale - p.clientWidth / 2 : 0;
    p.scrollTop = hold.current ? hold.current.y * scale - p.clientHeight / 2 : 0;
  }, [view, scale]);

  const zoom = (step) => {
    const p = pane.current.getBoundingClientRect(), s = sheet.current.getBoundingClientRect();
    hold.current = { x: (p.x + p.width / 2 - s.x) / scale, y: (p.y + p.height / 2 - s.y) / scale };
    setView((v) => ({ ...v, step }));
  };

  useImperativeHandle(ref, () => ({
    open(at, readable) {
      window.clarity?.('event', 'diagram_full_open');
      hold.current = at;
      dialog.current.showModal();
      pane.current.focus();
      setView({ open: true, readable, step: 2 });
    },
    find: (selector) => pane.current.querySelector(selector),
  }));

  return (
    <dialog ref={dialog} className="dgm-full" aria-label={label} onClose={() => setView((v) => ({ ...v, open: false }))}>
      <div className="dgm-full__bar">
        <p>Drag to move around</p>
        <button type="button" aria-label="Zoom out" disabled={view.step === 0} onClick={() => zoom(view.step - 1)}>−</button>
        <button type="button" aria-label="Zoom in" disabled={view.step === STEPS.length - 1} onClick={() => zoom(view.step + 1)}>+</button>
        <button type="button" className="dgm-full__close" onClick={() => dialog.current.close()}>Close</button>
      </div>
      <div
        ref={pane}
        className="dgm-full__pane"
        tabIndex={0}
        role="group"
        aria-label={`${label}, scrolls in both directions`}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button) return;
          drag.current = { x: e.clientX, y: e.clientY, l: pane.current.scrollLeft, t: pane.current.scrollTop };
          pane.current.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          pane.current.scrollLeft = drag.current.l - (e.clientX - drag.current.x);
          pane.current.scrollTop = drag.current.t - (e.clientY - drag.current.y);
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <div ref={sheet} className="dgm-full__sheet" style={{ width: width * scale }}>{(!lazy || view.open) && children}</div>
      </div>
    </dialog>
  );
}
