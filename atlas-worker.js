// Runs Atlas away from the page, so that the page never waits for it. Keys go in, lines of the screen come out.
importScripts('atlas/wasm_exec.js');
const unzip = blob => new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
async function get(name, done) {
  const r = await fetch('atlas/' + name);
  if (!r.ok) throw Error(name + ' did not load');
  const parts = [], reader = r.body.getReader();
  for (;;) { const { done: end, value } = await reader.read(); if (end) break; parts.push(value); done(value.length); }
  return new Blob(parts);
}
const TOTAL = 5213097; // size of both files together, for the progress number
let got = 0, shown = [], timer = 0, up = false;
const step = n => postMessage({ part: Math.min(.99, (got += n) / TOTAL) });
function draw(all) { // only lines that changed are sent
  const lines = atlasLines().split('\n'), rows = [];
  if (all || lines.length !== shown.length) shown = [];
  lines.forEach((l, i) => { if (l !== shown[i]) rows.push([i, l]); });
  shown = lines; if (rows.length) postMessage({ rows, many: lines.length, state: atlasState() });
}
const ready = (async () => {
  const [code, index, map] = await Promise.all([get('engine.bin', step).then(unzip), get('index.bin', step).then(unzip), fetch('atlas/map.json').then(r => r.text())]);
  const go = new Go(), { instance } = await WebAssembly.instantiate(code, go.importObject);
  go.run(instance);
  const problem = atlasLoad(new Uint8Array(index), map, url => postMessage({ url }));
  if (problem) throw Error(problem);
  up = true;
})();
ready.catch(e => postMessage({ failed: e.message }));
onmessage = async ({ data }) => {
  await ready.catch(() => {}); if (!up) return;
  if (data.size) { atlasSize(...data.size); draw(true); }
  if (data.keys && atlasKeys(data.keys)) { postMessage({ quit: true }); atlasKeys('/'); }
  if (data.click !== undefined) atlasClick(...data.click);
  if (data.hurt) { // damages one byte of a copy, or cuts the copy off. Half of the time in the first 40 bytes, where the most important numbers are
    const size = atlasSizeOfIndex(), cut = Math.random() < .25, place = Math.random() * (cut || Math.random() < .5 ? size : 40) | 0, value = Math.random() * 256 | 0, [old, said] = atlasHurt(place, value, cut);
    postMessage({ hurt: { place, value, cut, old, said, size } });
  }
  if (data.keys || data.click !== undefined) draw();
  if ('run' in data) { clearInterval(timer); if (data.run) timer = setInterval(() => { if (atlasTick()) draw(); }, 80); }
};
