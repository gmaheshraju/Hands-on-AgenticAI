import { useState } from 'react';
import { Link } from 'react-router-dom';

// Two incidents from the author's own production system, written from its commit log and
// journal. Dates and counts are the recorded ones. What the system does stays out of the page.

const track = (name) => window.clarity?.('event', name);

export default function FieldNotes() {
  return (
    <article className="notes">
      <header className="notes__head">
        <h1>What broke in my own agents</h1>
        <p>
          Since May 2026 I have been building and running one production system with AI agents. They have
          co-written almost all of its 1,400+ commits. Every Sunday, one agent goes through the week’s work
          and tries to prove the others wrong. These are two days when something still slipped through,
          what I found, and what I changed.
        </p>
      </header>

      <section className="notes__story" aria-labelledby="note-guard">
        <p className="notes__date">26 July 2026</p>
        <h2 id="note-guard">The safety check that had never run</h2>
        <p>
          One of my checks has a simple job. Before an agent edits important code, and after every
          deploy, it steps in and says: verify this against the running system.
        </p>
        <p>
          The file was there and the code read well. Then it was sent a realistic event, the kind it was
          built for, and it printed nothing.
        </p>

        <GuardDemo />

        <p>
          It looked for the event’s name in a place where the name never arrives. So every rule below
          that line was unreachable, from the day it was written. It never raised an error, because a
          check that does nothing looks exactly like a check with nothing to say.
        </p>
        <p>
          The others were no better. The one that blocks destructive commands was not connected to
          anything. And 69 tests for these guards already existed, but nothing ran them.
        </p>
        <h3>What I kept</h3>
        <ul>
          <li>The guards now have tests that send them something bad, and fail if a guard stays quiet.</li>
          <li>Those tests run before every deploy, so nobody has to remember them.</li>
          <li>One rule for everything since: a guard nobody has seen fire is treated as broken.</li>
        </ul>
        <p className="notes__ask"><strong>Ask of your agent:</strong> when did each safety check last stop something, and how do you know?</p>
      </section>

      <section className="notes__story" aria-labelledby="note-alarm">
        <p className="notes__date">21 December 2026</p>
        <h2 id="note-alarm">The alarm my agent called noise</h2>
        <p>
          An alarm said one of our data feeds had gone stale. The agent looking after the system read
          it, decided the feed was simply quiet, and wrote a rule so the alarm would stop bothering us.
          The explanation sounded sensible.
        </p>
        <p>
          A second agent reviewed the change. It did not argue with the explanation. It opened the data
          the feed depends on.
        </p>
        <Lists />
        <p>
          A website we read from had changed how it answers. Our weekly job got an error with an empty
          page, saved that emptiness over good data, and reported success. It did this two Sundays in a
          row. The alarm had been right all along.
        </p>
        <h3>What I kept</h3>
        <ul>
          <li>The rule that silenced the alarm was taken out the same evening.</li>
          <li>An empty answer can no longer replace good data, and an error now counts as a failed run.</li>
          <li>Agents see this line before they touch that kind of code: an alarm is noise only after you have read what fed it.</li>
        </ul>
        <p className="notes__ask"><strong>Ask of your agent:</strong> when it says “this is nothing”, who checks, and do they look at the data or at the explanation?</p>
      </section>

      <section className="notes__end" aria-labelledby="note-end">
        <h2 id="note-end">What the two have in common</h2>
        <p>
          Both times, something reported that all was well, and nothing had made it prove that. When I look at
          an agent system, those are the places I look for first.
        </p>
        <div className="hero-actions">
          <Link to="/work-with-me?from=notes" className="btn btn--primary" onClick={() => track('notes_workwithme_click')}>
            Have me look at yours <span className="btn__arrow" aria-hidden="true">&rarr;</span>
          </Link>
          <Link to="/visual-learning?pull=refuter" className="btn btn--ghost" onClick={() => track('notes_machine_click')}>
            See an agent run without a checker
          </Link>
        </div>
      </section>
    </article>
  );
}

// The bug itself: one line decides whether the guard can hear anything.
function GuardDemo() {
  const [fixed, setFixed] = useState(false);
  const [sent, setSent] = useState(0);
  return (
    <div className="notes__demo">
      <div className="notes__tabs" role="group" aria-label="Version of the check">
        <button type="button" aria-pressed={!fixed} onClick={() => { setFixed(false); setSent(0); }}>As I found it</button>
        <button type="button" aria-pressed={fixed} onClick={() => { setFixed(true); setSent(0); }}>After the fix</button>
      </div>
      <pre><code>{'// simplified\n'}{fixed ? 'event = payload.hook_event_name' : 'event = env.CLAUDE_HOOK_EVENT_NAME   // never set'}{'\n'}{'if (event === "PreToolUse") remind("Verify first")'}</code></pre>
      <div className="notes__send">
        <button type="button" className="btn btn--primary btn--sm" onClick={() => { setSent((n) => n + 1); track('notes_demo_send'); }}>Send it an edit</button>
        <p role="status" key={`${fixed}${sent}`} className={sent ? (fixed ? 'is-ok' : 'is-bad') : ''}>
          {sent === 0 && 'Try it.'}
          {sent > 0 && fixed && 'NEVER TRUST, ALWAYS VERIFY. Did you check what the running system does?'}
          {sent > 0 && !fixed && 'It prints nothing. No error, no warning.'}
        </p>
      </div>
    </div>
  );
}

// 560 lists, one square each. One still had something in it.
function Lists() {
  return (
    <figure className="notes__lists">
      <div role="img" aria-label="560 small squares, one for each stored list. 559 are empty and one is filled.">
        {Array.from({ length: 560 }, (_, n) => <i key={n} className={n === 317 ? 'is-full' : ''} />)}
      </div>
      <figcaption><strong>559 of 560</strong> stored lists were empty. The job that emptied them had reported success.</figcaption>
    </figure>
  );
}
