// A small disk in memory, with the file calls that Go expects. It can lose its power: then only the bytes survive that
// were saved with fsync, and a random part of the write that was running, like on a real disk.
const Disk = (() => {
const O = { O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128, O_TRUNC: 512, O_APPEND: 1024, O_DIRECTORY: 65536 };
const files = new Map([['/', { ino: 1, dir: true }]]), open = new Map(), cuts = {}; let ino = 2, fd = 3;
const clean = p => '/' + p.split('/').filter(x => x && x !== '.').join('/'), top = p => clean(p).split('/')[1];
const fail = code => Object.assign(Error(code), { code });
const must = p => { const f = files.get(clean(p)); if (!f) throw fail('ENOENT'); return f; };
const get = n => { const h = open.get(n); if (!h) throw fail('EBADF'); return h; };
const power = p => { if (cuts[top(p)]?.off) throw fail('EIO'); };
const fresh = () => ({ ino: ino++, data: new Uint8Array(4096), size: 0, saved: 0 });
function room(f, n) { if (n > f.data.length) { const d = new Uint8Array(Math.max(n, f.data.length * 2)); d.set(f.data); f.data = d; } }
const stat = f => ({ dev: 1, ino: f.ino, mode: f.dir ? 0o40755 : 0o100640, nlink: 1, uid: 0, gid: 0, rdev: 0, size: f.size || 0, blksize: 4096, blocks: 1, atimeMs: 0, mtimeMs: 0, ctimeMs: 0, isDirectory: () => !!f.dir });
const calls = {
  open(p, flags) {
    power(p); p = clean(p); let f = files.get(p);
    if (f && flags & O.O_CREAT && flags & O.O_EXCL) throw fail('EEXIST');
    if (!f) { if (!(flags & O.O_CREAT)) throw fail('ENOENT'); files.set(p, f = fresh()); }
    if (flags & O.O_TRUNC && !f.dir) f.size = f.saved = 0;
    open.set(fd, { f, p, at: 0 }); return fd++;
  },
  close(n) { get(n); open.delete(n); },
  read(n, buf, off, len, at) {
    const h = get(n), from = at ?? h.at, k = Math.max(0, Math.min(len, h.f.size - from));
    buf.set(h.f.data.subarray(from, from + k), off); if (at == null) h.at += k; return k;
  },
  write(n, buf, off, len, at) {
    if (n < 3) { console.log(new TextDecoder().decode(buf.subarray(off, off + len))); return len; }
    const h = get(n), f = h.f, from = at ?? h.at, cut = cuts[top(h.p)]; power(h.p);
    room(f, from + len); f.data.set(buf.subarray(off, off + len), from); f.size = Math.max(f.size, from + len);
    if (cut && --cut.left < 0) { cut.off = true; throw fail('EIO'); }
    if (at == null) h.at += len; return len;
  },
  fsync(n) { const h = get(n); power(h.p); h.f.saved = h.f.size; },
  ftruncate(n, len) {
    const h = get(n), f = h.f; power(h.p); room(f, len); if (len > f.size) f.data.fill(0, f.size, len);
    f.size = len; f.saved = Math.min(f.saved, len);
  },
  stat: p => stat(must(p)), lstat: p => stat(must(p)), fstat: n => stat(get(n).f),
  readdir(p) {
    must(p); const base = clean(p) === '/' ? '/' : clean(p) + '/';
    return [...files.keys()].filter(k => k !== '/' && k.startsWith(base) && !k.slice(base.length).includes('/')).map(k => k.slice(base.length));
  },
  mkdir(p) { p = clean(p); if (files.has(p)) throw fail('EEXIST'); files.set(p, { ino: ino++, dir: true }); },
  unlink(p) { power(p); must(p); files.delete(clean(p)); },
  rename(a, b) { power(a); files.set(clean(b), must(a)); files.delete(clean(a)); },
  link(a, b) { power(a); if (files.has(clean(b))) throw fail('EEXIST'); files.set(clean(b), must(a)); },
};
const fs = { constants: O, writeSync: (n, buf) => calls.write(n, buf, 0, buf.length, null) };
for (const name of ['chmod', 'fchmod', 'chown', 'fchown', 'lchown', 'utimes', 'truncate', 'readlink', 'symlink', 'rmdir']) fs[name] = (...a) => a.at(-1)(fail('ENOSYS'));
for (const [name, f] of Object.entries(calls)) fs[name] = (...a) => {
  const done = a.pop(); let r;
  try { r = f(...a); } catch (e) { done(e.code ? e : fail('EIO')); return; }
  done(null, r);
};
globalThis.fs = fs;
const inside = (p, folder) => p === clean(folder) || p.startsWith(clean(folder) + '/');
return {
  mkdir: calls.mkdir,
  put(p, text) { // a file that is already saved
    const dir = clean(p.slice(0, p.lastIndexOf('/'))), f = fresh(), b = new TextEncoder().encode(text); if (!files.has(dir)) calls.mkdir(dir);
    room(f, b.length); f.data.set(b); f.size = f.saved = b.length; files.set(clean(p), f);
  },
  tail(p, n) { const f = must(p); return { size: f.size, text: new TextDecoder().decode(f.data.subarray(Math.max(0, f.size - n), f.size)) }; },
  // the power goes out during a later write
  cutAfter(folder, writes) { cuts[top(folder)] = { left: writes, off: false }; },
  // copies everything that survived to a new folder
  survivors(from, to) {
    calls.mkdir(to);
    for (const [p, f] of [...files]) if (!f.dir && inside(p, from)) {
      const g = fresh(), n = f.saved + Math.floor(Math.random() * (f.size - f.saved + 1));
      room(g, n); g.data.set(f.data.subarray(0, n)); g.size = g.saved = n; files.set(clean(to) + p.slice(clean(from).length), g);
    }
  },
  forget(folder) { for (const p of [...files.keys()]) if (inside(p, folder)) files.delete(p); delete cuts[top(folder)]; },
};
})();
