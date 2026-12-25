import { cloneElement, useRef } from 'react';
import Viewer from './diagram/Viewer.jsx';

const SMALLEST = 13; // px on screen for the smallest words, once opened

/**
 * A hand-drawn SVG inside a post. In the column its small print cannot be read, least of all
 * on a phone, so the picture opens full screen: by its button, or by a tap on the part you want.
 */
export default function Picture({ children }) {
  const frame = useRef(null);
  const viewer = useRef(null);
  const width = Number(children.props.viewBox.split(' ')[2]);

  const open = (e) => {
    const svg = frame.current.querySelector('svg');
    const sizes = [...svg.querySelectorAll('text')].map((t) => parseFloat(getComputedStyle(t).fontSize));
    const at = e && new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    viewer.current.open(at, SMALLEST / Math.min(...sizes, SMALLEST));
  };

  return (
    <div className="pic">
      <div className="pic__frame" ref={frame} onClick={open}>{children}</div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => open()}>Open full size</button>
      <Viewer ref={viewer} width={width} label="The picture, full size" lazy>
        {cloneElement(children, { style: { ...children.props.style, width: '100%', maxWidth: 'none', margin: 0, padding: 0, display: 'block' } })}
      </Viewer>
    </div>
  );
}
