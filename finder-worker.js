// Runs the claim checker of First PR Finder away from the page. A thread goes in, and a label for every day comes out.
importScripts('atlas/wasm_exec.js', 'big.js');
const ready = (async () => {
  const go = new Go(), { instance } = await WebAssembly.instantiate(await big('finder/engine.bin'), go.importObject);
  go.run(instance);
})();
ready.catch(e => postMessage({ failed: e.message }));
onmessage = async ({ data }) => { await ready; postMessage({ ...JSON.parse(finderRead(JSON.stringify(data.lines), data.days)), id: data.id }); };
