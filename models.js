// ===== Learners — procedural 3D model library (Three.js r160) =====
// Every model is built from code. Each generator returns an ordered list of
// clickable "pieces"; the app maps them to the chapter's parts / sub-topics.
import * as THREE from '../../vendor/three/three.module.min.js';

const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: Math.min(0.6, o.r ?? 0.38), metalness: o.m ?? 0.06, clearcoat: o.t != null ? 0.2 : 0.75, clearcoatRoughness: 0.22, sheen: 0.25, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, transparent: o.t != null, opacity: o.t ?? 1, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 0.6, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, flatShading: !!o.flat });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; return k; };
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d, 1, 1, 1), M(c, o), x, y, z);
const rbox = (w, h, d, c, x, y, z, o) => { // rounded-ish box via extrude
  const s = new THREE.Shape(), r = Math.min(w, h) * 0.18;
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: Math.min(0.04, d * 0.2), bevelThickness: Math.min(0.04, d * 0.2), bevelSegments: 3 }); g.translate(0, 0, -d / 2);
  return mesh(g, M(c, o), x, y, z);
};
const sph = (r, c, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 32, 20), M(c, o), x, y, z);
const cyl = (rt, rb, h, c, x, y, z, o, seg = 32) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(c, o), x, y, z);
const cone = (r, h, c, x, y, z, o) => mesh(new THREE.ConeGeometry(r, h, 32), M(c, o), x, y, z);
const tor = (R, r, c, x, y, z, o, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 16, 64, arc), M(c, o), x, y, z);
const G = (...k) => { const g = new THREE.Group(); k.forEach(x => x && g.add(x)); return g; };
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const tube = (pts, r, c, o) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 64, r, 10, false), M(c, o));
const arrow = (from, to, c) => { // arrow mesh group
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), L = d.length();
  const g = new THREE.Group(); const sh = cyl(0.05, 0.05, L * 0.78, c, 0, L * 0.39, 0); const hd = cone(0.14, L * 0.24, c, 0, L * 0.88, 0);
  g.add(sh, hd); g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return g;
};
const P = ['#E0703A', '#7A5CF0', '#2FA870', '#3A8FE0', '#E0B43A', '#D9487A', '#2FB5A8', '#8A6A4A'];
const pal = i => P[i % P.length];
const anim = (o, f) => { o.userData.tick = f; return o; };

// ---------- generators: return {root, pieces[]} ----------
const gen = {};
gen.force = () => {
  const beam = box(4.2, 0.16, 0.5, '#E0B43A', 0, 1.2, 0), fulcrum = cone(0.45, 0.9, '#7A5CF0', 0, 0.55, 0);
  const left = box(0.6, 0.6, 0.6, '#E0703A', -1.7, 1.6, 0), right = box(0.42, 0.42, 0.42, '#3A8FE0', 1.5, 1.52, 0);
  const lever = G(beam, left, right); lever.position.y = 0; anim(lever, t => { lever.rotation.z = Math.sin(t * 0.9) * 0.06; });
  const cg = sph(0.16, '#D9487A', 0, 1.2, 0.32);
  const wheel = G(tor(0.7, 0.05, '#2FA870', 0, 0, 0), sph(0.14, '#2FA870', 0.7, 0, 0)); wheel.position.set(2.6, 2.4, -0.6); anim(wheel, t => { wheel.rotation.z = t * 1.6; });
  const couple = G(arrow([-0.6, 2.6, 0], [-0.6, 3.4, 0], '#E0703A'), arrow([0.6, 3.4, 0], [0.6, 2.6, 0], '#E0703A')); couple.position.x = -2.2;
  return { root: G(fulcrum, lever, cg, wheel, couple), pieces: [beam, couple, fulcrum, cg, wheel, left, right] };
};
gen.pendulum = () => {
  const stand = G(box(0.2, 3.4, 0.2, '#8A6A4A', -1.4, 1.7, 0), box(3, 0.18, 0.2, '#8A6A4A', 0, 3.4, 0), box(3.6, 0.15, 1.4, '#8A6A4A', 0, 0.07, 0));
  const bob = sph(0.32, '#E0703A', 0, -2.1, 0, { m: 0.6, r: 0.2 }); const str = cyl(0.015, 0.015, 2.1, '#444', 0, -1.05, 0);
  const sw = G(str, bob); sw.position.set(0.3, 3.32, 0); anim(sw, t => { sw.rotation.z = Math.sin(t * 2) * 0.55; });
  const ball = sph(0.22, '#3A8FE0', 1.7, 0.4, 0); anim(ball, t => { ball.position.y = 0.4 + Math.abs(Math.sin(t * 2.4)) * 1.8; });
  const ke = box(0.3, 1.2, 0.3, '#2FA870', -2.4, 0.6, 0), pe = box(0.3, 1.8, 0.3, '#7A5CF0', -2.9, 0.9, 0);
  return { root: G(stand, sw, ball, ke, pe), pieces: [bob, stand.children[1], ke, ball, pe] };
};
gen.pulley = () => {
  const top = box(3.4, 0.2, 0.6, '#8A6A4A', 0, 3.6, 0);
  const p1 = G(cyl(0.45, 0.45, 0.18, '#3A8FE0', 0, 0, 0, { m: 0.5 }), cyl(0.08, 0.08, 0.3, '#333', 0, 0, 0)); p1.rotation.x = Math.PI / 2; p1.position.set(-0.6, 3.1, 0);
  const load = rbox(0.8, 0.8, 0.8, '#E0703A', 0.6, 0.7, 0);
  const rope = G(cyl(0.02, 0.02, 2.3, '#444', -1.05, 1.95, 0), cyl(0.02, 0.02, 2.0, '#444', -0.15, 2.1, 0));
  const lev = G(box(2.4, 0.12, 0.3, '#E0B43A', 0, 0, 0), cone(0.25, 0.4, '#7A5CF0', 0.2, -0.26, 0)); lev.position.set(-2.2, 0.55, 0.8); anim(lev, t => lev.rotation.z = Math.sin(t) * 0.12);
  const eff = tor(0.35, 0.08, '#2FA870', 2.1, 1.2, 0); anim(eff, t => eff.rotation.y = t);
  anim(load, t => load.position.y = 0.7 + Math.sin(t) * 0.3);
  return { root: G(top, p1, load, rope, lev, eff), pieces: [eff, lev, p1, load, rope] };
};
gen.prism = () => {
  const pr = mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 3), new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transmission: 0.85, roughness: 0.05, thickness: 1, transparent: true, opacity: 0.7 }), 0, 1.2, 0); pr.rotation.x = Math.PI / 2;
  const inRay = cyl(0.04, 0.04, 2.6, '#ffffff', -2, 1.0, 0, { e: '#ffffff', ei: 1 }); inRay.rotation.z = Math.PI / 2 - 0.25;
  const fan = new THREE.Group(); ['#ff3b3b', '#ff8a2b', '#ffe12b', '#3bd15a', '#2b8bff', '#4b3bff', '#a03bff'].forEach((c, i) => { const r = cyl(0.03, 0.03, 2.4, c, 0, 0, 0, { e: c, ei: 1 }); r.rotation.z = Math.PI / 2 + (i - 3) * 0.07 + 0.3; r.position.set(1.9, 0.9 - i * 0.09, 0); fan.add(r); });
  const glass = box(1.4, 0.4, 1.2, '#bde3ff', 0, -0.2, 1.6, { t: 0.5 });
  const water = box(1.6, 0.9, 1.0, '#3A8FE0', -2.4, 0.45, 1.4, { t: 0.45 });
  const coin = cyl(0.18, 0.18, 0.04, '#E0B43A', -2.4, 0.1, 1.4, { m: 0.8 });
  return { root: G(pr, inRay, fan, glass, water, coin), pieces: [inRay, water, pr, fan, glass, coin] };
};
gen.lens = () => {
  const lg = new THREE.SphereGeometry(1.6, 48, 24, 0, Math.PI * 2, 0, 0.55); const half = mesh(lg, new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.6 }));
  const half2 = half.clone(); half2.rotation.x = Math.PI; const lens = G(half, half2); lens.scale.set(1, 0.35, 1); lens.rotation.z = Math.PI / 2; lens.position.y = 1.4; half.position.y = -1.35; half2.position.y = 1.35;
  const axis = cyl(0.015, 0.015, 7, '#888', 0, 1.4, 0); axis.rotation.z = Math.PI / 2;
  const obj = arrow([-2.6, 1.4, 0], [-2.6, 2.4, 0], '#E0703A'), img = arrow([2.6, 1.4, 0], [2.6, 0.2, 0], '#7A5CF0');
  const f1 = sph(0.1, '#2FA870', -1.3, 1.4, 0), f2 = sph(0.1, '#2FA870', 1.3, 1.4, 0);
  const r1 = tube([[-2.6, 2.4, 0], [0, 2.4, 0], [2.6, 0.2, 0]], 0.025, '#E0B43A', { e: '#E0B43A' });
  const eye = sph(0.3, '#fff', 3.6, 1.4, 0);
  return { root: G(lens, axis, obj, img, f1, f2, r1, eye), pieces: [lens, r1, img, f2, eye, obj] };
};
gen.wave = () => {
  const pts = []; for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector3(-3 + i * 0.1, 0, 0));
  const geo = new THREE.BufferGeometry().setFromPoints(pts); const wv = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#7A5CF0' }));
  const beads = new THREE.Group(); for (let i = 0; i < 24; i++) beads.add(sph(0.08, pal(i % 3 ? 1 : 0), -3 + i * 0.26, 0, 0));
  beads.position.y = 1.6; wv.position.y = 1.6; anim(beads, t => beads.children.forEach((b, i) => b.position.y = Math.sin(t * 3 - i * 0.5) * 0.5));
  const fork = G(cyl(0.05, 0.05, 1, '#aaa', -0.15, 0.5, 0, { m: 0.9 }), cyl(0.05, 0.05, 1, '#aaa', 0.15, 0.5, 0, { m: 0.9 }), box(0.36, 0.08, 0.1, '#aaa', 0, 0, 0), cyl(0.04, 0.04, 0.6, '#aaa', 0, -0.3, 0)); fork.position.set(-2.4, 0.4, 1);
  const spk = G(cone(0.5, 0.6, '#333', 0, 0, 0), cyl(0.3, 0.3, 0.4, '#E0703A', 0, -0.4, 0)); spk.rotation.z = -Math.PI / 2; spk.position.set(2.3, 0.6, 1);
  const wall = box(0.2, 2.4, 2, '#8A6A4A', 3.4, 1.2, -0.6);
  return { root: G(wv, beads, fork, spk, wall), pieces: [wall, beads, fork, spk] };
};
gen.circuit = () => {
  const bat = G(cyl(0.3, 0.3, 1, '#333', 0, 0, 0), cyl(0.31, 0.31, 0.25, '#E0B43A', 0, 0.42, 0, { m: 0.6 })); bat.rotation.z = Math.PI / 2; bat.position.set(-1.6, 0.4, 0);
  const wire = tube([[-2.2, 0.4, 0], [-2.4, 2.4, 0], [2.4, 2.4, 0], [2.4, 0.4, 0], [-1.0, 0.4, 0]], 0.04, '#E0703A');
  const res = G(cyl(0.18, 0.18, 1, '#C9A27A', 0, 0, 0), ...[0, 1, 2].map(i => tor(0.19, 0.03, pal(i), 0, -0.25 + i * 0.25, 0))); res.rotation.z = Math.PI / 2; res.position.set(0, 2.4, 0);
  const bulb = G(sph(0.35, '#fff6c8', 0, 0, 0, { e: '#ffd75a', ei: 1.2, t: 0.9 }), cyl(0.15, 0.15, 0.3, '#999', 0, -0.4, 0, { m: 0.8 })); bulb.position.set(2.4, 1.3, 0);
  anim(bulb, t => bulb.children[0].material.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.4);
  const meter = G(cyl(0.45, 0.45, 0.2, '#2FA870', 0, 0, 0)); meter.rotation.x = Math.PI / 2; meter.position.set(0, 0.4, 0.6);
  const e = new THREE.Group(); for (let i = 0; i < 8; i++) e.add(sph(0.06, '#3A8FE0', 0, 0, 0, { e: '#3A8FE0' }));
  anim(e, t => e.children.forEach((s, i) => { const u = ((t * 0.15 + i / 8) % 1); const x = -2.4 + u * 4.8; s.position.set(x, 2.4, 0.05); }));
  return { root: G(bat, wire, res, bulb, meter, e), pieces: [e, res, meter, bat, bulb, wire] };
};
gen.house = () => {
  const walls = rbox(3, 2, 2, '#F2D9B8', 0, 1, 0); const roof = mesh(new THREE.ConeGeometry(2.4, 1.2, 4), M('#C2553A'), 0, 2.6, 0); roof.rotation.y = Math.PI / 4;
  const meterBox = box(0.5, 0.6, 0.15, '#3A8FE0', -1.2, 1.3, 1.08), fuse = box(0.4, 0.4, 0.15, '#E0703A', -0.5, 1.4, 1.08), sw = box(0.25, 0.35, 0.1, '#fff', 0.4, 1.2, 1.06);
  const plug = G(box(0.4, 0.4, 0.12, '#eee', 0, 0, 0), ...[-0.08, 0.08].map(x => cyl(0.03, 0.03, 0.15, '#333', x, -0.05, 0.1)), cyl(0.04, 0.04, 0.15, '#2FA870', 0, 0.1, 0.1)); plug.position.set(1.1, 0.7, 1.06);
  const pole = G(cyl(0.08, 0.1, 3.4, '#8A6A4A', 0, 1.7, 0), box(1.2, 0.08, 0.08, '#8A6A4A', 0, 3.2, 0)); pole.position.x = -3;
  const earth = G(cyl(0.05, 0.05, 1.2, '#2FA870', 0, -0.4, 0), cone(0.15, 0.3, '#2FA870', 0, -1.1, 0)); earth.position.set(1.6, 0.6, 0.8);
  return { root: G(walls, roof, meterBox, fuse, sw, plug, pole, earth), pieces: [pole, meterBox, fuse, sw, plug, earth] };
};
gen.magnet = () => {
  const coil = new THREE.Group(); for (let i = 0; i < 12; i++) coil.add(rot(tor(0.5, 0.04, '#E0703A', -1 + i * 0.18, 1.2, 0, { m: 0.6 }), 0, Math.PI / 2, 0));
  const core = cyl(0.25, 0.25, 2.6, '#999', 0, 1.2, 0, { m: 0.8 }); core.rotation.z = Math.PI / 2;
  const mag = G(box(0.9, 0.5, 0.5, '#D9487A', -0.45, 0, 0), box(0.9, 0.5, 0.5, '#3A8FE0', 0.45, 0, 0)); mag.position.set(0, 0.2, 1.6); anim(mag, t => mag.position.x = Math.sin(t) * 1.2);
  const field = new THREE.Group(); for (let i = 1; i <= 4; i++) { const f = tor(0.4 + i * 0.35, 0.012, '#7A5CF0', 0, 0, 0, { t: 0.7 }); f.rotation.x = Math.PI / 2; field.add(f); } field.position.set(2.6, 1.2, 0); field.rotation.z = Math.PI / 2;
  const motor = G(cyl(0.5, 0.5, 0.8, '#2FA870', 0, 0, 0)); motor.rotation.x = Math.PI / 2; motor.position.set(-2.6, 0.5, 0.8); anim(motor, t => motor.rotation.y = t * 2);
  return { root: G(coil, core, mag, field, motor), pieces: [field, coil, mag, motor, core] };
};
gen.calorimeter = () => {
  const outer = cyl(1, 1, 1.8, '#C9CED6', 0, 0.9, 0, { m: 0.7, r: 0.25, t: 0.5 }); const inner = cyl(0.8, 0.8, 1.4, '#3A8FE0', 0, 0.8, 0, { t: 0.6 });
  const th = G(cyl(0.05, 0.05, 2.4, '#fff', 0, 0, 0, { t: 0.7 }), sph(0.09, '#e33', 0, -1.2, 0)); th.position.set(0.3, 1.6, 0);
  const stir = cyl(0.03, 0.03, 2.2, '#888', -0.4, 1.4, 0, { m: 0.9 });
  const ice = rbox(0.6, 0.6, 0.6, '#E8F7FF', 2.0, 0.3, 0, { t: 0.85 }); const steam = new THREE.Group(); for (let i = 0; i < 6; i++) steam.add(sph(0.12, '#fff', 0, 0, 0, { t: 0.5 }));
  steam.position.set(-2, 0.4, 0); anim(steam, t => steam.children.forEach((s, i) => { const u = (t * 0.4 + i / 6) % 1; s.position.set(Math.sin(i + t) * 0.2, u * 2, 0); s.scale.setScalar(1 + u); }));
  const flame = cone(0.25, 0.6, '#ff8a2b', -2, 0.2, 0, { e: '#ff6a00', ei: 1 });
  return { root: G(outer, inner, th, stir, ice, steam, flame), pieces: [th, outer, ice, inner, flame] };
};
gen.nucleus = () => {
  const nuc = new THREE.Group(); for (let i = 0; i < 14; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(0.35); nuc.add(sph(0.2, i % 2 ? '#E0703A' : '#3A8FE0', v.x, v.y, v.z)); } nuc.position.y = 1.4;
  const a = sph(0.16, '#E0B43A', 0, 0, 0, { e: '#E0B43A' }), b = sph(0.08, '#2FA870', 0, 0, 0, { e: '#2FA870' }), g = sph(0.1, '#7A5CF0', 0, 0, 0, { e: '#7A5CF0' });
  const R = G(a, b, g); R.position.y = 1.4; anim(R, t => { a.position.set(Math.cos(t) * 1.6, Math.sin(t * 1.3) * 0.6, Math.sin(t) * 1.6); b.position.set(Math.cos(-t * 1.7) * 2.1, 0.3, Math.sin(-t * 1.7) * 2.1); g.position.set(((t * 1.2) % 4) - 0.5, -0.2, 0); });
  const shield = G(box(0.2, 1.4, 1.4, '#8f8f8f', 2.8, 1.4, 0, { m: 0.8 }));
  const plant = G(cyl(0.8, 1.1, 1.6, '#cfd6de', 0, 0, 0), cyl(0.4, 0.4, 0.2, '#ddd', 0, 0.9, 0)); plant.position.set(-2.8, 0.8, -0.6);
  return { root: G(nuc, R, shield, plant), pieces: [nuc, a, shield, plant, b] };
};
gen.periodic = () => {
  const root = new THREE.Group(), pieces = [];
  const groups = [[0, 1], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]];
  const cols = ['#E0703A', '#E0B43A', '#2FA870', '#2FB5A8', '#3A8FE0', '#7A5CF0', '#D9487A', '#8A6A4A'];
  groups.forEach((row, r) => row.forEach(c => { const cc = r === 0 && c === 1 ? 7 : c; const h = 0.3 + (cc === 0 ? (r + 1) * 0.25 : 0.2 + (7 - cc) * 0.04 + r * 0.05); const b = rbox(0.5, 0.5, h, cols[cc], -2 + cc * 0.58, 2.4 - r * 0.6, h / 2, { r: 0.3 }); root.add(b); if (r === 2) pieces.push(b); }));
  const arr = arrow([-2.2, 0, 0.3], [2.3, 0, 0.3], '#333'); root.add(arr); pieces.unshift(arr);
  const darr = arrow([-2.7, 2.6, 0.3], [-2.7, 0.4, 0.3], '#333'); root.add(darr); pieces.splice(1, 0, darr);
  return { root, pieces };
};
gen.molecule = (ch) => {
  const root = new THREE.Group(), pieces = [];
  const c = sph(0.5, '#7A5CF0', 0, 1.5, 0, { r: 0.25 }); root.add(c); pieces.push(c);
  const dirs = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
  dirs.forEach((d, i) => { const v = new THREE.Vector3(...d).normalize().multiplyScalar(1.3); const s = sph(0.32, ['#E0703A', '#2FA870', '#E0B43A', '#3A8FE0'][i], v.x, 1.5 + v.y, v.z, { r: 0.25 }); const bond = cyl(0.07, 0.07, 1.3, '#ddd', v.x / 2, 1.5 + v.y / 2, v.z / 2); bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); root.add(s, bond); pieces.push(s); });
  const shells = new THREE.Group(); [0.9, 1.6].forEach((r, i) => { const t = tor(r, 0.01, '#999', 0, 0, 0, { t: 0.6 }); t.rotation.x = Math.PI / 2; shells.add(t); }); const el = sph(0.07, '#E0703A', 1.6, 0, 0, { e: '#E0703A' }); shells.add(el); shells.position.set(-2.6, 0.8, 0); anim(shells, t => shells.rotation.y = t); root.add(shells); pieces.push(shells);
  anim(root, t => root.children.slice(0, 9).forEach(() => { })); return { root, pieces };
};
gen.flask = () => {
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#dff3ff', transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.45 });
  const bulb = mesh(new THREE.SphereGeometry(0.9, 32, 20), glassM, 0, 1.0, 0); const neck = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 24, 1, true), glassM, 0, 2.3, 0);
  const liquid = mesh(new THREE.SphereGeometry(0.82, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#7A5CF0', { t: 0.7 }), 0, 1.0, 0);
  const bubbles = new THREE.Group(); for (let i = 0; i < 10; i++) bubbles.add(sph(0.05, '#fff', 0, 0, 0, { t: 0.8 })); anim(bubbles, t => bubbles.children.forEach((b, i) => { const u = (t * 0.5 + i / 10) % 1; b.position.set(Math.sin(i * 3) * 0.3, 0.6 + u * 2.2, Math.cos(i * 2) * 0.2); }));
  const stand = G(cyl(0.9, 1, 0.1, '#555', 0, 0, 0, { m: 0.7 }), cyl(0.04, 0.04, 2.2, '#555', 1.4, 1.1, 0, { m: 0.7 })); stand.position.y = 0.0;
  const burner = G(cyl(0.2, 0.3, 0.6, '#3A8FE0', 0, 0, 0, { m: 0.5 }), cone(0.16, 0.5, '#ff8a2b', 0, 0.55, 0, { e: '#ff6a00' })); burner.position.set(-2, 0.3, 0.4);
  const tube2 = tube([[0, 2.9, 0], [0.6, 3.1, 0], [1.8, 2.4, 0], [2.4, 1.2, 0]], 0.06, '#dff3ff', { t: 0.5 });
  const jar = cyl(0.5, 0.5, 1.2, '#E0B43A', 2.4, 0.6, 0, { t: 0.5 });
  return { root: G(bulb, neck, liquid, bubbles, stand, burner, tube2, jar), pieces: [liquid, burner, tube2, jar, bubbles] };
};
gen.testtubes = () => {
  const root = new THREE.Group(), pieces = []; const rack = box(4.4, 0.2, 1, '#8A6A4A', 0, 1.2, 0); root.add(rack, box(4.4, 0.2, 1, '#8A6A4A', 0, 0.1, 0));
  ['#3A8FE0', '#2FA870', '#E0B43A', '#D9487A', '#8A6A4A', '#fff'].forEach((c, i) => { const g = G(cyl(0.2, 0.2, 2, '#e6f6ff', 0, 1, 0, { t: 0.35 }), cyl(0.18, 0.18, 0.8, c, 0, 0.45, 0, { t: 0.85 })); g.position.set(-1.8 + i * 0.72, 0.2, 0); root.add(g); pieces.push(g); anim(g, t => g.children[1].scale.y = 1 + Math.sin(t * 2 + i) * 0.08); });
  return { root, pieces };
};
gen.electrolysis = () => {
  const tank = box(3, 1.6, 1.6, '#cfe8ff', 0, 0.8, 0, { t: 0.35 }); const sol = box(2.9, 1.2, 1.5, '#3A8FE0', 0, 0.62, 0, { t: 0.5 });
  const an = box(0.2, 2.2, 1, '#E0B43A', -0.9, 1.4, 0, { m: 0.8 }), ca = box(0.2, 2.2, 1, '#8f8f8f', 0.9, 1.4, 0, { m: 0.8 });
  const bat = G(box(1.2, 0.5, 0.5, '#333', 0, 0, 0), box(0.2, 0.15, 0.2, '#E0703A', 0.4, 0.3, 0)); bat.position.set(0, 3.2, 0);
  const w = tube([[-0.9, 2.5, 0], [-0.9, 3.2, 0], [-0.6, 3.2, 0]], 0.03, '#E0703A'), w2 = tube([[0.6, 3.2, 0], [0.9, 3.2, 0], [0.9, 2.5, 0]], 0.03, '#333');
  const ions = new THREE.Group(); for (let i = 0; i < 12; i++) ions.add(sph(0.07, i % 2 ? '#D9487A' : '#2FA870', 0, 0, 0)); anim(ions, t => ions.children.forEach((s, i) => { const d = i % 2 ? -1 : 1; s.position.set(((t * 0.3 * d + i / 12) % 1 + 1) % 1 * 1.6 - 0.8, 0.3 + (i % 4) * 0.25, ((i * 7) % 5) * 0.2 - 0.4); }));
  return { root: G(tank, sol, an, ca, bat, w, w2, ions), pieces: [sol, an, ca, ions, bat] };
};
gen.furnace = () => {
  const body = cyl(0.9, 1.3, 3.2, '#8A6A4A', 0, 1.6, 0, { r: 0.8 }); const top = cone(0.9, 0.6, '#5b4636', 0, 3.5, 0);
  const molten = cyl(1.0, 1.0, 0.3, '#ff6a00', 0, 0.3, 1.1, { e: '#ff4500', ei: 1 }); molten.scale.z = 0.3;
  const ore = new THREE.Group(); for (let i = 0; i < 8; i++) ore.add(mesh(new THREE.DodecahedronGeometry(0.18), M('#8f6f5f', { flat: true }), Math.random() * 1 - 0.5, 0, Math.random() * 0.6 - 0.3)); ore.position.set(-2.4, 0.2, 0.6);
  const ingot = G(rbox(0.9, 0.3, 0.45, '#cfd6de', 0, 0, 0, { m: 0.9, r: 0.2 })); ingot.position.set(2.4, 0.2, 0.6);
  const cell = box(1.2, 0.8, 1, '#3A8FE0', 2.4, 0.9, -1, { t: 0.6 });
  return { root: G(body, top, molten, ore, ingot, cell), pieces: [ore, body, cell, ingot, molten] };
};
gen.hydrocarbon = () => {
  const root = new THREE.Group(), pieces = [];
  for (let i = 0; i < 4; i++) { const c = sph(0.34, '#333', -1.8 + i * 1.2, 1.5, 0, { r: 0.3 }); root.add(c); pieces.push(c); if (i < 3) { const b = cyl(0.06, 0.06, 1.2, '#bbb', -1.2 + i * 1.2, 1.5, 0); b.rotation.z = Math.PI / 2; root.add(b); }
    [[0, 0.8], [0, -0.8], [0.0001, 0]].slice(0, 2).forEach(([dx, dy]) => { root.add(sph(0.2, '#f4f4f4', -1.8 + i * 1.2, 1.5 + dy, 0.2), cyl(0.04, 0.04, 0.7, '#bbb', -1.8 + i * 1.2, 1.5 + dy / 2, 0.1)); }); }
  const oh = sph(0.3, '#E0703A', 3, 1.5, 0); root.add(oh, rot(cyl(0.06, 0.06, 0.6, '#bbb', 2.5, 1.5, 0), 0, 0, Math.PI / 2)); pieces.push(oh);
  anim(root, t => root.rotation.y = Math.sin(t * 0.4) * 0.3); return { root, pieces };
};
gen.dna = () => {
  const root = new THREE.Group(), pieces = []; const n = 22;
  for (let i = 0; i < n; i++) { const y = i * 0.17, a = i * 0.55; const p1 = new THREE.Vector3(Math.cos(a) * 0.8, y, Math.sin(a) * 0.8), p2 = p1.clone().multiply(new THREE.Vector3(-1, 1, -1));
    const s1 = sph(0.1, '#E0703A', p1.x, p1.y, p1.z), s2 = sph(0.1, '#7A5CF0', p2.x, p2.y, p2.z); const bar = cyl(0.035, 0.035, 1.6, pal(i % 4 + 2), 0, y, 0); bar.rotation.z = Math.PI / 2; bar.rotation.y = -a; root.add(s1, s2, bar); if (i % 5 === 2) pieces.push(bar); }
  const cell = G(sph(0.7, '#2FA870', 0, 0, 0, { t: 0.4 }), sph(0.3, '#7A5CF0', 0, 0, 0)); cell.position.set(2.4, 1.6, 0); pieces.push(cell);
  const cell2 = G(sph(0.5, '#2FA870', -0.5, 0, 0, { t: 0.4 }), sph(0.5, '#2FA870', 0.5, 0, 0, { t: 0.4 })); cell2.position.set(-2.4, 1.6, 0); anim(cell2, t => { const s = 0.3 + Math.abs(Math.sin(t * 0.8)) * 0.3; cell2.children[0].position.x = -s; cell2.children[1].position.x = s; }); pieces.push(cell2);
  anim(root, t => root.rotation.y = t * 0.5); return { root: G(root, cell, cell2), pieces: [cell2, ...pieces] };
};
gen.plant = () => {
  const pot = cyl(0.8, 0.6, 0.9, '#C2553A', 0, 0.45, 0); const soilT = cyl(0.78, 0.78, 0.08, '#5b4636', 0, 0.88, 0);
  const stem = tube([[0, 0.9, 0], [0.1, 1.8, 0], [-0.05, 2.8, 0], [0, 3.4, 0]], 0.07, '#2FA870');
  const leaves = new THREE.Group(); for (let i = 0; i < 6; i++) { const l = sph(0.35, '#3cbf6c', 0, 0, 0); l.scale.set(1.4, 0.15, 0.6); l.position.set(Math.cos(i * 2.1) * 0.5, 1.6 + i * 0.3, Math.sin(i * 2.1) * 0.5); l.rotation.y = -i * 2.1; leaves.add(l); }
  const roots = G(tube([[0, 0.9, 0], [0.3, 0.3, 0.2], [0.5, -0.2, 0.3]], 0.03, '#d6b98a'), tube([[0, 0.9, 0], [-0.3, 0.2, -0.2], [-0.6, -0.1, -0.2]], 0.03, '#d6b98a'));
  const flower = G(sph(0.18, '#E0B43A', 0, 0, 0), ...[0, 1, 2, 3, 4].map(i => { const p = sph(0.18, '#D9487A', Math.cos(i * 1.25) * 0.25, 0, Math.sin(i * 1.25) * 0.25); p.scale.y = 0.4; return p; })); flower.position.set(0, 3.5, 0);
  const sun = sph(0.4, '#ffd75a', 2.6, 3.2, -1, { e: '#ffb000', ei: 1 }); const drops = new THREE.Group(); for (let i = 0; i < 6; i++) drops.add(sph(0.05, '#3A8FE0', 0, 0, 0)); anim(drops, t => drops.children.forEach((d, i) => { const u = (t * 0.6 + i / 6) % 1; d.position.set(0.05, 0.9 + u * 2.4, 0.1); }));
  return { root: G(pot, soilT, stem, leaves, roots, flower, sun, drops), pieces: [roots, drops, leaves, sun, flower, stem] };
};
gen.leaf = () => {
  const s = new THREE.Shape(); s.moveTo(0, -1.6); s.bezierCurveTo(1.4, -0.8, 1.2, 1.0, 0, 1.8); s.bezierCurveTo(-1.2, 1.0, -1.4, -0.8, 0, -1.6);
  const leaf = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), M('#3cbf6c', { r: 0.6 }), 0, 1.6, 0); leaf.rotation.x = -0.3;
  const vein = tube([[0, -0.2, 0.15], [0, 1.6, 0.2], [0, 3.3, 0.1]], 0.03, '#2a8a4c');
  const stoma = G(sph(0.18, '#2FA870', -0.12, 0, 0), sph(0.18, '#2FA870', 0.12, 0, 0)); stoma.scale.set(1, 1.6, 0.5); stoma.position.set(2.2, 1.6, 0.4);
  const chl = new THREE.Group(); for (let i = 0; i < 6; i++) { const c = sph(0.12, '#1f7a3f', Math.cos(i) * 0.4, Math.sin(i) * 0.4, 0); c.scale.set(1.5, 0.8, 0.8); chl.add(c); } chl.position.set(-2.2, 1.6, 0.3); anim(chl, t => chl.rotation.z = t * 0.3);
  const co2 = sph(0.15, '#888', -1.4, 3.2, 0.5), o2 = sph(0.15, '#3A8FE0', 1.4, 3.2, 0.5); anim(o2, t => o2.position.y = 3 + Math.sin(t) * 0.3);
  const sun = sph(0.35, '#ffd75a', 0, 3.8, -1, { e: '#ffb000', ei: 1 });
  return { root: G(leaf, vein, stoma, chl, co2, o2, sun), pieces: [sun, chl, stoma, co2, vein, leaf, o2] };
};
gen.heart = () => {
  const h = new THREE.Group(); const L = sph(0.9, '#c0392b', -0.45, 1.8, 0, { r: 0.35 }), R = sph(0.9, '#d0503b', 0.45, 1.8, 0, { r: 0.35 }); const bot = cone(1.25, 1.8, '#b83227', 0, 0.85, 0); bot.rotation.z = Math.PI;
  h.add(L, R, bot); anim(h, t => { const s = 1 + Math.max(0, Math.sin(t * 5)) * 0.06; h.scale.setScalar(s); });
  const aorta = tube([[0.3, 2.5, 0], [0.4, 3.4, 0], [-0.4, 3.6, 0], [-0.9, 3.0, 0]], 0.18, '#d64541'); const vena = tube([[-0.6, 2.4, 0.3], [-0.8, 3.3, 0.3]], 0.16, '#3A6FE0');
  const blood = new THREE.Group(); for (let i = 0; i < 10; i++) { const c = sph(0.1, '#e74c3c', 0, 0, 0); c.scale.y = 0.4; blood.add(c); } anim(blood, t => blood.children.forEach((b, i) => { const a = t * 0.8 + i * 0.63; b.position.set(Math.cos(a) * 2.6, 1.6 + Math.sin(a) * 1.4, 0.5); }));
  const lymph = sph(0.25, '#2FA870', 2.4, 0.6, 0.4);
  return { root: G(h, aorta, vena, blood, lymph), pieces: [blood, h, aorta, vena, lymph] };
};
gen.kidney = () => {
  const k1 = sph(0.8, '#a8433a', -1.2, 2, 0, { r: 0.4 }); k1.scale.set(0.7, 1.1, 0.5); const k2 = k1.clone(); k2.position.x = 1.2;
  const ur = G(tube([[-1.0, 1.2, 0], [-0.6, 0.2, 0.1], [-0.3, -0.4, 0.2]], 0.06, '#E0B43A'), tube([[1.0, 1.2, 0], [0.6, 0.2, 0.1], [0.3, -0.4, 0.2]], 0.06, '#E0B43A'));
  const bl = sph(0.5, '#E0B43A', 0, -0.6, 0.2, { t: 0.8 }); bl.scale.y = 0.8;
  const neph = tube([[2.4, 3, 0], [2.6, 2.2, 0.2], [2.2, 1.8, 0], [2.6, 1.2, 0], [2.4, 0.4, 0]], 0.05, '#7A5CF0'); const bow = sph(0.2, '#D9487A', 2.4, 3.1, 0);
  const vessels = G(cyl(0.08, 0.08, 4, '#c0392b', -0.15, 1.6, -0.3), cyl(0.08, 0.08, 4, '#3A6FE0', 0.15, 1.6, -0.3));
  return { root: G(k1, k2, ur, bl, neph, bow, vessels), pieces: [k1, neph, ur, bl, vessels] };
};
gen.brain = () => {
  const cer = new THREE.Group(); for (let i = 0; i < 26; i++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y); const s = sph(0.42, '#E8A0A8', v.x * 1.0, 1.8 + v.y * 0.7, v.z * 0.8, { r: 0.6 }); cer.add(s); }
  const cbl = sph(0.55, '#d98892', 0, 1.2, -0.9, { r: 0.6 }); cbl.scale.y = 0.7; const stem = cyl(0.2, 0.15, 1.2, '#c97a84', 0, 0.6, -0.4);
  const neuron = G(sph(0.2, '#7A5CF0', 0, 0, 0), tube([[0, 0, 0], [0.6, -0.4, 0], [1.4, -0.3, 0]], 0.03, '#7A5CF0'), ...[0, 1, 2, 3].map(i => tube([[0, 0, 0], [Math.cos(i * 1.6) * 0.5, Math.sin(i * 1.6) * 0.5, 0]], 0.02, '#7A5CF0'))); neuron.position.set(-3, 2.6, 0);
  const pulse = sph(0.07, '#ffd75a', 0, 0, 0, { e: '#ffd75a', ei: 1.5 }); neuron.add(pulse); anim(pulse, t => { const u = (t * 0.7) % 1; pulse.position.set(u * 1.4, -0.4 * Math.sin(u * Math.PI), 0); });
  const reflex = G(box(0.25, 1.4, 0.25, '#E0B43A', 0, 0.7, 0), sph(0.2, '#E0703A', 0, 1.5, 0)); reflex.position.set(2.6, 0.2, 0);
  const gland = sph(0.18, '#2FA870', 0, 1.3, 0.3, { e: '#2FA870', ei: 0.4 });
  return { root: G(cer, cbl, stem, neuron, reflex, gland), pieces: [neuron, cer, cbl, reflex, stem, gland] };
};
gen.eye = () => {
  const ball = sph(1.3, '#f8f8f8', 0, 1.6, 0, { r: 0.3 }); const iris = mesh(new THREE.CircleGeometry(0.55, 48), M('#3A6FE0'), 0, 1.6, 1.29); const pupil = mesh(new THREE.CircleGeometry(0.25, 48), M('#111'), 0, 1.6, 1.3);
  const lens = sph(0.45, '#dff3ff', 0, 1.6, 0.9, { t: 0.5 }); lens.scale.z = 0.4; const nerve = tube([[0, 1.6, -1.2], [0.2, 1.4, -2.2], [0.8, 1.1, -3]], 0.18, '#E0B43A');
  const ear = G(tor(0.6, 0.18, '#e9b8a0', 0, 0, 0, {}, Math.PI * 1.5), sph(0.2, '#c98f78', 0.2, -0.2, 0)); ear.position.set(-2.8, 1.6, 0); ear.rotation.y = Math.PI / 2;
  const coch = G(...[0, 1, 2].map(i => tor(0.3 - i * 0.08, 0.06, '#D9487A', 0, i * 0.1, 0))); coch.position.set(2.8, 1.4, 0); coch.rotation.x = Math.PI / 2;
  anim(pupil, t => pupil.scale.setScalar(0.8 + Math.sin(t) * 0.25));
  return { root: G(ball, iris, pupil, lens, nerve, ear, coch), pieces: [ball, lens, iris, ear, coch, nerve] };
};
gen.cellcluster = () => {
  const root = new THREE.Group(), pieces = []; const gl = [['#2FA870', -2, 2.2], ['#E0B43A', 0, 3], ['#7A5CF0', 2, 2.2], ['#D9487A', -1.2, 0.8], ['#3A8FE0', 1.2, 0.8]];
  gl.forEach(([c, x, y], i) => { const g = sph(0.55, c, x, y, 0, { r: 0.35 }); g.scale.set(1.2, 0.9, 0.9); root.add(g); pieces.push(g); });
  const body = tube([[0, 3, 0], [0, 0, -1]], 0.03, '#999'); root.add(body);
  const hormones = new THREE.Group(); for (let i = 0; i < 14; i++) hormones.add(sph(0.05, pal(i), 0, 0, 0, { e: pal(i) })); anim(hormones, t => hormones.children.forEach((h, i) => { const a = t * 0.6 + i; h.position.set(Math.cos(a) * 2.6, 1.8 + Math.sin(a * 1.3) * 1.3, Math.sin(a) * 0.6); })); root.add(hormones);
  return { root, pieces };
};
gen.globe = () => {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#3A8FE0'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#3cbf6c';
  [[90, 70, 60, 40], [150, 160, 40, 60], [270, 70, 50, 35], [290, 150, 40, 50], [370, 90, 70, 40], [420, 190, 40, 20], [345, 115, 18, 26]].forEach(([a, b, c, d]) => { x.beginPath(); x.ellipse(a, b, c, d, 0.3, 0, 7); x.fill(); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const earth = mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), 0, 1.8, 0); anim(earth, t => earth.rotation.y = t * 0.3);
  const ring = tor(2.1, 0.02, '#E0B43A', 0, 1.8, 0); ring.rotation.x = Math.PI / 2.3;
  const pin = G(cone(0.12, 0.35, '#E0703A', 0, 0, 0), sph(0.12, '#E0703A', 0, 0.2, 0)); pin.position.set(0.6, 3.25, 0.6); pin.rotation.z = Math.PI;
  const sat = G(box(0.25, 0.25, 0.25, '#ccc', 0, 0, 0, { m: 0.8 }), box(0.8, 0.02, 0.25, '#3A6FE0', 0, 0, 0)); anim(sat, t => sat.position.set(Math.cos(t * 0.8) * 2.1, 1.8 + Math.sin(t * 0.8) * 0.9, Math.sin(t * 0.8) * 2.1 * 0.4));
  const dove = sph(0.2, '#fff', -2.2, 3.1, 0); dove.scale.set(1.6, 0.6, 0.6);
  return { root: G(earth, ring, pin, sat, dove), pieces: [earth, ring, pin, sat, dove] };
};
gen.factory = () => {
  const b = rbox(2.4, 1.4, 1.6, '#cfd6de', 0, 0.7, 0); const roofs = G(...[0, 1, 2].map(i => rot(box(0.8, 0.5, 1.6, '#8f9aa6', -0.8 + i * 0.8, 1.6, 0), 0, 0, 0.5)));
  const ch = cyl(0.2, 0.25, 2.2, '#C2553A', 1.4, 1.1, -0.4); const smoke = new THREE.Group(); for (let i = 0; i < 6; i++) smoke.add(sph(0.2, '#888', 0, 0, 0, { t: 0.5 })); smoke.position.set(1.4, 2.3, -0.4); anim(smoke, t => smoke.children.forEach((s, i) => { const u = (t * 0.3 + i / 6) % 1; s.position.set(u * 0.8, u * 1.6, 0); s.scale.setScalar(0.6 + u * 1.4); }));
  const gear = mesh(new THREE.TorusGeometry(0.4, 0.12, 6, 12), M('#E0B43A', { m: 0.7, flat: true }), -2.2, 1.2, 0.5); anim(gear, t => gear.rotation.z = t);
  const truck = G(box(0.9, 0.5, 0.5, '#E0703A', 0, 0.35, 0), box(0.35, 0.4, 0.5, '#3A8FE0', 0.62, 0.3, 0)); truck.position.set(-1.2, 0, 1.4); anim(truck, t => truck.position.x = -2 + ((t * 0.5) % 4));
  const tree = G(cyl(0.06, 0.08, 0.6, '#8A6A4A', 0, 0.3, 0), sph(0.35, '#2FA870', 0, 0.8, 0)); tree.position.set(2.4, 0, 1);
  return { root: G(b, roofs, ch, smoke, gear, truck, tree), pieces: [b, smoke, gear, truck, tree, ch] };
};
gen.coins = () => {
  const root = new THREE.Group(), pieces = [];
  [3, 5, 7].forEach((n, k) => { const st = new THREE.Group(); for (let i = 0; i < n; i++) st.add(cyl(0.45, 0.45, 0.1, '#E0B43A', 0, 0.05 + i * 0.11, 0, { m: 0.85, r: 0.25 })); st.position.x = -1.6 + k * 1.2; root.add(st); pieces.push(st); });
  const bank = G(box(1.4, 0.15, 1, '#cfd6de', 0, 0, 0), ...[-0.5, -0.17, 0.17, 0.5].map(x => cyl(0.07, 0.07, 0.9, '#eee', x, 0.5, 0)), rot(cone(0.95, 0.5, '#7A5CF0', 0, 1.2, 0), 0, Math.PI / 4, 0)); bank.position.set(2.4, 0, -0.4); root.add(bank); pieces.push(bank);
  const bars = new THREE.Group(); [0.6, 1.0, 0.8, 1.4, 1.8].forEach((h, i) => bars.add(box(0.22, h, 0.22, i === 4 ? '#2FA870' : '#3A8FE0', i * 0.3, h / 2, 0))); bars.position.set(-0.4, 0, -1.4); root.add(bars); pieces.push(bars);
  anim(root, t => root.children[2].children.forEach((c, i) => c.position.y = 0.05 + i * 0.11 + Math.max(0, Math.sin(t * 2 - i * 0.3)) * 0.05));
  return { root, pieces };
};
gen.numberline = () => {
  const line = cyl(0.04, 0.04, 6, '#333', 0, 1, 0); line.rotation.z = Math.PI / 2; const root = G(line), pieces = [];
  for (let i = -5; i <= 5; i++) root.add(box(0.03, 0.25, 0.03, '#333', i * 0.55, 1, 0));
  const seg = cyl(0.1, 0.1, 2.2, '#E0703A', 0.55, 1, 0, { t: 0.85 }); seg.rotation.z = Math.PI / 2; const a = sph(0.16, '#E0703A', -0.55, 1, 0), b = sph(0.16, '#fff', 1.65, 1, 0); const ring = tor(0.16, 0.04, '#E0703A', 1.65, 1, 0);
  root.add(seg, a, b, ring); pieces.push(seg, a, ring);
  return { root, pieces };
};
gen.parabola = () => {
  const pts = []; for (let i = -20; i <= 20; i++) { const x = i * 0.12; pts.push([x, 0.35 * x * x + 0.3, 0]); } const curve = tube(pts, 0.05, '#7A5CF0');
  const ax = cyl(0.02, 0.02, 6, '#555', 0, 0.3, 0); ax.rotation.z = Math.PI / 2; const ay = cyl(0.02, 0.02, 4, '#555', 0, 2, 0);
  const r1 = sph(0.14, '#E0703A', -1.2, 0.3, 0), r2 = sph(0.14, '#E0703A', 1.2, 0.3, 0); const v = sph(0.12, '#2FA870', 0, 0.3, 0);
  const dot = sph(0.1, '#E0B43A', 0, 0, 0, { e: '#E0B43A' }); anim(dot, t => { const x = Math.sin(t) * 2.2; dot.position.set(x, 0.35 * x * x + 0.3, 0); });
  [r1, r2].forEach(r => r.position.y = 0.3 + 0.35 * 1.44 - 0.5);
  return { root: G(curve, ax, ay, r1, r2, v, dot), pieces: [curve, r1, v, dot] };
};
gen.balance = () => {
  const post = cyl(0.08, 0.1, 2.6, '#8A6A4A', 0, 1.3, 0); const base = cyl(0.8, 0.9, 0.15, '#8A6A4A', 0, 0.07, 0);
  const beam = new THREE.Group(); beam.add(box(3.6, 0.1, 0.1, '#E0B43A', 0, 0, 0, { m: 0.6 }));
  const panL = G(cyl(0.6, 0.4, 0.12, '#cfd6de', 0, -1, 0, { m: 0.7 }), cyl(0.01, 0.01, 1, '#555', 0, -0.5, 0)); panL.position.x = -1.7; const panR = panL.clone(); panR.position.x = 1.7;
  const wL = box(0.4, 0.4, 0.4, '#E0703A', -1.7, -0.75, 0), wR = G(box(0.25, 0.25, 0.25, '#3A8FE0', -0.15, 0, 0), box(0.25, 0.25, 0.25, '#3A8FE0', 0.15, 0, 0)); wR.position.set(1.7, -0.8, 0);
  beam.add(panL, panR, wL, wR); beam.position.y = 2.6; anim(beam, t => { beam.rotation.z = Math.sin(t) * 0.08; });
  return { root: G(post, base, beam), pieces: [wL, wR, beam, panL] };
};
gen.polynomial = () => {
  const pts = []; for (let i = -24; i <= 24; i++) { const x = i * 0.1; pts.push([x, 0.25 * (x + 1.5) * (x) * (x - 1.8) + 1.5, 0]); } const c = tube(pts, 0.05, '#E0703A');
  const ax = cyl(0.02, 0.02, 6, '#555', 0, 1.5, 0); ax.rotation.z = Math.PI / 2; const roots = [-1.5, 0, 1.8].map(x => sph(0.13, '#7A5CF0', x, 1.5, 0));
  const blocks = G(box(0.5, 0.5, 0.5, '#2FA870', -2.6, 0.25, 0), box(0.5, 0.5, 0.5, '#E0B43A', -2.0, 0.25, 0), box(0.5, 0.5, 0.5, '#3A8FE0', -2.3, 0.75, 0));
  return { root: G(c, ax, ...roots, blocks), pieces: [blocks, roots[0], c, roots[2]] };
};
gen.matrix = () => {
  const root = new THREE.Group(), pieces = []; const mk = (ox, c) => { const g = new THREE.Group(); for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) g.add(rbox(0.5, 0.5, 0.2, c, k * 0.6, -r * 0.6, 0)); g.add(box(0.06, 1.3, 0.1, '#333', -0.4, -0.3, 0), box(0.06, 1.3, 0.1, '#333', 1.0, -0.3, 0)); g.position.set(ox, 2, 0); return g; };
  const A = mk(-2.6, '#E0703A'), B = mk(-0.6, '#7A5CF0'), C = mk(1.6, '#2FA870'); root.add(A, B, C); pieces.push(A, B, C);
  const x = G(rot(box(0.3, 0.06, 0.06, '#333', 0, 0, 0), 0, 0, 0.785), rot(box(0.3, 0.06, 0.06, '#333', 0, 0, 0), 0, 0, -0.785)); x.position.set(-1.15, 1.7, 0); root.add(x); pieces.push(x);
  anim(C, t => C.children.forEach((b, i) => { if (i < 4) b.position.z = Math.max(0, Math.sin(t * 2 - i)) * 0.2; })); return { root, pieces };
};
gen.bars = () => {
  const root = new THREE.Group(), pieces = []; [1, 1.8, 2.6, 2.0, 1.2, 0.6].forEach((h, i) => { const b = rbox(0.5, h, 0.5, pal(i), -1.6 + i * 0.64, h / 2, 0); root.add(b); if (i % 2 === 0) pieces.push(b); });
  const pts = [1, 1.8, 2.6, 2.0, 1.2, 0.6].map((h, i) => [-1.6 + i * 0.64, h + 0.1, 0.35]); const ogive = tube(pts, 0.04, '#333'); root.add(ogive); pieces.push(ogive);
  const pie = G(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 32, 1, false, 0, 4), M('#E0703A')), mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 32, 1, false, 4, 2.28), M('#7A5CF0'))); pie.position.set(2.6, 1.8, 0); pie.rotation.x = Math.PI / 2.4; root.add(pie); pieces.push(pie);
  return { root, pieces };
};
gen.coordinate = () => {
  const grid = new THREE.GridHelper(5, 10, '#999', '#ddd'); grid.rotation.x = Math.PI / 2; grid.position.y = 1.8;
  const ax = cyl(0.03, 0.03, 5.4, '#333', 0, 1.8, 0); ax.rotation.z = Math.PI / 2; const ay = cyl(0.03, 0.03, 5.4, '#333', 0, 1.8, 0);
  const A = sph(0.14, '#E0703A', -1.5, 2.8, 0.05), B = sph(0.14, '#7A5CF0', 1.5, 0.8, 0.05), Mp = sph(0.12, '#2FA870', 0, 1.8, 0.05);
  const line = tube([[-2.2, 3.27, 0.05], [2.2, 0.33, 0.05]], 0.03, '#3A8FE0'); const Ap = sph(0.14, '#E0703A', 1.5, 2.8, 0.05, { t: 0.5 });
  anim(Mp, t => { const u = (Math.sin(t) + 1) / 2; Mp.position.set(-1.5 + u * 3, 2.8 - u * 2, 0.05); });
  return { root: G(grid, ax, ay, A, B, Mp, line, Ap), pieces: [Ap, Mp, line, A] };
};
gen.triangles = () => {
  const tri = (s, c, x) => { const sh = new THREE.Shape(); sh.moveTo(-1 * s, 0); sh.lineTo(1 * s, 0); sh.lineTo(-0.3 * s, 1.6 * s); sh.lineTo(-1 * s, 0); const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false }), M(c), x, 0.6, 0); return m; };
  const t1 = tri(0.8, '#E0703A', -1.6), t2 = tri(1.3, '#7A5CF0', 1.4); anim(t2, t => t2.scale.setScalar(0.9 + Math.sin(t) * 0.1));
  const map = box(1.2, 0.02, 0.9, '#E0B43A', -1.8, 0.02, 1.4); const model = box(0.6, 0.6, 0.6, '#2FA870', 1.8, 0.3, 1.4);
  return { root: G(t1, t2, map, model), pieces: [t1, t2, map, model] };
};
gen.circlegeo = () => {
  const c = tor(1.5, 0.05, '#7A5CF0', 0, 1.8, 0); const disc = mesh(new THREE.CircleGeometry(1.5, 64), M('#7A5CF0', { t: 0.12, ds: true }), 0, 1.8, -0.01);
  const ch = tube([[-1.3, 1.05, 0], [1.3, 1.05, 0]], 0.03, '#E0703A'); const tan = tube([[-2.6, 3.3, 0], [2.6, 3.3, 0]], 0.03, '#2FA870'); const tp = sph(0.1, '#2FA870', 0, 3.3, 0);
  const ang = G(tube([[-1.3, 1.05, 0], [0.6, 3.17, 0], [1.3, 1.05, 0]], 0.025, '#E0B43A')); const cen = sph(0.08, '#333', 0, 1.8, 0);
  const comp = G(cyl(0.03, 0.01, 1.6, '#888', -0.3, 0, 0, { m: 0.9 }), cyl(0.03, 0.01, 1.6, '#888', 0.3, 0, 0, { m: 0.9 })); comp.position.set(2.6, 1.2, 0.5); comp.children[0].rotation.z = 0.2; comp.children[1].rotation.z = -0.2; anim(comp, t => comp.rotation.y = t);
  return { root: G(c, disc, ch, tan, tp, ang, cen, comp), pieces: [ch, ang, tan, comp, c] };
};
gen.solids = () => {
  const cy = cyl(0.6, 0.6, 1.4, '#E0703A', -2, 0.7, 0), co = cone(0.7, 1.4, '#7A5CF0', -0.6, 0.7, 0), sp = sph(0.65, '#2FA870', 0.8, 0.65, 0), hs = mesh(new THREE.SphereGeometry(0.65, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#3A8FE0'), 2.2, 0, 0);
  const comb = G(cyl(0.4, 0.4, 0.9, '#E0B43A', 0, 0, 0), cone(0.4, 0.6, '#E0B43A', 0, 0.75, 0), mesh(new THREE.SphereGeometry(0.4, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#E0B43A'), 0, -0.45, 0)); comb.position.set(0, 2.4, -0.8); anim(comb, t => comb.rotation.y = t);
  return { root: G(cy, co, sp, hs, comb), pieces: [cy, co, sp, comb, hs] };
};
gen.unitcircle = () => {
  const c = tor(1.4, 0.03, '#7A5CF0', 0, 1.8, 0); const r = new THREE.Group(); const rad = cyl(0.03, 0.03, 1.4, '#E0703A', 0, 0.7, 0); const pt = sph(0.12, '#E0703A', 0, 1.4, 0); r.add(rad, pt); r.position.y = 1.8; anim(r, t => r.rotation.z = -t * 0.6);
  const ax = cyl(0.02, 0.02, 3.6, '#555', 0, 1.8, 0); ax.rotation.z = Math.PI / 2; const ay = cyl(0.02, 0.02, 3.6, '#555', 0, 1.8, 0);
  const tri = tube([[0, 1.8, 0.02], [1, 1.8, 0.02], [1, 2.8, 0.02], [0, 1.8, 0.02]], 0.025, '#2FA870'); const tbl = rbox(1, 1.2, 0.1, '#E0B43A', 2.7, 1.6, 0);
  return { root: G(c, r, ax, ay, tri, tbl), pieces: [tri, r, tbl, c] };
};
gen.tower = () => {
  const tw = G(cyl(0.35, 0.5, 3, '#cfd6de', 0, 1.5, 0), cone(0.45, 0.6, '#C2553A', 0, 3.3, 0)); tw.position.x = -1.6;
  const ground = box(5, 0.05, 1.6, '#8bc79a', 0, 0, 0); const man = G(cyl(0.12, 0.12, 0.5, '#3A8FE0', 0, 0.25, 0), sph(0.12, '#f1c6a8', 0, 0.62, 0)); man.position.x = 1.8;
  const sight = tube([[1.8, 0.6, 0], [-1.6, 3.0, 0]], 0.025, '#E0703A'); const dep = tube([[-1.6, 3.0, 0.1], [1.8, 0.1, 0.1]], 0.02, '#7A5CF0', { t: 0.7 });
  const kite = mesh(new THREE.OctahedronGeometry(0.3), M('#D9487A', { flat: true }), 2.4, 3.2, 0); anim(kite, t => kite.position.y = 3.2 + Math.sin(t * 1.4) * 0.2);
  return { root: G(tw, ground, man, sight, dep, kite), pieces: [sight, dep, tw, kite] };
};
gen.dice = () => {
  const dieTex = (n) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#E0703A'; const p = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n]; p.forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); };
  const mats = [1, 6, 2, 5, 3, 4].map(dieTex); const d1 = mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mats, -0.8, 1.2, 0), d2 = mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mats, 0.8, 1.4, 0.3);
  anim(d1, t => { d1.rotation.set(t * 0.7, t, 0); }); anim(d2, t => { d2.rotation.set(-t * 0.5, t * 0.8, t * 0.3); });
  const coin = cyl(0.45, 0.45, 0.06, '#E0B43A', 2.4, 1.4, 0, { m: 0.85 }); anim(coin, t => coin.rotation.x = t * 3);
  const cards = G(...[0, 1, 2].map(i => rot(rbox(0.7, 1, 0.03, i === 1 ? '#D9487A' : '#fff', i * 0.25, 0, i * 0.05), 0, 0, -0.2 + i * 0.2))); cards.position.set(-2.6, 1.2, 0);
  return { root: G(d1, d2, coin, cards), pieces: [d1, coin, cards, d2] };
};
gen.parliament = () => {
  const dome = mesh(new THREE.SphereGeometry(1.0, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#E8D6B8'), 0, 1.1, 0); const drum = cyl(2.2, 2.2, 1.1, '#e9d9bf', 0, 0.55, 0, { r: 0.6 }, 48);
  const cols = new THREE.Group(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; cols.add(cyl(0.07, 0.07, 1.0, '#fff8ea', Math.cos(a) * 2.3, 0.55, Math.sin(a) * 2.3)); }
  const flag = G(cyl(0.02, 0.02, 1, '#888', 0, 0.5, 0), box(0.5, 0.3, 0.02, '#ff9933', 0.25, 0.85, 0), box(0.5, 0.1, 0.021, '#fff', 0.25, 0.75, 0)); flag.position.y = 2.1; anim(flag, t => flag.rotation.y = Math.sin(t) * 0.4);
  const ls = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 32, 1, false, 0, Math.PI), M('#2FA870'), -1.0, 1.15, 2.6), rs = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 32, 1, false, 0, Math.PI), M('#C2553A'), 1.0, 1.15, 2.6);
  const ch = rbox(0.5, 0.7, 0.4, '#7A5CF0', 0, 0.35, 3.2);
  return { root: G(dome, drum, cols, flag, ls, rs, ch), pieces: [ls, rs, ch, dome, flag, cols] };
};
gen.scales = () => {
  const g = gen.balance(); const pillar = G(cyl(0.5, 0.6, 0.3, '#e9d9bf', 0, 0.15, 0), ...[0, 1, 2, 3].map(i => cyl(0.1, 0.1, 2.2, '#fff8ea', -2.6 + i * 0.35, 1.1, -1.4)), box(1.6, 0.2, 0.5, '#e9d9bf', -2.1, 2.3, -1.4));
  const gavel = G(rot(cyl(0.15, 0.15, 0.6, '#8A6A4A', 0, 0, 0), 0, 0, Math.PI / 2), cyl(0.04, 0.04, 0.8, '#8A6A4A', 0, -0.4, 0)); gavel.position.set(2.6, 1.0, 0.6); anim(gavel, t => gavel.rotation.z = Math.abs(Math.sin(t * 2)) * 0.5);
  g.root.add(pillar, gavel); g.pieces.splice(1, 0, gavel, pillar); return g;
};
gen.timeline = (ch, sj) => { // museum timeline: glossy road, milestone plinths with flags & glowing orbs, a gateway arch at the end
  const root = new THREE.Group(), pieces = []; const n = Math.max(3, (ch.sub || []).length);
  const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([-3.4 + u * 6.8, 0.06, Math.sin(u * Math.PI * 1.5) * 0.9]); }
  const road = tube(pts, 0.22, '#E9DCC6', { r: 0.6 }); road.scale.y = 0.25; root.add(road);
  const dash = tube(pts, 0.05, '#E0B43A', { e: '#E0B43A', ei: 0.4 }); dash.position.y = 0.06; root.add(dash);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const x = -3.4 + u * 6.8, z = Math.sin(u * Math.PI * 1.5) * 0.9; const c = pal(i); const hgt = 0.9 + (i % 3) * 0.35;
    const g = G(rbox(0.7, 0.24, 0.7, '#F4EEE4', 0, 0.12, 0, { r: 0.4 }), cyl(0.2, 0.26, hgt, c, 0, 0.24 + hgt / 2, 0, { r: 0.3 }), sph(0.24, c, 0, 0.5 + hgt, 0, { e: c, ei: 0.9 }), cyl(0.02, 0.02, 0.9, '#6B5D52', 0.32, 0.7 + hgt, 0), rbox(0.5, 0.32, 0.03, c, 0.58, 0.98 + hgt, 0));
    g.position.set(x, 0, z + 0.45); const flag = g.children[4], orb = g.children[2]; anim(g, t => { flag.rotation.y = Math.sin(t * 2 + i) * 0.35; orb.scale.setScalar(1 + Math.sin(t * 2.4 + i) * 0.08); }); root.add(g); pieces.push(g); }
  const arch = G(rbox(0.38, 2.2, 0.5, '#D8B98A', -0.75, 1.1, 0, { r: 0.4 }), rbox(0.38, 2.2, 0.5, '#D8B98A', 0.75, 1.1, 0, { r: 0.4 }), rbox(2.0, 0.42, 0.6, '#C9A26E', 0, 2.35, 0, { r: 0.4 }), tor(0.56, 0.08, '#E0B43A', 0, 1.6, 0, { m: 0.5, r: 0.3 }, Math.PI)); arch.position.set(3.3, 0, -1.4); arch.scale.setScalar(0.85); root.add(arch);
  const torch = G(cyl(0.06, 0.09, 0.8, '#8A6A4A', 0, 0, 0), cone(0.16, 0.4, '#ff8a2b', 0, 0.55, 0, { e: '#ff6a00', ei: 1.4 })); torch.position.set(-3.2, 0.8, -1.2); anim(torch, t => torch.children[1].scale.y = 1 + Math.sin(t * 8) * 0.15); root.add(torch);
  pieces.push(arch, torch);
  return { root, pieces };
};
gen.terrain = () => {
  const g = new THREE.PlaneGeometry(5, 4, 60, 48); const pos = g.attributes.position; const colors = [];
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); const h = Math.max(0, 1.2 * Math.exp(-((x + 1) ** 2 + (y - 0.4) ** 2) / 0.7) + 0.7 * Math.exp(-((x - 1.4) ** 2 + (y + 0.6) ** 2) / 0.5) + 0.12 * Math.sin(x * 3) * Math.cos(y * 2)); pos.setZ(i, h); const c = new THREE.Color(h > 0.9 ? '#a57c52' : h > 0.4 ? '#c9b26b' : '#7fbf6a'); colors.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals(); const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })); land.rotation.x = -Math.PI / 2;
  const contours = new THREE.Group(); [0.3, 0.6, 0.9].forEach(h => { const t = tor(0.9 - h * 0.6, 0.012, '#5b4636', -1, h, -0.4); t.rotation.x = Math.PI / 2; contours.add(t); });
  const river = tube([[-2.5, 0.05, 1.6], [-0.5, 0.05, 1.0], [0.6, 0.05, 1.4], [2.5, 0.05, 0.6]], 0.07, '#3A8FE0'); const hut = G(box(0.25, 0.2, 0.25, '#C2553A', 0, 0.1, 0), rot(cone(0.22, 0.2, '#8A6A4A', 0, 0.3, 0), 0, Math.PI / 4, 0)); hut.position.set(0.4, 0.1, 1.6);
  const grid = new THREE.GridHelper(5, 10, '#E0703A', '#E0703A'); grid.position.y = 1.7; grid.material.transparent = true; grid.material.opacity = 0.35;
  return { root: G(land, contours, river, hut, grid), pieces: [grid, contours, river, hut, land] };
};
gen.soil = () => {
  const layers = [['#5b4636', 0.5], ['#8A6A4A', 0.6], ['#C2553A', 0.6], ['#2b2b2b', 0.5], ['#d6b98a', 0.5]]; const root = new THREE.Group(), pieces = []; let y = 0;
  layers.forEach(([c, h], i) => { const b = rbox(3, h, 1.6, c, 0, y + h / 2, 0, { r: 0.9 }); y += h; root.add(b); pieces.push(b); });
  const plant = G(cyl(0.04, 0.04, 0.6, '#2FA870', 0, 0.3, 0), sph(0.2, '#3cbf6c', 0, 0.65, 0)); plant.position.set(0.6, y, 0); root.add(plant);
  const rain = new THREE.Group(); for (let i = 0; i < 12; i++) rain.add(cyl(0.015, 0.015, 0.2, '#3A8FE0', 0, 0, 0)); anim(rain, t => rain.children.forEach((r, i) => { const u = (t * 0.8 + i / 12) % 1; r.position.set(-1.4 + (i % 6) * 0.55, y + 2 - u * 2, (i % 2) * 0.5 - 0.25); })); root.add(rain);
  pieces.reverse(); return { root, pieces };
};
gen.forest = () => {
  const root = new THREE.Group(), pieces = []; const types = [['#1f7a3f', 'cone'], ['#3cbf6c', 'sph'], ['#a6c34a', 'cone'], ['#2FA870', 'sph'], ['#7fbf6a', 'cone']];
  for (let i = 0; i < 9; i++) { const [c, k] = types[i % 5]; const h = 0.8 + (i % 3) * 0.3; const top = k === 'cone' ? cone(0.45, h * 1.4, c, 0, h + 0.4, 0) : sph(0.55, c, 0, h + 0.3, 0); const tr = G(cyl(0.07, 0.1, h, '#8A6A4A', 0, h / 2, 0), top); tr.position.set(-2.4 + (i % 5) * 1.2, 0, Math.floor(i / 5) * 1.2 - 0.6); anim(tr, t => tr.rotation.z = Math.sin(t + i) * 0.03); root.add(tr); if (i < 5) pieces.push(tr); }
  const ground = box(6, 0.1, 3, '#8bc79a', 0, -0.05, 0); root.add(ground); return { root, pieces };
};
gen.dam = () => {
  const wall = box(0.5, 1.8, 3.6, '#cfd6de', 0, 0.9, 0); const res = box(2.4, 1.5, 3.4, '#3A8FE0', -1.45, 0.75, 0, { t: 0.7 }); const river = box(2.4, 0.2, 1.2, '#3A8FE0', 1.45, 0.1, 0, { t: 0.7 });
  const tank = G(cyl(0.7, 0.7, 0.8, '#C2553A', 0, 0.4, 0), sph(0.25, '#3A8FE0', 0, 0.85, 0, { t: 0.6 })); tank.position.set(2.2, 0, 1.6);
  const roof = G(rot(box(1, 0.08, 1, '#8A6A4A', 0, 0, 0), 0, 0, 0.4), cyl(0.04, 0.04, 1.2, '#888', 0.6, -0.6, 0)); roof.position.set(2.2, 2.2, -1.2);
  const drops = new THREE.Group(); for (let i = 0; i < 8; i++) drops.add(sph(0.05, '#3A8FE0', 0, 0, 0)); drops.position.set(0.3, 0, 0); anim(drops, t => drops.children.forEach((d, i) => { const u = (t * 0.8 + i / 8) % 1; d.position.set(u * 1.2, 1.6 - u * 1.4, -1 + (i % 4) * 0.6); }));
  return { root: G(wall, res, river, tank, roof, drops), pieces: [res, tank, roof, wall, drops] };
};
gen.mine = () => {
  const hill = cone(2.2, 2.2, '#a57c52', 0, 1.1, 0, { flat: true }); const shaft = cyl(0.4, 0.4, 0.2, '#222', 0.6, 0.9, 1.4);
  const ores = [['#8f8f8f', -2.4, 'Iron'], ['#E0B43A', -1.5, ''], ['#2b2b2b', 1.8, ''], ['#b87333', 2.5, '']].map(([c, x]) => mesh(new THREE.DodecahedronGeometry(0.35), M(c, { m: 0.6, flat: true }), x, 0.35, 1.2));
  const tower = G(cyl(0.06, 0.06, 2, '#555', -0.3, 1, 0), cyl(0.06, 0.06, 2, '#555', 0.3, 1, 0), tor(0.3, 0.05, '#555', 0, 2, 0)); tower.position.set(1.2, 0.8, 1.2); anim(tower, t => tower.children[2].rotation.z = t);
  const oil = G(cyl(0.3, 0.3, 0.8, '#333', 0, 0.4, 0), box(1.2, 0.08, 0.1, '#555', 0, 1.2, 0)); oil.position.set(-1.2, 0, -1.4); anim(oil, t => oil.children[1].rotation.z = Math.sin(t * 2) * 0.3);
  return { root: G(hill, shaft, ...ores, tower, oil), pieces: [ores[0], ores[1], ores[2], oil, tower] };
};
gen.farm = () => {
  const root = new THREE.Group(), pieces = []; const fields = [['#a6c34a', -1.6, -0.8], ['#E0B43A', 0.4, -0.8], ['#3cbf6c', -1.6, 0.9], ['#f4f4f4', 0.4, 0.9], ['#c9b26b', 2.2, 0]];
  fields.forEach(([c, x, z], i) => { const f = new THREE.Group(); f.add(box(1.8, 0.1, 1.5, '#8A6A4A', 0, 0, 0)); for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const p = i === 3 ? sph(0.1, '#fff', -0.7 + a * 0.35, 0.25, -0.5 + b * 0.33) : cone(0.08, 0.4, c, -0.7 + a * 0.35, 0.25, -0.5 + b * 0.33); f.add(p); } f.position.set(x, 0, z); if (i === 4) f.scale.set(0.6, 1, 1.6); anim(f, t => f.children.forEach((p, k) => { if (k) p.rotation.z = Math.sin(t * 2 + k) * 0.1; })); root.add(f); pieces.push(f); });
  return { root, pieces };
};
gen.transport = () => {
  const road = box(6, 0.05, 1, '#555', 0, 0.02, 0.8); const rail = G(box(6, 0.05, 0.08, '#999', 0, 0.06, -0.6), box(6, 0.05, 0.08, '#999', 0, 0.06, -1.0)); const sea = box(6, 0.05, 1.2, '#3A8FE0', 0, 0, -2.2, { t: 0.7 });
  const car = G(rbox(0.7, 0.3, 0.4, '#E0703A', 0, 0.25, 0), sph(0.08, '#222', -0.2, 0.08, 0.2), sph(0.08, '#222', 0.2, 0.08, 0.2)); car.position.z = 0.8; anim(car, t => car.position.x = ((t * 0.8) % 6) - 3);
  const train = G(rbox(1.4, 0.35, 0.35, '#7A5CF0', 0, 0.28, 0), rbox(0.6, 0.35, 0.35, '#7A5CF0', 1.1, 0.28, 0)); train.position.z = -0.8; anim(train, t => train.position.x = 3 - ((t * 0.6) % 7));
  const ship = G(rbox(1, 0.25, 0.4, '#C2553A', 0, 0.15, 0), box(0.3, 0.3, 0.2, '#fff', 0, 0.45, 0)); ship.position.z = -2.2; anim(ship, t => ship.position.x = Math.sin(t * 0.3) * 2);
  const plane = G(rbox(1, 0.18, 0.18, '#fff', 0, 0, 0), box(0.25, 0.04, 1.2, '#3A8FE0', 0, 0, 0)); anim(plane, t => plane.position.set(Math.cos(t * 0.5) * 2.4, 2.6, Math.sin(t * 0.5) * 1.2));
  return { root: G(road, rail, sea, car, train, ship, plane), pieces: [car, train, ship, plane] };
};
gen.recycle = () => {
  const bins = ['#2FA870', '#3A8FE0', '#E0B43A', '#D9487A'].map((c, i) => G(rbox(0.7, 1, 0.7, c, 0, 0.5, 0), box(0.78, 0.1, 0.78, c, 0, 1.05, 0)));
  bins.forEach((b, i) => b.position.set(-1.8 + i * 1.2, 0, 0));
  const arrows = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = tor(0.9, 0.08, '#2FA870', 0, 0, 0, {}, 1.6); a.rotation.z = i * 2.1; arrows.add(a); } arrows.position.set(0, 2.6, 0); anim(arrows, t => arrows.rotation.z = -t * 0.6);
  const bulb = sph(0.25, '#ffd75a', 2.6, 2.6, 0, { e: '#ffb000' });
  return { root: G(...bins, arrows, bulb), pieces: [bins[0], bins[1], arrows, bins[2], bulb, bins[3]] };
};
gen.book = (ch) => { // pop-up storybook: curved pages, flipping leaf and one floating story token per part
  const col = ch.color || '#B04AC0'; const root = new THREE.Group(); const pieces = [];
  const coverM = M(col, { r: 0.35 }); const L = (ch.parts || ch.sub || []).length || 4;
  const cv = (x, ry) => { const g = rbox(2.5, 0.12, 3.2, col, 0, 0, 0, { r: 0.35 }); g.material = coverM; const gr = new THREE.Group(); gr.add(g); g.position.x = x > 0 ? 1.25 : -1.25; gr.rotation.z = ry; return gr; };
  const left = cv(-1, 0.1), right = cv(1, -0.1); left.position.y = right.position.y = 0.2; root.add(left, right);
  const spine = cyl(0.14, 0.14, 3.2, col, 0, 0.18, 0); spine.rotation.x = Math.PI / 2; root.add(spine);
  const pageGeo = side => { const g = new THREE.PlaneGeometry(2.35, 3.0, 24, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1.175; p.setX(i, side * x); p.setZ(i, Math.sin(x / 2.35 * Math.PI) * 0.22); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2); return g; };
  const pm = new THREE.MeshPhysicalMaterial({ color: '#FFF8EA', roughness: 0.85, side: THREE.DoubleSide, sheen: 0.4 });
  for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(pageGeo(-1), pm); pl.position.y = 0.3 + k * 0.035; pl.rotation.z = 0.1 - k * 0.012; pl.receiveShadow = true; const pr = new THREE.Mesh(pageGeo(1), pm); pr.position.y = 0.3 + k * 0.035; pr.rotation.z = -0.1 + k * 0.012; pr.receiveShadow = true; root.add(pl, pr); }
  // text lines on pages
  const lineM = M('#C9B79C', { r: 0.9 }); for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 7; k++) { const ln = box(1.5 - (k % 3) * 0.25, 0.01, 0.05, '#C9B79C', s * 1.2, 0.47 + Math.sin(1.2 / 2.35 * Math.PI) * 0.0, -1.1 + k * 0.33); ln.material = lineM; root.add(ln); }
  const leafG = pageGeo(1); const leaf = new THREE.Mesh(leafG, pm); leaf.position.y = 0.45; anim(leaf, t => { leaf.rotation.z = -0.1 - ((Math.sin(t * 0.6) + 1) / 2) * 2.9; }); root.add(leaf);
  // ribbon bookmark + quill + inkpot + glowing diya
  const rib = box(0.16, 0.02, 1.6, '#E0703A', 0.5, 0.5, 1.9); rib.rotation.x = 0.5; root.add(rib);
  const ink = G(cyl(0.32, 0.38, 0.45, '#2E2A55', 0, 0.22, 0), cyl(0.16, 0.16, 0.12, '#1C1A33', 0, 0.5, 0)); ink.position.set(3.1, 0, 1.1); root.add(ink);
  const quill = G(cyl(0.025, 0.045, 1.9, '#8A6A4A', 0, 0, 0), mesh(new THREE.SphereGeometry(0.34, 20, 12), M('#FFFFFF', { r: 0.6 }), 0, 0.75, 0)); quill.children[1].scale.set(0.35, 1.9, 0.12); quill.position.set(3.0, 1.0, 1.0); quill.rotation.z = 0.35; anim(quill, t => quill.rotation.x = Math.sin(t * 1.2) * 0.08); root.add(quill);
  const diya = G(mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#C2553A', { ds: true }), 0, 0.42, 0), cone(0.1, 0.32, '#FFB020', 0, 0.62, 0, { e: '#FF8A00', ei: 1.6 })); diya.position.set(-3.1, 0, 1.0); anim(diya, t => { diya.children[1].scale.set(1, 1 + Math.sin(t * 9) * 0.15, 1); }); root.add(diya);
  // story tokens: one glossy floating medallion per part, rising from the pages
  const tokCol = ['#E0703A', '#7A5CF0', '#2FA870', '#3A8FE0', '#E0B43A', '#D9487A'];
  for (let i = 0; i < Math.max(3, Math.min(6, L)); i++) { const a = (i / Math.max(3, Math.min(6, L))) * Math.PI * 2; const tc = tokCol[i % 6];
    const tok = G(cyl(0.42, 0.42, 0.12, tc, 0, 0, 0, { r: 0.25 }), tor(0.42, 0.05, '#FFD98A', 0, 0, 0, { m: 0.6, r: 0.25 }), mesh(new THREE.IcosahedronGeometry(0.18, 1), M('#FFFFFF', { e: tc, ei: 0.5 }), 0, 0.12, 0)); tok.children[0].rotation.x = Math.PI / 2; tok.children[1].rotation.x = 0; tok.children[2].position.set(0, 0, 0.08);
    const stem = cyl(0.015, 0.015, 1, '#E9C46A', 0, 0, 0); const g = G(tok, stem); stem.position.y = -0.6; const x = Math.cos(a) * 1.9, z = Math.sin(a) * 0.9 - 0.2, y = 2.0 + (i % 2) * 0.5;
    g.position.set(x, y, z); anim(g, t => { g.position.y = y + Math.sin(t * 1.1 + i) * 0.15; tok.rotation.y = t * 0.7 + i; }); root.add(g); pieces.push(g); }
  pieces.push(leaf, quill, diya, ink);
  return { root, pieces };
};
gen.envelope = () => {
  const body = rbox(3, 1.9, 0.12, '#f4e3c4', 0, 1.3, 0); const flap = mesh(new THREE.ConeGeometry(1.75, 1.0, 4, 1), M('#E0B43A'), 0, 2.0, 0.12); flap.rotation.set(Math.PI / 2, 0, Math.PI / 4); flap.scale.set(1, 1, 0.08); anim(flap, t => flap.rotation.x = Math.PI / 2 + Math.sin(t) * 0.25);
  const stamp = box(0.5, 0.6, 0.02, '#D9487A', 1.1, 1.8, 0.14); const lines = G(...[0, 1, 2].map(i => box(1.5, 0.06, 0.02, '#8A6A4A', -0.4, 1.1 - i * 0.25, 0.14)));
  const board = G(rbox(1.6, 1.2, 0.08, '#8A6A4A', 0, 0, 0), box(1.3, 0.9, 0.02, '#fff8ea', 0, 0, 0.06), sph(0.06, '#E0703A', 0, 0.4, 0.1)); board.position.set(-2.6, 2.6, -0.6);
  const mail = G(rbox(0.8, 0.5, 0.06, '#3A8FE0', 0, 0, 0)); mail.position.set(2.6, 2.6, -0.4); anim(mail, t => mail.position.y = 2.6 + Math.sin(t * 1.5) * 0.15);
  return { root: G(body, flap, stamp, lines, board, mail), pieces: [lines, stamp, board, mail, body] };
};
gen.blocks = (ch) => {
  const root = new THREE.Group(), pieces = []; const words = 9; for (let i = 0; i < words; i++) { const b = rbox(0.8, 0.5, 0.5, pal(i), -2.4 + (i % 5) * 1.0 + (Math.floor(i / 5) * 0.5), 0.3 + Math.floor(i / 5) * 0.55, 0); root.add(b); if (i < 6) pieces.push(b); anim(b, t => b.position.z = Math.sin(t * 1.2 + i) * 0.08); }
  const bubble = G(sph(0.6, '#fff', 0, 0, 0), cone(0.2, 0.4, '#fff', -0.4, -0.55, 0)); bubble.position.set(1.8, 2.4, 0); bubble.scale.z = 0.4; root.add(bubble); pieces.push(bubble);
  return { root, pieces };
};
// literature: stage with characters ("parts")
gen.stage = (ch) => {
  const floor = cyl(3, 3, 0.3, '#8A6A4A', 0, 0.15, 0, { r: 0.6 }, 48); const curtainL = G(), curtainR = G();
  for (let i = 0; i < 5; i++) { curtainL.add(cyl(0.18, 0.18, 3.4, '#a8243a', -2.8 + i * 0.3, 1.9, -1.6)); curtainR.add(cyl(0.18, 0.18, 3.4, '#a8243a', 1.6 + i * 0.3, 1.9, -1.6)); }
  const arch = box(6.4, 0.4, 0.3, '#E0B43A', 0, 3.6, -1.6, { m: 0.6 });
  const pieces = []; const n = Math.max(3, (ch.parts || []).length);
  for (let i = 0; i < n; i++) { const a = (i / (n - 1 || 1) - 0.5) * 2.4; const f = G(cone(0.32, 0.9, pal(i), 0, 0.75, 0), sph(0.2, '#f1c6a8', 0, 1.35, 0)); if (i === 0) f.add(tor(0.16, 0.035, '#E0B43A', 0, 1.53, 0, { m: 0.9 })); f.position.set(Math.sin(a) * 1.8, 0.3, Math.cos(a) * 0.8); f.lookAt(0, 0.3, 4); anim(f, t => f.position.y = 0.3 + Math.abs(Math.sin(t * 1.5 + i)) * 0.06); pieces.push(f); }
  const light = cone(0.8, 2.6, '#fff6c8', 0, 2.2, 0, { t: 0.12, e: '#fff6c8' });
  return { root: G(floor, curtainL, curtainR, arch, light, ...pieces), pieces };
};
const people = (n, ch) => { const out = []; for (let i = 0; i < n; i++) { const f = G(cone(0.3, 0.85, pal(i + 2), 0, 0.43, 0), sph(0.19, '#f1c6a8', 0, 1.0, 0)); out.push(f); } return out; };
gen.camera = (ch) => {
  const cam = G(rbox(1.2, 0.8, 0.7, '#333', 0, 0, 0), rot(cyl(0.3, 0.3, 0.5, '#555', 0, 0, 0.5), Math.PI / 2, 0, 0), cyl(0.22, 0.22, 0.02, '#3A8FE0', 0, 0, 0.76, { m: 0.9 })); cam.position.set(0, 2.2, 0);
  const tri = G(...[0, 1, 2].map(i => rot(cyl(0.03, 0.03, 2.0, '#888', Math.cos(i * 2.1) * 0.35, 0.95, Math.sin(i * 2.1) * 0.35), Math.sin(i * 2.1) * 0.2, 0, -Math.cos(i * 2.1) * 0.2)));
  const flash = sph(0.12, '#fff', 0.4, 2.7, 0, { e: '#fff', ei: 0 }); anim(flash, t => flash.material.emissiveIntensity = (t % 3) < 0.15 ? 3 : 0);
  const p = people(3, ch); p.forEach((f, i) => f.position.set(-2 + i * 2, 0, 2.0 + (i === 1 ? 0.6 : 0))); p[1].scale.setScalar(0.7);
  return { root: G(cam, tri, flash, ...p), pieces: [p[0], p[1], cam] };
};
gen.elevator = (ch) => {
  const shaft = box(1.6, 4, 1.6, '#cfd6de', 0, 2, -0.2, { t: 0.25 }); const car = G(rbox(1.3, 1.3, 1.3, '#E0B43A', 0, 0, 0, { m: 0.6 })); anim(car, t => car.position.y = 0.8 + (Math.sin(t * 0.6) + 1) * 1.2);
  const boy = G(cone(0.25, 0.7, '#3A8FE0', 0, 0.35, 0), sph(0.15, '#f1c6a8', 0, 0.82, 0)); boy.position.set(0, -0.6, 0.2); car.add(boy);
  const lady = G(cone(0.3, 0.9, '#333', 0, 0.45, 0), sph(0.18, '#f1c6a8', 0, 1.05, 0)); lady.position.set(2, 0, 0.6);
  const btns = G(...[0, 1, 2, 3].map(i => sph(0.08, i === 2 ? '#E0703A' : '#fff', 0, i * 0.25, 0))); btns.position.set(-1.2, 1, 0.7);
  return { root: G(shaft, car, lady, btns), pieces: [boy, lady, btns] };
};
gen.city = (ch) => {
  const root = new THREE.Group(); for (let i = 0; i < 10; i++) { const h = 0.8 + (i * 37 % 7) * 0.35; root.add(rbox(0.7, h, 0.7, '#5d6b7a', -2.6 + (i % 5) * 1.3, h / 2, -1.2 - Math.floor(i / 5) * 1.2, { r: 0.8 })); }
  const tvs = G(...[0, 1, 2, 3].map(i => box(0.4, 0.3, 0.05, '#7ab8ff', -2.6 + i * 1.3, 0.8, -0.82, { e: '#3a8fe0', ei: 1 }))); anim(tvs, t => tvs.children.forEach((s, i) => s.material.emissiveIntensity = 0.6 + Math.sin(t * 4 + i) * 0.4));
  const man = G(cone(0.25, 0.8, '#E0703A', 0, 0.4, 0), sph(0.16, '#f1c6a8', 0, 0.92, 0)); anim(man, t => man.position.set(-2 + ((t * 0.3) % 4), 0, 0.8));
  const car = G(rbox(1, 0.5, 0.6, '#222', 0, 0.3, 0), sph(0.08, '#e33', 0.5, 0.4, 0.2, { e: '#e33' })); car.position.set(2, 0, 1.4);
  const moon = sph(0.3, '#fff6c8', 2.6, 3.2, -2, { e: '#fff6c8', ei: 0.8 });
  return { root: G(root, tvs, man, car, moon), pieces: [man, car, tvs] };
};
gen.classroom = (ch) => {
  const board = G(rbox(3, 1.4, 0.1, '#2b5b3f', 0, 0, 0), box(2.8, 0.05, 0.12, '#8A6A4A', 0, -0.72, 0.05)); board.position.set(0, 2.2, -1.6);
  const desks = new THREE.Group(); for (let i = 0; i < 4; i++) desks.add(G(box(0.9, 0.08, 0.5, '#8A6A4A', -1.5 + i * 1.0, 0.6, 0.8), box(0.08, 0.6, 0.08, '#8A6A4A', -1.5 + i * 1.0, 0.3, 0.8)));
  const teacher = G(cone(0.35, 1.0, '#7A5CF0', 0, 0.5, 0), sph(0.2, '#f1c6a8', 0, 1.15, 0)); teacher.position.set(1.6, 0, -0.9);
  const boy = G(cone(0.26, 0.7, '#E0703A', 0, 0.35, 0), sph(0.15, '#f1c6a8', 0, 0.82, 0)); boy.position.set(-1.5, 0, 1.4);
  const villagers = G(...people(3).map((p, i) => { p.position.set(-1.0 + i * 0.6, 0, 2.1); p.scale.setScalar(0.85); return p; }));
  return { root: G(board, desks, teacher, boy, villagers), pieces: [teacher, boy, villagers] };
};
gen.haunted = (ch) => {
  const house = G(rbox(2, 1.6, 1.6, '#4a3f5c', 0, 0.8, 0), rot(mesh(new THREE.ConeGeometry(1.6, 1, 4), M('#2b2433')), 0, Math.PI / 4, 0)); house.children[1].position.y = 2.1;
  const door = box(0.5, 0.8, 0.05, '#E0B43A', 0, 0.4, 0.82, { e: '#E0B43A', ei: 0.4 });
  const ghosts = new THREE.Group(); for (let i = 0; i < 4; i++) { const g = sph(0.25, '#ffffff', 0, 0, 0, { t: 0.55, e: '#cfd8ff', ei: 0.5 }); g.scale.y = 1.4; ghosts.add(g); } anim(ghosts, t => ghosts.children.forEach((g, i) => { const a = t * 0.4 + i * 1.57; g.position.set(Math.cos(a) * 1.8, 1.4 + Math.sin(t + i) * 0.3, Math.sin(a) * 1.8); }));
  const person = G(cone(0.25, 0.8, '#3A8FE0', 0, 0.4, 0), sph(0.16, '#f1c6a8', 0, 0.92, 0)); person.position.set(1.8, 0, 1.4);
  return { root: G(house, door, ghosts, person), pieces: [ghosts, door, person] };
};
gen.arena = (ch) => {
  const arena = cyl(2.8, 2.8, 0.2, '#d6b98a', 0, 0.1, 0, {}, 48); const wall = mesh(new THREE.CylinderGeometry(3, 3, 0.8, 48, 1, true), M('#8A6A4A', { ds: true }), 0, 0.4, 0);
  const lion = (c) => G(sph(0.45, c, 0, 0.5, 0), sph(0.3, '#b8862b', 0, 0.75, 0.45), tor(0.32, 0.12, '#8a5a1b', 0, 0.75, 0.38)); const l1 = lion('#d9a441'), l2 = lion('#c9943a'); l1.position.set(-0.8, 0.2, 0); l2.position.set(0.8, 0.2, 0.3); l2.rotation.y = -1; anim(l1, t => l1.rotation.y = Math.sin(t) * 0.5);
  const glove = G(rbox(0.3, 0.35, 0.1, '#fff', 0, 0, 0)); glove.position.set(0, 0.35, 0.8); anim(glove, t => glove.rotation.z = t);
  const king = G(cone(0.3, 0.9, '#7A5CF0', 0, 0.45, 0), sph(0.18, '#f1c6a8', 0, 1.05, 0), tor(0.15, 0.04, '#E0B43A', 0, 1.22, 0, { m: 0.9 })); king.position.set(-2.4, 0.8, -1.6);
  const knight = G(cone(0.3, 0.9, '#3A8FE0', 0, 0.45, 0), sph(0.18, '#cfd6de', 0, 1.05, 0, { m: 0.8 })); knight.position.set(2.2, 0.8, -1.8);
  const lady = G(cone(0.3, 0.9, '#D9487A', 0, 0.45, 0), sph(0.18, '#f1c6a8', 0, 1.05, 0)); lady.position.set(0.4, 0.8, -2.6);
  return { root: G(arena, wall, l1, l2, glove, king, knight, lady), pieces: [king, knight, lady, l1, glove] };
};
gen.speck = (ch) => {
  const paper = box(3.6, 0.05, 2.6, '#fffaf0', 0, 0.5, 0); const lines = G(...[0, 1, 2, 3, 4, 5].map(i => box(3.2, 0.01, 0.02, '#c9d6ff', 0, 0.53, -1 + i * 0.4)));
  const mite = sph(0.08, '#D9487A', 0, 0.6, 0); anim(mite, t => mite.position.set(Math.sin(t * 0.7) * 1.2, 0.58, Math.cos(t * 0.5) * 0.7));
  const pen = G(cyl(0.06, 0.06, 2, '#333', 0, 0, 0), cone(0.06, 0.2, '#E0B43A', 0, -1.1, 0, { m: 0.9 })); pen.position.set(1.4, 1.6, 0.4); pen.rotation.z = 0.6;
  const lens = tor(0.5, 0.06, '#8A6A4A', -1.2, 1.4, 0.4); const glass = mesh(new THREE.CircleGeometry(0.48, 32), M('#cfe8ff', { t: 0.4, ds: true }), -1.2, 1.4, 0.4);
  return { root: G(paper, lines, mite, pen, lens, glass), pieces: [mite, pen, lens] };
};
gen.music = (ch) => {
  const harp = G(tube([[-0.8, 0, 0], [-1, 1.6, 0], [0, 2.8, 0], [0.8, 2.2, 0]], 0.08, '#E0B43A', { m: 0.6 }), cyl(0.08, 0.08, 2.4, '#E0B43A', 0.8, 1.0, 0, { m: 0.6 })); const strings = new THREE.Group(); for (let i = 0; i < 7; i++) strings.add(cyl(0.008, 0.008, 1.4 + i * 0.12, '#fff', -0.5 + i * 0.18, 0.9 + i * 0.05, 0));
  harp.add(strings); harp.position.x = -1.2;
  const notes = new THREE.Group(); for (let i = 0; i < 8; i++) { const n = G(sph(0.1, pal(i), 0, 0, 0), cyl(0.015, 0.015, 0.35, pal(i), 0.09, 0.17, 0)); notes.add(n); } anim(notes, t => notes.children.forEach((n, i) => { const u = (t * 0.25 + i / 8) % 1; n.position.set(-0.4 + u * 3.2, 1.0 + Math.sin(u * 6 + i) * 0.6 + u * 1.2, Math.cos(i) * 0.5); }));
  const listener = G(cone(0.3, 0.9, '#7A5CF0', 0, 0.45, 0), sph(0.18, '#f1c6a8', 0, 1.05, 0)); listener.position.set(2.4, 0, 0.6);
  return { root: G(harp, notes, listener), pieces: [harp, notes, listener] };
};
gen.scroll = (ch) => {
  const paper = mesh(new THREE.PlaneGeometry(2.6, 3, 1, 1), M('#f4e3c4', { ds: true }), 0, 1.8, 0); const r1 = cyl(0.14, 0.14, 2.9, '#8A6A4A', 0, 3.35, 0); r1.rotation.z = Math.PI / 2; const r2 = r1.clone(); r2.position.y = 0.25;
  const lines = G(...[0, 1, 2, 3, 4, 5].map(i => box(1.8 - (i % 2) * 0.4, 0.05, 0.01, '#8A6A4A', 0, 2.8 - i * 0.38, 0.02)));
  const diya = G(mesh(new THREE.SphereGeometry(0.35, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#C2553A')), cone(0.1, 0.35, '#ffb000', 0, 0.2, 0, { e: '#ff8a00', ei: 1.4 })); diya.position.set(2.0, 0.4, 0.6); anim(diya, t => diya.children[1].scale.y = 1 + Math.sin(t * 9) * 0.15);
  const poet = G(cone(0.3, 0.9, '#D9822B', 0, 0.45, 0), sph(0.18, '#f1c6a8', 0, 1.05, 0)); poet.position.set(-2.0, 0, 0.6);
  return { root: G(paper, r1, r2, lines, diya, poet), pieces: [poet, lines, diya] };
};
gen.flowchart = () => {
  const root = new THREE.Group(), pieces = []; const nodes = [['#3AA0E0', 0, 3.2, 'box'], ['#E0B43A', 0, 2.2, 'dia'], ['#2FA870', -1.4, 1.1, 'box'], ['#E0703A', 1.4, 1.1, 'box'], ['#7A5CF0', 0, 0.2, 'box']];
  nodes.forEach(([c, x, y, k], i) => { const n = k === 'dia' ? rot(box(0.7, 0.7, 0.2, c, x, y, 0), 0, 0, Math.PI / 4) : rbox(1.4, 0.55, 0.2, c, x, y, 0); root.add(n); pieces.push(n); });
  [[[0, 2.9, 0], [0, 2.6, 0]], [[-0.4, 2.0, 0], [-1.4, 1.4, 0]], [[0.4, 2.0, 0], [1.4, 1.4, 0]], [[-1.4, 0.8, 0], [-0.4, 0.4, 0]], [[1.4, 0.8, 0], [0.4, 0.4, 0]]].forEach(([a, b]) => root.add(tube([a, b], 0.03, '#555')));
  const loop = tor(0.5, 0.04, '#D9487A', 2.6, 2.2, 0, {}, Math.PI * 1.7); anim(loop, t => loop.rotation.z = -t * 2); root.add(loop); pieces.push(loop);
  return { root, pieces };
};
gen.classobj = () => {
  const blueprint = G(rbox(1.8, 2.2, 0.1, '#3A6FE0', 0, 0, 0), ...[0, 1, 2].map(i => box(1.3, 0.08, 0.02, '#cfe0ff', 0, 0.6 - i * 0.4, 0.07))); blueprint.position.set(-2, 1.8, 0);
  const objs = [0, 1, 2].map(i => { const o = G(rbox(0.9, 0.9, 0.9, pal(i), 0, 0, 0)); o.position.set(1.2 + (i - 1) * 1.1, 1.0 + (i % 2) * 1.1, 0); anim(o, t => o.rotation.y = t + i); return o; });
  const beam = tube([[-1.1, 1.8, 0], [0.4, 1.4, 0]], 0.03, '#E0B43A', { e: '#E0B43A' });
  return { root: G(blueprint, ...objs, beam), pieces: [blueprint, objs[0], objs[1], objs[2], beam] };
};
gen.capsule = () => {
  const cap = G(mesh(new THREE.CapsuleGeometry(0.7, 1.6, 8, 24), M('#3AA0E0', { t: 0.5 })), sph(0.3, '#E0703A', 0, 0.5, 0), sph(0.3, '#2FA870', 0, -0.4, 0)); cap.rotation.z = Math.PI / 2; cap.position.y = 1.8; anim(cap, t => cap.rotation.x = t * 0.5);
  const lock = G(rbox(0.6, 0.5, 0.3, '#E0B43A', 0, 0, 0, { m: 0.7 }), tor(0.2, 0.05, '#E0B43A', 0, 0.3, 0, { m: 0.7 }, Math.PI)); lock.position.set(-2.4, 1.0, 0.4);
  const key = G(tor(0.15, 0.05, '#aaa', 0, 0, 0, { m: 0.9 }), box(0.5, 0.06, 0.06, '#aaa', 0.4, 0, 0, { m: 0.9 })); key.position.set(2.4, 1.0, 0.4); anim(key, t => key.rotation.x = t);
  return { root: G(cap, lock, key), pieces: [lock, cap, key] };
};
gen.array = () => {
  const root = new THREE.Group(), pieces = []; const vals = [5, 2, 8, 1, 9, 3]; const cells = vals.map((v, i) => { const b = rbox(0.62, 0.3 + v * 0.22, 0.62, pal(i), -1.75 + i * 0.7, (0.3 + v * 0.22) / 2, 0); root.add(b); return b; });
  anim(root, t => { const k = Math.floor(t * 0.8) % 6; cells.forEach((c, i) => { c.position.z = i === k ? 0.4 : 0; }); });
  const grid = G(); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid.add(rbox(0.4, 0.4, 0.15, '#cfd6de', c * 0.48, -r * 0.48, 0)); grid.position.set(-0.5, 3.4, -0.8);
  const ptr = cone(0.15, 0.35, '#E0703A', 0, 3.1, 0.4); ptr.rotation.z = Math.PI; anim(ptr, t => { ptr.position.x = -1.75 + (Math.floor(t * 0.8) % 6) * 0.7; ptr.position.y = 2.7; });
  root.add(grid, ptr); pieces.push(grid, ptr, cells[0], cells[3], cells[4]); return { root, pieces };
};

// ---------- subject icon objects for the home hero ----------
export function subjectIcon(key, color) {
  const c = color;
  switch (key) {
    case 'phy': { const g = G(sph(0.32, c, 0, 0, 0, { e: c, ei: 0.3 })); for (let i = 0; i < 3; i++) { const t = tor(0.85, 0.035, c, 0, 0, 0); t.rotation.set(i * 1.05, i * 0.7, 0); g.add(t); } anim(g, t => g.rotation.y = t * 0.8); return g; }
    case 'chem': { const g = G(mesh(new THREE.ConeGeometry(0.6, 1.0, 32, 1, true), M('#dff3ff', { t: 0.45, ds: true }), 0, 0, 0), cyl(0.18, 0.18, 0.5, '#dff3ff', 0, 0.7, 0, { t: 0.45 }), cone(0.52, 0.55, c, 0, -0.22, 0, { t: 0.85 })); return g; }
    case 'bio': { const g = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i * 0.6, y = -0.8 + i * 0.15; g.add(sph(0.08, c, Math.cos(a) * 0.4, y, Math.sin(a) * 0.4), sph(0.08, '#E0703A', -Math.cos(a) * 0.4, y, -Math.sin(a) * 0.4)); } anim(g, t => g.rotation.y = t); return g; }
    case 'math': { const g = G(mesh(new THREE.IcosahedronGeometry(0.7), M(c, { flat: true }))); anim(g, t => g.rotation.set(t * 0.4, t * 0.6, 0)); return g; }
    case 'hist': { const g = G(box(1.3, 0.12, 0.8, '#efe2c8', 0, -0.6, 0), mesh(new THREE.ConeGeometry(0.85, 0.35, 4), M(c), 0, 0.62, 0)); g.children[1].rotation.y = Math.PI / 4; g.children[1].scale.z = 0.6; for (let i = 0; i < 4; i++) g.add(cyl(0.08, 0.08, 1, '#fff8ea', -0.45 + i * 0.3, 0, 0)); return g; }
    case 'geo': { const g = gen.globe().root.children[0]; g.scale.setScalar(0.5); g.position.set(0, 0, 0); return G(g); }
    case 'engl': { const g = G(cyl(0.05, 0.09, 1.4, c, 0, 0, 0), cone(0.09, 0.3, '#333', 0, -0.85, 0)); g.rotation.z = 0.5; anim(g, t => g.rotation.z = 0.5 + Math.sin(t * 2) * 0.15); return g; }
    case 'lit': { const g = G(rot(rbox(0.7, 0.95, 0.08, c, -0.36, 0, 0), 0, 0.4, 0), rot(rbox(0.7, 0.95, 0.08, c, 0.36, 0, 0), 0, -0.4, 0), box(0.62, 0.86, 0.12, '#fffaf0', 0, 0, 0.05)); return g; }
    case 'hindi': { const g = G(mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(c)), cone(0.14, 0.45, '#ffb000', 0, 0.25, 0, { e: '#ff8a00', ei: 1.4 })); anim(g, t => g.children[1].scale.y = 1 + Math.sin(t * 9) * 0.15); return g; }
    case 'comp': { const g = G(rbox(1.3, 0.85, 0.08, '#2b3340', 0, 0.15, 0), box(1.15, 0.7, 0.02, c, 0, 0.15, 0.06, { e: c, ei: 0.5 }), box(0.15, 0.3, 0.1, '#2b3340', 0, -0.4, 0), box(0.6, 0.05, 0.3, '#2b3340', 0, -0.55, 0)); return g; }
  }
  return sph(0.5, c);
}

export function buildModel(ch, subj) {
  const f = gen[ch.model] || gen.book;
  const { root, pieces } = f({ ...ch, color: subj.color }, subj);
  return { root, pieces: pieces.filter(Boolean) };
}
export const MODEL_TYPES = Object.keys(gen);
