// The same place as a binary file (.rbxl): Roblox's upload service takes this one and answers 500 to the XML one.
//   node roblox/tools/rbxl.mjs [out.rbxl]
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('..', import.meta.url).pathname;
const SERVICES = new Set(['Workspace', 'Players', 'Lighting', 'MaterialService', 'ReplicatedStorage', 'ReplicatedFirst', 'ServerScriptService', 'StarterGui', 'StarterPlayer', 'TextChatService']);
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
const str = (s) => { const b = Buffer.from(s, 'utf8'); return Buffer.concat([u32(b.length), b]); };
const inter = (list, size) => { const out = Buffer.alloc(list.length * size); list.forEach((b, i) => { for (let k = 0; k < size; k++) out[k * list.length + i] = b[k]; }); return out; };
const be32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; };
const ints = (vals) => inter(vals.map((v) => be32((v << 1) ^ (v >> 31))), 4);
const refs = (vals) => ints(vals.map((v, i) => (i ? v - vals[i - 1] : v)));
const chunk = (name, data) => Buffer.concat([Buffer.from(name.padEnd(4, '\0'), 'latin1'), u32(0), u32(data.length), u32(0), data]); // (0 = not compressed)
const TYPES = {
  string: [1, (v) => Buffer.concat(v.map(str))], Content: [1, (v) => Buffer.concat(v.map(str))], ProtectedString: [1, (v) => Buffer.concat(v.map(str))],
  bool: [2, (v) => Buffer.from(v.map((x) => (x === 'true' ? 1 : 0)))],
  float: [4, (v) => inter(v.map((x) => { const b = Buffer.alloc(4); b.writeFloatBE(+x); const n = b.readUInt32BE(); return be32((n << 1) | (n >>> 31)); }), 4)],
  Vector3: [0x0e, (v) => { const q = v.map((x) => x.split(',')); return Buffer.concat([0, 1, 2].map((i) => TYPES.float[1](q.map((x) => x[i])))); }], // (x of all, y of all, z of all; in the XML: x,y,z)
  token: [0x12, (v) => inter(v.map((x) => be32(+x)), 4)],
  int64: [0x1b, (v) => inter(v.map((x) => { const n = BigInt(x), b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt.asUintN(64, (n << 1n) ^ (n >> 63n))); return b; }), 8)],
};
const plain = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>|&(lt|gt|quot|amp);/g, (m, c, e) => (e ? { lt: '<', gt: '>', quot: '"', amp: '&' }[e] : c));

export function toBinary(xml) {
  const all = [], stack = [];
  const re = /<Item class="(\w+)"[^>]*>|(<\/Item>)|<(string|Content|ProtectedString|bool|float|token|int64|Vector3) name="(\w+)">((?:<!\[CDATA\[[\s\S]*?\]\]>|<\/?url>|<\/?[XYZ]>|<null><\/null>|[^<])*)<\/\3>/g;
  for (let m; (m = re.exec(xml));) {
    if (m[1]) { const o = { id: all.length, cls: m[1], props: {}, parent: stack.length ? stack[stack.length - 1].id : -1 }; all.push(o); stack.push(o); } else if (m[2]) stack.pop();
    else stack[stack.length - 1].props[m[4]] = [m[3], plain(m[3] === 'Vector3' ? m[5].replace(/<\/[XY]>/g, ',').replace(/<[^>]*>/g, '') : m[5]).replace(/^<url>([\s\S]*)<\/url>$|^<null><\/null>$/, '$1')];
  }
  if (stack.length) throw new Error('items do not close');
  const classes = [...new Set(all.map((o) => o.cls))].sort(), out = [], head = Buffer.alloc(32);
  Buffer.from('<roblox!\x89\xff\x0d\x0a\x1a\x0a', 'latin1').copy(head); head.writeInt32LE(classes.length, 16); head.writeInt32LE(all.length, 20); out.push(head);
  const of = (c) => all.filter((o) => o.cls === c);
  classes.forEach((c, i) => { const l = of(c), s = SERVICES.has(c); out.push(chunk('INST', Buffer.concat([u32(i), str(c), Buffer.from([s ? 1 : 0]), u32(l.length), refs(l.map((o) => o.id)), s ? Buffer.alloc(l.length, 1) : Buffer.alloc(0)]))); });
  classes.forEach((c, i) => {
    const l = of(c);
    for (const k of Object.keys(l[0].props)) {
      const type = l[0].props[k][0]; if (l.some((o) => !o.props[k] || o.props[k][0] !== type)) throw new Error(`${c}.${k} is not on every one`);
      out.push(chunk('PROP', Buffer.concat([u32(i), str(k), Buffer.from([TYPES[type][0]]), TYPES[type][1](l.map((o) => o.props[k][1]))])));
    }
  });
  out.push(chunk('PRNT', Buffer.concat([Buffer.from([0]), u32(all.length), refs(all.map((o) => o.id)), refs(all.map((o) => o.parent))])), chunk('END', Buffer.from('</roblox>')));
  return { file: Buffer.concat(out), items: all.length };
}
if (process.argv[1].endsWith('rbxl.mjs')) { const r = toBinary(readFileSync(dir + 'Schoolbound.rbxlx', 'utf8')), to = process.argv[2] || dir + 'Schoolbound.rbxl'; writeFileSync(to, r.file); console.log(to, r.items, 'items', r.file.length, 'bytes'); }
