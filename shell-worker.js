// Runs the shell away from the page. Keys go in, and a list of everything that happened comes out.
importScripts('shell-os.js'); globalThis.fs = OS.fs; globalThis.process = OS.process; globalThis.tty = OS.tty;
importScripts('atlas/wasm_exec.js');
let news = [], timer = 0, looking = 0, up = false;
const flush = () => { timer = 0; postMessage({ news }); news = []; };
const tell = n => { news.push(n); timer ||= setTimeout(flush, 0); };
OS.listen(n => {
  tell(n); if (n.out && OS.tty.on) looking ||= setTimeout(() => { looking = 0; if (OS.tty.on) tell({ typed: JSON.parse(shellLine()) }); }, 0); // the shell has drawn its line again
});
// the shell asks for the width once for every prompt. the page's terminal has to change at the same moment
let size, sized; const known = new Promise(r => { sized = r; });
Object.defineProperties(OS.tty, { cols: { get: () => { tell({ cols: size[0], rows: size[1] }); return size[0]; } }, rows: { get: () => size[1] } });
globalThis.shellStarts = line => tell({ starts: JSON.parse(line) });

const ready = (async () => {
  const r = await fetch('shell/engine.bin'); if (!r.ok) throw Error('the shell did not load');
  const code = await WebAssembly.compile(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  await known;
  (async () => {
    for (;;) { // "exit" ends the shell. then a new one starts
      const go = new Go(); go.argv = ['shell']; Object.assign(go.env, OS.env); const run = go.run(await WebAssembly.instantiate(code, go.importObject));
      up = true; await run; tell({ ended: true }); OS.reset();
    }
  })().catch(e => postMessage({ failed: e.message }));
  while (!up) await new Promise(r => setTimeout(r, 10));
})();
ready.catch(e => postMessage({ failed: e.message }));
onmessage = async ({ data }) => {
  if (data.size) { size = data.size; sized(); }
  await ready.catch(() => {}); if (!up) return;
  if ('leak' in data) OS.leak(data.leak);
  if (data.keys) OS.tty.keys(data.keys);
  if (data.cut) postMessage({ cut: data.cut.map(l => JSON.parse(shellDescribe(l))) });
  if (data.random) for (let left = data.random; left > 0; left -= 1000) { const [refused, crashed, example] = shellRandom(1000); postMessage({ tried: 1000, refused, crashed, example, last: left <= 1000 }); await new Promise(r => setTimeout(r, 0)); }
};
