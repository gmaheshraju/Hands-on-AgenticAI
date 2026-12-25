import { Link } from 'react-router-dom';
import FadeIn from '../components/FadeIn';
import { DIAGRAMS, TOTALS } from '../data/diagrams';

const REPO = 'https://github.com/gmaheshraju/Hands-on-AgenticAI';

/**
 * The gallery. Deliberately not a pitch.
 *
 * These are served as <img loading="lazy"> rather than inlined: at thumbnail size
 * theming is invisible, and lazy-loading means only what you scroll to ever loads.
 * That works because every SVG carries presentation attributes, so it renders with
 * no stylesheet at all.
 */
export default function Diagrams() {
  return (
    <div className="page-content">
      <p style={S.eyebrow}>Architecture</p>
      <h1 style={S.h1}>{TOTALS.projects} systems, drawn from source</h1>
      <p style={S.sub}>
        Every box on these diagrams cites the line of code it came from: {TOTALS.citations.toLocaleString()} citations
        across {TOTALS.count} diagrams, each one machine-checked against that project's own source. A
        diagram that cannot be checked is decoration.
      </p>

      <div style={S.note}>
        <p style={S.noteP}>
          <strong>On method.</strong> Each diagram was built from the code, not from the README. Where a
          project's own documentation described the system, that description was treated as a claim and
          verified. In <strong>24 of the 31</strong>, at least one documented claim did not survive the reading: a README describing subscriptions that lived elsewhere, layer counts that no longer matched, an
          audit surface undercounted by six. Six projects contained code that could not be reached at all.
        </p>
        <p style={S.noteP}>
          These are my own projects. I ran it on myself first.
        </p>
      </div>

      <p style={S.legend}>
        Three altitudes, because one picture cannot answer three questions.
        <strong> L1</strong> is space: where things live, what talks to what.
        <strong> L2</strong> is legality, which state transitions exist, which are guarded, where the
        machine can stop. <strong>L2b</strong> is time: what happens in what order, and where the order
        itself is the defect. The higher altitudes are drawn only where the code earns them: a real
        transition table rather than a status label assigned once, a real ordering hazard rather than a
        sequence of calls that could not go wrong.
      </p>

      <div style={S.grid}>
        {DIAGRAMS.map((d, i) => (
          <FadeIn key={d.dir} delay={Math.min(i, 8) * 25}>
            <figure style={S.card}>
              <a href={`${REPO}/blob/main/docs/diagrams/${d.dir}/${d.src.split('/').pop()}`}
                 target="_blank" rel="noreferrer" style={S.frame}>
                <img src={d.src} alt={d.desc} loading="lazy" width="1700" style={S.img} />
              </a>
              <figcaption style={S.cap}>
                <span style={S.title}>
                  <span style={S.num}>{d.n}</span> {d.project}
                  <span style={d.alt === 'L1' ? S.altL1 : S.altL2} title={ALT_TITLE[d.alt]}>{d.alt}</span>
                </span>
                <span style={S.stats}>
                  {d.alt === 'L2b'
                    ? `${d.nodes} lifelines · ${d.edges} messages`
                    : `${d.nodes} boxes · ${d.edges} edges`} · <strong>{d.cites} cited</strong>
                </span>
                <span style={S.links}>
                  <a href={`${REPO}/blob/main/docs/diagrams/${d.dir}/FACTS.md`} target="_blank" rel="noreferrer" style={S.a}>facts</a>
                  <a href={`${REPO}/tree/main/projects/${d.n}-${d.project}`} target="_blank" rel="noreferrer" style={S.a}>source</a>
                  {d.post && <Link to={`/blog/${d.post}`} style={S.a}>write-up</Link>}
                </span>
              </figcaption>
            </figure>
          </FadeIn>
        ))}
      </div>

      <p style={S.foot}>
        I do this as consulting work: architecture recovered from code, for systems that outgrew their
        documentation. If yours needs it, <a href="/work-with-me" style={S.aInline}>the details are here</a>.
      </p>
    </div>
  );
}

const ALT_TITLE = {
  L1: 'Space: where things live, and what talks to what',
  L2: 'Legality, which state transitions exist, and which are guarded',
  L2b: 'Time: what happens in what order, and where the order is the defect',
};

const S = {
  legend: { fontSize: 'var(--fs-ui)', lineHeight: 1.65, color: 'var(--text-muted)', margin: '0 0 26px', maxWidth: 720 },
  altL1: { fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-note)', padding: '1px 5px', marginLeft: 7, borderRadius: 3,
           border: '1px solid var(--border)', color: 'var(--text-muted)', verticalAlign: 'middle' },
  altL2: { fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-note)', padding: '1px 5px', marginLeft: 7, borderRadius: 3,
           border: '1px solid var(--text-accent)', color: 'var(--text-accent)', verticalAlign: 'middle' },
  eyebrow: { fontFamily: 'var(--font-body)', fontSize: 'var(--fs-note)', fontWeight: 500, color: 'var(--text-accent)', marginBottom: 8 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 'var(--fs-h2)', fontWeight: 400, margin: '0 0 14px' },
  sub: { fontSize: 'var(--fs-read)', lineHeight: 1.65, color: 'var(--text-p)', maxWidth: 720, marginBottom: 26 },
  note: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderLeft: '3px solid var(--bg-accent-strong)', borderRadius: 'var(--radius-md)', padding: '16px 20px', maxWidth: 720, marginBottom: 40 },
  noteP: { fontSize: 'var(--fs-ui)', lineHeight: 1.7, color: 'var(--text-p)', margin: '0 0 8px' },
  grid: { display: 'grid', gap: 26, gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,420px),1fr))' },
  card: { margin: 0, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' },
  frame: { display: 'block', padding: 10, background: 'var(--bg-card)' },
  img: { width: '100%', height: 'auto', display: 'block' },
  cap: { padding: '10px 14px 14px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 },
  title: { fontSize: 'var(--fs-ui)', fontWeight: 600 },
  num: { fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-note)', color: 'var(--text-muted)', marginRight: 6 },
  stats: { fontSize: 'var(--fs-note)', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' },
  links: { display: 'flex', gap: 14, marginTop: 4, fontSize: 'var(--fs-note)' },
  a: { color: 'var(--text-accent)', textDecoration: 'none' },
  // Links inside running text need more than colour to stand out (WCAG 1.4.1).
  aInline: { color: 'var(--text-accent)', textDecoration: 'underline', textUnderlineOffset: 3 },
  foot: { marginTop: 48, paddingTop: 20, borderTop: '1px solid var(--border)', fontSize: 'var(--fs-ui)', color: 'var(--text-muted)', maxWidth: 720, lineHeight: 1.7 },
};
