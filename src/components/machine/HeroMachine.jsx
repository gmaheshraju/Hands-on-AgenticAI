import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PART } from './parts';
import { simulate, verdict } from './model';
import { reducedMotion, useMachineScene } from './useMachineScene';

// The front page's machine: the same agent and the same simulation as /visual-learning,
// cut down to one question. Pull one part, watch the run fail, read what happened.

const OFFER = ['gate', 'checkpoint', 'compaction', 'stop'];
const WHOLE = simulate();

// The run stops here, at the moment it goes wrong. The full page plays the rest.
const breaksAt = (run) => {
  const at = run.events.findIndex((e) => e.tone === 'bad');
  return at < 0 ? run.events.length - 1 : at;
};

export default function HeroMachine() {
  const [out, setOut] = useState(null);
  const [i, setI] = useState(0);
  const run = useMemo(() => (out ? simulate({ pulled: [out] }) : WHOLE), [out]);
  const last = out ? breaksAt(run) : 0;
  const ev = run.events[Math.min(i, last)];
  const done = out && i >= last;

  const stageRef = useRef(null);
  const canvasRef = useRef(null);

  const pull = (id) => {
    if (id === out) { setOut(null); setI(0); return; }
    const next = simulate({ pulled: [id] });
    setOut(id);
    setI(reducedMotion() ? breaksAt(next) : Math.max(0, breaksAt(next) - (id === 'stop' ? 24 : 3)));
    window.clarity?.('event', `home_machine_pull_${id}`);
  };

  const { sceneRef, live } = useMachineScene({
    stageRef, canvasRef, onPick: pull, follow: false,
    state: { ev, windowK: 32, shown: out ? [out] : [] },
  });

  const ms = ev.fast ? 70 : 1700;
  useEffect(() => {
    if (!out || i >= last) return undefined;
    const t = window.setTimeout(() => setI((n) => n + 1), ms);
    return () => window.clearTimeout(t);
  }, [out, i, last, ms]);
  useEffect(() => { sceneRef.current?.setPulled(out ? [out] : [], !reducedMotion()); }, [out, sceneRef]);
  useEffect(() => { sceneRef.current?.show(ev, { ms: ms * 0.92, animate: !reducedMotion() }); }, [ev, ms, sceneRef]);

  return (
    <div className="hm">
      <div ref={stageRef} className={`hm__stage${live ? ' is-live' : ''}`}>
        <img className="am__poster" src="/visual-learning/machine.webp" alt="A small 3D machine: an AI agent with its parts laid out around a track" width="1600" height="1000" fetchPriority="high" />
        <canvas ref={canvasRef} className="am__canvas" aria-hidden="true" />
      </div>
      <div className="hm__panel">
        <p className="hm__ask" id="hm-ask">This agent refunds a $48 kettle. Pull a part out:</p>
        <div className="hm__parts" role="group" aria-labelledby="hm-ask">
          {OFFER.map((id) => (
            <button key={id} type="button" aria-pressed={out === id} className="hm__part" onClick={() => pull(id)}>{PART[id].name}</button>
          ))}
        </div>
        <p className={`hm__line${done ? ` is-${verdict(run, WHOLE).tone}` : ''}`} role="status">
          {!out && <span className="hm__quiet">With every part fitted, the customer gets $48, once.</span>}
          {out && !done && ev.title}
          {done && verdict(run, WHOLE).title}
        </p>
        <Link to={out ? `/visual-learning?pull=${out}` : '/visual-learning'} className="link-draw" onClick={() => window.clarity?.('event', 'home_machine_open')}>
          {done ? 'See why, step by step' : 'Open the full machine'} <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </div>
  );
}
