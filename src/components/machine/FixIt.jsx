import { Link } from 'react-router-dom';
import { PART } from './parts';
import { FIXABLE, FIXES, choices } from './fixes';

// After a failure: pick a fix and see whether it survives the next three jobs.
export function FixIt({ id, tried, onTry }) {
  const list = choices(id);
  const pick = list[tried.at(-1)];
  return (
    <div className="fix">
      <h3 className="fix__title">Now fix it</h3>
      <p className="am__detail">What would you change so this cannot happen again?</p>
      <div className="fix__choices">
        {list.map((c, n) => (
          <button key={c.say} type="button" className={`fix__choice${tried.includes(n) ? ' is-tried' : ''}`} aria-pressed={tried.at(-1) === n} onClick={() => onTry(n, c)}>
            {c.say}
          </button>
        ))}
      </div>
      <div role="status">
        {pick && <Jobs key={pick.say} id={id} fix={pick} />}
      </div>
    </div>
  );
}

// Shown once the right fix is in, while the repaired machine runs.
export function Fixed({ id, fixed, onNext, ended }) {
  const next = FIXABLE.find((p) => !fixed.includes(p));
  const fix = choices(id).find((c) => c.right);
  return (
    <div className="fix" role="status">
      <h3 className="fix__title">That one holds</h3>
      <Jobs id={id} fix={fix} />
      <p className="fix__count">
        <span className="fix__dots" aria-hidden="true">{FIXABLE.map((p, n) => <i key={p} className={n < fixed.length ? 'is-on' : ''} />)}</span>
        {fixed.length} of {FIXABLE.length} failures fixed for good
      </p>
      {next && <button type="button" className="btn btn--primary btn--sm" onClick={() => onNext(next)}>Next, pull out {PART[next].name.toLowerCase()}</button>}
      {!next && <p className="am__detail">You have fixed all of them. That is what running an agent is: every failure turned into a part that stays.</p>}
      {ended && (
        <p className="am__invite">
          Not sure your agent has this one?{' '}
          <Link to={`/work-with-me?part=${id}`} className="link-draw" onClick={() => window.clarity?.('event', `machine_invite_${id}`)}>Ask me to check it</Link>
        </p>
      )}
    </div>
  );
}

function Jobs({ id, fix }) {
  return (
    <>
      <ul className="fix__jobs">
        {FIXES[id].jobs.map((job, n) => (
          <li key={job} className={fix.holds[n] ? 'is-ok' : 'is-bad'} style={{ '--n': n }}>
            <span aria-hidden="true">{fix.holds[n] ? '\u2713' : '\u2715'}</span>
            <span>{job}<span className="sr-only">{fix.holds[n] ? ': works' : ': fails'}</span></span>
          </li>
        ))}
      </ul>
      <p className="am__detail fix__why">{fix.why}</p>
    </>
  );
}
