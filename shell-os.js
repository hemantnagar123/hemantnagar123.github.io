// A very small computer for the shell: a disk in memory, pipes, processes and a terminal. The shell's own Go code runs on it.
// The programs (sort, cat and so on) are written here. They work slowly on purpose, so that you can see the data move.
const OS = (() => {
const O = { O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128, O_TRUNC: 512, O_APPEND: 1024, O_DIRECTORY: 65536 };
const FULL = 65536, LATE = 480, NONE = new Uint8Array(0), HOME = '/home/okabe', BIN = '/usr/bin';
const bytes = t => new TextEncoder().encode(t), text = b => new TextDecoder().decode(b), nap = ms => new Promise(r => setTimeout(r, ms)), clock = () => performance.now();
const fail = code => Object.assign(Error(code), { code });
let ino = 1, cwd = HOME, pid = 100, pipes = 0, tell = () => {}, leak = false, held = [];

// the disk
const folder = () => ({ ino: ino++, mode: 0o40755, dir: new Map() }), file = (data = NONE, mode = 0o100644) => ({ ino: ino++, mode, data }), root = folder();
function path(p) { const out = []; for (const x of (p[0] === '/' ? p : cwd + '/' + p).split('/')) if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); return out; }
function find(p) { let n = root; for (const x of path(p)) if (!(n = n.dir?.get(x))) throw fail('ENOENT'); return n; }
function parent(p) { const names = path(p), name = names.pop(), n = find('/' + names.join('/')); if (!n.dir) throw fail('ENOTDIR'); return [n.dir, name]; }
function put(p, content, mode) { let n = root; const names = path(p), name = names.pop(); for (const x of names) { if (!n.dir.has(x)) n.dir.set(x, folder()); n = n.dir.get(x); } n.dir.set(name, file(bytes(content), mode)); }
const stat = f => ({ dev: 1, ino: f.ino, mode: f.mode, nlink: 1, uid: 0, gid: 0, rdev: 0, size: f.data?.length || 0, blksize: 4096, blocks: 1, atimeMs: 0, mtimeMs: 0, ctimeMs: 0, isDirectory: () => !!f.dir });

// the terminal. in raw mode every key goes to the program at once. otherwise the terminal keeps the line until Enter
const bell = set => new Promise(r => set.add(r)), ring = set => { for (const r of set) r(); set.clear(); };
const tty = {
  on: false, queue: [], line: '', end: false, bells: new Set(),
  raw(on) { tty.on = on; if (on) { tty.queue.push(...bytes(tty.line)); tty.line = ''; ring(tty.bells); } tell({ raw: on }); },
  print(t) { if (t) tell({ out: tty.on ? t : t.replace(/\n/g, '\r\n') }); },
  keys(t) {
    if (tty.on) { tty.queue.push(...bytes(t)); ring(tty.bells); return; }
    for (const c of t.replace(/\x1b[[O][0-9;]*./g, '')) {
      if (c === '\x03') { tty.line = ''; tty.print('^C\n'); for (const p of table.values()) p.kill(2); }
      else if (c === '\x04') { if (tty.line) tty.queue.push(...bytes(tty.line)); else tty.end = true; tty.line = ''; }
      else if (c === '\r' || c === '\n') { tty.queue.push(...bytes(tty.line + '\n')); tty.line = ''; tty.print('\n'); }
      else if (c === '\x7f') { if (tty.line) { tty.line = [...tty.line].slice(0, -1).join(''); tty.print('\b \b'); } }
      else if (c >= ' ') { tty.line += c; tty.print(c); }
    }
    ring(tty.bells);
  },
};

// open files. a pipe ends when the last copy of its write end is closed, like on a real system
const terminal = { kind: 'tty', copies: 1, f: file(NONE, 0o20620) }, copy = d => { d.copies++; return d; };
function drop(d) {
  if (--d.copies) return;
  if (d.kind === 'write') { d.pipe.open = false; d.pipe.ends = clock() + LATE; ring(d.pipe.bells); tell({ closed: d.pipe.id }); }
  if (d.kind === 'read') { d.pipe.reader = false; ring(d.pipe.bells); }
}
async function read(d, max, who) {
  if (d.kind === 'file') { if (d.f.dir) throw fail('EISDIR'); const part = d.f.data.slice(d.at, d.at + max); d.at += part.length; return part; }
  if (d.kind === 'tty') {
    while (!tty.queue.length) { if (tty.end) { tty.end = false; return NONE; } await bell(tty.bells); if (who?.over) return NONE; } // a stopped program leaves the keys to the shell
    return Uint8Array.from(tty.queue.splice(0, max));
  }
  if (d.kind !== 'read') return NONE;
  for (const p = d.pipe; ;) {
    const c = p.parts[0], now = clock();
    if (c && c.at <= now) { const part = c.data.subarray(0, max); c.data = c.data.subarray(part.length); if (!c.data.length) p.parts.shift(); p.size -= part.length; ring(p.bells); return part; }
    if (c) await nap(c.at - now); else if (p.open) await bell(p.bells); else if (now < p.ends) await nap(p.ends - now); else return NONE;
  }
}
async function write(d, data) {
  if (d.kind === 'tty') tty.print(text(data));
  if (d.kind === 'file') { if (d.end) d.at = d.f.data.length; const all = new Uint8Array(Math.max(d.f.data.length, d.at + data.length)); all.set(d.f.data); all.set(data, d.at); d.f.data = all; d.at += data.length; }
  if (d.kind === 'write') {
    const p = d.pipe; while (p.reader && p.size >= FULL) await bell(p.bells);
    if (!p.reader) throw fail('EPIPE');
    p.parts.push({ data: data.slice(), at: clock() + LATE }); p.size += data.length; ring(p.bells);
    const t = text(data).replace(/\n$/, '').split('\n'); tell({ into: p.id, text: t[0].slice(0, 60), lines: t.length });
  }
  return data.length;
}

// processes
const table = new Map();
function spawn(p, args, files) {
  const name = p.split('/').pop(); if (!find(p) || !programs[name]) throw fail('EACCES');
  const me = { pid: ++pid, name, over: false, bells: new Set(), files: files.map(n => n < 0 ? { kind: 'null', copies: 1 } : copy(mine.get(n))) };
  const killed = new Promise((_, no) => { me.kill = signal => no({ signal }); }); killed.catch(() => {});
  table.set(me.pid, me); tell({ spawn: me.pid, name });
  Promise.race([programs[name](kit(me), args.slice(1)), killed]).then(n => (n || 0) << 8, e => { if (!e.signal && !e.code) console.error(e); return e.signal || (e.code === 'EPIPE' ? 13 : 256); }).then(status => {
    me.over = true; me.status = status; me.files.forEach(drop); tell({ exit: me.pid, status }); ring(me.bells);
  });
  return me.pid;
}
// what a program can use
function kit(me) {
  const live = async job => { const r = await job; return me.over ? new Promise(() => {}) : r; };
  const it = {
    say: what => tell({ say: me.pid, what }), nap: ms => live(nap(ms)), wide: me.files[1].kind === 'tty',
    out: t => live(write(me.files[1], bytes(t))), err: t => live(write(me.files[2], bytes(`${me.name}: ${t}\n`))),
    async *parts(names) { // the files, or the input if there are none
      if (!names.length) { for (let b; (b = await live(read(me.files[0], 32768, me))).length;) yield b; return; }
      for (const n of names) { let f; try { f = find(n); if (f.dir) throw fail('EISDIR'); } catch (e) { it.bad = 1; await it.err(`${n}: ${e.code === 'EISDIR' ? 'Is a directory' : 'No such file or directory'}`); continue; } yield f.data; }
    },
    async *lines(names) {
      const d = new TextDecoder(); let rest = '';
      for await (const b of it.parts(names)) { const l = (rest + d.decode(b, { stream: true })).split('\n'); rest = l.pop(); yield l; }
      if (rest) yield [rest];
    },
    async all(names) { const l = []; for await (const some of it.lines(names)) for (const x of some) l.push(x); return l; }, // a loop, because a very long list doesn't fit into one push
    async show(l) { // at most 10 portions, however long the list is
      const by = Math.ceil(l.length / 10) || 1; for (let i = 0; i < l.length; i += by) { await it.out(l.slice(i, i + by).join('\n') + '\n'); await it.nap(it.wide ? 25 : 200); }
    },
  };
  return it;
}
const flags = args => [new Set(args.filter(a => /^-[a-z]+$/i.test(a)).flatMap(a => [...a.slice(1)])), args.filter(a => !/^-./.test(a))];
const number = s => parseFloat(s) || 0, order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const programs = {
  async cat(k, a) { for await (const l of k.lines(flags(a)[1])) await k.show(l); return k.bad; },
  async sort(k, a) {
    const [f, names] = flags(a); k.say('waiting for all its input'); let l = await k.all(names);
    l.sort(f.has('n') ? (x, y) => number(x) - number(y) || order(x, y) : order); if (f.has('r')) l.reverse(); if (f.has('u')) l = [...new Set(l)];
    k.say('writing'); await k.show(l); return k.bad;
  },
  async uniq(k, a) {
    const [f, names] = flags(a), line = () => f.has('c') ? `${String(n).padStart(4)} ${last}\n` : last + '\n'; let last, n = 0;
    for await (const l of k.lines(names)) { let out = ''; for (const x of l) { if (x === last) { n++; continue; } if (n) out += line(); last = x; n = 1; } if (out) await k.out(out); }
    if (n) await k.out(line()); return k.bad;
  },
  async wc(k, a) {
    const [f, names] = flags(a); let l = 0, w = 0, c = 0;
    for await (const b of k.parts(names)) { const t = text(b); c += b.length; l += t.split('\n').length - 1; w += t.split(/\s+/).filter(Boolean).length; }
    await k.out([[l, 'l'], [w, 'w'], [c, 'c']].filter(x => !f.size || f.has(x[1])).map(x => x[0]).join(' ') + '\n'); return k.bad;
  },
  async head(k, a) {
    let n = 10; const names = []; for (let i = 0; i < a.length; i++) if (a[i] === '-n') n = number(a[++i]); else if (/^-\d+$/.test(a[i])) n = -number(a[i]); else names.push(a[i]);
    for await (const l of k.lines(names)) { const some = l.slice(0, n); n -= some.length; if (some.length) await k.show(some); if (n <= 0) break; } return k.bad;
  },
  async tail(k, a) {
    let n = 10; const names = []; for (let i = 0; i < a.length; i++) if (a[i] === '-n') n = number(a[++i]); else if (/^-\d+$/.test(a[i])) n = -number(a[i]); else names.push(a[i]);
    k.say('waiting for all its input'); const l = await k.all(names); if (n) await k.show(l.slice(-n)); return k.bad;
  },
  async grep(k, a) {
    const [f, [what, ...names]] = flags(a); if (what === undefined) { await k.err('no text to look for'); return 2; } let n = 0;
    const has = f.has('i') ? x => x.toLowerCase().includes(what.toLowerCase()) : x => x.includes(what);
    for await (const l of k.lines(names)) { const hit = l.filter(x => has(x) !== f.has('v')); n += hit.length; if (hit.length && !f.has('c')) await k.out(hit.join('\n') + '\n'); }
    if (f.has('c')) await k.out(n + '\n'); return n ? 0 : 1;
  },
  async rev(k, a) { for await (const l of k.lines(a)) await k.out(l.map(x => [...x].reverse().join('')).join('\n') + '\n'); return k.bad; },
  async seq(k, a) { const n = a.map(number), from = n.length > 1 ? n[0] : 1, to = Math.min(n.at(-1) || 0, from + 1e6); await k.show(Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)); },
  async yes(k, a) { const some = ((a.join(' ') || 'y') + '\n').repeat(400); for (;;) { await k.out(some); await k.nap(90); } },
  async sleep(k, a) { await k.nap(number(a[0]) * 1000); },
  async ls(k, a) {
    const [f, names] = flags(a); let bad = 0;
    for (const p of names.length ? names : ['.']) {
      let n; try { n = find(p); } catch { bad = 2; await k.err(`cannot access '${p}': No such file or directory`); continue; }
      const l = n.dir ? [...n.dir].filter(([x]) => f.has('a') || x[0] !== '.').sort((x, y) => order(x[0], y[0])) : [[p, n]]; if (!l.length) continue;
      if (f.has('l')) await k.out(l.map(([x, y]) => `${y.dir ? 'd' : '-'}rw${y.dir || y.mode & 64 ? 'x' : '-'} ${String(y.data?.length ?? 0).padStart(6)} ${x}\n`).join(''));
      else if (k.wide) await k.out(l.map(([x]) => x.includes(' ') ? `'${x}'` : x).join('  ') + '\n'); else await k.show(l.map(x => x[0]));
    }
    return bad;
  },
  async mkdir(k, a) { for (const p of a) { const [d, n] = parent(p); if (d.has(n)) { await k.err(`cannot create directory '${p}': File exists`); return 1; } d.set(n, folder()); } },
  async touch(k, a) { for (const p of a) { const [d, n] = parent(p); if (!d.has(n)) d.set(n, file()); } },
  async rm(k, a) { for (const p of flags(a)[1]) { let d, n; try { [d, n] = parent(p); if (!d.has(n)) throw 0; } catch { await k.err(`cannot remove '${p}': No such file or directory`); return 1; } if (d.get(n).dir) { await k.err(`cannot remove '${p}': Is a directory`); return 1; } d.delete(n); } },
  async clear(k) { await k.out('\x1b[H\x1b[2J'); },
  async help(k) { const all = Object.keys(programs).filter(p => p !== 'shrine').sort(), gap = ' '.repeat(23); await k.out(`Built into the shell:  cd  complete  declare  echo  exit  history  jobs  pwd  type\nPrograms here:         ${all.slice(0, 10).join('  ')}\n${gap}${all.slice(10).join('  ')}\nBetter not:           shrine\n`); },
  async shrine(k) { tell({ shrine: true }); await k.out('伏魔御厨子\nMalevolent Shrine\n'); await k.nap(1200); },
};

// what the shell sees: Go's file calls, and the few that were added for processes and pipes
const mine = new Map(), first = () => { let n = 3; while (mine.has(n)) n++; return n; }, get = n => { const d = mine.get(n); if (!d) throw fail('EBADF'); return d; };
const calls = {
  open(p, how) {
    if (p === '/dev/null') { const n = first(); mine.set(n, { kind: 'null', copies: 1, f: file(NONE, 0o20666) }); return n; }
    let f; try { f = find(p); } catch (e) { if (!(how & O.O_CREAT)) throw e; const [d, name] = parent(p); d.set(name, f = file()); }
    if (f.dir && how & 3) throw fail('EISDIR'); if (how & O.O_TRUNC && !f.dir) f.data = NONE;
    const n = first(); mine.set(n, { kind: 'file', copies: 1, f, at: 0, end: !!(how & O.O_APPEND) }); return n;
  },
  // "leak" is for one experiment on the page: the shell then keeps its copy of a write end
  close(n) { const d = get(n); mine.delete(n); if (leak && d.kind === 'write') held.push(d); else drop(d); },
  async read(n, to, off, max) { const b = await read(get(n), max); to.set(b, off); return b.length; },
  write: (n, from, off, len) => write(get(n), from.subarray(off, off + len)),
  stat: p => stat(p === '/dev/null' ? file(NONE, 0o20666) : find(p)), lstat: p => calls.stat(p), fstat: n => stat(get(n).f || file(NONE, 0o10600)),
  readdir: p => [...(find(p).dir?.keys() || [])], fsync() {},
  mkdir(p) { const [d, n] = parent(p); if (d.has(n)) throw fail('EEXIST'); d.set(n, folder()); },
  unlink(p) { const [d, n] = parent(p); if (!d.delete(n)) throw fail('ENOENT'); },
  pipe() { const p = { id: ++pipes, parts: [], size: 0, open: true, reader: true, ends: 0, bells: new Set() }, r = first(); mine.set(r, { kind: 'read', copies: 1, pipe: p }); const w = first(); mine.set(w, { kind: 'write', copies: 1, pipe: p }); tell({ pipe: p.id }); return [r, w]; },
  spawn, async wait(n) { const p = table.get(n); if (!p) throw fail('ECHILD'); while (!p.over) await bell(p.bells); table.delete(n); return p.status; },
};
const fs = { constants: O, writeSync(n, b) { console.log(text(b)); return b.length; } };
for (const name of ['chmod', 'fchmod', 'chown', 'fchown', 'lchown', 'utimes', 'truncate', 'ftruncate', 'readlink', 'symlink', 'link', 'rename', 'rmdir']) fs[name] = (...a) => a.at(-1)(fail('ENOSYS'));
for (const [name, f] of Object.entries(calls)) fs[name] = (...a) => {
  const done = a.pop(), ok = v => done(null, v), no = e => { if (!e.code) console.error(e); done(e.code ? e : fail('EIO')); }; let r;
  try { r = f(...a); } catch (e) { no(e); return; }
  if (r instanceof Promise) r.then(ok, no); else ok(r);
};
const nobody = () => 1000, process = { pid: 100, ppid: 1, getuid: nobody, getgid: nobody, geteuid: nobody, getegid: nobody, getgroups: () => [], umask: () => 0o22, cwd: () => cwd, chdir(p) { const f = find(p); if (!f.dir) throw fail('ENOTDIR'); cwd = '/' + path(p).join('/'); } };

for (const p of Object.keys(programs)) put(`${BIN}/${p}`, '', 0o100755);
const store = { 'drinks.txt': 'dr pepper\nmilk\ndr pepper\ncoffee\ntea\ndr pepper\ncoffee\ndr pepper\n', 'members.txt': 'rintaro\nmayuri\nitaru\nkurisu\nmoeka\nruka\nfaris\nsuzuha\n', 'lab notes.txt': 'The microwave can send text messages to the past.\nNobody at SERN may know about this.\n', 'worldlines.txt': '1.130426\n0.571024\n1.048596\n0.337187\n', '.history': 'cat members.txt | sort | head -3\nls\n' };
for (const [p, t] of Object.entries(store)) put(`${HOME}/${p}`, t);
function reset() { for (const p of table.values()) p.kill(9); mine.clear(); for (const n of [0, 1, 2]) mine.set(n, terminal); tty.queue.length = 0; tty.line = ''; cwd = HOME; }
reset();
return { fs, process, tty, reset, env: { HOME, PATH: BIN, USER: 'okabe', HISTFILE: HOME + '/.history' }, listen: f => { tell = f; }, leak(on) { leak = on; if (!on) { held.forEach(drop); held = []; } } };
})();
