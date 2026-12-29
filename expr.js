// Tiny safe expression compiler (no eval — CSP friendly). Supports + - * / ^, implicit multiply, x, pi, e, functions.
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, log: Math.log10, ln: Math.log, exp: Math.exp };
export function compile(src) {
  const s = src.replace(/\s+/g, '').replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').toLowerCase(); let i = 0;
  const peek = () => s[i], eat = c => s[i] === c && ++i;
  const num = () => { const m = s.slice(i).match(/^\d*\.?\d+/); if (m) { i += m[0].length; const v = +m[0]; return () => v; } };
  function prim() {
    let n = num(); if (n) return n;
    if (eat('(')) { const e = add(); if (!eat(')')) throw Error('Missing )'); return e; }
    const m = s.slice(i).match(/^[a-z]+/); if (!m) throw Error(`Unexpected “${s[i] || 'end'}”`);
    const w = m[0]; i += w.length;
    if (w === 'x') return x => x; if (w === 'pi') return () => Math.PI; if (w === 'e') return () => Math.E;
    if (FN[w]) { const a = pow(); return x => FN[w](a(x)); } throw Error(`Unknown “${w}”`);
  }
  function pow() { const b = prim(); if (eat('^')) { const e = unary(); return x => Math.pow(b(x), e(x)); } return b; }
  function unary() { if (eat('-')) { const a = unary(); return x => -a(x); } eat('+'); return pow(); }
  function mul() { let a = unary(); for (;;) { if (eat('*')) { const b = unary(), p = a; a = x => p(x) * b(x); } else if (eat('/')) { const b = unary(), p = a; a = x => p(x) / b(x); } else if (peek() && /[a-z0-9.(]/.test(peek())) { const b = pow(), p = a; a = x => p(x) * b(x); } else return a; } }
  function add() { let a = mul(); for (;;) { if (eat('+')) { const b = mul(), p = a; a = x => p(x) + b(x); } else if (eat('-')) { const b = mul(), p = a; a = x => p(x) - b(x); } else return a; } }
  const f = add(); if (i < s.length) throw Error(`Unexpected “${s[i]}”`); return f;
}
