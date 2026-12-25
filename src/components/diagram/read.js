// Reads a governed diagram back out of its own SVG: the boxes, the groups they sit in, and
// which box each arrow joins. Nothing is written by hand here, so the readable version on
// the page can never say something the checked drawing does not.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'" };
const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? m).trim();
const num = (s, k) => parseFloat(s.match(new RegExp(`\\b${k}="([\\d.-]+)"`))[1]);
const texts = (s) => [...s.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map((m) => plain(m[1])).filter(Boolean);
const groups = (svg, kind) => [...svg.matchAll(new RegExp(`<g class="${kind} ([^"]*)"([^>]*)>([\\s\\S]*?)</g>`, 'g'))]
  .map((m) => ({ cls: m[1], attrs: m[2], body: m[3] }));
const gap = (b, x, y) => Math.max(b.x - x, x - b.x - b.w, 0) + Math.max(b.y - y, y - b.y - b.h, 0);

export function readDiagram(svg) {
  const box = (g) => ({ x: num(g.body, 'x'), y: num(g.body, 'y'), w: num(g.body, 'width'), h: num(g.body, 'height') });
  const zones = groups(svg, 'd-zone').map((g) => ({ ...box(g), name: texts(g.body)[0].replace(/^[①-⑳]\s*/, '') }))
    .sort((a, b) => a.w * a.h - b.w * b.h);
  const all = groups(svg, 'd-node').map((g) => {
    const b = box(g);
    const [name, ...notes] = texts(g.body);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    return {
      ...b, name, notes, id: g.attrs.match(/data-id="([^"]+)"/)[1], kind: g.cls.replace(/^d-/, ''),
      zone: zones.find((z) => gap(z, cx, cy) === 0)?.name ?? '',
    };
  });
  const nearest = (x, y) => all.reduce((best, n) => (gap(n, x, y) < gap(best, x, y) ? n : best));
  const edges = groups(svg, 'd-edge').map((g) => {
    const pts = g.body.match(/points="([^"]+)"/)[1].trim().split(/\s+/).map((p) => p.split(',').map(Number));
    const from = nearest(...pts[0]), to = nearest(...pts.at(-1));
    return { from: from.id, to: to.id, kind: g.cls.replace(/^d-edge-/, ''), label: texts(g.body).join(' '), miss: gap(from, ...pts[0]) + gap(to, ...pts.at(-1)) };
  });
  const parts = all.filter((n) => !n.kind.startsWith('card'));
  const rows = mainPath(parts, edges);
  return { parts, edges, rules: all.length - parts.length, rows, joins: joins(rows, edges) };
}

// The thick arrows are the main path. Lay it out in rows: where it starts, then one arrow
// further each time. An arrow that goes back up is a loop and stays with the box it leaves.
function mainPath(parts, edges) {
  const main = edges.filter((e) => e.kind === 'primary');
  const on = parts.filter((p) => main.some((e) => e.from === p.id || e.to === p.id));
  const depth = new Map(on.filter((p) => !main.some((e) => e.to === p.id)).map((p) => [p.id, 0]));
  if (!depth.size && main.length) depth.set(main[0].from, 0);
  for (let grew = true; grew;) {
    grew = false;
    for (const e of main) if (depth.has(e.from) && !depth.has(e.to)) { depth.set(e.to, depth.get(e.from) + 1); grew = true; }
  }
  const rows = [];
  for (const p of on) if (depth.has(p.id)) (rows[depth.get(p.id)] ??= []).push(p.id);
  return rows;
}

// How each row hangs from the one above, so that no arrow is ever drawn from the wrong box.
//   down    one arrow per box, straight from the box right above it (or the only one above)
//   merge   two boxes above, one below: an arrow under each box that really has one
//   branch  three or more boxes below one: they hang from a shared line, one under the other
//   named   anything else: the arrow says in words where it comes from
export function joins(rows, edges) {
  return rows.map((row, i) => {
    if (!i) return null;
    const above = rows[i - 1];
    const arrows = edges.filter((e) => e.kind === 'primary' && above.includes(e.from) && row.includes(e.to));
    const straight = arrows.every((e) => above.length === 1 || (above.length === row.length && above.indexOf(e.from) === row.indexOf(e.to)));
    let how = 'named';
    if (row.length >= 3 && above.length === 1) how = 'branch';
    else if (row.length <= 2 && straight) how = 'down';
    else if (row.length === 1 && above.length === 2) how = 'merge';
    return { how, arrows };
  });
}
