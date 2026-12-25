import { Link } from 'react-router-dom';
import AgentMachine from '../components/machine/AgentMachine';
import { GROUPS, PARTS, WORDS } from '../components/machine/parts';
import { GROUP_COLOR } from '../components/machine/palette';
import { POWER_CUT, PRICE } from '../components/machine/model';

export default function VisualLearning() {
  return (
    <div className="vl">
      <header className="vl__head">
        <h1>Agentic visual learning</h1>
        <p>
          This is one AI agent, built from 13 parts around a model. Its job is to refund a $48 kettle.
          Run it once, pull a part out, see what goes wrong, and fix it.
        </p>
      </header>

      <AgentMachine />

      <section className="vl__ref" aria-labelledby="vl-parts">
        <h2 id="vl-parts">The 13 parts</h2>
        <p className="vl__lede">Each one exists because agents fail in a particular way without it.</p>
        {GROUPS.map((g) => (
          <div key={g.id} className="vl__group" style={{ '--g': GROUP_COLOR[g.id] }}>
            <h3>{g.name}</h3>
            <div>
              {PARTS.filter((p) => p.group === g.id).map((p) => (
                <article key={p.id} className="vl__part" id={`part-${p.id}`}>
                  <header>
                    <h4>{p.name}</h4>
                    <p>{p.aka}</p>
                  </header>
                  <div>
                    <p>{p.what}</p>
                    <p><strong>Without it:</strong> {p.gone}</p>
                    <p><strong>Ask of any agent:</strong> {p.ask}</p>
                    <p><Link to={p.link[0]} className="link-draw">{p.link[1]}</Link></p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="vl__ref" aria-labelledby="vl-words">
        <h2 id="vl-words">Other words you will hear</h2>
        <p className="vl__lede">New names arrive every month. Most of them point at something already on this table.</p>
        <dl className="vl__words">
          {WORDS.map(([word, text]) => <div key={word}><dt>{word}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <section className="vl__ref" aria-labelledby="vl-real">
        <h2 id="vl-real">What is real here</h2>
        <p className="vl__lede">
          The shop, the kettle and the customer are invented, and no model runs on this page. A small
          simulation plays the job and decides every number and every movement you see. It uses sample
          prices of ${PRICE.input} per million tokens in, ${PRICE.output} out, and ${PRICE.cached.toFixed(2)} for cached
          tokens. The failures are ordinary ones that agents have in production. A run with no stop
          condition is ended after about {POWER_CUT} model calls. The three jobs that test your fix are
          written by hand to show why it holds or fails.
        </p>
        <p className="vl__lede vl__thanks">
          Several lessons in “Now fix it” were shaped by the harness engineering videos
          from <a href="https://www.youtube.com/@TheCarbonLayer" target="_blank" rel="noopener noreferrer" className="link-draw">TheCarbonLayer</a>,
          which are well worth your time.
        </p>
      </section>
    </div>
  );
}
