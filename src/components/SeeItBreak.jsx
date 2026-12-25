import { Link, useLocation } from 'react-router-dom';
import { PARTS } from './machine/parts';

// At the end of a post: the parts of the agent it explains, each opening the machine
// with that part already pulled out.
export default function SeeItBreak() {
  const { pathname } = useLocation();
  const parts = PARTS.filter((p) => p.link[0] === pathname);
  if (!parts.length) return null;
  return (
    <aside className="see-break" aria-label="See it break">
      <img src="/visual-learning/machine.webp" alt="" width="1600" height="1000" loading="lazy" />
      <div>
        <p className="see-break__title">See what happens without it</p>
        <p>Open the 3D agent with one of these parts already pulled out.</p>
        <ul>
          {parts.map((p) => (
            <li key={p.id}><Link to={`/visual-learning?pull=${p.id}`} className="link-draw">No {p.name.toLowerCase()}</Link></li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
