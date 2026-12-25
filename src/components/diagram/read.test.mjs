import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { readDiagram } from './read.js';

const root = new URL('../../../', import.meta.url);
const posts = readdirSync(new URL('src/pages/blog/', root)).flatMap((f) => {
  const m = readFileSync(new URL(`src/pages/blog/${f}`, root), 'utf8').match(/docs\/diagrams\/(\S+?\.svg)\?raw/);
  return m ? [[f, readFileSync(new URL(`docs/diagrams/${m[1]}`, root), 'utf8')]] : [];
});

test('there are diagrams to read', () => assert.ok(posts.length >= 15));
for (const [post, svg] of posts) {
  test(`${post}: the readable path says what the drawing says`, () => {
    const d = readDiagram(svg);
    assert.equal(d.parts.length + d.rules, svg.match(/<g class="d-node /g).length, 'every box is read');
    assert.equal(d.edges.length, svg.match(/<g class="d-edge /g).length, 'every arrow is read');
    for (const e of d.edges) assert.ok(e.miss < 1, `arrow "${e.label}" ends on a box`);
    const on = d.rows.flat();
    assert.equal(new Set(on).size, on.length, 'no box twice');
    for (const e of d.edges.filter((x) => x.kind === 'primary')) assert.ok(on.includes(e.from) && on.includes(e.to), `"${e.label}" is on the path`);
    assert.ok(d.rows.length >= 2 && d.rows.length <= 8, `${d.rows.length} rows`);
    // Every main arrow is drawn once, or shown as a way back. A plain arrow may only leave the
    // box right above it; any other says in words where it comes from.
    const row = (id) => d.rows.findIndex((r) => r.includes(id));
    const drawn = d.joins.flatMap((j) => j?.arrows ?? []);
    const main = d.edges.filter((e) => e.kind === 'primary');
    assert.equal(drawn.length + main.filter((e) => row(e.to) <= row(e.from)).length, main.length, 'every main arrow is accounted for');
    d.joins.forEach((j, i) => {
      for (const e of j?.arrows ?? []) {
        const above = d.rows[i - 1], here = d.rows[i];
        if (j.how === 'down') assert.ok(above.length === 1 || above.indexOf(e.from) === here.indexOf(e.to), `"${e.label}" leaves the right box`);
        if (j.how === 'branch') assert.equal(above.length, 1);
        if (j.how === 'merge') assert.deepEqual([above.length, here.length], [2, 1]);
      }
    });
    // Every box can be reached by tapping from one to the next, or it is only in the full drawing.
    const seen = new Set(on);
    for (let n = -1; n !== seen.size;) { n = seen.size; for (const e of d.edges) if (seen.has(e.from) || seen.has(e.to)) { seen.add(e.from); seen.add(e.to); } }
    assert.deepEqual(d.parts.filter((p) => !seen.has(p.id)).map((p) => p.name), [], 'no box is out of reach');
  });
}
