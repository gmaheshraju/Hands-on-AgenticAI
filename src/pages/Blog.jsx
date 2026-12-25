import { Link } from 'react-router-dom';
import HeroMachine from '../components/machine/HeroMachine';
import WorkInvite from '../components/WorkInvite';
import META from '../data/postMeta.json';
import { ROUTES } from '../seo/routes';
import { TOTALS } from '../data/diagrams';
import { AUTHOR_NAME, PROJECTS_REPO } from '../data/contact';
import { posts, STAGES } from '../data/posts';
import { ReadMark } from '../components/ReadingMemory';

const track = (name) => window.clarity?.('event', name);

// Card descriptions come from the same place as each post's meta description,
// so the index can never drift from what search results and link previews say.
const descriptionFor = (slug) => ROUTES.find((r) => r.path === `/blog/${slug}`)?.description;

export default function Blog() {
  return (
    <div>
      <section className="hero-split hero-split--machine" style={styles.hero}>
        <div className="hero-split__text">
          <h1 className="rise" style={{ ...styles.h1, '--i': 1 }}>
            Agentic AI<br />
            <em className="swash" style={styles.h1em}>
              Playbook
              <svg className="swash__line" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 8.5 C 48 3, 118 2.5, 197 6.5" />
              </svg>
            </em>
          </h1>
          <p className="rise" style={{ ...styles.tagline, '--i': 2 }}>
            Learn how AI agents work by seeing how they break. Then read the guides, and the code, for building ones that hold up in production.
          </p>
          <p className="hero-by rise" style={{ '--i': 3 }}>
            <span className="nav__monogram" aria-hidden="true">M</span>
            <span>By <strong>{AUTHOR_NAME}</strong>, who builds AI agent systems that run in production unattended, and consults on them.</span>
          </p>
          <div className="hero-actions rise" style={{ '--i': 4 }}>
            <Link
              to="/blog/ai-agent-system-design"
              className="btn btn--primary"
              onClick={() => track('home_start_reading_click')}
            >
              Start reading <span className="btn__arrow" aria-hidden="true">&rarr;</span>
            </Link>
            <Link
              to="/work-with-me"
              className="btn btn--ghost"
              onClick={() => track('home_hero_workwithme_click')}
            >
              Work with me
            </Link>
          </div>
          <div className="proof-strip rise" style={{ '--i': 5 }}>
            <a href="#posts" className="proof-strip__item">
              <span className="proof-strip__num">{posts.length}</span>
              <span className="proof-strip__label">in-depth guides, each one a full system</span>
            </a>
            <a href={PROJECTS_REPO} target="_blank" rel="noopener noreferrer" className="proof-strip__item">
              <span className="proof-strip__num">31</span>
              <span className="proof-strip__label">open-source agent projects on GitHub</span>
            </a>
            <Link to="/diagrams" className="proof-strip__item">
              <span className="proof-strip__num">{TOTALS.count}</span>
              <span className="proof-strip__label">diagrams where every box cites its source line</span>
            </Link>
          </div>
        </div>
        <div className="hero-split__art rise" style={{ '--i': 2 }}>
          <HeroMachine />
        </div>
      </section>

      <section className="path" aria-labelledby="posts">
        <h2 id="posts" className="path__title">The playbook, in four stages</h2>
        <div className="path__grid">
          {STAGES.map((s) => (
            <section key={s.name} className="path__stage">
              <h3>{s.name}</h3>
              <p>{s.text}</p>
              <ul>
                {s.posts.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/blog/${p.slug}`} className="path__post">
                      <span className="path__name">
                        {p.title}
                        {p.start && <span className="post-card__start">Start here</span>}
                        <ReadMark path={`/blog/${p.slug}`} />
                      </span>
                      <span className="path__min">{META[p.slug]?.minutes} min</span>
                      <span className="path__desc">{descriptionFor(p.slug)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section className="notes-tease" aria-labelledby="tease">
        <h2 id="tease">From my own system</h2>
        <p>
          One of my safety checks had never run, not even once. Months later an agent called a true alarm
          “noise”, and 559 of 560 stored lists turned out to be empty.
        </p>
        <Link to="/field-notes" className="link-draw" onClick={() => track('home_field_notes_click')}>
          What broke, and what I changed <span aria-hidden="true">&rarr;</span>
        </Link>
      </section>

      <WorkInvite />
    </div>
  );
}

const styles = {
  hero: {
    marginBottom: '3.5rem',
    paddingBottom: '2.5rem',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: 'var(--border)',
  },
  h1: {
    fontSize: 'var(--fs-h1)',
    fontWeight: 400,
    color: 'var(--text-h)',
    lineHeight: 1.08,
    marginBottom: 20,
    fontFamily: 'var(--font-display)',
    letterSpacing: '-0.02em',
  },
  h1em: {
    fontStyle: 'italic',
    color: 'var(--text-accent)',
  },
  tagline: {
    fontSize: 'var(--fs-lede)',
    color: 'var(--text-p)',
    lineHeight: 1.65,
    marginBottom: 18,
    maxWidth: '62ch',
  },
};
