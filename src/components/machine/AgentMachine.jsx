import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GROUPS, PARTS, PART } from './parts';
import { GROUP_COLOR, KIND_COLOR } from './palette';
import { FIXES } from './fixes';
import { FixIt, Fixed } from './FixIt';
import { reducedMotion, useMachineScene } from './useMachineScene';
import { KINDS, WINDOWS, dollars, firstDifference, k, simulate, verdict } from './model';

const STEP_MS = 2300;
const FAST_MS = 240;
const STATION = { context: 'Context', model: 'Model', ...Object.fromEntries(PARTS.map((p) => [p.id, p.name])) };
const FIRST = ['gate', 'checkpoint', 'stop'];
const IDEAS = [
  { name: 'The runaway bill', pulled: ['stop', 'cache'] },
  { name: 'The open door', pulled: ['gate', 'approval', 'memgate'] },
  { name: 'Flying blind', pulled: ['evals', 'refuter', 'trace'] },
];

const track = (name) => window.clarity?.('event', name);

export default function AgentMachine() {
  const [pulled, setPulled] = useState([]);
  const [windowK, setWindowK] = useState(32);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [secret, setSecret] = useState(null); // the hidden fault, in "find the fault" mode
  const [guess, setGuess] = useState(null);
  const [pulledOnce, setPulledOnce] = useState(false); // the extra controls wait for this

  const [tried, setTried] = useState([]); // fixes tried on the current failure
  const [kept, setKept] = useState(null); // the part that was just fixed
  const [fixed, setFixed] = useState([]); // every part fixed on this visit

  const missing = useMemo(() => (secret ? [secret] : pulled), [secret, pulled]);
  const run = useMemo(() => simulate({ pulled: missing, windowK }), [missing, windowK]);
  const whole = useMemo(() => simulate({ windowK }), [windowK]);
  const last = run.events.length - 1;
  const ev = run.events[Math.min(i, last)];
  const finished = i >= last;
  const solved = Boolean(secret) && guess === secret;
  const traced = !pulled.includes('trace') || Boolean(secret);
  const result = verdict(run, whole);
  const fixing = finished && !secret && pulled.length === 1 && Boolean(FIXES[pulled[0]]) && (run.faults.length > 0 || pulled[0] === 'cache');

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const labelRefs = useRef({});
  const traceRef = useRef(null);
  const partsRef = useRef(null);
  // What a pulled part does to the scene. A hidden fault must look fitted until it is found.
  const shown = secret ? (solved ? [secret] : []) : pulled;

  const pickRef = useRef(null);
  const { sceneRef, live } = useMachineScene({
    stageRef, canvasRef, labelRefs, state: { ev, windowK, shown }, onPick: (id) => pickRef.current(id),
  });

  // A shared link opens the same broken machine.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ids = (q.get('pull') || '').split(',').filter((id) => PART[id]);
    const w = Number(q.get('window'));
    if (ids.length) { setPulled(ids); setPulledOnce(true); }
    if (WINDOWS.includes(w)) setWindowK(w);
  }, []);

  function remember(ids, w) {
    const q = new URLSearchParams();
    if (ids.length) q.set('pull', ids.join(','));
    if (w !== 32) q.set('window', String(w));
    const s = q.toString().replace(/%2C/g, ',');
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${s ? `?${s}` : ''}`);
  }

  const duration = (ev.fast ? FAST_MS : STEP_MS) / speed;

  useEffect(() => {
    if (!playing) return undefined;
    if (finished) { setPlaying(false); return undefined; }
    const t = window.setTimeout(() => setI((n) => n + 1), duration);
    return () => window.clearTimeout(t);
  }, [playing, finished, i, duration]);

  const shownKey = shown.join();
  useEffect(() => {
    sceneRef.current?.setPulled(shownKey ? shownKey.split(',') : [], !reducedMotion());
  }, [shownKey, sceneRef]);
  useEffect(() => {
    sceneRef.current?.show(ev, { ms: playing ? duration * 0.92 : 800, animate: !reducedMotion(), windowK });
  }, [ev, windowK]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the newest trace row in view inside its own box, without moving the page.
  useEffect(() => {
    const box = traceRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [i]);

  // On phones the parts are one swipeable row: keep the part just pulled in view.
  useEffect(() => {
    const row = partsRef.current;
    const chip = [...row.querySelectorAll('.am__part.is-out')].at(-1);
    if (chip && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }, [pulled]);

  const showStage = () => {
    const el = stageRef.current;
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.top > window.innerHeight * 0.5) {
      window.scrollTo({ top: window.scrollY + r.top - 76, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  };

  // Rebuild the machine and jump to just before the point where it starts to differ.
  const rebuild = useCallback((ids, w = windowK) => {
    setSecret(null);
    setGuess(null);
    setTried([]);
    setKept(null);
    setPulled(ids);
    setWindowK(w);
    remember(ids, w);
    if (ids.length) setPulledOnce(true);
    if (!ids.length) { setI(0); setPlaying(false); return; }
    const next = simulate({ pulled: ids, windowK: w });
    const at = firstDifference(next, simulate({ windowK: w }));
    const blindOnly = ids.length === 1 && ids[0] === 'trace';
    setI(blindOnly ? 0 : Math.max(0, at - 1));
    setPlaying(!reducedMotion());
  }, [windowK]);

  // Try a fix on the failure in front of us. The right one goes in and the run plays on from there.
  const tryFix = (n, choice) => {
    const id = pulled[0];
    track(`machine_fix_${id}_${choice.right ? 'right' : 'wrong'}`);
    if (!choice.right) { setTried((was) => [...was.filter((x) => x !== n), n]); return; }
    setKept(id);
    setTried([]);
    setFixed((was) => (was.includes(id) ? was : [...was, id]));
    setPulled([]);
    remember([], windowK);
    setI(reducedMotion() ? whole.events.length - 1 : Math.max(0, firstDifference(run, whole) - 1));
    setPlaying(!reducedMotion());
  };

  const press = (id) => {
    if (secret) {
      if (solved || id === 'trace') return;
      setGuess(id);
      track(id === secret ? 'machine_fault_found' : 'machine_fault_missed');
      return;
    }
    track(`machine_pull_${id}`);
    rebuild(pulled.includes(id) ? pulled.filter((p) => p !== id) : [...pulled, id]);
  };
  pickRef.current = press;

  const hide = () => {
    const pool = PARTS.filter((p) => p.id !== 'trace' && p.id !== secret);
    setPulledOnce(true);
    setSecret(pool[Math.floor(Math.random() * pool.length)].id);
    setGuess(null);
    setTried([]);
    setKept(null);
    setPulled([]);
    setWindowK(32);
    remember([], 32);
    setI(0);
    setPlaying(!reducedMotion());
    track('machine_find_fault');
    showStage();
  };

  const fresh = !pulledOnce && i === 0 && !playing;
  const go = (n) => { setPlaying(false); setI(Math.max(0, Math.min(last, n))); };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  };

  return (
    <section className="am" aria-label="The agent machine">
      <div className="am__parts" ref={partsRef}>
        <div className="am__parts-head">
          <h2 className="am__h">{secret ? 'Which part is missing?' : 'Pull a part out'}</h2>
          {!secret && pulled.length > 0 && (
            <button type="button" className="am__link" onClick={() => rebuild([])}>Put all back</button>
          )}
          {secret && <button type="button" className="am__link" onClick={() => rebuild([])}>Leave the puzzle</button>}
        </div>
        {GROUPS.map((g) => (
          <div key={g.id} className="am__group" style={{ '--g': GROUP_COLOR[g.id] }}>
            <p className="am__group-name">{g.name}</p>
            {PARTS.filter((p) => p.group === g.id).map((p) => {
              const out = pulled.includes(p.id);
              const common = {
                type: 'button',
                onClick: () => press(p.id),
                onPointerEnter: () => sceneRef.current?.highlight(p.id),
                onPointerLeave: () => sceneRef.current?.highlight(null),
              };
              if (secret) {
                const right = solved && p.id === secret;
                const wrong = guess === p.id && !solved;
                return (
                  <button key={p.id} {...common} disabled={p.id === 'trace' || solved} className={`am__part am__part--guess${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}>
                    <span>{p.name}</span>
                    <span className="am__part-note">{right ? 'Found it' : wrong ? 'It is fitted' : ''}</span>
                  </button>
                );
              }
              return (
                <button key={p.id} {...common} role="switch" aria-checked={!out} className={`am__part${out ? ' is-out' : ''}`}>
                  <span>{p.name}</span>
                  <span className="am__switch" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="am__main" onKeyDown={onKeyDown} role="group" aria-label="Machine and controls">
        <div ref={stageRef} className={`am__stage${live ? ' is-live' : ''}`}>
          <img className="am__poster" src="/visual-learning/machine.webp" alt="" width="1600" height="1000" fetchPriority="high" />
          <canvas ref={canvasRef} className="am__canvas" aria-hidden="true" />
          <div className="am__labels" aria-hidden="true">
            {Object.keys(STATION).map((id) => (
              <span
                key={id}
                ref={(el) => { labelRefs.current[id] = el; }}
                className={`am__label${fresh ? ' is-shown' : ''}${ev.at === id ? ' is-on' : ''}${shown.includes(id) ? ' is-out' : ''}`}
              >
                {STATION[id]}
              </span>
            ))}
          </div>
          <dl className="am__stats">
            <div><dt>Model calls</dt><dd>{traced ? ev.calls : '?'}</dd></div>
            <div><dt>Model cost</dt><dd>{traced ? dollars(ev.cost) : '?'}</dd></div>
            <div className={ev.paid > 48 || (finished && ev.paid === 0) ? 'is-bad' : ''}><dt>Money sent</dt><dd>{traced ? `$${ev.paid}` : '?'}</dd></div>
          </dl>
          <p className={`am__caption is-${ev.tone}`} aria-hidden="true">{ev.title}</p>
        </div>

        <div className="am__controls">
          <button type="button" className="btn btn--primary btn--sm am__play" onClick={() => { if (playing) setPlaying(false); else { if (finished) setI(0); setPlaying(true); track('machine_play'); } }}>
            {playing ? 'Pause' : finished ? 'Run again' : i === 0 ? 'Run the job' : 'Continue'}
          </button>
          <button type="button" className="am__btn" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous step">&larr;</button>
          <button type="button" className="am__btn" onClick={() => go(i + 1)} disabled={finished} aria-label="Next step">&rarr;</button>
          <button type="button" className="am__btn" onClick={() => setSpeed(speed === 1 ? 2 : 1)} aria-label={`Speed ${speed} times. Change speed`}>{speed}&times;</button>
          <input
            className="am__scrub" type="range" min="0" max={last} value={Math.min(i, last)}
            onChange={(e) => go(Number(e.target.value))}
            aria-label="Step" aria-valuetext={`Step ${ev.n + 1} of ${last + 1}: ${ev.title}`}
          />
          <span className="am__count">{ev.n + 1}/{last + 1}</span>
        </div>

        <ContextBar ev={ev} windowK={windowK} />
      </div>

      <div className="am__side">
        {fresh ? (
          <div className="am__now">
            <p className="am__where">The job</p>
            <h3 className="am__title">“Order 4417. The kettle came cracked. Please refund it.”</h3>
            <p className="am__detail">Run it once with every part fitted, about a minute. Or go straight to breaking it:</p>
            <FirstPulls onPull={press} />
          </div>
        ) : !fixing && !(kept && finished) && (
        <div className={`am__now am__now--${ev.tone}`} aria-live={playing ? 'off' : 'polite'}>
          <p className="am__where">{STATION[ev.at]}</p>
          <h3 className="am__title">{ev.title}</h3>
          <p className="am__detail">{ev.detail}</p>
        </div>
        )}

        {finished && !secret && !kept && (
          <div className={`am__verdict am__verdict--${result.tone}`} role="status">
            <p className="am__where">How it ended</p>
            <p className="am__title">{result.title}</p>
            {traced && run.faults.length > 1 && <ul>{run.faults.map((f) => <li key={f.text}>{f.text}</li>)}</ul>}
            <p className="am__detail">{result.text}</p>
            {!pulledOnce && <FirstPulls onPull={press} />}
            {pulled.length > 1 && result.tone === 'bad' && (
              <p className="am__invite">
                Could this happen to your agent?{' '}
                <Link to={`/work-with-me?part=${pulled[0]}`} className="link-draw" onClick={() => window.clarity?.('event', `machine_invite_${pulled[0]}`)}>Ask me to check it</Link>
              </p>
            )}
          </div>
        )}

        {fixing && <FixIt id={pulled[0]} tried={tried} onTry={tryFix} />}
        {kept && <Fixed id={kept} fixed={fixed} ended={finished} onNext={(id) => { rebuild([id]); showStage(); }} />}

        {secret && (
          <div className={`am__verdict am__verdict--${solved ? 'ok' : 'info'}`} role="status">
            <p className="am__where">Find the fault</p>
            {solved ? (
              <>
                <p className="am__title">{PART[secret].name} was missing.</p>
                <p className="am__detail">{PART[secret].gone}</p>
                <button type="button" className="btn btn--primary btn--sm" onClick={hide}>Hide another one</button>
              </>
            ) : (
              <>
                <p className="am__title">{guess ? `${PART[guess].name} is fitted. Look again.` : 'One part is missing. The machine will not say which.'}</p>
                <p className="am__detail">Read the trace under the machine, compare the numbers, then pick a part from the list. A whole machine spends {dollars(whole.cost)} and sends $48.</p>
              </>
            )}
          </div>
        )}

        {!secret && pulled.length > 0 && !fixing && (
          <div className="am__why">
            <p className="am__where">You pulled</p>
            {pulled.slice(-1).map((id) => (
              <div key={id}>
                <p className="am__title">{PART[id].name}</p>
                <p className="am__detail">{PART[id].what}</p>
                <p className="am__detail"><Link to={PART[id].link[0]} className="link-draw">{PART[id].link[1]}</Link></p>
              </div>
            ))}
          </div>
        )}

        {!secret && pulledOnce && !fixing && (pulled.length === 0 || finished) && (!kept || finished) && (
          <div className="am__why">
            <p className="am__where">Try</p>
            <button type="button" className="am__idea" onClick={hide}><strong>Find the fault</strong><span>We hide one, you read the trace</span></button>
            {IDEAS.map((d) => (
              <button type="button" key={d.name} className="am__idea" onClick={() => rebuild(d.pulled)}>
                <strong>{d.name}</strong><span>{d.pulled.map((id) => PART[id].name.toLowerCase()).join(', ')}</span>
              </button>
            ))}
          </div>
        )}

        {pulledOnce && !secret && !fixing && !kept && <fieldset className="am__window">
          <legend>Context window</legend>
          {WINDOWS.map((w) => (
            <label key={w}>
              <input type="radio" name="am-window" checked={windowK === w} onChange={() => rebuild(pulled, w)} />
              <span>{w}K</span>
            </label>
          ))}
        </fieldset>}
      </div>

      <div className="am__trace">
        <h2 className="am__h">Trace</h2>
        <div className="am__trace-box" ref={traceRef} tabIndex={0} role="region" aria-label="Trace of the run so far">
          <table>
            <thead><tr><th scope="col">Step</th><th scope="col">Where</th><th scope="col">What happened</th><th scope="col">Window</th><th scope="col">Cost so far</th></tr></thead>
            <tbody>
              {run.events.slice(0, i + 1).map((e) => (traced ? (
                <tr key={e.n} className={`is-${e.tone}${e.n === ev.n ? ' is-now' : ''}`}>
                  <td>{e.n + 1}</td>
                  <td>{STATION[e.at]}</td>
                  <td><button type="button" onClick={() => go(e.n)}>{e.title}</button></td>
                  <td>{k(e.used)}</td>
                  <td>{dollars(e.cost)}</td>
                </tr>
              ) : (
                <tr key={e.n} className="is-blank"><td>{e.n + 1}</td><td colSpan="4">no record</td></tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function FirstPulls({ onPull }) {
  return (
    <div className="hm__parts am__first">
      {FIRST.map((id) => <button key={id} type="button" className="hm__part" onClick={() => onPull(id)}>Pull out {PART[id].name.toLowerCase()}</button>)}
    </div>
  );
}

// The tank, flattened: the same numbers the 3D layers use.
function ContextBar({ ev, windowK }) {
  const total = windowK * 1000;
  const kinds = Object.keys(KINDS)
    .map((kind) => ({ kind, tok: ev.ctx.filter((c) => c.kind === kind).reduce((s, c) => s + c.tok, 0) }))
    .filter((x) => x.tok > 0);
  return (
    <div className="am__ctx">
      <p className="am__ctx-head">
        <span>Context window</span>
        <span>{k(ev.used)} of {windowK}K tokens</span>
      </p>
      <div className="am__bar" aria-hidden="true">
        {kinds.map((x) => <span key={x.kind} style={{ width: `${(x.tok / total) * 100}%`, background: KIND_COLOR[x.kind] }} />)}
      </div>
      <ul className="am__legend">
        {Object.entries(KINDS).map(([kind, name]) => {
          const x = kinds.find((y) => y.kind === kind);
          return <li key={kind} className={x ? '' : 'is-empty'}><i style={{ background: KIND_COLOR[kind] }} />{name}{x ? ` ${k(x.tok)}` : ''}</li>;
        })}
      </ul>
      {ev.goalLost && <p className="am__lost">The goal is no longer in the window.</p>}
    </div>
  );
}

