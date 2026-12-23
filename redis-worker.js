// Runs the real Redis server away from the page. It has its own disk in memory, and the shop's log is on it from the start.
importScripts('redis-disk.js', 'atlas/wasm_exec.js');
const LOG = '/shop/appendonly.aof', SIZE = 3300000; // about the size of the engine, for the progress number
const bytes = s => new TextEncoder().encode(s).length, line = a => `*${a.length}\r\n` + a.map(x => `$${bytes(String(x))}\r\n${x}\r\n`).join('');
const wait = ms => new Promise(r => setTimeout(r, ms));

// The changes from before the visit, in the form in which the server writes them. The first number is how many minutes ago
function story() {
  const now = Date.now(), at = m => Math.round(now - m * 60000), out = [];
  for (const [m, ...a] of [
    [131, 'SET', 'stock:dr-pepper', 24], [124, 'ZADD', 'top:sellers', 41, 'dr pepper', 17, 'banana', 9, 'metal upa'], [118.2, 'SET', 'visits', 108],
    [92.4, 'RPUSH', 'cart:okabe', 'dr pepper'], [92.3, 'DECR', 'stock:dr-pepper'], [71.6, 'INCR', 'visits'], [64.9, 'RPUSH', 'cart:okabe', 'banana'],
    [53.1, 'XADD', 'orders', at(53.1) + '-0', 'item', 'metal upa', 'for', 'mayuri'], [53, 'ZADD', 'top:sellers', 10, 'metal upa'],
    [38.5, 'RPUSH', 'cart:okabe', 'microwave'], [30.2, 'INCR', 'visits'], [19.7, 'RPUSH', 'cart:okabe', 'dr pepper'],
    [19.6, 'DECR', 'stock:dr-pepper'], [7.3, 'INCR', 'visits']]) out.push(`#TS:${at(m)}\r\n`, line(a));
  return out.join('');
}

let last = '', watching = 0, busy = Promise.resolve(), tests = 0;
const call = (dir, path, body) => new Promise(done => redisCall(dir, body ? 'POST' : 'GET', path, body ? JSON.stringify(body) : '', (code, text) => done({ code, ...JSON.parse(text || '{}') })));
const start = (dir, fsync) => new Promise((done, no) => redisStart(dir, fsync, (error, said) => error ? no(Error(error)) : done(said)));
const stop = dir => new Promise(done => redisStop(dir, done)).then(() => Disk.forget(dir));
async function since() { // sends all changes that the page does not know yet, each with the data right after it
  for (;;) {
    const list = await new Promise((done, no) => redisSince('/shop', last, (error, text) => error ? no(Error(error)) : done(JSON.parse(text))));
    if (!list.length) return;
    last = list.at(-1).pos; postMessage({ moments: list, file: Disk.tail(LOG, 900) });
  }
}
async function load() {
  const r = await fetch('redis/engine.bin'); if (!r.ok) throw Error('the engine did not load');
  const parts = [], reader = r.body.getReader(); let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); postMessage({ part: Math.min(.99, (got += value.length) / SIZE) }); }
  const code = await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), go = new Go();
  const up = new Promise(done => { self.redisReady = done; }), { instance } = await WebAssembly.instantiate(code, go.importObject);
  go.run(instance); await up;
  Disk.put(LOG, story()); await start('/shop', 'everysec'); await since();
}
const ready = load(); ready.catch(e => postMessage({ failed: e.message }));

// Sends one write after the other until the power goes out. Then it starts the server on what is left and compares
async function crash() {
  const a = `/test${++tests}`, b = `/test${++tests}`; let sure = 0;
  Disk.mkdir(a); await start(a, 'always'); Disk.cutAfter(a, 90 + Math.floor(Math.random() * 260));
  for (;;) {
    const r = await call(a, '/api/command', { args: ['INCR', 'orders'] });
    if (r.code !== 200 || r.isError) break;
    if (++sure % 5 === 0) { postMessage({ wrote: sure }); await wait(16); }
  }
  Disk.survivors(a, b); postMessage({ wrote: sure, cut: true }); await stop(a); await wait(900);
  const said = await start(b, 'always'), v = await call(b, '/api/command', { args: ['GET', 'orders'] });
  postMessage({ healed: { sure, now: +v.reply.replaceAll('"', '') || 0, torn: +(/dropped_bytes=(\d+)/.exec(said)?.[1] || 0), said } });
  await stop(b);
}

// Two workers share eight jobs. One of them stops in the middle of a job and never comes back
async function queue() {
  const dir = `/test${++tests}`; Disk.mkdir(dir); await start(dir, 'everysec');
  const say = async (...args) => (await call(dir, '/api/command', { args })).reply, ids = [];
  await say('XGROUP', 'CREATE', 'mail', 'team', '0', 'MKSTREAM');
  for (let i = 1; i <= 8; i++) { ids.push((await say('XADD', 'mail', '*', 'job', String(i))).replaceAll('"', '')); postMessage({ job: i, place: 'waiting' }); }
  const which = text => ids.findIndex(id => text.includes(`"${id}"`));
  async function worker(name, crashes) {
    for (let n = 1; ; n++) {
      // first take over a job that somebody has had for more than 2 seconds, then ask for a new one
      let again = true, i = which((await say('XAUTOCLAIM', 'mail', 'team', name, '2000', '0', 'COUNT', '1')).split('\n2) ')[1] || '');
      if (i < 0) { again = false; i = which(await say('XREADGROUP', 'GROUP', 'team', name, 'COUNT', '1', 'STREAMS', 'mail', '>')); }
      if (i < 0) { if (which(await say('XPENDING', 'mail', 'team', '-', '+', '10')) < 0) return; await wait(150); continue; }
      postMessage({ job: i + 1, place: name, again }); await wait(620 + (name === 'B' ? 170 : 0));
      if (crashes && n === 2) { postMessage({ dead: name, job: i + 1 }); return; }
      await say('XACK', 'mail', 'team', ids[i]); postMessage({ job: i + 1, place: 'done' });
    }
  }
  await Promise.all([worker('A', true), worker('B', false)]);
  postMessage({ jobs: (await say('XINFO', 'GROUPS', 'mail')) }); await stop(dir);
}

const broken = e => postMessage({ failed: e.message });
onmessage = ({ data }) => {
  if (data.crash) ready.then(crash).catch(broken);
  else if (data.queue) ready.then(queue).catch(broken);
  else busy = busy.then(async () => {
    await ready;
    if (data.run) { const r = await call('/shop', '/api/command', { line: data.run }); await since(); postMessage({ ran: r, line: data.run }); }
    if (data.back) { const r = await call('/shop', '/api/restore', data.back); await since(); postMessage({ back: r, key: data.back.Key }); }
    if ('watch' in data) { clearInterval(watching); if (data.watch) watching = setInterval(() => { busy = busy.then(since).catch(() => {}); }, 400); }
  }).catch(broken);
};
