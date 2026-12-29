// 3D studio viewer. Loads Three.js only when a 3D view is opened.
//  - on-demand rendering: frames are drawn only while orbiting/animating
//  - GPU clipping-plane "X-ray slicer" (no duplicate cutaway meshes)
//  - 3 shading modes: Studio PBR, MatCap clay (procedural 256px texture), X-ray glass
//  - optional real .glb models (Meshopt-compressed) mapped in assets/models/models.json
//  - full dispose() on leave so phones never leak GPU memory between chapters
import { S } from '../core/store.js';
import { glbMap } from '../core/data.js';
import { esc, ic } from '../core/util.js';

let LIB = null;
async function lib() {
  if (LIB) return LIB;
  const [THREE, oc, re, md] = await Promise.all([
    import('../../vendor/three/three.module.min.js'), import('../../vendor/three/OrbitControls.js'),
    import('../../vendor/three/RoomEnvironment.js'), import('./models.js')]);
  return (LIB = { THREE, OrbitControls: oc.OrbitControls, RoomEnvironment: re.RoomEnvironment, models: md });
}
export const webglOK = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();

function matcapTexture(THREE, base = '#E9A58A') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(96, 84, 10, 128, 128, 128);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(.18, base); gr.addColorStop(.75, shade(base, -.45)); gr.addColorStop(1, shade(base, -.75));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter'; const rim = g.createRadialGradient(128, 128, 100, 128, 128, 128); rim.addColorStop(0, 'rgba(255,255,255,0)'); rim.addColorStop(1, 'rgba(255,220,255,.35)'); g.fillStyle = rim; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shade(hex, a) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = a < 0 ? 0 : 255, p = Math.abs(a); r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }

export const partLabels = ch => ch.parts ? ch.parts.map(p => ({ name: p[0], desc: p[1] })) : ch.sub.map(s => ({ name: s[0], desc: '' }));

export async function mountViewer(host, ch, subj, opts = {}) {
  const gfx = S.state.prefs.gfx;
  host.innerHTML = `<div class="stage"><div class="ph"><div><div class="skel" style="width:160px;height:14px;margin:0 auto 10px"></div><small>Preparing 3D studio…</small></div></div></div>`;
  const stage = host.firstElementChild;
  if (!webglOK) { stage.querySelector('.ph').innerHTML = '<div>3D needs WebGL, which this device has turned off. The 2D diagram tab shows the same parts.</div>'; return { dispose() { } }; }
  let L; try { L = await lib(); } catch (e) { stage.querySelector('.ph').innerHTML = '<div>3D engine could not load. Try Settings → Repair cache.</div>'; return { dispose() { } }; }
  const { THREE, OrbitControls, RoomEnvironment, models } = L;
  const W = () => stage.clientWidth, H = () => stage.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: gfx !== 'saver', alpha: true, powerPreference: gfx === 'ultra' ? 'high-performance' : 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, gfx === 'ultra' ? 2 : 1.5));
  renderer.setSize(W(), H()); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true; renderer.shadowMap.enabled = gfx === 'ultra';
  stage.querySelector('.ph').remove(); stage.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); const env = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture; scene.environment = env;
  const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8877aa, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 6); key.castShadow = gfx === 'ultra'; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(subj.color), 0.9); rim.position.set(-6, 3, -5); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.ShadowMaterial({ opacity: 0.18 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // model: real GLB if mapped, else procedural
  let root, pieces = [], src = 'procedural';
  try {
    const map = await glbMap(); const file = map[ch.key];
    if (file) {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('../../vendor/three/GLTFLoader.js'), import('../../vendor/three/meshopt_decoder.module.js')]);
      const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
      const g = await gl.loadAsync('assets/models/' + file); root = g.scene; pieces = root.children.slice(); src = 'glb';
    }
  } catch (e) { console.warn('glb fallback', e); }
  if (!root) { const m = models.buildModel(ch, subj); root = m.root; pieces = m.pieces; }
  scene.add(root);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const R = Math.max(size.x, size.y, size.z) || 3; floor.position.y = box.min.y - 0.01;
  cam.position.set(ctr.x + R * 1.25, ctr.y + R * 0.7, ctr.z + R * 1.55); cam.lookAt(ctr);
  const controls = new OrbitControls(cam, renderer.domElement); controls.target.copy(ctr); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = R * 0.5; controls.maxDistance = R * 4;

  // materials: keep originals, build alternates lazily
  const meshes = []; root.traverse(o => { if (o.isMesh) { o.userData.mat0 = o.material; meshes.push(o); } });
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), box.max.x + 0.01);
  const setClip = on => meshes.forEach(m => { const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach(x => { x.clippingPlanes = on ? [clip] : null; x.clipShadows = true; x.side = on ? THREE.DoubleSide : x.side; x.needsUpdate = true; }); });
  let matcapTex = null; const alt = new Map();
  function setMode(mode) {
    meshes.forEach(m => {
      const o = m.userData.mat0; if (mode === 'studio') { m.material = o; return; }
      const k = mode + (o.color ? o.color.getHexString() : '');
      if (!alt.has(k)) {
        const col = o.color ? '#' + o.color.getHexString() : '#cccccc';
        alt.set(k, mode === 'matcap' ? new THREE.MeshMatcapMaterial({ matcap: (matcapTex = matcapTex || matcapTexture(THREE)), color: new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .25) })
          : new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.28, roughness: 0.1, transmission: 0.6, thickness: 0.4, depthWrite: false, side: THREE.DoubleSide }));
      }
      m.material = alt.get(k);
    });
    setClip(slicing); kick();
  }

  // HUD
  const labels = partLabels(ch);
  const hud = document.createElement('div'); hud.className = 'hud';
  hud.innerHTML = `<div class="seg" role="group" aria-label="Shading"><button class="on" data-m="studio">Studio</button><button data-m="matcap">Clay</button><button data-m="xray">X-ray</button></div>
    <label><span>Slice</span><input type="range" min="0" max="100" value="100" aria-label="Cutaway slicer"></label>
    <button class="iconbtn" data-anim aria-label="Play animation" title="Animate">${ic('play', 18)}</button><button class="iconbtn" data-reset aria-label="Reset view" title="Reset">${ic('refresh', 18)}</button>`;
  const pick = document.createElement('div'); pick.className = 'pick';
  const badge = document.createElement('div'); badge.className = 'badge'; badge.textContent = src === 'glb' ? 'GLB model' : 'Tap a part';
  stage.append(hud, pick, badge);
  let slicing = false;
  hud.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { hud.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); setMode(b.dataset.m); });
  hud.querySelector('input').oninput = e => { const v = +e.target.value / 100; const was = slicing; slicing = v < 0.999; if (slicing !== was) setClip(slicing); clip.constant = box.min.x + (box.max.x - box.min.x) * v + 0.01; kick(); };
  let animOn = gfx === 'ultra'; const ab = hud.querySelector('[data-anim]');
  const syncAnim = () => { ab.innerHTML = ic(animOn ? 'pause' : 'play', 18); ab.classList.toggle('on', animOn); };
  ab.onclick = () => { animOn = !animOn; syncAnim(); kick(); }; syncAnim();
  hud.querySelector('[data-reset]').onclick = () => { cam.position.set(ctr.x + R * 1.25, ctr.y + R * 0.7, ctr.z + R * 1.55); controls.target.copy(ctr); kick(); };

  // picking
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let flash = null, down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects(pieces, true).find(h => !slicing || clip.distanceToPoint(h.point) >= 0); if (!hit) { pick.classList.remove('on'); return; }
    let o = hit.object; while (o && !pieces.includes(o)) o = o.parent; const i = pieces.indexOf(o); const lb = labels[i % Math.max(1, labels.length)] || { name: 'Part ' + (i + 1) };
    pick.innerHTML = `<b>${esc(lb.name)}</b>${lb.desc ? `<div class="muted">${esc(lb.desc)}</div>` : ''}`; pick.classList.add('on');
    flash = { o, t: performance.now() }; opts.onPick && opts.onPick(i, lb); kick();
  });

  // render loop: on demand
  let raf = 0, visible = true, alive = true; const t0 = performance.now();
  const ticks = []; scene.traverse(k => k.userData.tick && ticks.push(k));
  function frame() {
    raf = 0; if (!alive) return;
    const t = (performance.now() - t0) / 1000; const moving = controls.update();
    if (animOn) ticks.forEach(k => k.userData.tick(t));
    if (flash) { const d = (performance.now() - flash.t) / 1000; flash.o.scale.setScalar(1 + Math.sin(d * 12) * 0.07 * Math.max(0, 1 - d)); if (d > 1) { flash.o.scale.setScalar(1); flash = null; } }
    renderer.render(scene, cam);
    if (visible && !document.hidden && (animOn || moving || flash)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  controls.addEventListener('change', kick); controls.addEventListener('start', kick);
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }); io.observe(stage);
  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); kick(); }); ro.observe(stage);
  const vis = () => !document.hidden && kick(); document.addEventListener('visibilitychange', vis);
  kick();

  return {
    dispose() {
      alive = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', vis); controls.dispose();
      scene.traverse(o => { o.geometry?.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(m => { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); }); if (o.userData.mat0) o.userData.mat0.dispose?.(); });
      alt.forEach(m => m.dispose()); matcapTex?.dispose(); env.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}

// Living 3D Mastery Trophy Shelf: one glowing crystal per chapter rated Strong
export async function mountTrophies(host, items) {
  if (!webglOK || S.state.prefs.gfx === 'saver') return null;
  const { THREE, OrbitControls, RoomEnvironment } = await lib();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(host.clientWidth, host.clientHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; host.append(renderer.domElement);
  const scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
  const cam = new THREE.PerspectiveCamera(35, host.clientWidth / host.clientHeight, .1, 100); cam.position.set(0, 3.2, 9);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableZoom = false; ctl.autoRotate = S.state.prefs.gfx === 'ultra'; ctl.autoRotateSpeed = .8; ctl.target.set(0, .8, 0);
  const shelf = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, .25, 64), new THREE.MeshPhysicalMaterial({ color: '#2a2140', roughness: .25, clearcoat: 1 })); scene.add(shelf);
  const n = Math.max(items.length, 1); const gems = [];
  items.slice(0, 40).forEach((it, i) => {
    const a = i / Math.min(n, 40) * Math.PI * 2, r = 2.2 + (i % 3) * .6;
    const g = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), new THREE.MeshPhysicalMaterial({ color: it.color, emissive: it.color, emissiveIntensity: .45, roughness: .05, metalness: .1, transmission: .35, thickness: .6, clearcoat: 1 }));
    g.scale.y = 1.6; g.position.set(Math.cos(a) * r, .75, Math.sin(a) * r); scene.add(g); gems.push(g);
  });
  if (!items.length) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(.5, 0), new THREE.MeshPhysicalMaterial({ color: '#888', transparent: true, opacity: .35 })); g.position.y = .9; scene.add(g); gems.push(g); }
  scene.add(new THREE.AmbientLight(0xffffff, .4)); const L = new THREE.PointLight('#ffb36b', 30, 20); L.position.set(0, 5, 3); scene.add(L);
  let raf = 0, alive = true; const t0 = performance.now();
  const loop = () => { if (!alive) return; raf = requestAnimationFrame(loop); if (document.hidden) return; const t = (performance.now() - t0) / 1000; gems.forEach((g, i) => { g.rotation.y = t * .8 + i; g.position.y = .8 + Math.sin(t * 1.4 + i) * .08; }); ctl.update(); renderer.render(scene, cam); };
  loop();
  return { dispose() { alive = false; cancelAnimationFrame(raf); ctl.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); pm.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); } };
}
