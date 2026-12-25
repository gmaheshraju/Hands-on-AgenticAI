import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';

// The complete drawing, full screen. It opens at a size where the smallest label is 13px and
// centred on the box the reader picked. Touch scrolls it natively; a mouse can drag it.
const READABLE = 1.3; // drawing units are 10 to 12px text
const STEPS = [0.6, 0.9, READABLE, 1.8, 2.4];

export default function FullDiagram({ ref, svg }) {
  const dialog = useRef(null);
  const pane = useRef(null);
  const drag = useRef(null);
  const keep = useRef(null); // the point, in drawing units, to hold in the middle
  const [scale, setScale] = useState(READABLE);
  // One stable object: a new one each render would redraw the SVG and drop the highlight.
  const html = useMemo(() => ({ __html: svg }), [svg]);
  const width = Number(svg.match(/viewBox="0 0 (\d+)/)[1]);

  const centre = (at, s) => {
    const p = pane.current;
    p.scrollLeft = at.x * s - p.clientWidth / 2;
    p.scrollTop = at.y * s - p.clientHeight / 2;
  };
  const zoom = (next) => {
    const p = pane.current;
    keep.current = { x: (p.scrollLeft + p.clientWidth / 2) / scale, y: (p.scrollTop + p.clientHeight / 2) / scale };
    setScale(next);
  };
  useLayoutEffect(() => {
    if (keep.current) centre(keep.current, scale);
    keep.current = null;
  }, [scale]);

  useImperativeHandle(ref, () => ({
    open(id) {
      window.clarity?.('event', 'diagram_full_open');
      dialog.current.showModal();
      pane.current.querySelector('.is-picked')?.classList.remove('is-picked');
      const box = pane.current.querySelector(`[data-id="${id}"]`);
      box?.classList.add('is-picked');
      const r = box?.querySelector('rect');
      const at = r ? { x: r.x.baseVal.value + r.width.baseVal.value / 2, y: r.y.baseVal.value + r.height.baseVal.value / 2 } : { x: 0, y: 0 };
      if (scale === READABLE) centre(at, scale);
      else { keep.current = at; setScale(READABLE); }
      pane.current.focus();
    },
  }));

  const i = STEPS.indexOf(scale);
  const move = (e) => {
    if (!drag.current) return;
    pane.current.scrollLeft = drag.current.l - (e.clientX - drag.current.x);
    pane.current.scrollTop = drag.current.t - (e.clientY - drag.current.y);
  };
  return (
    <dialog ref={dialog} className="dgm-full" aria-label="The full diagram">
      <div className="dgm-full__bar">
        <p>Drag to move around</p>
        <button type="button" aria-label="Zoom out" disabled={i === 0} onClick={() => zoom(STEPS[i - 1])}>−</button>
        <button type="button" aria-label="Zoom in" disabled={i === STEPS.length - 1} onClick={() => zoom(STEPS[i + 1])}>+</button>
        <button type="button" className="dgm-full__close" onClick={() => dialog.current.close()}>Close</button>
      </div>
      <div
        ref={pane}
        className="dgm-full__pane"
        tabIndex={0}
        role="group"
        aria-label="Diagram, scrolls in both directions"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button) return;
          drag.current = { x: e.clientX, y: e.clientY, l: pane.current.scrollLeft, t: pane.current.scrollTop };
          pane.current.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
      >
        <div style={{ width: width * scale }} dangerouslySetInnerHTML={html} />
      </div>
    </dialog>
  );
}
