import { Fragment, useMemo, useRef, useState } from 'react';
import FadeIn from './FadeIn';
import FullDiagram from './diagram/FullDiagram.jsx';
import { readDiagram } from './diagram/read.js';

/**
 * A governed architecture diagram, in two sizes.
 *
 * On the page: its main path, as boxes with text you can read on a phone. Picking a box
 * shows everything it connects to. Behind the button: the complete drawing, full screen.
 *
 * Both come from the one SVG, imported with Vite's `?raw`. The path is read out of it
 * (diagram/read.js), never typed again, so the two cannot disagree. The SVG is inlined and
 * NOT served via <img>, because it themes itself from the site's own data-theme tokens.
 *
 * `source` and `facts` are not decoration. Every box, edge and card line in these diagrams
 * cites a file:line in the project's real source, and the citations are machine-verified.
 * The links are how a reader checks that claim instead of taking it on faith.
 */
export default function Diagram({ svg, caption, source, facts, repo = 'https://github.com/gmaheshraju/Hands-on-AgenticAI/blob/main' }) {
  const d = useMemo(() => {
    const read = readDiagram(svg);
    return { ...read, by: Object.fromEntries(read.parts.map((p) => [p.id, p])) };
  }, [svg]);
  const links = (id) => d.edges.filter((e) => e.from === id || e.to === id).length;
  const rowOf = (id) => d.rows.findIndex((r) => r.includes(id));
  // Start on the busiest box: it is the one the rest of the system hangs from.
  const busiest = useMemo(() => d.rows.flat().reduce((a, b) => (links(b) > links(a) ? b : a)), [d]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState({ id: busiest, row: rowOf(busiest), touched: false });
  const full = useRef(null);

  const pick = (id) => setPicked((p) => ({ id, row: rowOf(id) >= 0 ? rowOf(id) : p.row, touched: true }));
  const part = d.by[picked.id];
  const detail = <Detail part={part} d={d} pick={pick} />;

  return (
    <FadeIn>
      <figure className="diagram dgm">
        <div className="dgm__card">
          <div className="dgm__head">
            <p className="dgm__title">The main path</p>
            <p className="dgm__hint">Pick a box to see what it connects to.</p>
          </div>
          <ol className="dgm__path">
            {d.rows.map((row, i) => (
              <li key={row.join()}>
                {d.joins[i]?.how === 'merge' && (
                  <div className="dgm__row dgm__row--2">
                    {d.rows[i - 1].map((id) => <Arrow key={id} from={d.joins[i].arrows.filter((e) => e.from === id)} />)}
                  </div>
                )}
                <div className={`dgm__row dgm__row--${row.length > 2 ? 'stack' : row.length}${d.joins[i]?.how === 'branch' ? ' dgm__row--branch' : ''}`}>
                  {row.map((id) => {
                    const p = d.by[id];
                    const how = d.joins[i]?.how;
                    const into = d.joins[i]?.arrows.filter((e) => e.to === id) ?? [];
                    const back = d.edges.filter((e) => e.kind === 'primary' && e.from === id && rowOf(e.to) < i);
                    return (
                      <div className="dgm__cell" key={id}>
                        {how && how !== 'merge' && <Arrow from={into} named={how === 'named' && d.by} />}
                        <button type="button" className="dgm__box" aria-pressed={picked.id === id} onClick={() => pick(id)}>
                          <strong><Name>{p.name}</Name></strong>
                          {p.notes[0] && <span>{p.notes[0].replace(/\s*[,/·]$/, '')}</span>}
                        </button>
                        {back.map((e) => <p className="dgm__back" key={e.to}>↩ back to {d.by[e.to].name}: {e.label}</p>)}
                      </div>
                    );
                  })}
                </div>
                {picked.touched && picked.row === i && <div className="dgm__inline">{detail}</div>}
              </li>
            ))}
          </ol>
          <div className="dgm__side" aria-live="polite">{detail}</div>
          <div className="dgm__foot">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => full.current.open(picked.id)}>
              Open the full diagram
            </button>
            <span>{d.parts.length} parts, {d.edges.length} connections{d.rules > 0 && `, ${d.rules} ${d.rules === 1 ? 'note' : 'notes'} on how it decides`}</span>
          </div>
        </div>
        <FullDiagram ref={full} svg={svg} />
        <figcaption className="diagram__caption">
          <span className="diagram__note">{caption}</span>
          <span className="diagram__links">
            {source && (
              <a href={`${repo}/${source}`} target="_blank" rel="noreferrer">source</a>
            )}
            {facts && (
              <a href={`${repo}/${facts}`} target="_blank" rel="noreferrer">every box cited →</a>
            )}
          </span>
        </figcaption>
      </figure>
    </FadeIn>
  );
}

// Code names are long. Let them break between words (simulate|Naive|LLM), never inside one.
function Name({ children }) {
  return children.split(/(?<=[a-z])(?=[A-Z])|(?<=[._/])(?=\w)/).map((bit, i) => <Fragment key={i}>{i > 0 && <wbr />}{bit}</Fragment>);
}

// An arrow and what travels along it. With no arrow to draw it only keeps the column's place.
function Arrow({ from, named }) {
  if (!from.length) return <div />;
  const what = [...new Set(from.map((e) => e.label))].join(' / ');
  return (
    <p className={`dgm__into${named ? ' dgm__into--named' : ''}`}>
      {named ? `from ${from.map((e) => named[e.from].name).join(' and ')}: ${what}` : what}
    </p>
  );
}

function Detail({ part, d, pick }) {
  const list = (title, edges, end) => edges.length > 0 && (
    <>
      <p className="dgm__dir">{title}</p>
      <ul>
        {edges.map((e, i) => (
          <li key={i}>
            <button type="button" onClick={() => pick(e[end])}>{d.by[e[end]].name}</button>
            <span>{e.label}</span>
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <div className="dgm__detail" key={part.id}>
      <p className="dgm__name">{part.name}</p>
      {part.notes.length > 0 && <p className="dgm__notes">{part.notes.map((n, i) => <span key={i}>{n}</span>)}</p>}
      {list('Comes in from', d.edges.filter((e) => e.to === part.id), 'from')}
      {list('Goes out to', d.edges.filter((e) => e.from === part.id), 'to')}
    </div>
  );
}

/**
 * A label for the hand-drawn concept art that sits alongside a governed diagram.
 *
 * Why this exists: those illustrations contain zero identifiers from the real
 * codebase — they teach the general pattern. Unlabelled, next to a diagram of the
 * actual implementation, a reader cannot tell which one describes the system.
 * In 07-guardrails the concept art shows SIX layers while the code has THREE;
 * neither is wrong, but only one is a claim about this repo. This says which.
 */
export function ConceptNote({ children = 'Conceptual: the general pattern, not this codebase.' }) {
  return <p className="diagram__concept-note">{children}</p>;
}
