import { Link } from 'react-router-dom';

// The last thing on the front page. It starts from the visitor's problem, and each
// line opens the matching service on /work-with-me.
const PROBLEMS = [
  { say: 'It works in the demo and breaks in production.', get: 'LLM system review and hardening', to: 'review' },
  { say: 'It costs too much, or answers too slowly.', get: 'Cost and latency engineering', to: 'cost' },
  { say: 'We are starting from a blank page.', get: 'AI agent and RAG system design', to: 'build' },
  { say: 'Our engineers want to do this well themselves.', get: 'Team enablement', to: 'team' },
];
const track = (name) => window.clarity?.('event', name);

export default function WorkInvite() {
  return (
    <section className="invite" aria-labelledby="invite-title">
      <div className="invite__lead">
        <h2 id="invite-title">Which one sounds like your agent?</h2>
        <p>I design, build and harden agent systems for teams that need them to work when real users show up.</p>
        <Link to="/work-with-me" className="btn btn--primary" onClick={() => track('home_invite_click')}>
          Work with me <span className="btn__arrow" aria-hidden="true">&rarr;</span>
        </Link>
        <p className="invite__note">Free 30-minute intro call. I reply within two working days.</p>
      </div>
      <ul className="invite__list">
        {PROBLEMS.map((p) => (
          <li key={p.to}>
            <Link to={`/work-with-me#${p.to}`} onClick={() => track(`home_invite_${p.to}`)}>
              <span className="invite__say">{p.say}</span>
              <span className="invite__get">{p.get}</span>
              <span className="invite__arrow" aria-hidden="true">&rarr;</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
