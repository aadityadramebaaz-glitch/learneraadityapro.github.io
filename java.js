// Java dry-run stepper: a small, safe interpreter for the ICSE subset of Java (one main method).
// Supports primitives, String, arrays (1D/2D), Scanner input, if/else, switch, for, while, do-while,
// break/continue, ++/--, compound assignment, casts, ternary, String/Math/Character methods.
import { esc } from '../core/util.js';
import { sfx } from '../core/audio.js';

const PRIM = ['int', 'long', 'short', 'byte', 'double', 'float', 'char', 'boolean', 'String', 'Scanner', 'var'];
const INTS = ['int', 'long', 'short', 'byte'];
class JErr extends Error { constructor(m, line) { super(m); this.line = line; } }
const BRK = { brk: 1 }, CNT = { cnt: 1 }, RET = { ret: 1 };

// ---------- lexer ----------
function lex(src) {
  const T = []; let i = 0, line = 1; const ops = ['>>>=', '<<=', '>>=', '>>>', '++', '--', '+=', '-=', '*=', '/=', '%=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>'];
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith('//', i)) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i + 2); const chunk = src.slice(i, e < 0 ? src.length : e + 2); line += (chunk.match(/\n/g) || []).length; i += chunk.length; continue; }
    if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < src.length && /[\w$]/.test(src[j])) j++; T.push({ k: 'id', v: src.slice(i, j), line }); i = j; continue; }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1]))) { const m = src.slice(i).match(/^(\d*\.\d+|\d+\.?\d*)([eE][+-]?\d+)?([dDfFlL]?)/); const s = m[0]; const dbl = /[.eEdDfF]/.test(s); T.push({ k: 'num', v: parseFloat(s), t: dbl ? 'double' : 'int', line }); i += s.length; continue; }
    if (c === '"') { let j = i + 1, s = ''; while (j < src.length && src[j] !== '"') { if (src[j] === '\\') { j++; s += { n: '\n', t: '\t', '"': '"', '\\': '\\', "'": "'" }[src[j]] ?? src[j]; } else s += src[j]; j++; } T.push({ k: 'str', v: s, line }); i = j + 1; continue; }
    if (c === "'") { let j = i + 1, s = src[j]; if (s === '\\') { j++; s = { n: '\n', t: '\t', "'": "'", '\\': '\\', '0': '\0' }[src[j]] ?? src[j]; } T.push({ k: 'chr', v: s, line }); i = j + 2; continue; }
    const op = ops.find(o => src.startsWith(o, i)) || c; T.push({ k: 'op', v: op, line }); i += op.length;
  }
  T.push({ k: 'eof', v: '', line }); return T;
}

// ---------- parser ----------
function parse(src) {
  const T = lex(src); let p = 0;
  const pk = (o = 0) => T[p + o], is = (v, o = 0) => T[p + o].v === v && T[p + o].k !== 'str', nx = () => T[p++];
  const ex = v => { if (!is(v)) throw new JErr(`Expected “${v}” but found “${pk().v || 'end of code'}”`, pk().line); return nx(); };
  // locate main body if a class is present
  const mi = T.findIndex((t, i) => t.v === 'main' && T[i + 1]?.v === '(');
  if (T.some(t => t.v === 'class')) { if (mi < 0) throw new JErr('No main method found', 1); p = mi; while (!is('{')) nx(); }
  const isType = () => { const t = pk(); if (t.k !== 'id' || (!PRIM.includes(t.v) && !/^[A-Z]/.test(t.v))) return false; let o = 1; while (is('[', o) && is(']', o + 1)) o += 2; return pk(o).k === 'id'; };
  const type = () => { let t = nx().v; while (is('[')) { nx(); ex(']'); t += '[]'; } return t; };
  function block() { const line = ex('{').line, body = []; while (!is('}')) { if (pk().k === 'eof') throw new JErr('Missing }', pk().line); body.push(stmt()); } nx(); return { k: 'block', line, body }; }
  function decl(noSemi) { const line = pk().line; const t = type(); const items = []; do { let name = nx().v, tt = t; while (is('[')) { nx(); ex(']'); tt += '[]'; } let init = null; if (is('=')) { nx(); init = is('{') ? arrLit() : expr(); } items.push({ name, t: tt, init }); } while (is(',') && nx()); if (!noSemi) ex(';'); return { k: 'decl', line, items }; }
  function arrLit() { ex('{'); const items = []; while (!is('}')) { items.push(is('{') ? arrLit() : expr()); if (is(',')) nx(); } nx(); return { k: 'arr', items }; }
  function stmt() {
    const t = pk(), line = t.line;
    if (is('{')) return block();
    if (is(';')) { nx(); return { k: 'block', line, body: [] }; }
    if (t.k === 'id') switch (t.v) {
      case 'if': { nx(); ex('('); const c = expr(); ex(')'); const a = stmt(); let b = null; if (is('else')) { nx(); b = stmt(); } return { k: 'if', line, c, a, b }; }
      case 'while': { nx(); ex('('); const c = expr(); ex(')'); return { k: 'while', line, c, body: stmt() }; }
      case 'do': { nx(); const body = stmt(); const l2 = ex('while').line; ex('('); const c = expr(); ex(')'); ex(';'); return { k: 'do', line, l2, c, body }; }
      case 'for': { nx(); ex('('); const init = []; if (!is(';')) { if (isType()) init.push(decl(true)); else do init.push({ k: 'expr', line, e: expr() }); while (is(',') && nx()); } ex(';'); const c = is(';') ? null : expr(); ex(';'); const upd = []; if (!is(')')) do upd.push(expr()); while (is(',') && nx()); ex(')'); return { k: 'for', line, init, c, upd, body: stmt() }; }
      case 'switch': { nx(); ex('('); const e = expr(); ex(')'); ex('{'); const cases = []; while (!is('}')) { let vals = null; if (is('default')) { nx(); ex(':'); } else { ex('case'); vals = [expr()]; while (is(',')) { nx(); vals.push(expr()); } ex(':'); } const body = []; while (!is('case') && !is('default') && !is('}')) body.push(stmt()); cases.push({ vals, body }); } nx(); return { k: 'switch', line, e, cases }; }
      case 'break': nx(); ex(';'); return { k: 'break', line };
      case 'continue': nx(); ex(';'); return { k: 'continue', line };
      case 'return': nx(); if (!is(';')) expr(); ex(';'); return { k: 'return', line };
    }
    if (isType()) return decl();
    const e = expr(); ex(';'); return { k: 'expr', line, e };
  }
  const BP = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '?': 2, '||': 3, '&&': 4, '==': 7, '!=': 7, '<': 8, '>': 8, '<=': 8, '>=': 8, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11 };
  function expr(rbp = 0) {
    let left = prefix();
    for (;;) {
      const t = pk(), bp = BP[t.v]; if (t.k !== 'op' || !bp || (bp === 1 ? bp < rbp : bp <= rbp)) break;
      nx(); const line = t.line;
      if (bp === 1) { left = { k: 'asg', op: t.v, t: left, v: expr(0), line }; continue; }
      if (t.v === '?') { const a = expr(0); ex(':'); const b = expr(1); left = { k: 'tern', c: left, a, b }; continue; }
      left = { k: 'bin', op: t.v, a: left, b: expr(bp), line };
    }
    return left;
  }
  function prefix() {
    const t = nx(), line = t.line; let e;
    if (t.k === 'num') e = { k: 'lit', v: { t: t.t, v: t.v } };
    else if (t.k === 'str') e = { k: 'lit', v: { t: 'String', v: t.v } };
    else if (t.k === 'chr') e = { k: 'lit', v: { t: 'char', v: t.v } };
    else if (t.v === 'true' || t.v === 'false') e = { k: 'lit', v: { t: 'boolean', v: t.v === 'true' } };
    else if (t.v === 'null') e = { k: 'lit', v: { t: 'null', v: null } };
    else if (t.v === '(') {
      if (pk().k === 'id' && PRIM.includes(pk().v) && is(')', 1)) { const ty = nx().v; nx(); return post({ k: 'cast', t: ty, a: expr(12), line }); }
      e = expr(); ex(')');
    }
    else if (t.v === '-' || t.v === '+' || t.v === '!') return { k: 'un', op: t.v, a: expr(12), line };
    else if (t.v === '++' || t.v === '--') return { k: 'pre', op: t.v, a: expr(12), line };
    else if (t.v === 'new') { const ty = nx().v; const dims = []; let init = null; while (is('[')) { nx(); if (is(']')) { nx(); dims.push(null); } else { dims.push(expr()); ex(']'); } } if (is('(')) { nx(); while (!is(')')) nx(); nx(); } if (is('{')) init = arrLit(); e = { k: 'new', t: ty, dims, init, line }; }
    else if (t.k === 'id') e = { k: 'var', n: t.v, line };
    else throw new JErr(`Unexpected “${t.v}”`, line);
    return post(e);
  }
  function post(e) {
    for (;;) {
      if (is('.')) { nx(); const n = nx().v; if (is('(')) { nx(); const args = []; while (!is(')')) { args.push(expr()); if (is(',')) nx(); } nx(); e = { k: 'call', o: e, n, args, line: pk().line }; } else e = { k: 'mem', o: e, n }; }
      else if (is('[')) { nx(); const i = expr(); ex(']'); e = { k: 'idx', a: e, i }; }
      else if (is('++') || is('--')) { e = { k: 'post', op: nx().v, a: e }; }
      else if (is('(') && e.k === 'var') { throw new JErr(`Calling your own method “${e.n}()” isn't supported in this stepper — put the logic inside main`, pk().line); }
      else return e;
    }
  }
  const body = T.some(t => t.v === 'class') ? block() : (() => { const b = []; while (pk().k !== 'eof') b.push(stmt()); return { k: 'block', line: 1, body: b }; })();
  return body;
}

// ---------- runtime ----------
const V = (t, v) => ({ t, v });
const numv = x => x.t === 'char' ? x.v.charCodeAt(0) : x.v;
const isNum = x => INTS.includes(x.t) || x.t === 'double' || x.t === 'float' || x.t === 'char';
const fmtD = n => { if (!isFinite(n)) return isNaN(n) ? 'NaN' : n > 0 ? 'Infinity' : '-Infinity'; if (Number.isInteger(n) && Math.abs(n) < 1e7) return n.toFixed(1); if (Math.abs(n) >= 1e7 || (Math.abs(n) < 1e-3 && n !== 0)) { const [m, e] = n.toExponential().split('e'); return (m.includes('.') ? m : m + '.0') + 'E' + (+e); } return String(n); };
export const jstr = x => x == null ? 'null' : x.t === 'double' || x.t === 'float' ? fmtD(x.v) : x.t === 'boolean' ? String(x.v) : x.t === 'null' ? 'null' : x.t.endsWith('[]') ? `[${x.v.map(jstr).join(', ')}]` : x.t === 'Scanner' ? 'Scanner' : x.v === undefined ? '?' : String(x.v);
function coerce(x, t, line) {
  if (t === 'var') return x;
  if (INTS.includes(t)) { if (x.t === 'double' || x.t === 'float') throw new JErr('Possible lossy conversion from double to int — use a cast (int)', line); if (!isNum(x)) throw new JErr(`Cannot store ${x.t} in ${t}`, line); return V(t, Math.trunc(numv(x))); }
  if (t === 'double' || t === 'float') { if (!isNum(x)) throw new JErr(`Cannot store ${x.t} in ${t}`, line); return V(t, numv(x)); }
  if (t === 'char') { if (x.t === 'char') return x; if (INTS.includes(x.t)) return V('char', String.fromCharCode(x.v)); throw new JErr(`Cannot store ${x.t} in char`, line); }
  if (t === 'boolean' && x.t !== 'boolean') throw new JErr(`Cannot store ${x.t} in boolean`, line);
  if (t === 'String' && x.t !== 'String' && x.t !== 'null') throw new JErr(`Cannot store ${x.t} in String`, line);
  return x.t === t || t.endsWith('[]') || t === 'Scanner' ? x : V(t, x.v);
}
const dflt = t => t.endsWith('[]') ? V(t, null) : INTS.includes(t) ? V(t, 0) : t === 'double' || t === 'float' ? V(t, 0) : t === 'char' ? V('char', '\0') : t === 'boolean' ? V(t, false) : V(t, null);

export function makeRun(src, input) {
  const ast = parse(src); const scopes = [new Map()]; const out = []; const inq = input.split(/\s+/).filter(Boolean); let inRaw = input.split('\n');
  const find = (n, line) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(n)) return scopes[i].get(n); throw new JErr(`Variable “${n}” is not declared`, line); };
  const declare = (n, t, v, line) => { const s = scopes[scopes.length - 1]; for (const sc of scopes) if (sc.has(n)) throw new JErr(`Variable “${n}” is already defined`, line); s.set(n, { t, v }); };
  const truth = (x, line) => { if (x.t !== 'boolean') throw new JErr('Condition must be boolean (true/false)', line); return x.v; };
  function newArr(t, dims, k, line) { const et = t + '[]'.repeat(dims.length - k - 1); if (k >= dims.length || dims[k] == null) return V(t + '[]'.repeat(dims.length - k), null); const n = numv(ev(dims[k])); if (n < 0) throw new JErr('NegativeArraySizeException', line); return V(t + '[]'.repeat(dims.length - k), Array.from({ length: n }, () => k + 1 < dims.length ? newArr(t, dims, k + 1, line) : dflt(et))); }
  function arrFrom(lit, t) { const et = t.slice(0, -2); return V(t, lit.items.map(x => x.k === 'arr' ? arrFrom(x, et) : coerce(ev(x), et))); }
  function ref(e) { // returns {get, set, t}
    if (e.k === 'var') { const c = find(e.n, e.line); return { get: () => c.v, set: v => c.v = coerce(v, c.t, e.line), t: c.t }; }
    if (e.k === 'idx') { const a = ev(e.a), i = numv(ev(e.i)); if (!a.v) throw new JErr('NullPointerException — array not created', e.line); if (i < 0 || i >= a.v.length) throw new JErr(`ArrayIndexOutOfBoundsException: index ${i} for length ${a.v.length}`, e.line); const et = a.t.slice(0, -2); return { get: () => a.v[i], set: v => a.v[i] = coerce(v, et, e.line), t: et }; }
    throw new JErr('Cannot assign to this expression', e.line);
  }
  function arith(op, a, b, line) {
    if (op === '+' && (a.t === 'String' || b.t === 'String')) return V('String', jstr(a) + jstr(b));
    if (['&&', '||'].includes(op)) return V('boolean', op === '&&' ? truth(a, line) && truth(b, line) : truth(a, line) || truth(b, line));
    if (op === '==' || op === '!=') { const eq = isNum(a) && isNum(b) ? numv(a) === numv(b) : a.v === b.v; return V('boolean', op === '==' ? eq : !eq); }
    if (!isNum(a) || !isNum(b)) throw new JErr(`Operator ${op} cannot be used with ${a.t} and ${b.t}`, line);
    const x = numv(a), y = numv(b), dbl = ['double', 'float'].includes(a.t) || ['double', 'float'].includes(b.t);
    switch (op) { case '<': return V('boolean', x < y); case '>': return V('boolean', x > y); case '<=': return V('boolean', x <= y); case '>=': return V('boolean', x >= y); }
    let r; if (op === '+') r = x + y; else if (op === '-') r = x - y; else if (op === '*') r = x * y; else if (op === '/') { if (!dbl && y === 0) throw new JErr('ArithmeticException: / by zero', line); r = dbl ? x / y : Math.trunc(x / y); } else if (op === '%') { if (!dbl && y === 0) throw new JErr('ArithmeticException: / by zero', line); r = x % y; }
    return V(dbl ? 'double' : (a.t === 'long' || b.t === 'long') ? 'long' : 'int', dbl ? r : (a.t === 'long' || b.t === 'long') ? r : r | 0);
  }
  const need = (args, n, name, line) => { if (args.length < n) throw new JErr(`${name}() needs ${n} argument(s)`, line); };
  function call(e) {
    const line = e.line, A = () => e.args.map(ev);
    if (e.o.k === 'mem' && e.o.o.k === 'var' && e.o.o.n === 'System' && e.o.n === 'out') { const a = A(); const s = a.length ? jstr(a[0]) : ''; if (e.n === 'println') out.push(s + '\n'); else if (e.n === 'print') out.push(s); else throw new JErr(`System.out.${e.n} not supported`, line); return V('void'); }
    if (e.o.k === 'var' && ['Math', 'Character', 'Integer', 'Double', 'String'].includes(e.o.n) && !scopes.some(s => s.has(e.o.n))) {
      const a = A(), n = a.map(numv), C = e.o.n + '.' + e.n;
      const M = { 'Math.sqrt': () => V('double', Math.sqrt(n[0])), 'Math.cbrt': () => V('double', Math.cbrt(n[0])), 'Math.pow': () => V('double', Math.pow(n[0], n[1])), 'Math.abs': () => V(a[0].t === 'double' ? 'double' : 'int', Math.abs(n[0])), 'Math.max': () => V(a.some(x => x.t === 'double') ? 'double' : 'int', Math.max(n[0], n[1])), 'Math.min': () => V(a.some(x => x.t === 'double') ? 'double' : 'int', Math.min(n[0], n[1])), 'Math.round': () => V('long', Math.floor(n[0] + .5)), 'Math.floor': () => V('double', Math.floor(n[0])), 'Math.ceil': () => V('double', Math.ceil(n[0])), 'Math.random': () => V('double', Math.random()), 'Math.rint': () => V('double', Math.round(n[0])),
        'Character.isDigit': () => V('boolean', /\d/.test(a[0].v)), 'Character.isLetter': () => V('boolean', /[A-Za-z]/.test(a[0].v)), 'Character.isLetterOrDigit': () => V('boolean', /[A-Za-z0-9]/.test(a[0].v)), 'Character.isUpperCase': () => V('boolean', /[A-Z]/.test(a[0].v)), 'Character.isLowerCase': () => V('boolean', /[a-z]/.test(a[0].v)), 'Character.isWhitespace': () => V('boolean', /\s/.test(a[0].v)), 'Character.toUpperCase': () => V('char', a[0].v.toUpperCase()), 'Character.toLowerCase': () => V('char', a[0].v.toLowerCase()),
        'Integer.parseInt': () => { const v = parseInt(a[0].v, 10); if (isNaN(v)) throw new JErr('NumberFormatException', line); return V('int', v); }, 'Double.parseDouble': () => V('double', parseFloat(a[0].v)), 'String.valueOf': () => V('String', jstr(a[0])), 'Integer.toString': () => V('String', jstr(a[0])) };
      if (!M[C]) throw new JErr(`${C}() is not supported in this stepper`, line); return M[C]();
    }
    const o = ev(e.o), a = A();
    if (o.t === 'Scanner') { if (e.n === 'nextLine') { const l = inRaw.shift() ?? ''; return V('String', l); } const tk = inq.shift(); inRaw.shift(); if (tk == null) throw new JErr('NoSuchElementException — add more values in the Input box', line); if (e.n === 'nextInt' || e.n === 'nextLong') { if (!/^-?\d+$/.test(tk)) throw new JErr(`InputMismatchException: “${tk}” is not an int`, line); return V('int', +tk); } if (e.n === 'nextDouble') return V('double', +tk); if (e.n === 'next') return V('String', tk); if (e.n === 'nextBoolean') return V('boolean', tk === 'true'); throw new JErr(`Scanner.${e.n} not supported`, line); }
    if (o.t === 'String') { const s = o.v; if (s == null) throw new JErr('NullPointerException', line); const i = a.map(x => x && numv(x));
      const chk = k => { if (k < 0 || k >= s.length) throw new JErr(`StringIndexOutOfBoundsException: index ${k}, length ${s.length}`, line); };
      switch (e.n) {
        case 'length': return V('int', s.length); case 'charAt': need(a, 1, 'charAt', line); chk(i[0]); return V('char', s[i[0]]);
        case 'substring': if (i[0] < 0 || i[0] > s.length || (a[1] && (i[1] > s.length || i[1] < i[0]))) throw new JErr('StringIndexOutOfBoundsException', line); return V('String', s.substring(i[0], a[1] ? i[1] : undefined));
        case 'indexOf': return V('int', s.indexOf(a[0].v, a[1] ? i[1] : 0)); case 'lastIndexOf': return V('int', s.lastIndexOf(a[0].v));
        case 'toUpperCase': return V('String', s.toUpperCase()); case 'toLowerCase': return V('String', s.toLowerCase()); case 'trim': return V('String', s.trim());
        case 'equals': return V('boolean', s === a[0].v); case 'equalsIgnoreCase': return V('boolean', s.toLowerCase() === String(a[0].v).toLowerCase());
        case 'compareTo': { const t = a[0].v; for (let k = 0; k < Math.min(s.length, t.length); k++) if (s[k] !== t[k]) return V('int', s.charCodeAt(k) - t.charCodeAt(k)); return V('int', s.length - t.length); }
        case 'contains': return V('boolean', s.includes(a[0].v)); case 'startsWith': return V('boolean', s.startsWith(a[0].v)); case 'endsWith': return V('boolean', s.endsWith(a[0].v));
        case 'replace': return V('String', s.split(a[0].v).join(a[1].v)); case 'isEmpty': return V('boolean', !s.length); case 'concat': return V('String', s + a[0].v);
      } throw new JErr(`String.${e.n}() is not supported`, line);
    }
    throw new JErr(`Cannot call ${e.n}() on ${o.t}`, line);
  }
  function ev(e, want) {
    switch (e.k) {
      case 'lit': return e.v;
      case 'var': { const c = find(e.n, e.line); if (c.v.v === undefined) throw new JErr(`Variable “${e.n}” might not have been initialised`, e.line); return c.v; }
      case 'arr': return arrFrom(e, want || 'int[]');
      case 'new': { if (e.t === 'Scanner') return V('Scanner', 1); if (e.init) return arrFrom(e.init, e.t + '[]'.repeat(e.dims.length)); return newArr(e.t, e.dims, 0, e.line); }
      case 'mem': { const o = ev(e.o); if (e.n === 'length' && o.t.endsWith('[]')) { if (!o.v) throw new JErr('NullPointerException', e.line); return V('int', o.v.length); } throw new JErr(`Unknown member .${e.n}`, e.line); }
      case 'idx': return ref(e).get();
      case 'call': return call(e);
      case 'cast': { const x = ev(e.a); if (INTS.includes(e.t)) return V(e.t, Math.trunc(numv(x))); if (e.t === 'double' || e.t === 'float') return V(e.t, numv(x)); if (e.t === 'char') return V('char', String.fromCharCode(numv(x))); return x; }
      case 'un': { const x = ev(e.a); if (e.op === '!') return V('boolean', !truth(x, e.line)); if (e.op === '-') return V(x.t === 'char' ? 'int' : x.t, -numv(x)); return V(x.t === 'char' ? 'int' : x.t, numv(x)); }
      case 'pre': case 'post': { const r = ref(e.a), old = r.get(); const nv = numv(old) + (e.op === '++' ? 1 : -1); r.set(old.t === 'char' ? V('char', String.fromCharCode(nv)) : V(old.t, nv)); return e.k === 'pre' ? r.get() : old; }
      case 'asg': { const r = ref(e.t); if (e.op === '=') { r.set(e.v.k === 'arr' ? arrFrom(e.v, r.t) : ev(e.v)); return r.get(); } const cur = r.get(), res = arith(e.op[0], cur, ev(e.v), e.line); r.set(res.t === 'String' ? res : INTS.includes(r.t) ? V(r.t, Math.trunc(res.v)) : r.t === 'char' ? V('char', String.fromCharCode(res.v)) : res); return r.get(); }
      case 'tern': return truth(ev(e.c), e.line) ? ev(e.a) : ev(e.b);
      case 'bin': { if (e.op === '&&') { const a = ev(e.a); return truth(a, e.line) ? V('boolean', truth(ev(e.b), e.line)) : V('boolean', false); } if (e.op === '||') { const a = ev(e.a); return truth(a, e.line) ? V('boolean', true) : V('boolean', truth(ev(e.b), e.line)); } return arith(e.op, ev(e.a), ev(e.b), e.line); }
    }
    throw new JErr('Unsupported expression', e.line);
  }
  function* ex(s) {
    switch (s.k) {
      case 'block': scopes.push(new Map()); try { for (const x of s.body) yield* ex(x); } finally { scopes.pop(); } return;
      case 'decl': yield s.line; for (const it of s.items) declare(it.name, it.t, it.init ? (it.init.k === 'arr' ? arrFrom(it.init, it.t) : coerce(ev(it.init, it.t), it.t, s.line)) : V(it.t, undefined), s.line); return;
      case 'expr': yield s.line; ev(s.e); return;
      case 'if': yield s.line; if (truth(ev(s.c), s.line)) yield* ex(s.a); else if (s.b) yield* ex(s.b); return;
      case 'while': for (;;) { yield s.line; if (!truth(ev(s.c), s.line)) break; try { yield* ex(s.body); } catch (x) { if (x === BRK) break; if (x !== CNT) throw x; } } return;
      case 'do': for (;;) { try { yield* ex(s.body); } catch (x) { if (x === BRK) break; if (x !== CNT) throw x; } yield s.l2; if (!truth(ev(s.c), s.l2)) break; } return;
      case 'for': scopes.push(new Map()); try { for (const i of s.init) yield* ex(i); for (;;) { yield s.line; if (s.c && !truth(ev(s.c), s.line)) break; try { yield* ex(s.body); } catch (x) { if (x === BRK) break; if (x !== CNT) throw x; } s.upd.forEach(u => ev(u)); } } finally { scopes.pop(); } return;
      case 'switch': { yield s.line; const v = ev(s.e); let i = s.cases.findIndex(c => c.vals && c.vals.some(x => { const y = ev(x); return isNum(v) && isNum(y) ? numv(v) === numv(y) : v.v === y.v; })); if (i < 0) i = s.cases.findIndex(c => !c.vals); if (i < 0) return; scopes.push(new Map()); try { for (let k = i; k < s.cases.length; k++) for (const b of s.cases[k].body) yield* ex(b); } catch (x) { if (x !== BRK) throw x; } finally { scopes.pop(); } return; }
      case 'break': yield s.line; throw BRK;
      case 'continue': yield s.line; throw CNT;
      case 'return': yield s.line; throw RET;
    }
  }
  const gen = (function* () { try { yield* ex(ast); } catch (x) { if (x !== RET) throw x; } })();
  const vars = () => { const L = []; scopes.forEach((s, d) => s.forEach((c, n) => L.push({ n, t: c.t, v: c.v.v === undefined ? '—' : c.t === 'char' ? `'${c.v.v}'` : c.t === 'String' ? (c.v.v == null ? 'null' : `"${c.v.v}"`) : jstr(c.v), d }))); return L; };
  return { gen, out, vars };
}

const EX = {
  'Sum of digits': `class SumDigits {
  public static void main(String[] args) {
    int n = 4825;
    int sum = 0;
    while (n > 0) {
      int d = n % 10;
      sum += d;
      n = n / 10;
    }
    System.out.println("Sum = " + sum);
  }
}`,
  'Bubble sort': `class Bubble {
  public static void main(String[] args) {
    int a[] = {5, 1, 4, 2, 8};
    for (int i = 0; i < a.length - 1; i++) {
      for (int j = 0; j < a.length - 1 - i; j++) {
        if (a[j] > a[j + 1]) {
          int t = a[j];
          a[j] = a[j + 1];
          a[j + 1] = t;
        }
      }
    }
    for (int i = 0; i < a.length; i++)
      System.out.print(a[i] + " ");
  }
}`,
  'Palindrome word': `class Palin {
  public static void main(String[] args) {
    String w = "MADAM";
    String rev = "";
    for (int i = w.length() - 1; i >= 0; i--) {
      rev = rev + w.charAt(i);
    }
    if (w.equals(rev))
      System.out.println(w + " is a palindrome");
    else
      System.out.println(w + " is not a palindrome");
  }
}`,
  'Prime check (break)': `class Prime {
  public static void main(String[] args) {
    int n = 29, c = 0;
    for (int i = 1; i <= n; i++) {
      if (n % i == 0)
        c++;
    }
    System.out.println(c == 2 ? "Prime" : "Not prime");
  }
}`,
  'Pattern': `class Pattern {
  public static void main(String[] args) {
    for (int i = 1; i <= 4; i++) {
      for (int j = 1; j <= i; j++) {
        System.out.print(j + " ");
      }
      System.out.println();
    }
  }
}`,
  'Menu with Scanner + switch': `import java.util.*;
class Menu {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    System.out.println("1. Area of circle  2. Perimeter of square");
    int ch = sc.nextInt();
    switch (ch) {
      case 1:
        double r = sc.nextDouble();
        System.out.println("Area = " + (3.14 * r * r));
        break;
      case 2:
        int s = sc.nextInt();
        System.out.println("Perimeter = " + 4 * s);
        break;
      default:
        System.out.println("Wrong choice");
    }
  }
}`,
  'Char & casting traps': `class Traps {
  public static void main(String[] args) {
    char c = 'A';
    c += 2;
    int x = 'a' + 1;
    double d = 7 / 2;
    double e = 7 / 2.0;
    System.out.println(c + " " + x);
    System.out.println(d + " " + e);
    System.out.println((char)(x) + 1);
    System.out.println("" + 5 + 3 + " vs " + (5 + 3));
  }
}`,
};
export function render(host) {
  host.innerHTML = `<div class="chips" id="ex">${Object.keys(EX).map((k, i) => `<button class="chip ${i ? '' : 'on'}" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
  <div class="grid g2" style="margin-top:12px;align-items:start"><div><div class="row"><div class="seg" id="vw"><button class="on" data-v="run">Step view</button><button data-v="edit">Edit code</button></div></div><div id="codebox" style="margin-top:8px"></div><label class="fld" for="inp" style="margin-top:10px">Input (for Scanner — values separated by spaces or new lines)</label><input type="text" id="inp" value="1 7" spellcheck="false"></div>
  <div class="stack"><div class="row"><button class="btn pri" id="st">Step ▶</button><button class="btn" id="ov">Run to end</button><button class="btn ghost" id="rs">Restart</button><span class="tiny" id="cnt"></span></div><div class="card glass" style="padding:10px"><b>Memory (variables)</b><div class="scroll-x"><table class="vars" id="vt" style="margin-top:6px"><thead><tr><th>Variable</th><th>Type</th><th>Value</th></tr></thead><tbody></tbody></table></div></div><div><b>Output</b><div class="console" id="con" style="margin-top:6px" aria-live="polite"></div></div><div id="err"></div></div></div>
  <p class="tiny" style="margin-top:10px">Supports the ICSE Class 10 subset of Java inside a single main method: primitives, String and Character methods, Math, arrays, Scanner input, if/else, switch, loops, break/continue, casts and the ternary operator.</p>`;
  let src = EX[Object.keys(EX)[0]], mode = 'run', R = null, cur = 0, steps = 0, prev = new Map(), done = false;
  const box = host.querySelector('#codebox');
  const showCode = () => { if (mode === 'edit') { box.innerHTML = `<textarea class="codeedit" id="ed" spellcheck="false" aria-label="Java code">${esc(src)}</textarea>`; const ed = box.querySelector('#ed'); ed.oninput = () => { src = ed.value; }; ed.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = ed.selectionStart; ed.setRangeText('    ', s, ed.selectionEnd, 'end'); src = ed.value; } }; return; } box.innerHTML = `<div class="code" id="cd">${src.split('\n').map((l, i) => `<span class="ln ${i + 1 === cur ? 'cur' : ''}">${esc(l) || ' '}</span>`).join('')}</div>`; const c = box.querySelector('.ln.cur'); c && c.scrollIntoView({ block: 'nearest' }); };
  const showErr = (m, line) => { host.querySelector('#err').innerHTML = `<div class="box trap"><b>${line ? `Line ${line}: ` : ''}Error</b><br>${esc(m)}</div>`; if (line) { cur = line; showCode(); } sfx('bad'); };
  const reset = () => { host.querySelector('#err').innerHTML = ''; host.querySelector('#con').textContent = ''; prev = new Map(); steps = 0; cur = 0; done = false; try { R = makeRun(src, host.querySelector('#inp').value); } catch (e) { R = null; showErr(e.message, e.line); } paint(); };
  const paint = () => { showCode(); host.querySelector('#cnt').textContent = done ? `Finished in ${steps} steps` : steps ? `Step ${steps} · line ${cur}` : 'Press Step to begin'; if (!R) return; const vs = R.vars(); host.querySelector('#vt tbody').innerHTML = vs.length ? vs.map(v => { const key = v.d + ':' + v.n, ch = prev.has(key) && prev.get(key) !== v.v || (!prev.has(key) && steps > 0); return `<tr class="${ch ? 'chg' : ''}"><td>${esc(v.n)}</td><td>${esc(v.t)}</td><td>${esc(v.v)}</td></tr>`; }).join('') : '<tr><td colspan="3" class="tiny">No variables yet</td></tr>'; prev = new Map(vs.map(v => [v.d + ':' + v.n, v.v])); host.querySelector('#con').textContent = R.out.join(''); };
  const step = () => { if (!R || done) return false; try { const r = R.gen.next(); if (r.done) { done = true; cur = 0; sfx('win'); } else { cur = r.value; steps++; } } catch (e) { done = true; showErr(e instanceof JErr ? e.message : 'Runtime error: ' + e.message, e.line); return false; } return !done; };
  host.querySelector('#st').onclick = () => { if (mode === 'edit') { mode = 'run'; host.querySelectorAll('#vw button').forEach(x => x.classList.toggle('on', x.dataset.v === 'run')); reset(); } step(); paint(); sfx('tap'); };
  host.querySelector('#ov').onclick = () => { if (mode === 'edit') { mode = 'run'; host.querySelectorAll('#vw button').forEach(x => x.classList.toggle('on', x.dataset.v === 'run')); reset(); } let n = 0; while (step() && ++n < 20000); if (n >= 20000) showErr('Stopped after 20,000 steps — is there an infinite loop?'); paint(); };
  host.querySelector('#rs').onclick = reset; host.querySelector('#inp').onchange = reset;
  host.querySelectorAll('#vw button').forEach(b => b.onclick = () => { mode = b.dataset.v; host.querySelectorAll('#vw button').forEach(x => x.classList.toggle('on', x === b)); if (mode === 'run') reset(); else showCode(); });
  host.querySelectorAll('#ex .chip').forEach(b => b.onclick = () => { src = EX[b.dataset.k]; host.querySelectorAll('#ex .chip').forEach(x => x.classList.toggle('on', x === b)); mode = 'run'; host.querySelectorAll('#vw button').forEach(x => x.classList.toggle('on', x.dataset.v === 'run')); reset(); });
  reset();
}
