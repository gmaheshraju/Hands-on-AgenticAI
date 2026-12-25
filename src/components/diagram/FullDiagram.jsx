import { useImperativeHandle, useMemo, useRef } from 'react';
import Viewer from './Viewer.jsx';

// The complete governed drawing, centred on the box the reader picked, with that box marked.
export default function FullDiagram({ ref, svg }) {
  const viewer = useRef(null);
  // One stable object: a new one each render would redraw the SVG and drop the mark.
  const html = useMemo(() => ({ __html: svg }), [svg]);

  useImperativeHandle(ref, () => ({
    open(id) {
      viewer.current.find('.is-picked')?.classList.remove('is-picked');
      const box = viewer.current.find(`[data-id="${id}"]`);
      box?.classList.add('is-picked');
      const r = box?.querySelector('rect');
      const mid = (at, size) => at.baseVal.value + size.baseVal.value / 2;
      viewer.current.open(r && { x: mid(r.x, r.width), y: mid(r.y, r.height) }, 1.3); // its smallest text is 10 units
    },
  }));

  return (
    <Viewer ref={viewer} width={Number(svg.match(/viewBox="0 0 (\d+)/)[1])} label="The full diagram">
      <div dangerouslySetInnerHTML={html} />
    </Viewer>
  );
}
