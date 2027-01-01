// Turns the web game's own JavaScript modules into Luau, so that both versions of the game run on
// the same rules, people, missions and words. It covers the JavaScript this game is written in, not
// all there is. How things are carried over:
//   - every function takes `self` first:  o.m(a) -> o:m(a)   f(a) -> f(nil, a)
//   - arrays are plain tables, element k at k + 1; keys whose type is not known are looked at when run
//   - 0, "" and NaN count as false in JavaScript only: tests say so where a value may be one of them
//   - assignments and x++ inside expressions, ?. and the like become statements before the line
// Types are worked out by name over the whole program (what is ever written into `.speed`?).
import * as acorn from 'acorn';

export const N = 1, S = 2, B = 4, A = 8, O = 16, F = 32, U = 64, X = 128;
const PLAIN = B | A | O | F | U; // (false only when nil or false)
const uni = (a, b) => { if (!b) return a; const r = a.slice(); for (let i = 0; i < b.length; i++) r[i] = (r[i] || 0) | (b[i] || 0); return r; };
const same = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return false; return true; };
const T = (...m) => m;
const elem = (t) => (t.length > 1 ? t.slice(1, 5) : t[0] & X || t[0] === 0 ? [X] : [t[0] & (A | O) ? X : 0]);
const arr = (t) => [A, ...t].slice(0, 5);

const LUA_WORDS = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while continue type export math string table bit32 coroutine select next pairs ipairs tostring tonumber error pcall xpcall require game script workspace task os debug utf8 buffer vector unpack rawget rawset setmetatable getmetatable print warn assert typeof self R M E W tick time wait spawn delay'.split(' '));
const isName = (s) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !RESERVED.has(s);
const RESERVED = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while'.split(' '));
export const luaStr = (s) => '"' + s.replace(/[\\"\n\r\0\t]/g, (c) => ({ '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r', '\0': '\\0', '\t': '\\t' })[c]) + '"';

const ARR_ONLY = 'push pop shift unshift splice map filter forEach reduce some every find findIndex flatMap flat sort reverse join fill keys values entries findLast'.split(' ');
const STR_ONLY = 'split replace replaceAll match matchAll trim startsWith endsWith padStart padEnd charCodeAt codePointAt charAt toUpperCase toLowerCase repeat normalize localeCompare substring trimEnd trimStart'.split(' ');
const BOTH = 'includes indexOf slice concat at lastIndexOf'.split(' ');
const NUM_ONLY = 'toFixed toLocaleString toString'.split(' ');
const BUILTIN = new Set([...ARR_ONLY, ...STR_ONLY, ...BOTH, ...NUM_ONLY]);
const RET = { // what built-in methods give back
  indexOf: T(N), lastIndexOf: T(N), findIndex: T(N), charCodeAt: T(N), codePointAt: T(N), localeCompare: T(N), push: T(N), includes: T(B), some: T(B), every: T(B), startsWith: T(B), endsWith: T(B), has: T(B), test: T(B),
  toFixed: T(S), toString: T(S), toLocaleString: T(S), join: T(S), replace: T(S), replaceAll: T(S), trim: T(S), padStart: T(S), padEnd: T(S), charAt: T(S), toUpperCase: T(S), toLowerCase: T(S), repeat: T(S), normalize: T(S), substring: T(S), split: T(A, S), forEach: T(U)
};
const MATH = { abs: 'math.abs', floor: 'math.floor', ceil: 'math.ceil', sqrt: 'math.sqrt', sin: 'math.sin', cos: 'math.cos', tan: 'math.tan', asin: 'math.asin', acos: 'math.acos', atan: 'math.atan', atan2: 'math.atan2', exp: 'math.exp', log: 'math.log', pow: 'math.pow', min: 'math.min', max: 'math.max', sign: 'math.sign', round: 'round', trunc: 'trunc', hypot: 'hypot', log2: 'log2', random: 'random', imul: 'R.imul', cbrt: 'R.cbrt' };
const TYPED = new Set('Float32Array Float64Array Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array'.split(' '));
const P_OR = 1, P_AND = 2, P_CMP = 3, P_CAT = 4, P_ADD = 5, P_MUL = 6, P_UN = 7, P_POW = 8, P_TOP = 10;

export class Program {
  // opts: propTypes {name: [mask,…]} (from outside, or asserted), assert: names whose type is taken as given
  constructor(opts = {}) {
    this.opts = opts; this.mods = new Map(); this.prop = new Map(); this.ret = new Map(); this.meth = new Map(); this.getters = new Set(opts.getters || []); this.setters = new Set(opts.setters || []);
    this.userMethods = new Set(opts.shimMethods || []); this.report = []; this.escaped = new Set();
    for (const [k, v] of Object.entries(opts.propTypes || {})) this.prop.set(k, v.slice());
    this.fixed = new Set(opts.assert || []); this.sure = new Set(opts.sure || []); // (type taken as given; and never missing either)
  }
  note(node, mod, text) { this.report.push(`${mod.name}:${node.loc.start.line} ${text}`); }

  add(name, code, { ext = false, keep = null, drop = null, hand = null } = {}) {
    const ast = acorn.parse(code, { ecmaVersion: 2023, sourceType: 'module', locations: true });
    const m = { name, code, ast, exports: new Map(), imports: [], ext };
    if (keep) shake(ast, keep);
    if (drop) for (const q of ast.body) { const c = q.declaration || q; if (c.type === 'ClassDeclaration') c.body.body = c.body.body.filter((d) => !drop.includes(d.key.name)); } // (written by hand)
    if (hand) ast.body = ast.body.flatMap((s) => { const d = s.type === 'ExportNamedDeclaration' && s.declaration ? s.declaration : s, n = d.type === 'FunctionDeclaration' && d.id.name; if (!hand[n]) return [s]; const id = (q) => ({ type: 'Identifier', name: n, start: s.start, end: s.end, loc: s.loc }); return [{ type: 'ImportDeclaration', source: { type: 'Literal', value: hand[n] }, specifiers: [{ type: 'ImportSpecifier', imported: id(), local: id() }], start: s.start, end: s.end, loc: s.loc }, ...(d === s ? [] : [{ type: 'ExportNamedDeclaration', declaration: null, source: null, specifiers: [{ type: 'ExportSpecifier', local: id(), exported: id(), start: s.start, end: s.end, loc: s.loc }], start: s.start, end: s.end, loc: s.loc }])]; });
    if (hand) ast.body = [...ast.body.filter((s) => s.type === 'ImportDeclaration'), ...ast.body.filter((s) => s.type !== 'ImportDeclaration')];
    this.mods.set(name, m); resolve(m, this);
    return m;
  }

  link(resolveName) { // binds imports to the modules they come from
    for (const m of this.mods.values()) for (const im of m.imports) im.from = resolveName(im.source, m.name);
  }
  exportOf(modName, name) { const m = this.mods.get(modName); return m && m.exports.get(name); }

  // ------------------------------------------------------------ types --
  setProp(name, t) {
    if (!t || this.fixed.has(name)) return;
    const o = this.prop.get(name), n = o ? uni(o, t) : t.slice();
    if (!o || !same(o, n)) { this.prop.set(name, n); this.changed = true; }
  }
  setElem(node, t) { // something is put into the array `node`
    if (node.type === 'Identifier' && node.b) this.setBind(node.b, arr(t).map((m, i) => (i ? m : 0)));
    else if (node.type === 'MemberExpression' && !node.computed) this.setProp(node.property.name, arr(t).map((m, i) => (i ? m : 0)));
    else if (node.type === 'MemberExpression') this.setElem(node.object, arr(t).map((m, i) => (i ? m : 0)));
  }
  setBind(b, t) { if (!t) return; b = real(b, this); if (b.fixed) return; const n = uni(b.t || [0], t); if (!b.t || !same(b.t, n)) { b.t = n; this.changed = true; } }
  setRet(key, t) { const o = this.ret.get(key), n = uni(o || [0], t); if (!o || !same(o, n)) { this.ret.set(key, n); this.changed = true; } }
  fnRet(fn) { return fn.async ? [O] : fn.generator ? [O] : fn.rt || [0]; }

  // types of one more module, once the others are done (the checks in the scratchpad use it)
  inferMore(m) { for (let round = 0; round < 12; round++) { this.changed = false; this.memo = new Map(); for (const n of m.nodes) this.flow(n, m); if (!this.changed) break; } this.memo = new Map(); }
  infer() {
    // functions by method name, and which names are used as values
    for (const m of this.mods.values()) for (const f of m.fns) {
      const nm = f.asMethod;
      if (nm) { if (!this.meth.has(nm)) this.meth.set(nm, []); this.meth.get(nm).push(f); this.userMethods.add(nm); }
    }
    for (const [mod, names] of Object.entries(this.opts.numeric || {})) for (const m of this.mods.values()) if (m.name === mod) for (const b of m.binds) if (b.kind === 'param' && b.scope.fn && names.includes(b.scope.fn.asMethod || (b.scope.fn.id && b.scope.fn.id.name) || nameOf(b.scope.fn, m))) { b.t = [N]; b.fixed = true; }
    for (let round = 0; round < 40; round++) {
      this.changed = false; this.memo = new Map();
      for (const m of this.mods.values()) for (const n of m.nodes) this.flow(n, m);
      if (!this.changed) { this.rounds = round; break; }
    }
    // tuples: functions that always give back [a, b, …] and are always taken apart at once
    this.memo = new Map();
    this.plainGet = new Set([...this.getters].filter((g) => !this.prop.has(g))); // (these can be called straight away; the others are looked up by the class)
  }
  bindPattern(p, t) {
    if (!p) return;
    if (p.type === 'Identifier') { if (p.b) this.setBind(p.b, t); }
    else if (p.type === 'MemberExpression') { if (!p.computed) this.setProp(p.property.name, t); else this.setElem(p.object, t); }
    else if (p.type === 'AssignmentPattern') { const d = this.t(p.right); this.bindPattern(p.left, uni(t.map((m, i) => (i ? m : m & ~U)), d)); }
    else if (p.type === 'ArrayPattern') p.elements.forEach((e) => e && (e.type === 'RestElement' ? this.bindPattern(e.argument, arr(elem(t))) : this.bindPattern(e, elem(t))));
    else if (p.type === 'ObjectPattern') p.properties.forEach((q) => (q.type === 'RestElement' ? this.bindPattern(q.argument, [O]) : this.bindPattern(q.value, q.computed ? [X] : this.propT(q.key.name ?? q.key.value))));
    else if (p.type === 'RestElement') this.bindPattern(p.argument, arr([X]));
  }
  propT(name) { let t = this.prop.get(name); if (this.getters.has(name)) t = uni(t || [0], this.ret.get('get_' + name) || [0]); return t && t[0] ? (this.sure.has(name) ? t : uni(t, [U])) : [X]; }
  flow(n, mod) {
    switch (n.type) {
      case 'VariableDeclarator': if (n.init) this.bindPattern(n.id, this.t(n.init)); else if (n.id.type === 'Identifier' && !n.inFor) this.setBind(n.id.b, [U]); break;
      case 'AssignmentExpression':
        if (n.operator === '=') this.bindPattern(n.left, this.t(n.right));
        else if (/^(\|\||&&|\?\?)=$/.test(n.operator)) this.bindPattern(n.left, this.t(n.right));
        else this.bindPattern(n.left, n.operator === '+=' ? this.plus(this.t(n.left), this.t(n.right)) : [N]);
        break;
      case 'UpdateExpression': this.bindPattern(n.argument, [N]); break;
      case 'ForOfStatement': { const t = elem(this.t(n.right)); this.bindPattern(n.left.type === 'VariableDeclaration' ? n.left.declarations[0].id : n.left, t); break; }
      case 'ForInStatement': this.bindPattern(n.left.type === 'VariableDeclaration' ? n.left.declarations[0].id : n.left, [S]); break;
      case 'ObjectExpression': for (const p of n.properties) if (p.type === 'Property' && p.kind === 'init') { const k = p.computed ? null : p.key.name ?? String(p.key.value); if (k != null) this.setProp(k, this.t(p.value)); } break;
      case 'PropertyDefinition': if (n.value) this.setProp(n.key.name, this.t(n.value)); break;
      case 'ReturnStatement': if (n.fn) { const t = n.argument ? this.t(n.argument) : [U], o = n.fn.rt || [0], u = uni(o, t); if (!same(o, u)) { n.fn.rt = u; this.changed = true; } } break;
      case 'CallExpression': case 'NewExpression': this.call(n, mod); break;
      default:
    }
    if (n.fnNode) this.flowFn(n);
  }
  flowFn(f) { // expression bodies; parameters nobody is known to fill in; ends without a value
    if (f.expression) { const t = this.t(f.body), o = f.rt || [0], u = uni(o, t); if (!same(o, u)) { f.rt = u; this.changed = true; } }
    else if (!f.rt && !f.hasReturn) { f.rt = [U]; this.changed = true; }
    else if (f.hasReturn && !f.falls) { f.falls = true; if (canFall(f.body)) { f.rt = uni(f.rt || [0], [U]); this.changed = true; } }
    if (f.kind0 === 'open' && !f.opened) { f.opened = true; for (const p of f.params) this.bindPattern(p, [X]); }
    if (f.rt && f.asMethod) this.setRet(f.asMethod, this.fnRet(f));
  }
  fill(f, args, extra) { // the arguments of a call reach the parameters
    f.called = true;
    f.params.forEach((p, i) => {
      if (args.some((a, j) => a.type === 'SpreadElement' && j <= i)) { this.bindPattern(p, [X]); return; }
      if (p.type === 'RestElement') { let t = [0]; for (const a of args.slice(i)) t = uni(t, this.t(a)); this.bindPattern(p.argument, arr(t)); return; }
      if (args[i]) this.bindPattern(p, this.t(args[i])); else if (p.type !== 'AssignmentPattern') this.bindPattern(p, extra || [U]); else this.bindPattern(p, [0]);
    });
  }
  call(n) {
    const c = n.callee, a = n.arguments;
    if (n.type === 'NewExpression') { const cl = c.type === 'Identifier' && c.b && real(c.b, this).cls; if (cl) { let k = cl; while (k && !k.ctor) k = k.superClass && k.superClass.b && real(k.superClass.b, this).cls; if (k && k.ctor) this.fill(k.ctor, a); } return; }
    if (c.type === 'Super') { const cl = n.inClass && n.inClass.superClass && n.inClass.superClass.b && real(n.inClass.superClass.b, this).cls; if (cl && cl.ctor) this.fill(cl.ctor, a); return; }
    if (c.type === 'Identifier' && c.b) { const f = real(c.b, this).fn; if (f) this.fill(f, a); return; }
    if (c.type === 'MemberExpression' && !c.computed) {
      const m = c.property.name, fs = this.meth.get(m);
      if (fs) for (const f of fs) this.fill(f, a);
      if ((m === 'push' || m === 'unshift') && !fs) for (const x of a) this.setElem(c.object, x.type === 'SpreadElement' ? elem(this.t(x.argument)) : this.t(x));
      if (m === 'assign' && c.object.name === 'Object') { /* literals were seen by themselves */ }
      // callbacks of the array methods
      const cb = a[0] && a[0].fnNode ? a[0] : null;
      if (cb && !fs && ['map', 'filter', 'forEach', 'some', 'every', 'find', 'findIndex', 'flatMap', 'findLast'].includes(m)) { const e = elem(this.t(c.object)); cb.params.forEach((p, i) => this.bindPattern(p, i === 0 ? e : i === 1 ? [N, 0] : [A])); cb.called = true; }
      else if (cb && m === 'sort') { const e = elem(this.t(c.object)); cb.params.forEach((p) => this.bindPattern(p, e)); }
      else if (cb && m === 'reduce') { const e = elem(this.t(c.object)), i0 = a[1] ? this.t(a[1]) : e; cb.params.forEach((p, i) => this.bindPattern(p, i === 0 ? uni(i0, cb.rt) : i === 1 ? e : [N])); }
      else if (cb && m === 'from' && c.object.name === 'Array') cb.params.forEach((p, i) => this.bindPattern(p, i === 1 ? [N] : [X]));
    }
  }
  plus(a, b) { const x = a[0], y = b[0]; if (!x || !y) return [0]; if (x === S || y === S) return [S]; return (x | y) & S ? [N | S] : [N]; } // (what is not known to be a text is taken for a number)
  t(n) { if (!n) return [U]; let r = this.memo.get(n); if (!r) { this.memo.set(n, [0]); r = this.t0(n); this.memo.set(n, r); } return r; }
  t0(n) {
    switch (n.type) {
      case 'Literal': return n.regex ? [O] : n.value === null ? [U] : typeof n.value === 'number' ? [N] : typeof n.value === 'string' ? [S] : [B];
      case 'TemplateLiteral': return [S];
      case 'Identifier': if (n.name === 'undefined') return [U]; if (n.name === 'Infinity' || n.name === 'NaN') return [N]; return n.b ? (real(n.b, this).t || [0]) : [X];
      case 'ThisExpression': return [O];
      case 'ArrayExpression': { let t = [0]; for (const e of n.elements) if (e) t = uni(t, e.type === 'SpreadElement' ? elem(this.t(e.argument)) : this.t(e)); return arr(t); }
      case 'ObjectExpression': case 'ClassExpression': return [O];
      case 'ArrowFunctionExpression': case 'FunctionExpression': return [F];
      case 'UnaryExpression': return n.operator === '!' ? [B] : n.operator === 'typeof' ? [S] : n.operator === 'void' ? [U] : n.operator === 'delete' ? [B] : [N];
      case 'UpdateExpression': return [N];
      case 'BinaryExpression': if (n.operator === '+') return this.plus(this.t(n.left), this.t(n.right)); return /^(===?|!==?|<=?|>=?|in|instanceof)$/.test(n.operator) ? [B] : [N];
      case 'LogicalExpression': {
        const a = this.t(n.left), b = this.t(n.right);
        if (n.operator === '&&') return uni(b, [a[0] & (N | S | U | X) ? a[0] & (N | S | U | X) : a[0] & B ? B : 0]);
        if (n.operator === '||') return uni(a.map((m, i) => (i ? m : m & ~U)), b);
        return uni(a.map((m, i) => (i ? m : m & ~U)), b);
      }
      case 'ConditionalExpression': return uni(this.t(n.consequent), this.t(n.alternate));
      case 'AssignmentExpression': return n.operator === '=' ? this.t(n.right) : n.operator === '+=' ? this.plus(this.t(n.left), this.t(n.right)) : /[|&?]{2}=/.test(n.operator) ? uni(this.t(n.left), this.t(n.right)) : [N];
      case 'SequenceExpression': return this.t(n.expressions[n.expressions.length - 1]);
      case 'AwaitExpression': case 'YieldExpression': return [X];
      case 'ChainExpression': return uni(this.t(n.expression), [U]);
      case 'NewExpression': return TYPED.has(n.callee.name) && !n.callee.b ? [A, N] : n.callee.name === 'Array' ? [A, U] : [O];
      case 'MemberExpression': {
        if (n.object.type === 'Identifier' && !n.object.b && n.object.name === 'Math') return [N];
        if (n.computed) { const o = this.t(n.object); if (o[0] === S) return [S, 0]; return uni(elem(o), o[0] & A ? [U] : [0]); }
        if (n.property.name === 'length') return [N];
        return this.propT(n.property.name);
      }
      case 'CallExpression': return this.callT(n);
      case 'Raw': return [n.t];
      default: return [X];
    }
  }
  callT(n) {
    const c = n.callee;
    if (c.type === 'Identifier') {
      if (c.b) { const b = real(c.b, this); if (b.fn) return this.fnRet(b.fn); return [X]; }
      return c.name === 'String' ? [S] : ['Number', 'parseInt', 'parseFloat'].includes(c.name) ? [N] : c.name === 'Boolean' ? [B] : [X];
    }
    if (c.type !== 'MemberExpression' || c.computed) return c.fnNode ? this.fnRet(c) : [X];
    const m = c.property.name, o = c.object;
    if (o.type === 'Identifier' && !o.b) {
      if (o.name === 'Math') return [N];
      if (o.name === 'Object') return m === 'keys' ? [A, S] : m === 'values' || m === 'entries' ? [A, X] : m === 'assign' ? this.t(n.arguments[0]) : [O];
      if (o.name === 'JSON') return m === 'stringify' ? [S] : [X];
      if (o.name === 'Array' && m === 'from') return n.arguments[1] && n.arguments[1].fnNode ? arr(n.arguments[1].rt || [0]) : [A, X];
      if (o.name === 'Number') return [B];
      if (o.name === 'performance' || o.name === 'Date') return [N];
    }
    const fs = this.meth.get(m);
    if (fs) return uni(this.ret.get(m) || [0], this.opts.shimRet && this.opts.shimRet[m]);
    if (this.opts.shimRet && this.opts.shimRet[m]) return this.opts.shimRet[m];
    if (RET[m]) return RET[m];
    const ot = this.t(o);
    if (['filter', 'slice', 'concat', 'reverse', 'sort', 'splice', 'fill'].includes(m)) { if (ot[0] === S) return [S]; return ot[0] & X ? [m === 'slice' ? X : A, ...(ot.length > 1 ? ot.slice(1) : [X])] : [A, ...ot.slice(1)]; }
    if (m === 'map') return arr(n.arguments[0].fnNode ? n.arguments[0].rt || [0] : [X]);
    if (m === 'find' || m === 'pop' || m === 'shift' || m === 'at' || m === 'findLast') return uni(elem(ot), [U]);
    return [X];
  }

  // ---------------------------------------------------------- tuples --
  tuples() {
    const cand = new Map(); // method name or function node -> size
    const own = new Set(); for (const m of this.mods.values()) for (const s of m.ast.body) { const d = s.declaration || s; if (d.type === 'ClassDeclaration') d.body.body.forEach((q) => own.add(q.value)); } // (those in a plain table may be called by a name that is only known later)
    const size = (f) => { if (f.async || f.generator) return 0; const rs = f.expression ? [f.body] : f.returns; if (!rs || !rs.length || (!f.expression && canFall(f.body))) return 0; const n = rs[0] && rs[0].type === 'ArrayExpression' ? rs[0].elements.length : 0; if (n < 2 || n > 6) return 0; return rs.every((r) => r && r.type === 'ArrayExpression' && r.elements.length === n && r.elements.every((e) => e && e.type !== 'SpreadElement')) ? n : 0; };
    for (const [nm, fs] of this.meth) { if (nm.startsWith('get_') || (this.opts.shimMethods && this.opts.shimMethods.includes(nm))) continue; const s = size(fs[0]); if (s && fs.every((f) => own.has(f)) && fs.every((f) => size(f) === s) && !this.escaped.has(nm)) cand.set(nm, s); }
    this.tupleM = cand; this.tupleF = new Set();
    for (const [nm] of cand) for (const f of this.meth.get(nm)) f.tuple = cand.get(nm);
    for (const m of this.mods.values()) for (const b of m.binds) if (b.from && b.escapes) real(b, this).exportedEscape = true; // (handed on by a file that got it from another)
    for (const m of this.mods.values()) for (const b of m.binds) { if (b.fn && !b.escapes && !b.fn.asMethod && size(b.fn) && !b.exportedEscape) { b.fn.tuple = size(b.fn); } }
  }
}

const nameOf = (f, m) => { const b = m.binds.find((q) => q.fn === f); return b && b.name; };
function real(b, prog) { let k = 0; while (b.from && b.from.from && k++ < 5) { const t = prog.exportOf(b.from.from, b.imported); if (!t) break; b = t; } return b; }

// may control run off the end of this block?
function canFall(s) {
  if (!s) return true;
  if (s.type === 'BlockStatement') return s.body.every(canFall);
  if (s.type === 'ReturnStatement' || s.type === 'ThrowStatement') return false;
  if (s.type === 'IfStatement') return !s.alternate || canFall(s.consequent) || canFall(s.alternate);
  return true;
}

// only the top-level things needed for these exports
function shake(ast, keep) {
  const names = (d) => { const out = []; const pat = (p) => { if (!p) return; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.value || q.argument)); else if (p.type === 'AssignmentPattern') pat(p.left); }; if (d.type === 'VariableDeclaration') d.declarations.forEach((x) => pat(x.id)); else if (d.id) out.push(d.id.name); return out; };
  const items = ast.body.map((s) => { const d = s.type === 'ExportNamedDeclaration' && s.declaration ? s.declaration : s; return { s, d, names: ['VariableDeclaration', 'FunctionDeclaration', 'ClassDeclaration'].includes(d.type) ? names(d) : [] }; });
  const uses = (n, set) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((q) => uses(q, set)); return; } if (n.type === 'Identifier') set.add(n.name); for (const k in n) if (k !== 'loc' && k !== 'type') { if ((k === 'property' || k === 'key') && !n.computed) continue; if (typeof n[k] === 'object') uses(n[k], set); } };
  const want = new Set(keep), done = new Set();
  for (let grew = true; grew;) { grew = false; for (const it of items) if (!done.has(it) && it.names.some((q) => want.has(q))) { done.add(it); grew = true; const u = new Set(); uses(it.d, u); u.forEach((q) => want.add(q)); } }
  ast.body = items.filter((it) => done.has(it) || it.s.type === 'ImportDeclaration' && it.s.specifiers.some((q) => want.has(q.local.name))).map((it) => it.s);
  for (const s of ast.body) if (s.type === 'ImportDeclaration') s.specifiers = s.specifiers.filter((q) => want.has(q.local.name));
  // (what is asked for by name is given out, even where the web keeps it to itself)
  ast.body = ast.body.map((s) => (['VariableDeclaration', 'FunctionDeclaration'].includes(s.type) && items.find((it) => it.s === s).names.some((q) => keep.includes(q)) ? { type: 'ExportNamedDeclaration', declaration: s, specifiers: [], source: null, start: s.start, end: s.end, loc: s.loc } : s));
}

// ------------------------------------------------------------- scopes --
class Scope { constructor(up, fn) { this.up = up; this.fn = fn; this.names = new Map(); } find(n) { for (let s = this; s; s = s.up) { const b = s.names.get(n); if (b) return b; } return null; } }
function resolve(mod, prog) {
  mod.nodes = []; mod.fns = []; mod.binds = [];
  const top = new Scope(null, null); mod.top = top;
  let order = 0;
  const declare = (sc, id, kind, extra) => { let b = sc.names.get(id.name); if (!b) { b = { name: id.name, kind, scope: sc, mod, writes: 0, refs: 0, at: ++order, ...extra }; sc.names.set(id.name, b); mod.binds.push(b); } id.b = b; id.decl = true; return b; };
  const pat = (p, sc, kind) => { if (!p) return; if (p.type === 'Identifier') declare(sc, p, kind); else if (p.type === 'ArrayPattern') p.elements.forEach((e) => pat(e, sc, kind)); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.type === 'RestElement' ? q.argument : q.value, sc, kind)); else if (p.type === 'AssignmentPattern') pat(p.left, sc, kind); else if (p.type === 'RestElement') pat(p.argument, sc, kind); };
  const patEx = (p, sc, cx) => { if (!p) return; if (p.type === 'ArrayPattern') p.elements.forEach((e) => patEx(e, sc, cx)); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => { if (q.type === 'RestElement') patEx(q.argument, sc, cx); else { if (q.computed) ex(q.key, sc, cx); patEx(q.value, sc, cx); } }); else if (p.type === 'AssignmentPattern') { patEx(p.left, sc, cx); ex(p.right, sc, cx); } else if (p.type === 'RestElement') patEx(p.argument, sc, cx); else if (!p.decl) write(p, sc, cx); };
  const write = (n, sc, cx) => { if (n.type === 'Identifier') { const b = sc.find(n.name); if (b) { b.writes++; n.b = b; seen(b, n, cx); } } else ex(n, sc, cx); };
  const seen = (b, n, cx) => { b.refs++; if (b.pos == null || n.start < b.pos) { /* used before it is declared? */ if (b.start != null && n.start < b.start) { b.early = true; if (cx.fn === b.scope.fn) b.direct = true; } else if (b.start == null) b.early = true; } if (cx.fn !== b.scope.fn) b.captured = true; };
  const hoist = (list, sc) => { // names of a block are known throughout it
    for (const s0 of list) {
      const s = (s0.type === 'ExportNamedDeclaration' || s0.type === 'ExportDefaultDeclaration') && s0.declaration ? s0.declaration : s0;
      if (s.type === 'VariableDeclaration') for (const d of s.declarations) { pat(d.id, sc, s.kind); setStart(d.id, d.init ? d.init.end : d.end, s.start); }
      else if (s.type === 'FunctionDeclaration') { const b = declare(sc, s.id, 'function'); b.fn = s; b.start = s.start; s.bind = b; }
      else if (s.type === 'ClassDeclaration') { const b = declare(sc, s.id, 'class'); b.cls = s; b.start = s.start; }
    }
  };
  const setStart = (p, at) => { if (!p) return; if (p.type === 'Identifier') { if (p.b) p.b.start = p.b.start ?? at; } else if (p.type === 'ArrayPattern') p.elements.forEach((e) => setStart(e, at)); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => setStart(q.type === 'RestElement' ? q.argument : q.value, at)); else if (p.type === 'AssignmentPattern') setStart(p.left, at); else if (p.type === 'RestElement') setStart(p.argument, at); };
  const func = (f, sc, cx, asMethod) => {
    f.fnNode = true; f.kind0 = 'open'; mod.fns.push(f); mod.nodes.push(f); f.returns = []; f.mod = mod;
    if (asMethod) f.asMethod = asMethod;
    const s = new Scope(sc, f), c = { ...cx, fn: f, loop: null, cls: f.type === 'ArrowFunctionExpression' ? cx.cls : f.inClass || null };
    for (const p of f.params) { pat(p, s, 'param'); setStart(p, f.start); }
    for (const p of f.params) patEx(p, s, c);
    if (f.body.type === 'BlockStatement') { hoist(f.body.body, s); f.body.scope = s; f.body.body.forEach((q) => st(q, s, c)); } else { f.expression = true; ex(f.body, s, c); }
  };
  const st = (n, sc, cx) => {
    if (!n) return; mod.nodes.push(n);
    switch (n.type) {
      case 'ImportDeclaration': for (const q of n.specifiers) { const im = { source: n.source.value }; mod.imports.push(im); const b = declare(sc, q.local, 'import', { from: im, imported: q.type === 'ImportSpecifier' ? q.imported.name : q.type === 'ImportNamespaceSpecifier' ? '*' : 'default' }); b.start = 0; } break;
      case 'ExportNamedDeclaration': if (n.declaration) { st(n.declaration, sc, cx); const d = n.declaration, ids = d.type === 'VariableDeclaration' ? d.declarations.map((q) => q.id) : [d.id]; for (const i of ids) { if (i.type !== 'Identifier') throw new Error('export pattern'); i.b.exported = i.name; mod.exports.set(i.name, i.b); } } else for (const q of n.specifiers) { const b = sc.find(q.local.name); b.exported = q.exported.name; mod.exports.set(q.exported.name, b); b.refs++; } break;
      case 'VariableDeclaration': for (const d of n.declarations) { mod.nodes.push(d); if (!d.id.b && d.id.type === 'Identifier') declare(sc, d.id, n.kind); if (d.init) { if (d.init.type === 'ArrowFunctionExpression' || d.init.type === 'FunctionExpression') { if (d.id.type === 'Identifier' && n.kind === 'const') { d.id.b.fn = d.init; d.init.kind0 = 'bound'; } } ex(d.init, sc, cx, d.id.type === 'Identifier' && n.kind === 'const' ? 'bound' : null); } patEx(d.id, sc, cx); } break;
      case 'FunctionDeclaration': func(n, sc, cx); n.kind0 = 'bound'; break;
      case 'ClassDeclaration': cls(n, sc, cx); break;
      case 'BlockStatement': { const s = new Scope(sc, cx.fn); n.scope = s; hoist(n.body, s); n.body.forEach((q) => st(q, s, cx)); break; }
      case 'IfStatement': ex(n.test, sc, cx); body(n, 'consequent', sc, cx); if (n.alternate) body(n, 'alternate', sc, cx); break;
      case 'ForStatement': { const s = new Scope(sc, cx.fn); n.scope = s; const c = { ...cx, loop: n }; if (n.init) { if (n.init.type === 'VariableDeclaration') { hoist([n.init], s); st(n.init, s, cx); } else ex(n.init, s, cx); } if (n.test) ex(n.test, s, c); if (n.update) ex(n.update, s, c); body(n, 'body', s, c); break; }
      case 'ForOfStatement': case 'ForInStatement': { ex(n.right, sc, cx); const s = new Scope(sc, cx.fn); n.scope = s; if (n.left.type === 'VariableDeclaration') { n.left.declarations[0].inFor = true; hoist([n.left], s); setStart(n.left.declarations[0].id, n.right.end); patEx(n.left.declarations[0].id, s, cx); } else patEx(n.left, sc, cx); body(n, 'body', s, { ...cx, loop: n }); break; }
      case 'WhileStatement': case 'DoWhileStatement': ex(n.test, sc, { ...cx, loop: n }); body(n, 'body', sc, { ...cx, loop: n }); break;
      case 'ReturnStatement': n.fn = cx.fn; cx.fn.hasReturn = true; cx.fn.returns.push(n.argument); if (n.argument) ex(n.argument, sc, cx, 'ret'); break;
      case 'ThrowStatement': ex(n.argument, sc, cx); break;
      case 'ExpressionStatement': ex(n.expression, sc, cx, 'stmt'); break;
      case 'TryStatement': st(n.block, sc, cx); if (n.handler) { const s = new Scope(sc, cx.fn); n.handler.scope = s; if (n.handler.param) { pat(n.handler.param, s, 'let'); setStart(n.handler.param, n.handler.start); } st(n.handler.body, s, cx); } if (n.finalizer) st(n.finalizer, sc, cx); break;
      case 'BreakStatement': case 'ContinueStatement': if (n.label) throw new Error('label'); n.loop = cx.loop; if (n.type === 'ContinueStatement') cx.loop.hasContinue = true; break;
      case 'EmptyStatement': break;
      default: throw new Error(`statement ${n.type} ${mod.name}:${n.loc.start.line}`);
    }
  };
  const body = (n, k, sc, cx) => { if (n[k].type !== 'BlockStatement') { const q = n[k]; n[k] = { type: 'BlockStatement', body: [q], start: q.start, end: q.end, loc: q.loc }; } st(n[k], sc, cx); };
  const cls = (n, sc, cx) => {
    if (n.superClass) ex(n.superClass, sc, cx);
    for (const q of n.body.body) {
      mod.nodes.push(q);
      if (q.computed) throw new Error('computed member');
      if (q.type === 'MethodDefinition') {
        q.value.inClass = n; const k = q.key.name;
        if (q.kind === 'get') { prog.getters.add(k); func(q.value, sc, cx, 'get_' + k); } else if (q.kind === 'set') { prog.setters.add(k); func(q.value, sc, cx, 'set_' + k); }
        else if (q.kind === 'constructor') { n.ctor = q.value; func(q.value, sc, cx); q.value.kind0 = 'ctor'; } else { func(q.value, sc, cx, k); q.value.kind0 = 'method'; }
      } else if (q.type === 'PropertyDefinition') { if (q.value) ex(q.value, sc, { ...cx, cls: n }); } else throw new Error(q.type);
    }
  };
  const ex = (n, sc, cx, how) => {
    if (!n) return; mod.nodes.push(n);
    switch (n.type) {
      case 'Identifier': { const b = sc.find(n.name); if (b) { n.b = b; seen(b, n, cx); if (how !== 'callee') { b.escapes = true; if (b.from) { b.valueUse = true; } } } break; }
      case 'Literal': case 'ThisExpression': case 'Super': if (n.type === 'ThisExpression') { let f = cx.fn; if (f) f.usesThis = true; } break;
      case 'TemplateLiteral': n.expressions.forEach((q) => ex(q, sc, cx)); break;
      case 'ArrayExpression': n.elements.forEach((q) => ex(q, sc, cx)); break;
      case 'SpreadElement': ex(n.argument, sc, cx); break;
      case 'ObjectExpression': for (const p of n.properties) { if (p.type === 'SpreadElement') { mod.nodes.push(p); ex(p.argument, sc, cx); continue; } if (p.computed) ex(p.key, sc, cx); const k = p.key.name ?? p.key.value; if (p.kind === 'get') { prog.getters.add(k); func(p.value, sc, cx, 'get_' + k); continue; } if (p.value.type === 'ArrowFunctionExpression' || p.value.type === 'FunctionExpression') { mod.nodes.push(p.value); func(p.value, sc, cx, p.computed ? null : k); p.value.kind0 = p.computed ? 'open' : 'method'; } else ex(p.value, sc, cx); } break;
      case 'ArrowFunctionExpression': case 'FunctionExpression': func(n, sc, cx, how && how.method); if (how && how.method) n.kind0 = 'method'; if (how === 'bound' || how === 'callee') n.kind0 = 'bound'; break;
      case 'ClassExpression': cls(n, sc, cx); break;
      case 'UnaryExpression': ex(n.argument, sc, cx); break;
      case 'UpdateExpression': write(n.argument, sc, cx); if (n.argument.type === 'Identifier' && n.argument.b) mod.nodes.push(n.argument); break;
      case 'BinaryExpression': case 'LogicalExpression': ex(n.left, sc, cx); ex(n.right, sc, cx); break;
      case 'AssignmentExpression': patEx(n.left, sc, cx); if (n.left.type === 'Identifier') { const b = sc.find(n.left.name); n.left.b = b; } ex(n.right, sc, cx, n.left.type === 'MemberExpression' && !n.left.computed && (n.right.type === 'ArrowFunctionExpression' || n.right.type === 'FunctionExpression') ? { method: n.left.property.name } : null); break;
      case 'ConditionalExpression': ex(n.test, sc, cx); ex(n.consequent, sc, cx); ex(n.alternate, sc, cx); break;
      case 'SequenceExpression': n.expressions.forEach((q) => ex(q, sc, cx, 'stmt')); break;
      case 'AwaitExpression': ex(n.argument, sc, cx); break;
      case 'YieldExpression': ex(n.argument, sc, cx); break;
      case 'ChainExpression': ex(n.expression, sc, cx, how); break;
      case 'NewExpression': ex(n.callee, sc, cx, 'callee'); n.arguments.forEach((q) => ex(q, sc, cx)); break;
      case 'CallExpression': n.inClass = cx.cls; if (n.callee.type === 'MemberExpression') { ex(n.callee.object, sc, cx); if (n.callee.computed) ex(n.callee.property, sc, cx); n.callee.isCallee = true; mod.nodes.push(n.callee); } else ex(n.callee, sc, cx, 'callee'); n.arguments.forEach((q) => ex(q, sc, cx)); break;
      case 'MemberExpression': ex(n.object, sc, cx); if (n.computed) ex(n.property, sc, cx); else if (!n.isCallee && how !== 'write') prog.escaped.add(n.property.name); break;
      default: throw new Error(`expression ${n.type} ${mod.name}:${n.loc.start.line}`);
    }
  };
  hoist(mod.ast.body, top); mod.ast.body.forEach((s) => st(s, top, { fn: null, loop: null, cls: null }));
}

// ---------------------------------------------------------- generation --
const HEAD = `local len, ix, T, S, add, iter, nan = R.len, R.ix, R.T, R.S, R.add, R.iter, 0 / 0
local function round(x) return math.floor(x + 0.5) end
local function trunc(x) return x < 0 and math.ceil(x) or math.floor(x) end
local function hypot(a, b) return math.sqrt(a * a + b * b) end
local random = R.random
`;
export class Gen {
  constructor(prog, mod, opts = {}) { this.p = prog; this.m = mod; this.o = opts; this.out = []; this.ind = 1; this.tmp = 0; this.pre = null; this.prog = prog; prog.memo = prog.memo || new Map(); }
  line(s) { (this.pre || this.out).push('  '.repeat(Math.max(0, this.ind)) + s); }
  t(n) { return this.p.t(n)[0] || X; }
  temp(code) { const t = `_t${++this.tmp}`; this.line(`local ${t} = ${code}`); return t; }
  note(n, s) { this.p.note(n, this.m, s); }

  module() {
    const top = this.m.top;
    this.nameScope(top, true);
    this.block(this.m.ast.body, top, true);
    const body = this.out; this.out = [];
    return `-- Made from the web game's src/${this.m.name}.js by roblox/tools/build.mjs. Change that file, not this one.\n--!nocheck\n--!nolint\nreturn function(R, M, W)\nlocal E = M[${luaStr(this.m.name)}]\n${HEAD}${body.join('\n')}\nend\n`;
  }
  // ---- names
  nameScope(sc, top = false) {
    const used = new Set(); let list = [...sc.names.values()];
    for (let s = sc.up; s; s = s.up) for (const b of s.names.values()) if (b.lua) used.add(b.lua);
    if (top) { // two hundred names fit into one function: the least used go into a table
      const room = 150, inl = list.filter((b) => b.kind !== 'import' || b.imported !== '*');
      if (inl.length > room) { const cut = new Set(inl.slice().sort((a, b) => a.refs - b.refs).slice(0, inl.length - room)); for (const b of cut) b.far = true; this.line('local C = {}'); this.hasFar = true; }
    }
    for (const b of list) {
      let n = b.name.replace(/[^A-Za-z0-9_]/g, (c) => '_' + c.charCodeAt(0)); if (LUA_WORDS.has(n) || /^(len|ix|T|S|add|iter|nan|round|trunc|hypot|random|C)$/.test(n) || /^_t?\d+$/.test(n)) n += '_';
      if (b.kind === 'import') { const mod = b.from.from; const M = `M[${luaStr(mod)}]`; if (b.imported === '*') { b.lua = n; used.add(n); this.line(`local ${n} = ${M}`); continue; } if (this.o.cyclic && this.o.cyclic(this.m.name, mod)) { b.lua = `${M}.${b.imported}`; if (!isName(b.imported)) b.lua = `${M}[${luaStr(b.imported)}]`; b.slow = true; continue; } b.lua = b.far ? `C.${n}` : n; this.line(`${b.far ? '' : 'local '}${b.lua} = ${M}.${b.imported}`); used.add(n); continue; }
      while (used.has(n)) n += '_';
      used.add(n); b.lua = b.far ? `C.${n}` : n;
      if (b.exported && b.writes) { b.lua = `E.${b.exported}`; b.far = true; }
    }
  }
  // ---- statements
  block(list, sc, top = false) {
    const items = list.filter((s) => s.type !== 'ImportDeclaration').map((s) => (s.type === 'ExportNamedDeclaration' ? s.declaration || s : s));
    // functions called before the line that has them come first, with those they use
    const fns = new Map(); for (const s of items) if (s.type === 'FunctionDeclaration') fns.set(s.bind, s);
    const first = new Set(), pull = (b) => { if (first.has(b)) return; first.add(b); const s = fns.get(b); for (const [o] of fns) if (o !== b && uses(s, o)) pull(o); };
    for (const [b] of fns) if (b.direct) pull(b);
    const fwd = []; for (const b of sc.names.values()) if (!b.far && b.kind !== 'import' && b.kind !== 'param' && (b.early || first.has(b) || [...first].some((f) => uses(fns.get(f), b))) && b.decl !== 'loop') { fwd.push(b.lua); b.forward = true; }
    if (fwd.length) this.line(`local ${fwd.join(', ')}`);
    for (const b of first) this.fnDecl(fns.get(b));
    let ended = false;
    items.forEach((s, i) => {
      if (ended) return;
      if (s.type === 'FunctionDeclaration' && first.has(s.bind)) return;
      const last = i === items.length - 1 || items.slice(i + 1).every((q) => q.type === 'FunctionDeclaration');
      this.stmt(s, last);
      if (['ReturnStatement', 'BreakStatement', 'ContinueStatement', 'ThrowStatement'].includes(s.type)) ended = true;
    });
  }
  // runs `f`, whose lines go before the statement that follows
  hoisting(f) { const keep = this.pre; const mine = this.pre = []; const r = f(); this.pre = keep; for (const l of mine) (this.pre || this.out).push(l); return r; }
  capture(f) { const keep = this.pre; const pre = this.pre = []; const c = f(); this.pre = keep; return { pre, c }; }
  put(pre) { for (const l of pre) (this.pre || this.out).push(l); }

  declareVar(b, code) { this.line(b.far || b.forward ? `${b.lua} = ${code}` : `local ${b.lua} = ${code}`); this.exp(b); }
  exp(b) { if (b.exported && b.scope === this.m.top && !b.writes) this.line(`E.${b.exported} = ${b.lua}`); }
  fnDecl(s) { const b = s.bind, code = this.func(s); if (b.far || b.forward) this.line(`${b.lua} = ${code}`); else this.line(`local function ${b.lua}${code.slice('function'.length)}`); this.exp(b); }

  stmt(s) {
    this.at = s;
    switch (s.type) {
      case 'EmptyStatement': return;
      case 'ExportNamedDeclaration': for (const q of s.specifiers) this.line(`E.${q.exported.name} = ${this.m.top.find(q.local.name).lua}`); return;
      case 'VariableDeclaration': for (const d of s.declarations) this.varDecl(d); return;
      case 'FunctionDeclaration': this.fnDecl(s); return;
      case 'ClassDeclaration': this.cls(s); return;
      case 'ExpressionStatement': this.exprStmt(s.expression); return;
      case 'BlockStatement': this.line('do'); this.inner(s); this.line('end'); return;
      case 'IfStatement': this.ifStmt(s); return;
      case 'ReturnStatement': this.ret(s); return;
      case 'ThrowStatement': { const c = this.hoisting(() => this.ex(s.argument)); this.line(`error(${c}, 0)`); return; }
      case 'BreakStatement': if (this.tryLoop) { this.line('return "break"'); return; } this.line('break'); return;
      case 'ContinueStatement': if (s.loop.updateCode) for (const l of s.loop.updateCode()) this.line(l); this.line('continue'); return;
      case 'ForStatement': this.forStmt(s); return;
      case 'ForOfStatement': this.forOf(s); return;
      case 'ForInStatement': { const o = this.hoisting(() => this.ex(s.right)); this.nameScope(s.scope); const v = s.left.type === 'VariableDeclaration' ? s.left.declarations[0].id : s.left; this.line(`for ${v.b.lua} in ${o} do`); this.inner(s.body); this.line('end'); return; }
      case 'WhileStatement': {
        const t = this.capture(() => this.cond(s.test));
        if (t.pre.length) { this.line('while true do'); this.ind++; const u = this.capture(() => this.cond(s.test)); this.put(u.pre); this.line(`if not (${u.c}) then break end`); this.ind--; } else this.line(`while ${t.c} do`);
        this.inner(s.body); this.line('end'); return;
      }
      case 'DoWhileStatement': { if (s.hasContinue) throw new Error('continue in do'); this.line('repeat'); this.ind++; this.nameScope(s.body.scope); this.block(s.body.body, s.body.scope); const c = this.hoisting(() => this.cond(s.test)); this.ind--; this.line(`until not (${c})`); return; }
      case 'TryStatement': this.tryStmt(s); return;
      default: throw new Error('stmt ' + s.type);
    }
  }
  inner(b) { this.ind++; this.nameScope(b.scope); this.block(b.body, b.scope); this.ind--; }
  varDecl(d) {
    if (d.id.type === 'Identifier') {
      const b = d.id.b;
      if (d.init && d.init.fnNode && !b.far && !b.forward && !b.writes) { const code = this.func(d.init); if (code.startsWith('function')) { this.line(`local function ${b.lua}${code.slice(8)}`); this.exp(b); return; } this.declareVar(b, code); return; }
      if (!d.init) { if (!b.far && !b.forward) this.line(`local ${b.lua}`); else this.line(`${b.lua} = nil`); return; }
      if (d.init.type === 'ClassExpression') { d.init.id = d.id; this.cls(d.init); return; }
      const c = this.hoisting(() => this.ex(d.init, { top: this.topLevel() }));
      this.declareVar(b, c); return;
    }
    this.hoisting(() => { this.destructure(d.id, d.init); });
    for (const b of idsOf(d.id)) this.exp(b);
  }
  topLevel() { return !this.fn; }
  // [a, b] = …, { a, b = 1 } = …
  destructure(p, init, code) {
    const set = (id, c) => { if (id.type === 'Identifier') { const b = id.b; if (id.decl) this.line(b.far || b.forward ? `${b.lua} = ${c}` : `local ${b.lua} = ${c}`); else this.line(`${b.lua} = ${c}`); } else this.assignTo(id, c); };
    if (p.type === 'Identifier' || p.type === 'MemberExpression') { set(p, code ?? this.ex(init)); return; }
    if (p.type === 'AssignmentPattern') {
      const c = code ?? this.ex(init), d = p.left;
      if (d.type === 'Identifier' && d.decl && !d.b.far && !d.b.forward) { this.line(`local ${d.b.lua} = ${c}`); this.line(`if ${d.b.lua} == nil then`); this.ind++; const v = this.ex(p.right); this.line(`${d.b.lua} = ${v}`); this.ind--; this.line('end'); return; }
      const t = this.temp(c); this.line(`if ${t} == nil then`); this.ind++; const v = this.ex(p.right); this.line(`${t} = ${v}`); this.ind--; this.line('end'); this.destructure(d, null, t); return;
    }
    if (p.type === 'ArrayPattern') {
      const simple = p.elements.every((e) => e && (e.type === 'Identifier' || e.type === 'MemberExpression')), decl = simple && p.elements.every((e) => e.decl && !e.b.far && !e.b.forward);
      if (init && !code) {
        const src = init.type === 'ArrayExpression' && init.elements.length === p.elements.length && init.elements.every((e) => e && e.type !== 'SpreadElement') ? init.elements : null;
        const tup = this.tupleOf(init);
        if (simple && (src || tup)) {
          const vals = src ? this.exList(src).join(', ') : this.call(init, { tuple: true });
          if (decl) this.line(`local ${p.elements.map((e) => e.b.lua).join(', ')} = ${vals}`);
          else if (p.elements.every((e) => !e.decl)) { const l = p.elements.map((e) => this.lhs(e)); this.line(`${l.join(', ')} = ${vals}`); }
          else { const ts = p.elements.map(() => `_t${++this.tmp}`); this.line(`local ${ts.join(', ')} = ${vals}`); p.elements.forEach((e, i) => set(e, ts[i])); }
          return;
        }
        if (tup) { const ts = Array.from({ length: Math.max(tup, p.elements.length) }, () => `_t${++this.tmp}`); this.line(`local ${ts.join(', ')} = ${this.call(init, { tuple: true })}`); p.elements.forEach((e, i) => { if (e) this.destructure(e, null, ts[i]); }); return; }
      }
      let c = code ?? this.ex(init);
      const it = init ? this.t(init) : X;
      if (!(it & (A | X)) || (init && isMapish(init))) c = `R.arr(${c})`;
      if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(c)) c = this.temp(c);
      if (decl) { this.line(`local ${p.elements.map((e) => e.b.lua).join(', ')} = ${p.elements.map((_, i) => `${c}[${i + 1}]`).join(', ')}`); return; }
      p.elements.forEach((e, i) => { if (!e) return; if (e.type === 'RestElement') this.destructure(e.argument, null, `R.slice(${c}, ${i})`); else this.destructure(e, null, `${c}[${i + 1}]`); });
      return;
    }
    if (p.type === 'ObjectPattern') {
      let c = code ?? this.ex(init); if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(c)) c = this.temp(c);
      for (const q of p.properties) {
        if (q.type === 'RestElement') { const names = p.properties.filter((r) => r !== q).map((r) => luaStr(r.key.name)); this.destructure(q.argument, null, `R.omit(${[c, ...names].join(', ')})`); continue; }
        const k = q.key.name ?? q.key.value; this.destructure(q.value, null, this.p.plainGet.has(k) ? `${c}:get_${k}()` : typeof k === 'number' ? `${c}[${k + 1}]` : isName(k) ? `${c}.${k}` : `${c}[${luaStr(k)}]`);
      }
      return;
    }
    throw new Error('pattern ' + p.type);
  }
  ret(s) {
    if (this.inTry) { if (!s.argument) this.line('return "return"'); else { const c = this.hoisting(() => this.ex(s.argument)); this.line(`return "return", ${c}`); } return; }
    if (!s.argument) { this.line('return'); return; }
    if (this.fn && this.fn.tuple) { const c = this.hoisting(() => this.exList(s.argument.elements)); this.line(`return ${c.join(', ')}`); return; }
    if (s.argument.type === 'AssignmentExpression' || s.argument.type === 'SequenceExpression') { const c = this.hoisting(() => this.ex(s.argument)); this.line(`return ${c}`); return; }
    const c = this.hoisting(() => this.ex(s.argument)); this.line(`return ${c}`);
  }
  ifStmt(s, els = false) {
    let t = this.capture(() => this.cond(s.test));
    if (els && t.pre.length) { this.line('else'); this.ind++; this.ifStmt(s); this.ind--; return 'nested'; }
    this.put(t.pre);
    this.line(`${els ? 'elseif' : 'if'} ${t.c} then`); this.inner(s.consequent);
    let a = s.alternate; if (a && a.type === 'BlockStatement' && a.body.length === 1 && a.body[0].type === 'IfStatement') a = a.body[0].scope ? a : a.body[0];
    if (a) { if (a.type === 'IfStatement') this.ifStmt(a, true); else { this.line('else'); this.inner(a); } }
    if (!els) this.line('end');
  }
  forOf(s) {
    const T0 = this.t(s.right), src = this.hoisting(() => this.ex(s.right)), id = s.left.type === 'VariableDeclaration' ? s.left.declarations[0].id : s.left;
    this.nameScope(s.scope);
    const known = T0 === A || T0 === (A | U), list = known ? src : `iter(${src})`;
    if (id.type === 'Identifier' && id.decl) { this.line(`for _, ${id.b.lua} in ${list} do`); this.inner(s.body); this.line('end'); return; }
    const e = `_t${++this.tmp}`; this.line(`for _, ${e} in ${list} do`); this.ind++; this.destructure(id, null, e); this.ind--; this.inner(s.body); this.line('end');
  }
  forStmt(s) {
    const num = this.numericFor(s);
    if (num) return;
    this.line('do'); this.ind++; this.nameScope(s.scope);
    if (s.init) { if (s.init.type === 'VariableDeclaration') this.stmt(s.init); else this.exprStmt(s.init); }
    if (s.scope.names.size && [...s.scope.names.values()].some((b) => b.captured && b.writes)) this.note(s, 'loop variable captured by a function');
    s.updateCode = () => { if (!s.update) return []; const k = this.ind; const keepOut = this.out, keepPre = this.pre; this.out = []; this.pre = null; this.ind = 0; this.exprStmt(s.update); const l = this.out; this.out = keepOut; this.pre = keepPre; this.ind = k; return l; };
    const t = s.test ? this.capture(() => this.cond(s.test)) : { pre: [], c: 'true' };
    if (t.pre.length) { this.line('while true do'); this.ind++; const u = this.capture(() => this.cond(s.test)); this.put(u.pre); this.line(`if not (${u.c}) then break end`); this.ind--; } else this.line(`while ${t.c} do`);
    this.inner(s.body);
    this.ind++; const falls = canFall(s.body) && !endsWithJump(s.body); if (falls) for (const l of s.updateCode()) this.line(l); this.ind--;
    this.line('end'); this.ind--; this.line('end');
  }
  numericFor(s) {
    if (!s.init || s.init.type !== 'VariableDeclaration' || !s.test || !s.update || s.test.type !== 'BinaryExpression') return false;
    const ds = s.init.declarations, v = ds[0].id.b; if (!v || ds[0].id.type !== 'Identifier') return false;
    const u = s.update; let step;
    if (u.type === 'UpdateExpression' && u.argument.b === v) step = u.operator === '++' ? 1 : -1;
    else if (u.type === 'AssignmentExpression' && u.left.b === v && (u.operator === '+=' || u.operator === '-=') && u.right.type === 'Literal') step = u.operator === '+=' ? u.right.value : -u.right.value;
    else return false;
    if (v.writes !== 1 || s.test.left.type !== 'Identifier' || s.test.left.b !== v) return false;
    const op = s.test.operator; if (!(step > 0 ? ['<', '<='] : ['>', '>=']).includes(op)) return false;
    if (ds.slice(1).some((d) => d.id.type !== 'Identifier' || d.id.b.writes)) return false;
    const lim = s.test.right, whole = Number.isInteger(step) && this.isInt(ds[0].init);
    if ((op === '<' || op === '>') && !whole) return false;
    if (!this.stable(lim, s.body)) return false;
    this.line('do'); this.ind++; this.nameScope(s.scope);
    const a = this.hoisting(() => this.ex(ds[0].init)); for (const d of ds.slice(1)) this.varDecl(d);
    let b = this.hoisting(() => this.ex(lim));
    if (op === '<' || op === '>') { const d = step > 0 ? -1 : 1; if (lim.type === 'Literal' && Number.isInteger(lim.value)) b = String(lim.value + d); else b = this.isInt(lim) ? `${par(b)} ${d < 0 ? '-' : '+'} 1` : `${d < 0 ? 'math.ceil' : 'math.floor'}(${b}) ${d < 0 ? '-' : '+'} 1`; }
    if (this.t(lim) & (U | X) && !this.isInt(lim)) this.note(s, `loop limit of unknown type: ${this.src(lim)}`);
    s.updateCode = null; if (Math.abs(step) !== 1) this.line(`-- step ${step}`);
    this.line(`for ${v.lua} = ${a}, ${b}${step === 1 ? '' : ', ' + step} do`); this.inner(s.body); this.line('end'); this.ind--; this.line('end');
    return true;
  }
  isInt(n) { if (n.type === 'Literal') return Number.isInteger(n.value); if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'length') return true; if (n.type === 'UnaryExpression' && n.operator === '-') return this.isInt(n.argument); if (n.type === 'BinaryExpression') return (/^[-+*]$/.test(n.operator) && this.isInt(n.left) && this.isInt(n.right)) || /^(\||&|>>|<<|>>>)$/.test(n.operator); if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'Math' && ['floor', 'ceil', 'round', 'trunc'].includes(n.callee.property.name)) return true; if (n.type === 'Identifier' && n.b && !n.b.writes && n.b.kind !== 'param') { const d = this.initOf(n.b); return d ? this.isInt(d) : false; } return false; }
  initOf(b) { if (b.init === undefined) { b.init = null; for (const q of b.mod.nodes) if (q.type === 'VariableDeclarator' && q.id.b === b) { b.init = q.init; break; } } return b.init; }
  src(n) { return this.m.code.slice(n.start, n.end); }
  // does this keep its value while `body` runs?
  stable(n, body) {
    const text = this.m.code.slice(body.start, body.end);
    const ok = (q) => {
      if (q.type === 'Literal') return true;
      if (q.type === 'Identifier') { if (!q.b) return false; if (!q.b.writes) return true; return !new RegExp(`\\b${q.name}\\s*([-+*/|&]?=[^=]|\\+\\+|--)|(\\+\\+|--)${q.name}\\b`).test(text); }
      if (q.type === 'ThisExpression') return true;
      if (q.type === 'MemberExpression' && !q.computed) { const s = this.src(q.object).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (q.property.name === 'length') return ok(q.object) && !new RegExp(`${s}\\.(push|pop|splice|shift|unshift|length\\s*=)`).test(text); return ok(q.object) && !new RegExp(`\\.${q.property.name}\\s*([-+*/|&]?=[^=]|\\+\\+|--)`).test(text); }
      if (q.type === 'BinaryExpression') return ok(q.left) && ok(q.right);
      if (q.type === 'CallExpression' && q.callee.type === 'MemberExpression' && q.callee.object.name === 'Math' && q.callee.property.name !== 'random') return q.arguments.every(ok);
      return false;
    };
    return ok(n);
  }
  tryStmt(s) {
    if (s.finalizer) throw new Error('finally');
    const loopIn = /\b(break|continue)\b/.test(this.src(s.block)); if (loopIn) this.note(s, 'break or continue in try');
    const keep = this.inTry, hasRet = /\breturn\b/.test(this.src(s.block)) || /\breturn\b/.test(this.src(s.handler.body));
    this.inTry = true;
    const ok = `_t${++this.tmp}`, how = `_t${++this.tmp}`, val = `_t${++this.tmp}`;
    this.line(`local ${ok}, ${how}, ${val} = pcall(function()`); this.inner(s.block); this.line('end)');
    this.inTry = keep;
    this.line(`if not ${ok} then`); this.ind++; this.nameScope(s.handler.scope); if (s.handler.param) this.line(`local ${s.handler.param.b.lua} = ${how}`); this.nameScope(s.handler.body.scope); this.block(s.handler.body.body, s.handler.body.scope); this.ind--;
    if (hasRet && /\breturn\b/.test(this.src(s.block))) { this.line(`elseif ${how} == "return" then`); this.line(keep ? `  return "return", ${val}` : `  return ${val}`); }
    this.line('end');
  }
  exprStmt(n) {
    switch (n.type) {
      case 'AssignmentExpression': this.hoisting(() => this.assign(n)); return;
      case 'UpdateExpression': this.hoisting(() => this.update(n, false)); return;
      case 'SequenceExpression': for (const q of n.expressions) this.exprStmt(q); return;
      case 'LogicalExpression': { if (n.operator === '??') break; const c = this.hoisting(() => this.cond(n.left)); this.line(n.operator === '&&' ? `if ${c} then` : `if not (${c}) then`); this.ind++; this.exprStmt(n.right); this.ind--; this.line('end'); return; }
      case 'ConditionalExpression': { const c = this.hoisting(() => this.cond(n.test)); this.line(`if ${c} then`); this.ind++; this.exprStmt(n.consequent); this.ind--; this.line('else'); this.ind++; this.exprStmt(n.alternate); this.ind--; this.line('end'); return; }
      case 'CallExpression': case 'NewExpression': { const c = this.hoisting(() => (n.type === 'CallExpression' ? this.call(n, { stmt: true }) : this.ex(n))); if (/^(#|\(if|if |not |-)/.test(c) || /^[A-Za-z_0-9.]+$/.test(c)) this.line(`local _ = ${c}`); else this.line(c.startsWith('(') ? `;${c}` : c); return; }
      case 'ChainExpression': { this.chainStmt(n.expression); return; }
      case 'AwaitExpression': { const c = this.hoisting(() => this.ex(n)); this.line(c); return; }
      case 'YieldExpression': { this.line(`coroutine.yield(${n.argument ? this.hoisting(() => this.ex(n.argument)) : ''})`); return; }
      case 'UnaryExpression': if (n.operator === 'void') { this.exprStmt(n.argument); return; } if (n.operator === 'delete') { this.hoisting(() => { const l = this.lhs(n.argument); this.line(`${l} = nil`); }); return; } break;
      case 'Literal': case 'Identifier': case 'MemberExpression': return;
      default:
    }
    const c = this.hoisting(() => this.ex(n)); this.line(`local _ = ${c}`);
  }
  chainStmt(n) { // a?.b?.()
    const c = this.capture(() => this.ex({ type: 'ChainExpression', expression: n, loc: n.loc, start: n.start, end: n.end })); this.put(c.pre); if (!/^_t\d+$/.test(c.c)) this.line(`local _ = ${c.c}`);
  }

  // ---- functions and classes
  func(f, selfName) {
    const keep = { pre: this.pre, out: this.out, fn: this.fn, inTry: this.inTry };
    this.pre = null; this.out = []; this.fn = f; this.inTry = false;
    const arrow = f.type === 'ArrowFunctionExpression', sc = f.body.scope || new Scope(null, f);
    // parameters live in the scope of the body
    const scope = f.body.type === 'BlockStatement' ? f.body.scope : this.paramScope(f);
    this.nameScope(scope); this.ind++;
    const ps = [arrow ? '_' : 'self'], head = [];
    for (const p of f.params) {
      if (p.type === 'Identifier') ps.push(p.b.lua);
      else if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier') { ps.push(p.left.b.lua); head.push(() => { const l = p.left.b.lua; this.line(`if ${l} == nil then`); this.ind++; const v = this.hoisting(() => this.ex(p.right)); this.line(`${l} = ${v}`); this.ind--; this.line('end'); }); }
      else if (p.type === 'RestElement') { ps.push('...'); head.push(() => this.line(`local ${p.argument.b.lua} = { ... }`)); }
      else { const t = `_p${++this.tmp}`; ps.push(t); head.push(() => { for (const b of idsOf(p)) b.forward = false; this.hoisting(() => this.destructure(p, null, t)); }); }
    }
    for (const h of head) h();
    if (f.body.type === 'BlockStatement') { for (const b of scope.names.values()) if (b.kind === 'param') b.early = false; this.block(f.body.body, scope); }
    else if (f.tuple) { const c = this.hoisting(() => this.exList(f.body.elements)); this.line(`return ${c.join(', ')}`); }
    else if (['AssignmentExpression', 'UpdateExpression', 'SequenceExpression'].includes(f.body.type) || (f.body.type === 'UnaryExpression' && f.body.operator === 'void')) { if (f.body.type === 'SequenceExpression') { const l = f.body.expressions; for (const q of l.slice(0, -1)) this.exprStmt(q); const c = this.hoisting(() => this.ex(l[l.length - 1])); this.line(`return ${c}`); } else this.exprStmt(f.body); }
    else { const c = this.hoisting(() => this.ex(f.body)); this.line(`return ${c}`); }
    this.ind--;
    const lines = this.out; Object.assign(this, keep);
    const pad = '  '.repeat(Math.max(0, this.ind)); let code;
    if (lines.length === 1 && lines[0].length < 160) code = `function(${ps.join(', ')}) ${lines[0].trim()} end`; else code = `function(${ps.join(', ')})\n${lines.join('\n')}\n${pad}end`;
    if (f.async) return `R.async(${code})`; if (f.generator) return `R.gen(${code})`;
    return code;
  }
  paramScope(f) { let s = null; const look = (p) => { if (s || !p) return; if (p.type === 'Identifier') s = p.b.scope; else if (p.type === 'AssignmentPattern') look(p.left); else if (p.type === 'RestElement') look(p.argument); else if (p.type === 'ArrayPattern') p.elements.forEach(look); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => look(q.value || q.argument)); }; f.params.forEach(look); return s || new Scope(null, f); }
  cls(n) {
    const b = n.id.b, name = b.lua, sup = n.superClass ? this.ex(n.superClass) : 'nil';
    this.line(`${b.far || b.forward ? '' : 'local '}${name} = R.class(${luaStr(n.id.name)}${sup === 'nil' ? '' : ', ' + sup})`);
    const fields = n.body.body.filter((q) => q.type === 'PropertyDefinition' && !q.static);
    const ctor = n.ctor;
    if (ctor || fields.length) {
      const keep = this.out; this.out = [];
      const code = ctor ? this.func(ctor) : `function(self, ...)\n${n.superClass ? `${'  '.repeat(this.ind + 1)}${sup}.constructor(self, ...)\n` : ''}${'  '.repeat(this.ind)}end`;
      this.out = keep;
      let lines = code.split('\n');
      if (fields.length) { this.ind++; const k2 = this.out; this.out = []; for (const f of fields) { const v = f.value ? this.hoisting(() => this.ex(f.value)) : 'nil'; if (v !== 'nil') this.line(`self.${f.key.name} = ${v}`); } const fl = this.out; this.out = k2; this.ind--; if (lines.length === 1) lines = [lines[0].replace(/\) (.*) end$/, ')'), ...lines[0].match(/\) (.*) end$/)[1] ? [lines[0].match(/\) (.*) end$/)[1]] : [], 'end']; const at = n.superClass ? lines.findIndex((l) => l.includes('.constructor(self')) + 1 : 1; lines.splice(at, 0, ...fl); }
      this.out.push('  '.repeat(this.ind) + `${name}.constructor = ` + lines[0], ...lines.slice(1));
    }
    for (const q of n.body.body) if (q.type === 'MethodDefinition' && q.kind !== 'constructor') { const k = (q.kind === 'get' ? 'get_' : q.kind === 'set' ? 'set_' : '') + q.key.name, code = this.func(q.value); this.line(`${isName(k) ? `${name}.${k}` : `${name}[${luaStr(k)}]`} = ${code}`); }
    const gets = n.body.body.filter((q) => q.kind === 'get' && !this.p.plainGet.has(q.key.name)).map((q) => luaStr(q.key.name)); if (gets.length) this.line(`R.getters(${name}, { ${gets.join(', ')} })`);
    for (const q of n.body.body) if (q.type === 'PropertyDefinition' && q.static) this.line(`${name}.${q.key.name} = ${this.hoisting(() => this.ex(q.value))}`);
    this.exp(b);
  }

  // ---- expressions
  exList(nodes, f = (n) => this.ex(n)) { // several, in their order, even if some need lines of their own
    const rs = nodes.map((n) => this.capture(() => f(n)));
    let last = -1; rs.forEach((r, i) => { if (r.pre.length) last = i; });
    return rs.map((r, i) => { this.put(r.pre); if (i < last && !steady(r.c)) return this.temp(r.c); return r.c; });
  }
  pr(n, min) { const c = this.ex(n); return this.prec < min ? `(${c})` : c; } // with brackets where they are needed
  done(c, p) { this.prec = p; return c; }
  ex(n, cx = {}) {
    this.prec = P_TOP;
    if (!n) return 'nil'; // (a place left open in a list)
    switch (n.type) {
      case 'Literal':
        if (n.regex) return `R.re(${luaStr(n.regex.pattern)}, ${luaStr(n.regex.flags)})`;
        if (n.value === null) return 'nil';
        if (typeof n.value === 'string') return luaStr(n.value);
        if (typeof n.value === 'number') return String(n.value);
        return String(n.value);
      case 'TemplateLiteral': {
        const parts = []; const vals = this.exList(n.expressions, (q) => this.str(q));
        n.quasis.forEach((q, i) => { if (q.value.cooked) parts.push(luaStr(q.value.cooked)); if (i < vals.length) parts.push(vals[i]); });
        if (!parts.length) return '""'; if (parts.length === 1) return parts[0];
        return this.done(parts.join(' .. '), P_CAT);
      }
      case 'Identifier': return this.ident(n);
      case 'ThisExpression': return 'self';
      case 'ArrayExpression': return this.array(n);
      case 'ObjectExpression': return this.object(n, cx);
      case 'ArrowFunctionExpression': case 'FunctionExpression': { const c = this.func(n); return this.done(c, c.startsWith('function') ? 0.5 : P_TOP); }
      case 'UnaryExpression': return this.unary(n);
      case 'UpdateExpression': return this.done(this.update(n, true), P_TOP);
      case 'AssignmentExpression': return this.done(this.assign(n, true), P_TOP);
      case 'SequenceExpression': for (const q of n.expressions.slice(0, -1)) this.exprStmt(q); return this.ex(n.expressions[n.expressions.length - 1]);
      case 'BinaryExpression': return this.binary(n);
      case 'LogicalExpression': return this.logical(n);
      case 'ConditionalExpression': return this.ternary(n);
      case 'AwaitExpression': { const c = this.ex(n.argument); return this.done(`R.await(${c})`, P_TOP); }
      case 'ChainExpression': return this.chain(n.expression);
      case 'NewExpression': return this.newEx(n);
      case 'CallExpression': return this.call(n);
      case 'MemberExpression': return this.member(n);
      case 'YieldExpression': return `coroutine.yield(${n.argument ? this.ex(n.argument) : ''})`;
      case 'Raw': return n.c;
      default: throw new Error(`${n.type} ${this.m.name}:${n.loc.start.line}`);
    }
  }
  ident(n) {
    if (n.b) return n.b.lua;
    if (n.name === 'undefined') return 'nil'; if (n.name === 'Infinity') return 'math.huge'; if (n.name === 'NaN') return 'nan';
    this.p.globals = this.p.globals || new Map(); this.p.globals.set(n.name, (this.p.globals.get(n.name) || 0) + 1);
    if (['Math', 'Object', 'JSON', 'Array', 'Number', 'String', 'Map', 'Set', 'Promise', 'Error', 'Boolean', 'parseFloat', 'parseInt'].includes(n.name)) return `R.${n.name}`;
    return `W.${n.name}`;
  }
  str(n) { const t = this.t(n), c = this.ex(n); if (t === S || n.type === 'TemplateLiteral') { const q = this.prec < P_CAT ? `(${c})` : c; this.prec = P_CAT; return q; } if (n.type === 'Literal') return luaStr(String(n.value)); this.prec = P_TOP; return `S(${c})`; }
  array(n) {
    if (!n.elements.length) return '{}';
    if (n.elements.some((e) => e && e.type === 'SpreadElement')) {
      const els = n.elements; if (els.length === 1) return this.done(`R.arr(${this.ex(els[0].argument)}, true)`, P_TOP);
      const c = this.exList(els, (e) => this.ex(e.type === 'SpreadElement' ? e.argument : e)).map((q, i) => `${els[i].type === 'SpreadElement'}, ${q}`);
      return this.done(`R.join_(${c.join(', ')})`, P_TOP);
    }
    if (n.elements.some((e, i) => !e || (i < n.elements.length - 1 && (this.t(e) & U)))) this.note(n, `array with a hole? ${this.src(n).slice(0, 90)}`);
    const c = this.exList(n.elements).map((q, i) => (!n.elements[i] || n.elements[i].type === 'Literal' && n.elements[i].value === null ? 'false' : q)), last = n.elements[n.elements.length - 1]; // (no holes)
    if (last.type === 'CallExpression' || last.type === 'ChainExpression') c[c.length - 1] = `(${c[c.length - 1]})`; // (one value only)
    return this.done(`{ ${c.join(', ')} }`, P_TOP);
  }
  key(p) { const k = p.key; if (p.computed) { const t = this.t(k); const c = this.ex(k); return t === S || t === (S | U) ? `[${c}]` : t === N ? `[${c} + 1]` : `[ix(${c})]`; } if (k.type === 'Literal' && typeof k.value === 'number') return `[${k.value + 1}]`; const s = k.name ?? k.value; return /^\d+$/.test(s) ? `[${+s + 1}]` : isName(s) ? s : `[${luaStr(s)}]`; }
  object(n, cx) {
    if (!n.properties.length) return '{}';
    const plain = (list) => {
      const keys = list.map((p) => (p.kind === 'get' ? `get_${p.key.name}` : this.key(p)));
      return this.exList(list, (p) => (p.kind === 'get' ? this.func(p.value) : this.ex(p.value))).map((c, i) => `${keys[i]} = ${c}`);
    };
    const names = n.properties.map((p) => (p.type === 'SpreadElement' || p.computed ? null : String(p.key.name ?? p.key.value)));
    let code;
    if (n.properties.some((p) => p.type === 'SpreadElement')) {
      const groups = []; for (const p of n.properties) { if (p.type === 'SpreadElement') groups.push(p); else if (Array.isArray(groups[groups.length - 1])) groups[groups.length - 1].push(p); else groups.push([p]); }
      const cs = []; const caps = groups.map((g, i) => this.capture(() => (Array.isArray(g) ? this.nul(this.wrapObj(plain(g)), g, i > 0) : this.ex(g.argument))));
      let last = -1; caps.forEach((r, i) => { if (r.pre.length) last = i; }); caps.forEach((r, i) => { this.put(r.pre); cs.push(i < last && !steady(r.c) ? this.temp(r.c) : r.c); });
      code = `R.merge(${cs.map((c) => c || 'nil').join(', ')})`;
      if (groups[0] === n.properties[0] || Array.isArray(groups[0])) { /* a fresh table each time */ }
    } else code = this.nul(this.wrapObj(plain(n.properties)), n.properties, false);
    if (cx.top || this.keepOrder) { const list = names.filter((q) => q != null); if (list.length > 1 && list.length < 120 && !n.properties.some((p) => p.type === 'SpreadElement')) code = `R.ord(${code}, ${luaStr(list.join('\u0001')).replace(/\u0001/g, '|')})`; }
    return this.done(code, P_TOP);
  }
  // a Lua table cannot hold "nothing" under a name, but laid over another one it must take that away
  nul(code, list, over) {
    const none = (v) => (v.type === 'Literal' && v.value === null) || (v.type === 'Identifier' && v.name === 'undefined') || (v.type === 'ConditionalExpression' && (none(v.consequent) || none(v.alternate)));
    const l = list.filter((p) => p.kind === 'init' && !p.computed && !p.method && (none(p.value) || (over && p.value.type !== 'Literal' && (this.t(p.value) & (U | X))))).map((p) => p.key.name ?? String(p.key.value));
    return l.length ? `R.nul(${code}, ${luaStr(l.join('\u0001')).replace(/\u0001/g, '|')})` : code;
  }
  wrapObj(c) { const one = `{ ${c.join(', ')} }`; if (one.length < 180 && !one.includes('\n')) return one; const p = '  '.repeat(this.ind + 1); return `{\n${c.map((q) => p + q).join(',\n')}\n${'  '.repeat(this.ind)}}`; }
  unary(n) {
    const o = n.operator, a = n.argument;
    if (o === '!') { const c = this.cond(a); const q = this.prec < P_UN ? `not (${c})` : `not ${c}`; return this.done(q, P_UN); }
    if (o === '-') { if (a.type === 'Literal') return this.done(`-${a.value}`, P_UN); const c = this.pr(a, P_UN + 0.5); return this.done(`-${c}`, P_UN); }
    if (o === '+') { const t = this.t(a), c = this.ex(a); return t === N ? c : this.done(`R.num(${c})`, P_TOP); }
    if (o === 'typeof') return this.done(`R.typeof(${this.ex(a)})`, P_TOP);
    if (o === 'void') { this.exprStmt(a); return 'nil'; }
    if (o === '~') return this.done(`bit32.bnot(${this.ex(a)})`, P_TOP);
    if (o === 'delete') { const l = this.lhs(a); this.line(`${l} = nil`); return 'true'; }
    throw new Error('unary ' + o);
  }
  // an operand that may be missing: JavaScript then says no to every comparison
  cmp(n) { const t = this.p.t(n)[0], c = this.pr(n, P_CMP + 1); if (n.type === 'MemberExpression' && !n.computed) return /^(x|y|z|length)$/.test(n.property.name) ? c : `(${c} or nan)`; if (n.type === 'MemberExpression' || (n.type === 'Identifier' && n.b && ['MemberExpression', 'CallExpression'].includes((this.initOf(n.b) || {}).type) && !/^Math\b/.test(this.src(this.initOf(n.b))))) return `(${c} or nan)`; if ((t & (U | X)) === 0 && t) return c; if (n.type === 'Literal') return c; return `(${c} or nan)`; }
  binary(n) {
    const o = n.operator, l = n.left, r = n.right;
    if (o === '===' || o === '!==' || o === '==' || o === '!=') {
      const op = o[0] === '!' ? '~=' : '==';
      if (l.type === 'UnaryExpression' && l.operator === 'typeof' && r.type === 'Literal') { const m = { string: 'string', number: 'number', function: 'function', object: 'table', undefined: 'nil', boolean: 'boolean' }[r.value]; return this.done(`type(${this.ex(l.argument)}) ${op} "${m}"`, P_CMP); }
      const [a, b] = this.exList([l, r], (q) => this.pr(q, P_CMP + 1));
      return this.done(`${a} ${op} ${b}`, P_CMP);
    }
    if (['<', '>', '<=', '>='].includes(o)) { const [a, b] = this.exList([l, r], (q) => this.cmp(q)); return this.done(`${a} ${o} ${b}`, P_CMP); }
    if (o === '+') {
      const a = this.t(l), b = this.t(r);
      if (a === N && b === N) return this.arith(l, r, '+', P_ADD);
      if (this.p.t(n)[0] === S || a === S || b === S) { const [x, y] = this.exList([l, r], (q) => this.str(q)); return this.done(`${x} .. ${y}`, P_CAT); }
      if (!((a | b) & S)) { if (a & X && b & X) this.note(n, `+ taken for numbers: ${this.src(n).slice(0, 80)}`); return this.arith(l, r, '+', P_ADD); }
      this.note(n, `+ of unknown types (${a},${b}): ${this.src(n).slice(0, 80)}`);
      const [x, y] = this.exList([l, r]); return this.done(`add(${x}, ${y})`, P_TOP);
    }
    if (o === '-' || o === '*' || o === '/') return this.arith(l, r, o, o === '-' ? P_ADD : P_MUL);
    if (o === '**') { const [x, y] = this.exList([l, r], (q) => this.pr(q, P_POW + 0.5)); return this.done(`${x} ^ ${y}`, P_POW); }
    if (o === '%') { const [x, y] = this.exList([l, r]); if (this.nonNeg(l) && this.nonNeg(r)) return this.done(`${/^[\w.]+$/.test(x) ? x : `(${x})`} % ${/^[\w.]+$/.test(y) ? y : `(${y})`}`, P_MUL); return this.done(`math.fmod(${x}, ${y})`, P_TOP); }
    if (o === '|' && r.type === 'Literal' && r.value === 0) return this.done(`trunc(${this.ex(l)})`, P_TOP);
    const bit = { '|': 'bor', '&': 'band', '^': 'bxor', '>>': 'arshift', '<<': 'lshift', '>>>': 'rshift' }[o];
    if (bit) { const [x, y] = this.exList([l, r]); return this.done(o === '|' || o === '^' || o === '<<' ? `R.i32(bit32.${bit}(${x}, ${y}))` : `bit32.${bit}(${x}, ${y})`, P_TOP); }
    if (o === 'in') { const [x, y] = this.exList([l, r]); return this.done(`${/^[\w.]+$/.test(y) ? y : `(${y})`}[${this.t(l) === S ? x : `ix(${x})`}] ~= nil`, P_CMP); }
    if (o === 'instanceof') { const [x, y] = this.exList([l, r]); return this.done(`R.is(${x}, ${y})`, P_TOP); }
    throw new Error('binary ' + o);
  }
  nonNeg(n) { if (n.type === 'Literal') return n.value >= 0; if (n.type === 'Identifier') return /^(i|j|n|k|len|count|q|to|from|cur)$/.test(n.name) && this.t(n) === N && this.p.opts.wholeNames !== false && n.b && !this.maybeNeg(n.b); if (n.type === 'MemberExpression' && !n.computed) return ['length', 'w', 'day', 'minute', 'id'].includes(n.property.name); if (n.type === 'BinaryExpression' && ['+', '*', '/', '%', '|', '>>'].includes(n.operator)) return this.nonNeg(n.left) && this.nonNeg(n.right); if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'Math') { const m = n.callee.property.name; return m === 'abs' || m === 'random' || ((m === 'floor' || m === 'round') && this.nonNeg(n.arguments[0])); } return false; }
  maybeNeg(b) { const d = this.initOf(b); return !(d && (d.type !== 'UnaryExpression') && (d.type === 'Literal' || this.nonNeg(d)) && !/^(i|j)$/.test('')); }
  arith(l, r, op, p) {
    const [a, b] = this.exList([l, r], (q) => { const t = this.p.t(q)[0]; let c = this.ex(q); if (t & B) { c = `R.num(${c})`; this.prec = P_TOP; } else if (t & U && !(t & (S | X)) && q.type === 'Identifier') { c = `(${c} or nan)`; this.prec = P_TOP; } return { c, p: this.prec, toString() { return c; } }; }).map((v) => (typeof v === 'string' ? { c: v, p: P_TOP } : v));
    const L = a.p < p ? `(${a.c})` : a.c, R = b.p < p + 0.5 || (op !== '*' && b.p <= p) || (op === '*' && b.p <= p && b.p !== P_MUL) || /^-/.test(b.c) ? `(${b.c})` : b.c;
    return this.done(`${L} ${op} ${R}`, p);
  }
  // a number, but perhaps not there: out of a table, or handed on from one
  maybeNone(n) { if (n.type === 'MemberExpression') return n.computed || n.property.name !== 'length'; return !['BinaryExpression', 'UnaryExpression', 'Literal', 'UpdateExpression'].includes(n.type); }
  // a test: how JavaScript would take it
  cond(n) {
    if (n.type === 'LogicalExpression' && n.operator !== '??') {
      const a = this.capture(() => this.cond(n.left)), ap = this.prec, b = this.capture(() => this.cond(n.right)), bp = this.prec, w = n.operator === '&&' ? 'and' : 'or', P = n.operator === '&&' ? P_AND : P_OR;
      this.put(a.pre);
      if (b.pre.length) { const t = this.temp(a.c); this.line(n.operator === '&&' ? `if ${t} then` : `if not ${t} then`); this.ind++; this.put(b.pre.map((l) => '  ' + l)); this.line(`${t} = ${b.c}`); this.ind--; this.line('end'); return this.done(t, P_TOP); }
      return this.done(`${ap < P || (ap !== P && ap < P_CMP) ? `(${a.c})` : a.c} ${w} ${bp <= P || bp < P_CMP ? `(${b.c})` : b.c}`, P);
    }
    if (n.type === 'UnaryExpression' && n.operator === '!') return this.unary(n);
    if (n.type === 'Literal') return this.done(n.value ? 'true' : 'false', P_TOP);
    const t = this.p.t(n)[0] || X, c = this.ex(n), p = this.prec;
    if (!(t & ~PLAIN)) return c;
    if (t === N && !this.maybeNone(n)) return this.done(`${p < P_ADD ? `(${c})` : c} ~= 0`, P_CMP);
    if (t === S) return this.done(`${p < P_CAT ? `(${c})` : c} ~= ""`, P_CMP);
    if (/^[A-Za-z_]\w*$/.test(c)) {
      if (!(t & X) && !(t & S)) return this.done(`(${c} and ${c} ~= 0)`, P_TOP);
      if (!(t & X) && !(t & N)) return this.done(`(${c} and ${c} ~= "")`, P_TOP);
    }
    if (!(t & (S | X))) return this.done(`(${p <= P_OR ? `(${c})` : c} or 0) ~= 0`, P_CMP);
    return this.done(`T(${c})`, P_TOP);
  }
  logical(n) {
    const o = n.operator, t = this.p.t(n.left)[0] || X;
    const a = this.capture(() => this.ex(n.left)), ap = this.prec, b = this.capture(() => this.ex(n.right)), bp = this.prec;
    this.put(a.pre);
    const plain = !(t & ~PLAIN);
    if (b.pre.length) {
      const v = this.temp(a.c), test = o === '??' ? `${v} == nil` : plain ? (o === '&&' ? v : `not ${v}`) : (o === '&&' ? `T(${v})` : `not T(${v})`);
      this.line(`if ${test} then`); this.put(b.pre.map((l) => '  ' + l)); this.ind++; this.line(`${v} = ${b.c}`); this.ind--; this.line('end'); return this.done(v, P_TOP);
    }
    const w = o === '&&' ? 'and' : 'or', P = o === '&&' ? P_AND : P_OR, pr = (c, p, right) => (p < P || (right && p === P) || (p !== P && p < P_CMP) ? `(${c})` : c);
    if (plain && (o !== '??' || !(t & B))) return this.done(`${pr(a.c, ap)} ${w} ${pr(b.c, bp, true)}`, P);
    if (o === '??' && !(t & (B | X))) return this.done(`${pr(a.c, ap)} or ${pr(b.c, bp, true)}`, P);
    const v = /^[A-Za-z_][\w.]*$/.test(a.c) ? a.c : this.temp(a.c);
    if (o === '??') return this.done(`if ${v} ~= nil then ${v} else ${b.c}`, 0);
    const test = this.truthy(v, t);
    return this.done(o === '&&' ? `if ${test} then ${b.c} else ${v}` : `if ${test} then ${v} else ${b.c}`, 0);
  }
  truthy(v, t) { if (!(t & ~PLAIN)) return v; if (t === N) return `(${v} or 0) ~= 0`; if (t === S) return `${v} ~= ""`; if (!(t & (S | X))) return `(${v} or 0) ~= 0`; return `T(${v})`; }
  ternary(n) {
    const c = this.cond(n.test), a = this.capture(() => this.ex(n.consequent)), b = this.capture(() => this.ex(n.alternate));
    if (a.pre.length || b.pre.length) {
      const v = `_t${++this.tmp}`; this.line(`local ${v}`); this.line(`if ${c} then`); this.put(a.pre.map((l) => '  ' + l)); this.ind++; this.line(`${v} = ${a.c}`); this.ind--; this.line('else'); this.put(b.pre.map((l) => '  ' + l)); this.ind++; this.line(`${v} = ${b.c}`); this.ind--; this.line('end');
      return this.done(v, P_TOP);
    }
    return this.done(`if ${c} then ${a.c} else ${b.c}`, 0);
  }
  chain(n) { // a?.b.c?.(x): the whole of it is nothing as soon as one link is missing
    const steps = []; let q = n; while (q.type === 'MemberExpression' || q.type === 'CallExpression') { steps.unshift(q); q = q.type === 'MemberExpression' ? q.object : q.callee; }
    const v = `_t${++this.tmp}`; let base = this.ex(q); this.line(`local ${v} = ${/^function/.test(base) ? `(${base})` : base}`); let open = 0;
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i], nx = steps[i + 1];
      if (s.type === 'MemberExpression' && nx && nx.type === 'CallExpression') { // a method
        if (s.optional) { this.line(`if ${v} ~= nil then`); this.ind++; open++; }
        const fake = { ...nx, callee: { ...s, object: { type: 'Raw', c: v, t: this.t(s.object) } } };
        if (nx.optional) { const k = s.property.name; this.line(`if ${v}.${k} ~= nil then`); this.ind++; open++; }
        this.line(`${v} = ${this.callRaw(fake, v)}`); i++; continue;
      }
      if (s.optional) { this.line(`if ${v} ~= nil then`); this.ind++; open++; }
      if (s.type === 'MemberExpression') this.line(`${v} = ${s.computed ? `${v}[${this.index(s.property)}]` : this.prop(v, s.property.name, s)}`);
      else this.line(`${v} = ${v}(nil${s.arguments.length ? ', ' + this.exList(s.arguments).join(', ') : ''})`);
    }
    for (; open > 0; open--) { this.ind--; this.line('end'); }
    return this.done(v, P_TOP);
  }
  callRaw(n, v) { const c = n.callee, m = c.property.name; if (c.computed) return `${v}[${this.index(c.property)}](${[v, ...this.exList(n.arguments)].join(', ')})`; return this.method(v, c.object.t || X, m, this.args(n.arguments), n); }

  index(k) { // the key of a[k]
    if (k.type === 'Literal' && typeof k.value === 'number') return String(k.value + 1);
    const t = this.p.t(k)[0] || X;
    if (t === S || t === (S | U)) return this.ex(k);
    if (t === N) { if (k.type === 'BinaryExpression' && k.right.type === 'Literal' && (k.operator === '-' || k.operator === '+') && this.t(k.left) === N) { const d = (k.operator === '-' ? -k.right.value : k.right.value) + 1, c = this.pr(k.left, P_ADD); return d === 0 ? c : `${c} ${d < 0 ? '-' : '+'} ${Math.abs(d)}`; } return `${this.pr(k, P_ADD)} + 1`; }
    return `ix(${this.ex(k)})`;
  }
  base(n) { const c = this.ex(n); return this.prec < P_TOP || /^[{"]/.test(c) ? `(${c})` : c; }
  prop(o, name) { if (this.p.plainGet.has(name)) return `${o}:get_${name}()`; return isName(name) ? `${o}.${name}` : `${o}[${luaStr(name)}]`; }
  member(n) {
    if (n.object.type === 'Identifier' && !n.object.b) {
      const o = n.object.name, p = n.property.name;
      if (o === 'Math') { if (p === 'PI') return 'math.pi'; if (p === 'E') return '2.718281828459045'; if (p === 'SQRT2') return '1.4142135623730951'; if (p === 'LN2') return '0.6931471805599453'; return `R.Math.${p}`; }
      if (o === 'Number' && p === 'EPSILON') return '2.220446049250313e-16';
    }
    if (n.computed) {
      const [o, k] = this.exList([n.object, n.property], (q) => (q === n.object ? this.base(q) : this.index(q)));
      if (this.t(n.object) & S) return this.done(`R.index(${o}, ${this.ex(n.property)})`, P_TOP);
      return this.done(`${o}[${k}]`, P_TOP);
    }
    const o = this.base(n.object), p = n.property.name;
    if (p === 'length') { const t = this.t(n.object); if (t === A) return this.done(`#${o}`, P_UN); return this.done(`len(${o})`, P_TOP); }
    if (p === 'size' && !(this.p.opts.sizeProps || []).includes(this.src(n))) return this.done(`R.size(${o})`, P_TOP);
    return this.done(this.prop(o, p), P_TOP);
  }
  // ---- assignment
  lhs(n) {
    if (n.type === 'Identifier') return n.b ? n.b.lua : `W.${n.name}`;
    if (n.computed) { const [o, k] = this.exList([n.object, n.property], (q) => (q === n.object ? this.base(q) : this.index(q))); return `${o}[${k}]`; }
    const o = this.base(n.object), p = n.property.name; return isName(p) ? `${o}.${p}` : `${o}[${luaStr(p)}]`;
  }
  assignTo(n, c) {
    if (n.type === 'MemberExpression' && !n.computed) { const p = n.property.name; if (p === 'length') { this.line(`R.setlen(${this.base(n.object)}, ${c})`); return; } }
    this.line(`${this.lhs(n)} = ${c}`);
  }
  simpleTarget(n) { return n.type === 'Identifier' || (n.type === 'MemberExpression' && (n.object.type === 'ThisExpression' || n.object.type === 'Identifier') && (!n.computed || n.property.type === 'Literal' || n.property.type === 'Identifier')); }
  // a target used twice: its parts worked out once
  fix(n) {
    if (this.simpleTarget(n)) return n;
    if (n.type !== 'MemberExpression') throw new Error('target');
    const o = this.base(n.object), raw = { type: 'Raw', c: /^[A-Za-z_][\w.]*$/.test(o) && !/[([]/.test(o) ? o : this.temp(o), t: this.t(n.object) };
    let prop = n.property; if (n.computed && prop.type !== 'Literal') { const t = this.p.t(prop); prop = { type: 'Raw', c: this.temp(this.ex(prop)), t: t[0] || X }; }
    return { ...n, object: raw, property: prop, fixed: true };
  }
  assign(n, value = false) {
    const o = n.operator; let l = n.left;
    if (o === '=') {
      if (l.type === 'ArrayPattern' || l.type === 'ObjectPattern') { if (value) { const v = this.temp(this.ex(n.right)); this.destructure(l, null, v); return v; } this.destructure(l, n.right); return null; }
      const steadyL = this.simpleTarget(l) || (l.type === 'MemberExpression' && !l.computed);
      if (l.type === 'MemberExpression' && !steadyL) { const [oc, kc] = this.exList([l.object, l.property, n.right], (q) => (q === l.object ? this.base(q) : q === l.property ? this.index(q) : this.ex(q))).reduce((a, c, i) => { a[i] = c; return a; }, []); void 0; // evaluated again below, in order
        return this.assignComputed(l, n.right, value); }
      const c = this.ex(n.right);
      if (value) { const v = steady(c) ? c : this.temp(c); this.assignTo(l, v); this.prec = P_TOP; return v; }
      this.assignTo(l, c); return null;
    }
    if (o === '||=' || o === '&&=' || o === '??=') {
      l = this.fix(l); const cur = this.temp(this.exr(l)), t = this.p.t(n.left)[0] || X, test = o === '??=' ? `${cur} == nil` : o === '||=' ? `not ${par(this.truthy(cur, t))}` : this.truthy(cur, t);
      this.line(`if ${test} then`); this.ind++; const c = this.ex(n.right); this.line(`${cur} = ${c}`); this.assignTo(l, cur); this.ind--; this.line('end'); return value ? cur : null;
    }
    const op = o.slice(0, -1); l = this.fix(l); const T1 = this.p.t(n.left)[0] || X, T2 = this.t(n.right);
    let c; const cur = this.exr(l);
    if (op === '+') { if (T1 === N && T2 === N) c = null; else if (T1 === S || T2 === S) { const r = this.str(n.right); c = `${T1 === S ? cur : `S(${cur})`} .. ${r}`; } else if (!((T1 | T2) & S) || T1 === N || T1 === (N | U)) c = null; else { this.note(n, `+= of unknown types (${T1},${T2}): ${this.src(n).slice(0, 80)}`); c = `add(${cur}, ${this.ex(n.right)})`; } }
    if (!c) {
      const r = this.ex(n.right), rp = this.prec;
      if (op === '+' || op === '-' || op === '*' || op === '/') { if (!value) { this.line(`${this.lhs2(l)} ${op}= ${r}`); return null; } c = `${cur} ${op} ${rp <= P_MUL ? `(${r})` : r}`; }
      else if (op === '%') c = `math.fmod(${cur}, ${r})`; else if (op === '**') c = `${cur} ^ (${r})`; else if (op === '|') c = `R.i32(bit32.bor(${cur}, ${r}))`; else if (op === '&') c = `bit32.band(${cur}, ${r})`; else if (op === '^') c = `R.i32(bit32.bxor(${cur}, ${r}))`; else throw new Error('assign ' + o);
    }
    if (value) { const v = this.temp(c); this.assignTo2(l, v); return v; }
    this.assignTo2(l, c); return null;
  }
  assignComputed(l, right, value) { const [oc, kc, c] = this.exList([l.object, l.property, right], (q) => (q === l.object ? this.base(q) : q === l.property ? this.index(q) : this.ex(q))); if (value) { const v = steady(c) ? c : this.temp(c); this.line(`${oc}[${kc}] = ${v}`); return v; } this.line(`${oc}[${kc}] = ${c}`); return null; }
  exr(l) { if (l.fixed) { if (l.computed) return `${l.object.c}[${l.property.type === 'Raw' ? (l.property.t === S ? l.property.c : l.property.t === N ? `${l.property.c} + 1` : `ix(${l.property.c})`) : this.index(l.property)}]`; return this.prop(l.object.c, l.property.name); } return this.ex(l); }
  lhs2(l) { return l.fixed ? (l.computed ? this.exr(l) : isName(l.property.name) ? `${l.object.c}.${l.property.name}` : `${l.object.c}[${luaStr(l.property.name)}]`) : this.lhs(l); }
  assignTo2(l, c) { if (l.fixed) { this.line(`${this.lhs2(l)} = ${c}`); } else this.assignTo(l, c); }
  update(n, value) {
    const l = this.fix(n.argument), op = n.operator[0];
    if (!value) { this.line(`${this.lhs2(l)} ${op}= 1`); return null; }
    if (n.prefix) { this.line(`${this.lhs2(l)} ${op}= 1`); return l.type === 'Identifier' ? this.lhs2(l) : this.temp(this.exr(l)); }
    const v = this.temp(this.exr(l)); this.line(`${this.lhs2(l)} = ${v} ${op} 1`); return v;
  }

  // ---- calls
  args(list) { // -> code of the arguments, ready to go after a first one
    if (!list.length) return '';
    if (list.some((a) => a.type === 'SpreadElement')) {
      if (list.length === 1 || list.slice(0, -1).every((a) => a.type !== 'SpreadElement')) { const c = this.exList(list, (a) => this.ex(a.type === 'SpreadElement' ? a.argument : a)).map((q, i) => (list[i].type === 'SpreadElement' ? `R.unpack(${q})` : q)); return ', ' + c.join(', '); }
      return `, R.unpack(${this.array({ type: 'ArrayExpression', elements: list, loc: list[0].loc, start: list[0].start, end: list[list.length - 1].end })})`;
    }
    const c = this.exList(list), last = list[list.length - 1]; void last;
    return ', ' + c.join(', ');
  }
  tupleOf(n) { if (!n || n.type !== 'CallExpression') return 0; const c = n.callee; if (c.type === 'Identifier' && c.b) { const f = real(c.b, this.p).fn; return f && f.tuple ? f.tuple : 0; } if (c.type === 'MemberExpression' && !c.computed) return (this.p.tupleM && this.p.tupleM.get(c.property.name)) || 0; return 0; }
  call(n, cx = {}) {
    const code = this.call0(n), tup = this.tupleOf(n);
    if (tup && !cx.tuple && !cx.stmt) return this.done(`{ ${code} }`, P_TOP);
    this.prec = /^(#|not )/.test(code) ? P_UN : this.callPrec ?? P_TOP; this.callPrec = null; return code;
  }
  call0(n) {
    const c = n.callee, a = n.arguments; this.callPrec = null;
    if (c.type === 'Super') { const sup = n.inClass.superClass; return `${this.ex(sup)}.constructor(self${this.args(a)})`; }
    if (c.type === 'Identifier') {
      if (!c.b) {
        if (c.name === 'String') return `S(${this.ex(a[0])})`; if (c.name === 'Number' || c.name === 'parseFloat' || c.name === 'parseInt') return `R.num(${this.ex(a[0])})`; if (c.name === 'Boolean') { const q = this.cond(a[0]); return `(${q}) and true or false`; }
      }
      const f = this.ident(c); return `${f}(nil${this.args(a)})`;
    }
    if (c.type === 'MemberExpression') {
      const o = c.object;
      if (o.type === 'Super') return `${this.ex(n.inClass.superClass)}.${c.property.name}(self${this.args(a)})`;
      if (o.type === 'Identifier' && !o.b) { const s = this.builtin(o.name, c.property.name, a, n); if (s) return s; }
      if (c.computed) { const k = this.p.t(c.property)[0]; const list = this.exList([o, c.property], (q) => (q === o ? this.base(q) : this.index(q))); const v = /^[A-Za-z_][\w.]*$/.test(list[0]) ? list[0] : this.temp(list[0]); void k; return `${v}[${list[1]}](${v}${this.args(a)})`; }
      if (c.property.name === 'filter' && o.type === 'ArrayExpression' && a[0].type === 'Identifier' && a[0].name === 'Boolean' && !o.elements.some((e) => e.type === 'SpreadElement')) return `R.yes(${this.exList(o.elements).join(', ')})`; // (holes in it)
      let oc = this.base(o); const ac = this.capture(() => this.args(a));
      if (ac.pre.length && !steady(oc)) oc = this.temp(oc); // (if the arguments need lines of their own, the object is worked out first)
      this.put(ac.pre);
      return this.method(oc, this.p.t(o)[0] || X, c.property.name, ac.c, n);
    }
    const f = this.base(c); return `${/^function|^\(function/.test(f) && !f.startsWith('(') ? `(${f})` : f}(nil${this.args(a)})`;
  }
  method(o, t, m, args, n) { // `args`: '' or ', a, b'
    const user = this.p.userMethods.has(m), word = /^[A-Za-z_][\w.]*$/.test(o);
    if (BUILTIN.has(m)) {
      if (!user || t === S || t === A || t === N) {
        if (m === 'push' && word && n.arguments.length === 1 && n.arguments[0].type !== 'SpreadElement') { const c = args.slice(2); return this.inStmt(n) ? `table.insert(${o}, ${/\)$/.test(c) ? `(${c})` : c})` : `R.push(${o}, ${c})`; }
        return `R.${m === 'repeat' ? 'repeat_' : m}(${o}${args})`;
      }
      return `R.dyn(${o}, ${luaStr(m)}${args})`; // (arrays and things of the game's own both have one of these)
    }
    if (m === 'set' && t === A) return `R.put(${o}${args})`; // (numbers copied into a row of numbers)
    if (m === 'call' && o !== 'self') return `${o}(${args ? args.slice(2) : 'nil'})`;
    if (m === 'bind') return `R.bind(${o}${args})`;
    if (!isName(m)) { const v = word ? o : this.temp(o); return `${v}[${luaStr(m)}](${v}${args})`; }
    return `${o}:${m}(${args.slice(2)})`;
  }
  inStmt(n) { return this.at && this.at.type === 'ExpressionStatement' && (this.at.expression === n); }
  builtin(o, m, a, n) {
    if (o === 'Math') {
      if (m === 'hypot') { if (a.length === 2 && a[0].type !== 'SpreadElement') return `hypot(${this.exList(a).join(', ')})`; return `R.hypot(${this.args(a).slice(2)})`; }
      if (a.some((q) => q.type === 'SpreadElement') && (m === 'min' || m === 'max')) return `R.${m}(${this.args(a).slice(2)})`;
      if (m === 'round' || m === 'trunc') return `${m}(${this.ex(a[0])})`;
      if (m === 'log2') return `math.log(${this.ex(a[0])}, 2)`;
      if (MATH[m]) return `${MATH[m]}(${this.exList(a).join(', ')})`;
      throw new Error('Math.' + m);
    }
    if (o === 'Object') return `R.O_${m}(${this.args(a).slice(2)})`;
    if (o === 'JSON') return `R.JSON_${m}(${this.args(a).slice(2)})`;
    if (o === 'Array') return `R.A_${m}(${this.args(a).slice(2)})`;
    if (o === 'Number') return `R.N_${m}(${this.args(a).slice(2)})`;
    if (o === 'String') return `R.S_${m}(${this.args(a).slice(2)})`;
    if (o === 'Promise') return `R.Promise.${m}(nil${this.args(a)})`;
    return null;
  }
  newEx(n) {
    const c = n.callee, a = n.arguments;
    if (c.type === 'Identifier' && !c.b) {
      if (TYPED.has(c.name)) { const q = a[0]; if (this.t(q) === N) return this.done(`table.create(${this.ex(q)}, 0)`, P_TOP); return this.done(`R.typed(${this.ex(q)})`, P_TOP); }
      if (c.name === 'Array') return this.done(`table.create(${this.ex(a[0])})`, P_TOP);
      if (['Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'Error'].includes(c.name)) return this.done(`R.${c.name.replace('Weak', '')}.new(${this.args(a).slice(2)})`, P_TOP);
      return this.done(`W.${c.name}.new(${this.args(a).slice(2)})`, P_TOP);
    }
    return this.done(`${this.base(c)}.new(${this.args(a).slice(2)})`, P_TOP);
  }
}
const steady = (c) => /^(nil|true|false|-?[\d.]+|self|"[^"\\]*"|[A-Z][A-Z0-9_]*|function\b[\s\S]*)$/.test(typeof c === 'string' ? c : c.c || '');
const par = (c) => (/^[\w.]+$|^\w+\(.*\)$|^#[\w.]+$/.test(c) ? c : `(${c})`);
const idsOf = (p) => { const out = []; const go = (q) => { if (!q) return; if (q.type === 'Identifier') { if (q.b) out.push(q.b); } else if (q.type === 'ArrayPattern') q.elements.forEach(go); else if (q.type === 'ObjectPattern') q.properties.forEach((r) => go(r.value || r.argument)); else if (q.type === 'AssignmentPattern') go(q.left); else if (q.type === 'RestElement') go(q.argument); }; go(p); return out; };
const uses = (s, b) => { let r = false; const go = (n) => { if (r || !n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(go); return; } if (n.type === 'Identifier' && n.b === b) { r = true; return; } for (const k in n) if (k !== 'loc' && k !== 'b' && k !== 'scope' && k !== 'mod' && k !== 'fn' && k !== 'loop' && k !== 'inClass' && k !== 'bind' && k !== 'returns' && typeof n[k] === 'object') go(n[k]); }; go(s.body); go(s.params); return r; };
const isMapish = () => false;
const endsWithJump = (b) => { const l = b.body[b.body.length - 1]; return l && (l.type === 'BreakStatement' || l.type === 'ContinueStatement'); };
