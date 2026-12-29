#!/usr/bin/env python3
"""Learners Pro build + validator.

Turns content-src/ (the original Learners ICSE sources) into the split, offline-first
app in app/:
  * data/index.json            - tiny subject + chapter catalogue loaded at startup
  * data/notes/<subj>.json     - detailed notes, fetched only when a subject is opened
  * data/qbank/<subj>.json     - MCQs + flashcards, fetched on demand
  * data/wiki.json, clips.json - offline encyclopedia text (remote images stripped)
  * assets/icons/*.webp        - 3D icons extracted from the old 996 KB icons3d.js blob
  * js/three/models.js         - procedural 3D library wired to the local Three.js build
  * js/gen/diagrams.js         - SVG diagram engine as an ES module
  * sw-manifest.json           - versioned precache list for the service worker

It also validates content: duplicate ids, missing 3D generators, missing GLB paths,
broken Devanagari / replacement characters, empty questions and wrong answer indexes.
Usage:  python3 tools/build.py          (needs node for the ES-module subject files)
"""
import base64, hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'content-src')
APP = os.path.join(ROOT, 'app')
ORDER = ['phy', 'chem', 'bio', 'math', 'hist', 'geo', 'engl', 'lit', 'hindi', 'comp']
problems, warnings = [], []


def wj(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def load_subject(k):
    out = subprocess.run(['node', '--input-type=module', '-e',
                          f'import m from "{SRC}/data/{k}.js"; process.stdout.write(JSON.stringify(m))'],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def bad_text(s):
    return '\ufffd' in s or re.search(r'[\u00c0-\u00ff][\u0080-\u00bf]', s or '')


# ---------- 1. subject catalogue ----------
models_src = open(os.path.join(SRC, 'models.js'), encoding='utf-8').read()
generators = set(re.findall(r'^gen\.(\w+)\s*=', models_src, flags=re.M))
glb_map_path = os.path.join(APP, 'assets', 'models', 'models.json')
glb_map = json.load(open(glb_map_path)) if os.path.exists(glb_map_path) else {}
# Subject-identity glow palette (emerald Biology, royal-blue Physics, coral Chemistry,
# warm-amber History, violet Maths ...). One source of truth for every subject interface.
PALETTE = {'phy': '#3B63F0', 'chem': '#FF6B5B', 'bio': '#16B47A', 'math': '#8B5CF6', 'hist': '#E89A12',
           'geo': '#14A3B8', 'engl': '#F0507F', 'lit': '#C04FD0', 'hindi': '#F2801F', 'comp': '#0EA5E9'}
subjects, seen_ch = [], set()
for k in ORDER:
    s = load_subject(k)
    s['color'] = PALETTE.get(k, s.get('color'))
    for c in s['chapters']:
        key = f"{k}/{c['id']}"
        if key in seen_ch:
            problems.append(f'duplicate chapter id {key}')
        seen_ch.add(key)
        if c.get('model') not in generators:
            warnings.append(f'{key}: no 3D generator "{c.get("model")}" (falls back to book)')
        for field in ('t', 'sum'):
            if bad_text(c.get(field, '')):
                problems.append(f'{key}: encoding damage in {field}')
    subjects.append(s)
for key, rel in glb_map.items():
    if not os.path.exists(os.path.join(APP, 'assets', 'models', rel)):
        problems.append(f'models.json maps {key} -> missing file {rel}')
wj(os.path.join(APP, 'data', 'index.json'), {'v': 10, 'subjects': subjects})

# ---------- 2. notes + question bank ----------
qstats = {}
seen_q = set()
for k in ORDER:
    n = json.load(open(os.path.join(SRC, 'data', 'notes', k + '.json'), encoding='utf-8'))
    for cid, note in n.items():
        if bad_text(note.get('ov', '')):
            problems.append(f'notes {k}/{cid}: encoding damage')
    wj(os.path.join(APP, 'data', 'notes', k + '.json'), n)
    q = json.load(open(os.path.join(SRC, 'data', 'qbank', k + '.json'), encoding='utf-8'))
    cnt = 0
    for cid, subs in q.items():
        for si, pack in subs.items():
            for i, item in enumerate(pack.get('q', [])):
                cnt += 1
                if not item.get('q') or len(item.get('o', [])) < 2:
                    problems.append(f'qbank {k}/{cid}/{si}#{i}: empty question or options')
                elif not (0 <= item.get('a', -1) < len(item['o'])):
                    problems.append(f'qbank {k}/{cid}/{si}#{i}: answer index out of range')
                sig = hashlib.md5((item.get('q', '') + '|'.join(item.get('o', []))).encode()).hexdigest()
                if sig in seen_q:
                    warnings.append(f'qbank {k}/{cid}/{si}#{i}: duplicate question text')
                seen_q.add(sig)
    qstats[k] = cnt
    wj(os.path.join(APP, 'data', 'qbank', k + '.json'), q)

wiki = json.load(open(os.path.join(SRC, 'data', 'wiki.json'), encoding='utf-8'))
for v in wiki.values():  # remote thumbnails break offline + CSP -> strip
    v.pop('img', None)
wj(os.path.join(APP, 'data', 'wiki.json'), wiki)
wj(os.path.join(APP, 'data', 'clips.json'), json.load(open(os.path.join(SRC, 'data', 'clips.json'), encoding='utf-8')))

# ---------- 3. icons: inline base64 -> real WebP files ----------
ic = open(os.path.join(SRC, 'icons3d.js'), encoding='utf-8').read()
I3D = json.loads(re.search(r'const I3D = (\{.*?\});', ic, flags=re.S).group(1))
for name, uri in I3D.items():
    # v4: the glossy 3D set in assets/icons is hand-made; legacy icons only fill gaps
    if os.path.exists(os.path.join(APP, 'assets', 'icons', name + '.webp')):
        continue
    with open(os.path.join(APP, 'assets', 'icons', name + '.webp'), 'wb') as f:
        f.write(base64.b64decode(uri.split(',', 1)[1]))

# ---------- 4. 3D models + diagrams as ES modules ----------
m = models_src.replace("import * as THREE from 'three';", "import * as THREE from '../../vendor/three/three.module.min.js';")
os.makedirs(os.path.join(APP, 'js', 'three'), exist_ok=True)
open(os.path.join(APP, 'js', 'three', 'models.js'), 'w', encoding='utf-8').write(m)
d = open(os.path.join(SRC, 'diagrams.js'), encoding='utf-8').read()
d = '\n'.join(l for l in d.split('\n') if not re.match(r'function (dgCard|dgZoom|bindDg)\(', l))
d = ("import { esc } from '../core/util.js';\n"
     "const labels = ch => ch.parts ? ch.parts.map(p => ({ name: p[0], desc: p[1] })) : (ch.sub || []).map((s, i) => ({ name: s[0], sub: i }));\n"
     + d + "\nexport { chapterDiagram, chapterMap, conceptMap, subjectMap };\n")
os.makedirs(os.path.join(APP, 'js', 'gen'), exist_ok=True)
open(os.path.join(APP, 'js', 'gen', 'diagrams.js'), 'w', encoding='utf-8').write(d)

# ---------- 5. service-worker precache manifest ----------
shell, lazy = [], []
h = hashlib.sha256()
for dp, _, fs in os.walk(APP):
    for f in sorted(fs):
        p = os.path.join(dp, f)
        rel = os.path.relpath(p, APP).replace(os.sep, '/')
        if rel in ('sw.js', 'sw-manifest.json') or rel.endswith('.txt'):
            continue
        h.update(rel.encode()); h.update(open(p, 'rb').read())
        (lazy if rel.startswith(('data/notes', 'data/qbank', 'data/wiki', 'data/clips', 'assets/models', 'assets/icons/jungle', 'assets/icons/white', 'assets/icons/sakura', 'assets/icons/water', 'assets/concepts/jungle', 'assets/concepts/white', 'assets/concepts/sakura', 'assets/concepts/water', 'assets/icons/snow', 'assets/concepts/snow', 'assets/covers/jungle', 'assets/covers/white', 'assets/covers/sakura', 'assets/covers/water', 'assets/covers/snow')) else shell).append(rel)
ver = h.hexdigest()[:10]
wj(os.path.join(APP, 'sw-manifest.json'), {'version': ver, 'shell': sorted(shell), 'lazy': sorted(lazy)})

total = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(APP) for f in fs)
print(f'Learners Pro build {ver}: {len(subjects)} subjects, {len(seen_ch)} chapters, '
      f'{sum(qstats.values())} MCQs, {len(I3D)} icons, app size {total / 1048576:.2f} MB')
for w in warnings[:15]:
    print('  warn:', w)
if len(warnings) > 15:
    print(f'  ... {len(warnings) - 15} more warnings')
if problems:
    print('VALIDATION FAILED:')
    for p in problems:
        print('  x', p)
    sys.exit(1)
print('validation passed')
