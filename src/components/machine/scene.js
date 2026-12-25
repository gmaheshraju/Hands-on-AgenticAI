import {
  WebGLRenderer, Scene, OrthographicCamera, Group, Mesh, Color, Vector3, Vector2, Raycaster, Shape,
  ExtrudeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, BoxGeometry, PlaneGeometry, EdgesGeometry,
  MeshLambertMaterial, MeshBasicMaterial, BufferAttribute, BufferGeometry, BackSide, DirectionalLight, HemisphereLight,
  PCFShadowMap, SRGBColorSpace,
} from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PARTS } from './parts';
import { KIND_COLOR, GROUP_COLOR } from './palette';

// The machine. Loaded with import() once the page is interactive.
//
// show(event) is the only way anything here moves: the scene holds no simulation state
// of its own. The draw loop runs while something is moving and stops when it settles.

const CREAM = '#F3EBDB', PAPER = '#FFFDF7', STONE = '#DCD0BB', DARK = '#3B3835';
const OK = '#3E9A5F', BAD = '#D23B2E', ORANGE = '#E05A2B';
const YAW = 0.62, PITCH = 0.62;
const TANK = { x: -4.2, z: 0, h: 3.1, w: 1.9 };

// ── The track: a rounded rectangle, clockwise from the tank.
const LX = 4.2, LZ = 2.4, LR = 1.3;
function trackPoint(d) {
  const sx = 2 * (LX - LR), sz = 2 * (LZ - LR), arc = (Math.PI / 2) * LR;
  const total = 2 * sx + 2 * sz + 4 * arc;
  let s = ((d % total) + total) % total;
  const corner = (cx, cz, from) => { const a = from + (s / arc) * (Math.PI / 2); return [cx + Math.cos(a) * LR, cz + Math.sin(a) * LR]; };
  if (s < sz / 2) return [-LX, -s];
  s -= sz / 2; if (s < arc) return corner(-LX + LR, -LZ + LR, Math.PI);
  s -= arc; if (s < sx) return [-LX + LR + s, -LZ];
  s -= sx; if (s < arc) return corner(LX - LR, -LZ + LR, -Math.PI / 2);
  s -= arc; if (s < sz) return [LX, -LZ + LR + s];
  s -= sz; if (s < arc) return corner(LX - LR, LZ - LR, 0);
  s -= arc; if (s < sx) return [LX - LR - s, LZ];
  s -= sx; if (s < arc) return corner(-LX + LR, LZ - LR, Math.PI / 2);
  s -= arc; return [-LX, LZ - LR - s];
}
const TRACK = 2 * 2 * (LX - LR) + 2 * 2 * (LZ - LR) + 2 * Math.PI * LR;
function nearest(x, z) {
  let best = 0, bd = 1e9;
  for (let d = 0; d < TRACK; d += 0.05) {
    const [a, b] = trackPoint(d);
    const q = (a - x) ** 2 + (b - z) ** 2;
    if (q < bd) { bd = q; best = d; }
  }
  return best;
}

// Where each part stands, how big its socket is, and how high its label sits.
const SPOT = {
  context: { x: TANK.x, z: TANK.z, top: 3.3 },
  model: { x: -0.6, z: -2.4, top: 2.9 },
  evals: { x: -8.2, z: 1.2, w: 2.2, d: 2.6, top: 1.9 },
  skills: { x: 2.7, z: -5.1, w: 2.6, d: 1.5, top: 2.3 },
  cache: { x: -6.1, z: 0.5, w: 1.1, d: 1.5, top: 1.7 },
  compaction: { x: TANK.x, z: TANK.z, w: 3.3, d: 3.3, top: 4.75 },
  gate: { x: 2.7, z: -2.4, w: 0.9, d: 2.3, top: 1.9 },
  approval: { x: 7, z: -4.4, w: 2.5, d: 1.6, top: 1.9 },
  tools: { x: 6.9, z: -0.4, w: 3.2, d: 2.2, top: 1.5 },
  subagent: { x: 6.9, z: 4, w: 2.7, d: 1.7, top: 2 },
  checkpoint: { x: 3.1, z: 4.5, w: 1.9, d: 1.6, top: 1.2 },
  refuter: { x: 1.5, z: 0.5, w: 1.9, d: 1.5, top: 2.2 },
  stop: { x: 0.2, z: 3.7, w: 1, d: 1, top: 2.5 },
  trace: { x: -2.3, z: 4.9, w: 2, d: 1.4, top: 1.3 },
  memgate: { x: -5.8, z: 4.9, w: 2.4, d: 1.7, top: 1.8 },
};

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x) => Math.min(1, Math.max(0, x));

export function createMachine({ canvas, container, labels, onPick, canFollow = true }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const hemi = new HemisphereLight(0xffffff, 0xe6d8c2, 2.1);
  const sun = new DirectionalLight(0xfff3e0, 1.9);
  sun.position.set(-7, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun);

  const bin = [];
  const keep = (x) => { bin.push(x); return x; };

  // ── Ink outline: every solid gets a back-face hull pushed out along its smoothed
  // normals (the silhouette) and thin lines on its creases.
  const inkColor = new Color('#2A2622');
  const hullMat = keep(new MeshBasicMaterial({ color: inkColor, side: BackSide }));
  hullMat.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec3 smoothN;\n${s.vertexShader}`.replace('#include <begin_vertex>', 'vec3 transformed = position + smoothN * 0.035;');
  };
  const creaseMat = keep(new LineMaterial({ color: inkColor, linewidth: 1.1 }));

  function addSmoothNormals(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal;
    const pa = p.array, na = n.array;
    const sum = new Map();
    const pack = (x, y, z, s) => (Math.round(x * s) + 32768) * 4294967296 + (Math.round(y * s) + 32768) * 65536 + Math.round(z * s) + 32768;
    const at = new Array(p.count);
    for (let i = 0; i < p.count * 3; i += 3) {
      const id = pack(pa[i], pa[i + 1], pa[i + 2], 1000);
      let v = sum.get(id);
      if (!v) sum.set(id, v = { seen: [], x: 0, y: 0, z: 0 });
      at[i / 3] = v;
      // Count each face direction once, so a corner points straight out of the corner.
      const dir = pack(na[i], na[i + 1], na[i + 2], 50);
      if (!v.seen.includes(dir)) { v.seen.push(dir); v.x += na[i]; v.y += na[i + 1]; v.z += na[i + 2]; }
    }
    const out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const v = at[i];
      const l = Math.hypot(v.x, v.y, v.z) || 1;
      out[i * 3] = v.x / l; out[i * 3 + 1] = v.y / l; out[i * 3 + 2] = v.z / l;
    }
    geo.setAttribute('smoothN', new BufferAttribute(out, 3));
  }

  const paintMat = keep(new MeshLambertMaterial({ vertexColors: true }));
  const mats = new Map();
  const mat = (c) => {
    if (!mats.has(c)) mats.set(c, keep(new MeshLambertMaterial({ color: c })));
    return mats.get(c);
  };

  function solid(parent, geo, color, [x, y, z] = [0, 0, 0], { own = false, live = own, crease = true, shadow = true, hull = true } = {}) {
    const m = new Mesh(geo, own ? keep(new MeshLambertMaterial({ color })) : mat(color));
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    if (hull) {
      if (!geo.attributes.smoothN) addSmoothNormals(geo);
      const h = new Mesh(geo, hullMat);
      h.raycast = () => {};
      m.add(h);
    }
    if (crease) {
      if (geo.userData.creases === undefined) {
        const e = new EdgesGeometry(geo, 40);
        geo.userData.creases = e.attributes.position.count ? keep(new LineSegmentsGeometry().fromEdgesGeometry(e)) : null;
        e.dispose();
      }
      if (geo.userData.creases) {
        const l = new LineSegments2(geo.userData.creases, creaseMat);
        l.raycast = () => {};
        m.add(l);
      }
    }
    m.userData.bake = !live && { color, crease: crease && geo.userData.creases, hull };
    parent.add(m);
    return m;
  }

  // Merge everything in a group that never moves on its own into one body, one outline
  // and one set of creases. This is what keeps it smooth on a phone.
  function bake(group) {
    const list = group.children.filter((c) => c.userData.bake);
    if (list.length < 2) return;
    const bodies = [], hulls = [], lines = [];
    const c = new Color(), v3 = new Vector3();
    for (const m of list) {
      const { color, crease, hull } = m.userData.bake;
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      const smooth = g.attributes.smoothN;
      g.deleteAttribute('uv');
      g.deleteAttribute('smoothN');
      g.clearGroups();
      g.applyMatrix4(m.matrix);
      if (hull) {
        const h = new BufferGeometry();
        h.setAttribute('position', g.attributes.position.clone());
        for (let i = 0; i < smooth.count; i++) { v3.fromBufferAttribute(smooth, i).transformDirection(m.matrix); smooth.setXYZ(i, v3.x, v3.y, v3.z); }
        h.setAttribute('smoothN', smooth);
        hulls.push(h);
      }
      c.set(color);
      const col = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
      g.setAttribute('color', new BufferAttribute(col, 3));
      bodies.push(g);
      if (crease) {
        const s = crease.attributes.instanceStart, e = crease.attributes.instanceEnd;
        for (let i = 0; i < s.count; i++) {
          v3.fromBufferAttribute(s, i).applyMatrix4(m.matrix); lines.push(v3.x, v3.y, v3.z);
          v3.fromBufferAttribute(e, i).applyMatrix4(m.matrix); lines.push(v3.x, v3.y, v3.z);
        }
      }
      group.remove(m);
    }
    const body = new Mesh(keep(mergeGeometries(bodies)), paintMat);
    body.castShadow = body.receiveShadow = true;
    group.add(body);
    if (hulls.length) { const h = new Mesh(keep(mergeGeometries(hulls)), hullMat); h.raycast = () => {}; group.add(h); }
    if (lines.length) { const l = new LineSegments2(keep(new LineSegmentsGeometry().setPositions(lines)), creaseMat); l.raycast = () => {}; group.add(l); }
    for (const g of [...bodies, ...hulls]) g.dispose();
  }

  // Same shape, same geometry: 20 identical pegs share one buffer.
  const shapes = new Map();
  const shared = (key, make) => {
    if (!shapes.has(key)) shapes.set(key, keep(make()));
    return shapes.get(key);
  };
  const block = (w, h, d) => shared(`b${w},${h},${d}`, () => new BoxGeometry(w, h, d));
  const ball = (r, a, b) => shared(`s${r},${a}`, () => new SphereGeometry(r, a, b));

  // A slab with rounded vertical corners, sitting on y = 0.
  const slab = (w, h, d, r = 0.12) => shared(`r${w},${h},${d},${r}`, () => {
    const s = new Shape();
    const x = w / 2, y = d / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const rod = (r, h, seg = 24) => shared(`c${r},${h},${seg}`, () => new CylinderGeometry(r, r, h, seg).translate(0, h / 2, 0));

  // ── The table and the track.
  const plate = solid(scene, slab(19.4, 0.5, 12.6, 0.9), CREAM, [0, -0.5, 0], { own: true });
  plate.castShadow = false;
  const floorMat = keep(new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.07, depthWrite: false }));
  const floorShadow = new Mesh(keep(new PlaneGeometry(19.8, 13)), floorMat);
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.set(0.3, -0.6, 0.4);
  scene.add(floorShadow);

  const ribbon = (width) => {
    const outer = new Shape(), pts = 180;
    const side = (o) => Array.from({ length: pts }, (_, i) => {
      const d = (i / pts) * TRACK;
      const [x, z] = trackPoint(d);
      const [x2, z2] = trackPoint(d + 0.02);
      const l = Math.hypot(x2 - x, z2 - z) || 1;
      return new Vector2(x + (-(z2 - z) / l) * o, -(z + ((x2 - x) / l) * o));
    });
    outer.setFromPoints(side(-width / 2));
    const hole = new Shape(side(width / 2).reverse());
    outer.holes.push(hole);
    return outer;
  };
  const trackGeo = keep(new ExtrudeGeometry(ribbon(0.95), { depth: 0.12, bevelEnabled: false }));
  trackGeo.rotateX(-Math.PI / 2);
  const track = solid(scene, trackGeo, STONE, [0, 0, 0], { own: true, hull: false });
  track.castShadow = false;
  const tieMat = mat('#B9AA90');
  const tieGeo = new BoxGeometry(0.07, 0.02, 0.6);
  const ties = [];
  for (let i = 0; i < 52; i++) {
    const d = (i / 52) * TRACK;
    const [x, z] = trackPoint(d), [x2, z2] = trackPoint(d + 0.05);
    ties.push(tieGeo.clone().rotateY(-Math.atan2(z2 - z, x2 - x)).translate(x, 0.13, z));
  }
  scene.add(new Mesh(keep(mergeGeometries(ties)), tieMat));

  // Short side rails joining the off-track stations to the loop.
  for (const id of ['skills', 'approval', 'subagent', 'memgate', 'refuter', 'checkpoint', 'tools', 'evals']) {
    const s = SPOT[id];
    const [x, z] = id === 'evals' ? [TANK.x - 1, 0.6] : trackPoint(nearest(s.x, s.z));
    const len = Math.hypot(s.x - x, s.z - z);
    const g = new BoxGeometry(len, 0.03, 0.16);
    const m = new Mesh(keep(g), tieMat);
    m.position.set((s.x + x) / 2, 0.02, (s.z + z) / 2);
    m.rotation.y = -Math.atan2(s.z - z, s.x - x);
    m.receiveShadow = true;
    scene.add(m);
  }

  // ── Sockets: what stays on the table when a part is gone.
  const parts = {};
  for (const p of PARTS) {
    const s = SPOT[p.id];
    const socket = solid(scene, slab(s.w, 0.06, s.d, 0.16), STONE, [s.x, 0, s.z], { own: true, hull: false, shadow: false });
    socket.userData.part = p.id;
    const g = new Group();
    g.position.set(s.x, 0.06, s.z);
    g.userData.part = p.id;
    scene.add(g);
    parts[p.id] = { g, socket, out: 0, want: 0, color: GROUP_COLOR[p.group] };
  }
  const G = (id) => parts[id].g;
  const C = (id) => parts[id].color;

  // ── Context tank.
  const tank = new Group();
  tank.position.set(TANK.x, 0.12, TANK.z);
  scene.add(tank);
  solid(tank, slab(TANK.w + 0.35, 0.16, TANK.w + 0.35, 0.2), DARK);
  const glass = new Mesh(slab(TANK.w, TANK.h, TANK.w, 0.12), keep(new MeshLambertMaterial({ color: '#CFE3E6', transparent: true, opacity: 0.2, depthWrite: false })));
  glass.position.y = 0.16;
  glass.renderOrder = 5;
  tank.add(glass);
  const glassEdge = new LineSegments2(keep(new LineSegmentsGeometry().fromEdgesGeometry(keep(new EdgesGeometry(keep(new BoxGeometry(TANK.w, TANK.h, TANK.w)), 20)))), creaseMat);
  glassEdge.position.y = 0.16 + TANK.h / 2;
  tank.add(glassEdge);
  const layerGeo = keep(new BoxGeometry(TANK.w - 0.14, 1, TANK.w - 0.14));
  const layers = Array.from({ length: 14 }, () => {
    const m = new Mesh(layerGeo, keep(new MeshLambertMaterial({ color: '#fff' })));
    m.visible = false;
    tank.add(m);
    return { m, y: 0, h: 0, ty: 0, th: 0 };
  });

  // ── Model: a dark block the track runs through, with a glowing eye.
  const model = new Group();
  model.position.set(SPOT.model.x, 0.12, SPOT.model.z);
  scene.add(model);
  solid(model, slab(2.5, 1.7, 2, 0.3), DARK);
  solid(model, slab(2.1, 0.16, 1.6, 0.25), STONE, [0, 1.7, 0]);
  const eyeMat = keep(new MeshLambertMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.2 }));
  const eye = solid(model, ball(0.58, 32, 20), ORANGE, [0, 2.02, 0], { crease: false, live: true });
  eye.material = eyeMat;
  for (let i = 0; i < 5; i++) solid(model, block(0.16, 0.7, 0.06), i % 2 ? ORANGE : STONE, [-0.72 + i * 0.36, 0.85, 1.02], { hull: false, crease: false, shadow: false });

  // ── Parts.
  const evals = G('evals');
  solid(evals, slab(1.9, 0.5, 2.3), PAPER);
  const pegs = [];
  for (let i = 0; i < 20; i++) pegs.push(solid(evals, rod(0.13, 0.2, 14), STONE, [-0.6 + (i % 4) * 0.4, 0.5, -0.8 + Math.floor(i / 4) * 0.4], { own: true, crease: false }));

  const skills = G('skills');
  solid(skills, slab(2.3, 2, 1.1, 0.08), C('skills'));
  const drawers = [];
  for (let i = 0; i < 6; i++) {
    const d = new Group();
    d.position.set(i % 2 ? 0.55 : -0.55, 0.14 + Math.floor(i / 2) * 0.61, 0.1);
    solid(d, slab(0.98, 0.52, 0.95, 0.04), PAPER);
    solid(d, block(0.34, 0.09, 0.1), DARK, [0, 0.27, 0.52], { hull: false, crease: false });
    solid(d, slab(0.7, 0.1, 0.6, 0.03), KIND_COLOR.manual, [0, 0.48, 0], { hull: false });
    skills.add(d);
    drawers.push(d);
  }

  const cache = G('cache');
  solid(cache, slab(0.85, 1.35, 1.25, 0.1), C('cache'));
  for (let i = 0; i < 4; i++) solid(cache, block(0.5, 0.05, 1.27), DARK, [0, 0.3 + i * 0.26, 0], { hull: false, crease: false });
  const cacheLamp = solid(cache, rod(0.13, 0.12, 16), STONE, [0, 1.35, 0], { own: true, crease: false });

  const press = G('compaction');
  // One column behind the tank with an arm over it, so nothing stands in front of the glass.
  solid(press, slab(0.5, 4.1, 0.5, 0.08), C('compaction'), [-1.3, 0, -1.3]);
  const beam = solid(press, slab(2.6, 0.36, 0.55, 0.12), C('compaction'), [-0.6, 4.1, -0.6]);
  beam.rotation.y = -Math.PI / 4;
  const ram = new Group();
  solid(ram, rod(0.17, 1.7, 18), STONE, [0, 0.1, 0], { crease: false });
  solid(ram, slab(1.6, 0.18, 1.6, 0.1), DARK);
  press.add(ram);

  const gate = G('gate');
  for (const z of [-0.85, 0.85]) solid(gate, slab(0.36, 1.35, 0.36, 0.06), PAPER, [0, 0, z]);
  const lampOk = solid(gate, ball(0.15, 16, 12), STONE, [0, 1.5, 0.85], { own: true, crease: false });
  const arm = new Group();
  arm.position.set(0, 1.05, -0.85);
  for (let i = 0; i < 5; i++) solid(arm, block(0.15, 0.2, 0.33), i % 2 ? PAPER : C('gate'), [0.02, 0, 0.17 + i * 0.33], { crease: false });
  gate.add(arm);

  const approval = G('approval');
  solid(approval, slab(2.2, 0.16, 1.3, 0.1), C('approval'), [0, 0.72, 0]);
  for (const [x, z] of [[-0.9, -0.45], [0.9, -0.45], [-0.9, 0.45], [0.9, 0.45]]) solid(approval, block(0.16, 0.72, 0.16), DARK, [x, 0.36, z], { crease: false });
  solid(approval, slab(0.95, 0.04, 0.75, 0.04), PAPER, [-0.35, 0.88, 0.05]);
  const mark = solid(approval, rod(0.24, 0.02, 24), OK, [-0.35, 0.92, 0.05], { hull: false, crease: false, live: true });
  const stamp = new Group();
  stamp.position.set(0.65, 0.88, 0);
  solid(stamp, rod(0.27, 0.16, 20), DARK);
  solid(stamp, rod(0.09, 0.42, 14), STONE, [0, 0.16, 0], { crease: false });
  solid(stamp, ball(0.18, 16, 12), C('approval'), [0, 0.68, 0], { crease: false });
  approval.add(stamp);

  // The tool bench: one object per tool the job can reach for.
  const bench = G('tools');
  solid(bench, slab(3, 0.4, 2, 0.12), C('tools'));
  const toolSpots = [[-1, -0.5], [0, -0.5], [1, -0.5], [-1, 0.5], [0, 0.5], [1, 0.5]];
  const tools = toolSpots.map(([x, z], i) => {
    const t = new Group();
    t.position.set(x, 0.4, z);
    solid(t, slab(0.8, 0.07, 0.8, 0.1), PAPER, [0, 0, 0], { hull: false });
    if (i === 0) { solid(t, slab(0.42, 0.62, 0.1, 0.04), PAPER, [0, 0.07, 0]); for (let j = 0; j < 3; j++) solid(t, block(0.28, 0.05, 0.02), DARK, [0, 0.24 + j * 0.14, 0.06], { hull: false, crease: false }); }
    if (i === 1) { solid(t, slab(0.62, 0.4, 0.1, 0.03), KIND_COLOR.mail, [0, 0.1, 0]); solid(t, block(0.2, 0.12, 0.02), PAPER, [0, 0.3, 0.06], { hull: false, crease: false }); }
    if (i === 2) for (let j = 0; j < 3; j++) solid(t, slab(0.52 - j * 0.05, 0.14, 0.42, 0.03), [KIND_COLOR.result, KIND_COLOR.manual, KIND_COLOR.summary][j], [0, 0.07 + j * 0.14, 0]);
    if (i === 3) { solid(t, slab(0.5, 0.46, 0.5, 0.02), '#C99A62', [0, 0.07, 0]); solid(t, block(0.12, 0.02, 0.51), PAPER, [0, 0.54, 0], { hull: false, crease: false }); }
    if (i === 4) for (let j = 0; j < 3; j++) solid(t, rod(0.26, 0.15, 24), j === 1 ? STONE : KIND_COLOR.base, [0, 0.07 + j * 0.17, 0]);
    if (i === 5) for (let j = 0; j < 4; j++) solid(t, rod(0.22, 0.08, 24), '#E8B93C', [0, 0.07 + j * 0.09, 0]);
    bench.add(t);
    return { t, y: 0 };
  });

  const sub = G('subagent');
  solid(sub, slab(2.5, 0.14, 1.5, 0.14), DARK);
  solid(sub, slab(0.85, 0.75, 0.85, 0.12), C('subagent'), [-0.65, 0.14, 0]);
  const subEyeMat = keep(new MeshLambertMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.1 }));
  solid(sub, ball(0.26, 20, 14), ORANGE, [-0.65, 1.02, 0], { crease: false, live: true }).material = subEyeMat;
  const subGlass = new Mesh(slab(0.9, 1.4, 0.9, 0.06), glass.material);
  subGlass.position.set(0.6, 0.14, 0);
  subGlass.renderOrder = 5;
  sub.add(subGlass);
  const subEdge = new LineSegments2(keep(new LineSegmentsGeometry().fromEdgesGeometry(keep(new EdgesGeometry(keep(new BoxGeometry(0.9, 1.4, 0.9)))))), creaseMat);
  subEdge.position.set(0.6, 0.84, 0);
  sub.add(subEdge);
  const subFillGeo = keep(new BoxGeometry(0.8, 1, 0.8));
  subFillGeo.translate(0, 0.5, 0);
  const subFill = new Mesh(subFillGeo, mat(KIND_COLOR.result));
  subFill.position.set(0.6, 0.15, 0);
  sub.add(subFill);

  const check = G('checkpoint');
  solid(check, slab(1.6, 0.35, 1.3, 0.12), C('checkpoint'));
  const disc = new Group();
  disc.position.set(-0.12, 0.35, 0);
  solid(disc, rod(0.5, 0.1, 36), DARK);
  solid(disc, rod(0.17, 0.12, 20), PAPER, [0, 0.01, 0], { hull: false });
  solid(disc, block(0.2, 0.02, 0.05), ORANGE, [0.33, 0.11, 0], { hull: false, crease: false });
  check.add(disc);
  solid(check, rod(0.09, 0.4, 12), STONE, [0.62, 0.35, -0.4], { crease: false });
  const needle = solid(check, block(0.09, 0.07, 0.75), STONE, [0.5, 0.72, -0.1], { crease: false, live: true });

  const refuter = G('refuter');
  solid(refuter, slab(1.6, 0.22, 1.2, 0.12), C('refuter'));
  solid(refuter, rod(0.1, 0.8, 14), STONE, [0, 0.22, 0], { crease: false });
  const lens = new Group();
  lens.position.set(0, 1.42, 0);
  lens.rotation.y = YAW;
  solid(lens, keep(new TorusGeometry(0.5, 0.1, 14, 40)), C('refuter'), [0, 0, 0], { crease: false });
  const lensMat = keep(new MeshLambertMaterial({ color: '#DDEBF0', transparent: true, opacity: 0.6, emissive: '#000000' }));
  const lensGlass = new Mesh(keep(new CylinderGeometry(0.46, 0.46, 0.04, 36)), lensMat);
  lensGlass.rotation.x = Math.PI / 2;
  lens.add(lensGlass);
  refuter.add(lens);

  const stop = G('stop');
  solid(stop, slab(0.75, 0.16, 0.75, 0.1), DARK);
  solid(stop, rod(0.08, 1.2, 14), STONE, [0, 0.16, 0], { crease: false });
  solid(stop, slab(0.52, 1.05, 0.4, 0.14), DARK, [0, 1.25, 0]);
  const lampStop = solid(stop, ball(0.16, 18, 12), '#5E5048', [0, 2.02, 0.19], { own: true, crease: false });
  const lampGo = solid(stop, ball(0.16, 18, 12), '#5E5048', [0, 1.57, 0.19], { own: true, crease: false });

  const trace = G('trace');
  solid(trace, slab(1.6, 0.75, 1, 0.12), C('trace'));
  solid(trace, block(1.1, 0.06, 0.16), DARK, [0.1, 0.76, 0.1], { hull: false, crease: false });
  const traceLamp = solid(trace, ball(0.1, 14, 10), STONE, [-0.6, 0.8, 0.3], { own: true, crease: false });
  const tapeGeo = keep(new BoxGeometry(1, 0.03, 0.7));
  tapeGeo.translate(0.5, 0, 0);
  const tape = new Mesh(tapeGeo, mat(PAPER));
  tape.position.set(0.8, 0.3, 0);
  tape.castShadow = true;
  trace.add(tape);

  const mem = G('memgate');
  solid(mem, slab(2.1, 1.05, 1.2, 0.1), C('memgate'));
  solid(mem, block(1.1, 0.03, 0.18), DARK, [0, 1.06, 0], { hull: false, crease: false });
  solid(mem, slab(1.7, 0.5, 0.06, 0.02), PAPER, [0, 0.28, 0.6], { hull: false });
  const noteGood = solid(mem, slab(0.42, 0.52, 0.05, 0.02), OK, [-0.28, 1.4, 0], { live: true });
  const noteBad = solid(mem, slab(0.42, 0.52, 0.05, 0.02), BAD, [0.32, 1.4, 0], { live: true });

  // ── The job ticket, the goal card that can fall out, and things that leave.
  const ticket = new Group();
  scene.add(ticket);
  solid(ticket, slab(0.62, 0.16, 0.5, 0.1), DARK);
  solid(ticket, slab(0.5, 0.62, 0.09, 0.03), PAPER, [0, 0.16, 0]);
  solid(ticket, block(0.34, 0.12, 0.02), ORANGE, [0, 0.62, 0.05], { hull: false, crease: false });
  solid(ticket, block(0.34, 0.05, 0.02), DARK, [0, 0.45, 0.05], { hull: false, crease: false });

  const goalCard = solid(scene, slab(1.1, 0.08, 0.8, 0.06), KIND_COLOR.goal, [0, 0, 0]);
  goalCard.visible = false;
  const courier = solid(scene, ball(0.17, 18, 12), ORANGE, [0, 0, 0], { crease: false });
  courier.visible = false;
  const flyers = Array.from({ length: 6 }, () => {
    const coin = solid(scene, rod(0.25, 0.09, 24), '#E8B93C', [0, -5, 0]);
    const box = solid(scene, slab(0.34, 0.42, 0.06, 0.03), KIND_COLOR.mail, [0, -5, 0]);
    coin.visible = box.visible = false;
    return { coin, box };
  });

  for (const g of [tank, model, ram, arm, stamp, disc, lens, ticket, ...drawers, ...tools.map((x) => x.t), ...Object.values(parts).map((x) => x.g)]) bake(g);

  const tint = new Color(ORANGE), socketColor = new Color(STONE);

  // ── State: a value and a target for everything that can move.
  const v = { press: 0, drawer: 0, arm: 0, stamp: 0, sub: 0, think: 0, tape: 0.05, fell: 0, goodIn: 0, badIn: 0, badOff: 0 };
  const want = { ...v };
  let ticketFrom = 0, ticketTo = 0, ticketAt = 0;
  let current = null, pending = null, k = 1, ms = 1, spin = 0, selected = null;
  let yaw = 0, yawWant = 0;
  const look = new Vector3(), lookWant = new Vector3();
  let follow = false, zoom = 1;

  const lampColor = (m, c, on) => { m.material.color.set(c); m.material.emissive?.set(on ? c : '#000'); if (on) m.material.emissiveIntensity = 0.6; };

  function applyEffects(e) {
    const fx = e.fx || {};
    want.press = fx.press ? 1 : 0;
    want.drawer = fx.drawer ? 1 : 0;
    want.arm = fx.arm === 'open' ? 1 : 0;
    want.stamp = fx.stamp ? 1 : 0;
    want.sub = fx.sub ?? (e.at === 'subagent' ? v.sub : 0);
    want.think = e.at === 'model' && !fx.dark ? 1 : 0;
    want.tape = 0.05 + Math.min(1, e.n / 26) * 4.2;
    want.fell = e.goalLost ? 1 : 0;
    want.goodIn = fx.notes ? 1 : 0;
    want.badIn = fx.notes === 'both' ? 1 : 0;
    want.badOff = fx.notes === 'one' ? 1 : 0;
    const dark = Boolean(fx.dark);
    eyeMat.color.set(dark ? '#4A4542' : ORANGE);
    eyeMat.emissive.set(dark ? '#000' : ORANGE);
    lampColor(lampOk, fx.arm === 'open' ? OK : fx.arm === 'shut' ? BAD : STONE, Boolean(fx.arm));
    lampColor(lampStop, fx.signal === 'stop' ? BAD : '#5E5048', fx.signal === 'stop');
    lampColor(lampGo, fx.signal !== 'stop' && e.n > 0 ? OK : '#5E5048', fx.signal !== 'stop' && e.n > 0);
    lampColor(traceLamp, OK, true);
    lampColor(cacheLamp, e.calls > 1 ? OK : STONE, e.calls > 1);
    lensMat.color.set(fx.lens === 'bad' ? BAD : '#DDEBF0');
    lensMat.emissive.set(fx.lens === 'bad' ? BAD : '#000');
    lensMat.emissiveIntensity = 0.35;
    mark.visible = Boolean(fx.stamp);
    pegs.forEach((p, i) => p.material.color.set(!fx.pegs && e.n === 0 ? STONE : [6, 11, 17].includes(i) ? BAD : OK));
    tools.forEach((t, i) => { t.want = fx.tool === i ? 1 : 0; });

    // Tank layers: neighbours of the same kind share one block; heights are to scale.
    const runs = [];
    for (const c of e.ctx) {
      const last = runs.at(-1);
      if (last && last.kind === c.kind) last.tok += c.tok;
      else runs.push({ kind: c.kind, tok: c.tok });
    }
    let y = 0.18;
    const scale = (TANK.h - 0.06) / (current.windowK * 1000);
    layers.forEach((l, i) => {
      const r = runs[i];
      const h = r ? Math.max(0.02, r.tok * scale) : 0;
      if (r) l.m.material.color.set(KIND_COLOR[r.kind]);
      l.ty = y; l.th = h;
      y += h;
    });
  }

  function show(e, { ms: dur = 1800, animate = true, windowK = 32 } = {}) {
    current = { e, windowK };
    const s = SPOT[e.at];
    const onTrack = e.at === 'evals' ? 0 : nearest(s.x, s.z);
    ticketFrom = ticketAt;
    let dist = (((onTrack - (ticketAt % TRACK)) % TRACK) + TRACK) % TRACK;
    if (dist > TRACK - 0.1) dist = 0;
    ticketTo = ticketFrom + dist;
    ms = Math.max(1, dur);
    lookWant.set(s.x * 0.8, 0.8, s.z * 0.8);
    if (animate) {
      k = 0;
      pending = e;
      want.think = 0;
    } else {
      k = 1; pending = null;
      ticketAt = ticketTo;
      applyEffects(e);
      settle();
    }
    wake();
  }

  function settle() {
    Object.assign(v, want);
    for (const l of layers) { l.y = l.ty; l.h = l.th; }
    for (const t of tools) t.y = t.want || 0;
    for (const p of Object.values(parts)) p.out = p.want;
    look.copy(lookWant);
    yaw = yawWant;
  }

  // ── Camera and labels.
  let W = 0, H = 0;
  const tmp = new Vector3();
  function placeCamera() {
    const a = YAW + yaw;
    const c = follow ? look : tmp.set(0, 0.8, 0);
    camera.position.set(c.x + Math.sin(a) * Math.cos(PITCH) * 40, c.y + Math.sin(PITCH) * 40, c.z + Math.cos(a) * Math.cos(PITCH) * 40);
    camera.lookAt(c.x, c.y, c.z);
    camera.updateMatrixWorld();
  }
  function fit() {
    // Size the view to the table's projected bounds, so it fills any aspect ratio.
    const ca = Math.cos(YAW), sa = Math.sin(YAW);
    const halfW = 9.7 * ca + 6.3 * sa + 0.4;
    const halfH = (9.7 * sa + 6.3 * ca) * Math.sin(PITCH) + 1.75;
    const s = Math.max(halfW / (W / 2), halfH / (H / 2)) / zoom;
    camera.left = -(W / 2) * s; camera.right = (W / 2) * s;
    camera.top = (H / 2) * s; camera.bottom = -(H / 2) * s;
    camera.updateProjectionMatrix();
  }
  function placeLabels() {
    for (const [id, el] of Object.entries(labels)) {
      if (!el) continue;
      const s = SPOT[id];
      tmp.set(s.x, s.top + 0.12, s.z).project(camera);
      el.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px, ${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ── One frame. Returns true while anything is still moving.
  function frame(dt) {
    let moving = false;
    const toward = (a, b, rate) => {
      const n = a + (b - a) * (1 - Math.exp(-dt * rate));
      if (Math.abs(b - n) < 0.002) return b;
      moving = true;
      return n;
    };

    if (k < 1) {
      k = Math.min(1, k + (dt * 1000) / ms);
      moving = true;
      ticketAt = ticketFrom + (ticketTo - ticketFrom) * ease(clamp(k / 0.42));
      if (pending && k > (ticketTo - ticketFrom < 0.1 ? 0.12 : 0.4)) { applyEffects(pending); pending = null; }
    }
    for (const key of Object.keys(v)) v[key] = toward(v[key], want[key], key === 'fell' ? 3.5 : 9);
    yaw = toward(yaw, yawWant, 10);
    look.lerp(lookWant, 1 - Math.exp(-dt * 4));
    if (follow && look.distanceTo(lookWant) > 0.02) moving = true;

    const [tx, tz] = trackPoint(ticketAt);
    const [nx, nz] = trackPoint(ticketAt + 0.1);
    ticket.position.set(tx, 0.14, tz);
    ticket.rotation.y = -Math.atan2(nz - tz, nx - tx) + Math.PI / 2;

    // A small ball carries the message out to stations that sit off the track.
    const at = current?.e.at;
    const off = at && ['skills', 'approval', 'subagent', 'refuter', 'memgate', 'tools', 'checkpoint'].includes(at) && !(parts[at] && parts[at].want);
    const q = clamp((k - 0.36) / 0.5);
    courier.visible = Boolean(off && q > 0 && q < 1);
    if (courier.visible) {
      const s = SPOT[at];
      const there = q < 0.5 ? ease(q * 2) : ease(2 - q * 2);
      courier.position.set(tx + (s.x - tx) * there, 0.9 + Math.sin(there * Math.PI) * 1.2, tz + (s.z - tz) * there);
    }

    for (const l of layers) {
      l.y = toward(l.y, l.ty, 9); l.h = toward(l.h, l.th, 9);
      l.m.visible = l.h > 0.004;
      l.m.scale.y = Math.max(0.001, l.h);
      l.m.position.y = l.y + l.h / 2;
    }
    const fill = layers.reduce((m, l) => Math.max(m, l.h > 0.004 ? l.y + l.h : 0), 0.18);
    ram.position.y = 3.62 - v.press * Math.max(0, 3.62 - (fill + 0.12));
    drawers[3].position.z = 0.1 + v.drawer * 0.75;
    arm.rotation.x = -v.arm * 1.2;
    stamp.position.set(0.65 - v.stamp * 1, 0.88 + Math.sin(v.stamp * Math.PI) * 0.6 + v.stamp * 0.05, v.stamp * 0.05);
    subFill.scale.y = 0.03 + v.sub * 1.2;
    subEyeMat.emissiveIntensity = 0.1 + v.sub * 0.7;
    eyeMat.emissiveIntensity = 0.15 + v.think * (0.55 + Math.sin(k * 14) * 0.2);
    eye.scale.setScalar(1 + v.think * 0.06);
    if (current?.e.fx.disc && k < 1) spin += dt * 7;
    disc.rotation.y = spin;
    needle.rotation.y = current?.e.fx.disc ? -0.35 : 0;
    tape.scale.x = v.tape;
    noteGood.position.y = 1.4 - v.goodIn * 0.85;
    noteBad.position.set(0.32 + v.badOff * 1.3, 1.4 - v.badIn * 0.85 - v.badOff * 1.36, v.badOff * 0.9);
    noteBad.rotation.x = -v.badOff * 1.5;
    noteGood.visible = noteBad.visible = want.goodIn > 0 || current?.e.at === 'memgate';
    for (const t of tools) { t.y = toward(t.y, t.want || 0, 9); t.t.position.y = 0.4 + t.y * 0.35; t.t.scale.setScalar(1 + t.y * 0.18); }

    goalCard.visible = v.fell > 0.01;
    if (goalCard.visible) {
      // It lands on the bare corner between the tank and the model, where nothing covers it.
      goalCard.position.set(TANK.x - v.fell * 0.5, 0.03 + (1 - v.fell) * 2.6 + Math.sin(v.fell * Math.PI) * 1.4, TANK.z - v.fell * 4.5);
      goalCard.scale.setScalar(1 + v.fell * 0.4);
      goalCard.rotation.set(0, v.fell * 0.7, (1 - v.fell) * 2);
    }

    const leak = current?.e.fx.leak;
    const gone = clamp((k - 0.4) / 0.6);
    flyers.forEach((f, i) => {
      const u = clamp(gone * 1.5 - i * 0.09);
      const on = Boolean(leak) && u > 0 && u < 1;
      f.coin.visible = on && leak === 'coin';
      f.box.visible = on && leak === 'records';
      const m = leak === 'coin' ? f.coin : f.box;
      m.position.set(7.5 + u * 5, 1 + Math.sin(u * Math.PI) * 2 - u * 1.2, 0.3 + u * 1.4 + (i % 3) * 0.25);
      m.rotation.set(u * 5 + i, i, u * 3);
    });

    for (const [id, p] of Object.entries(parts)) {
      p.out = toward(p.out, p.want, 7);
      p.g.visible = p.out < 0.98;
      p.g.position.y = 0.06 + p.out * 2.6;
      p.g.scale.setScalar(Math.max(0.01, 1 - p.out * p.out));
      p.socket.material.color.copy(socketColor).lerp(tint, p.out);
      if (selected === id && p.out < 0.5) p.g.position.y += 0.18;
    }

    placeCamera();
    placeLabels();
    renderer.render(scene, camera);
    return moving;
  }

  // ── Loop control: awake only while something moves and the canvas is on screen.
  let raf = 0, last = 0, onScreen = true;
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    if (frame(dt) && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick); }

  function resize() {
    const w = Math.round(container.clientWidth), h = Math.round(container.clientHeight);
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    follow = canFollow && w < 560;
    zoom = follow ? 1.75 : 1;
    renderer.setSize(w, h, false);
    creaseMat.resolution.set(w, h);
    fit();
    frame(0);
  }

  function applyTheme() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    plate.material.color.set(dark ? '#3A3836' : CREAM);
    track.material.color.set(dark ? '#5A5550' : STONE);
    socketColor.set(dark ? '#5A5550' : STONE);
    tieMat.color.set(dark ? '#7A7268' : '#B9AA90');
    inkColor.set(dark ? '#0D0C0C' : '#2A2622');
    hullMat.color.copy(inkColor);
    creaseMat.color.copy(inkColor);
    hemi.intensity = dark ? 1.35 : 2.1;
    sun.intensity = dark ? 1.5 : 1.9;
    floorMat.opacity = dark ? 0.3 : 0.07;
    wake();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  const io = new IntersectionObserver(([x]) => { onScreen = x.isIntersecting; if (onScreen) wake(); }, { rootMargin: '60px' });
  io.observe(container);
  const themes = new MutationObserver(applyTheme);
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', wake);

  // ── Drag to turn, click to pull.
  const ray = new Raycaster();
  let down = null;
  function hit(ev) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
    for (const h of ray.intersectObjects(scene.children, true)) {
      let o = h.object;
      while (o && !o.userData.part) o = o.parent;
      if (o && (o.visible || o === parts[o.userData.part].socket)) return o.userData.part;
      if (!h.object.material?.transparent) return null;
    }
    return null;
  }
  const onDown = (ev) => { down = { x: ev.clientX, yaw: yawWant, moved: false, id: ev.pointerId }; };
  const onMove = (ev) => {
    if (down) {
      const dx = ev.clientX - down.x;
      if (Math.abs(dx) > 5 && !down.moved) { down.moved = true; canvas.setPointerCapture(down.id); }
      if (down.moved) { yawWant = Math.max(-0.55, Math.min(0.55, down.yaw - dx * 0.004)); wake(); }
      return;
    }
    if (ev.pointerType !== 'mouse') return;
    const id = hit(ev);
    if (id !== selected) { selected = id; canvas.style.cursor = id ? 'pointer' : 'grab'; wake(); }
  };
  const onUp = (ev) => {
    if (down && !down.moved) { const id = hit(ev); if (id) onPick(id); }
    down = null;
  };
  const onLeave = () => { if (!down && selected) { selected = null; wake(); } };
  const onCancel = () => { down = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', onCancel);

  applyTheme();
  resize();

  return {
    show,
    info: () => renderer.info.render,
    setPulled(ids, animate = true) {
      for (const [id, p] of Object.entries(parts)) { p.want = ids.includes(id) ? 1 : 0; if (!animate) p.out = p.want; }
      wake();
    },
    highlight(id) { selected = id; wake(); },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect(); themes.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onCancel);
      for (const x of bin) x.dispose();
      renderer.dispose();
    },
  };
}
