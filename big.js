// The big files of the demos come from jsDelivr, a free service that serves public GitHub repositories, because GitHub Pages
// can be slow. Every file is checked against its fingerprint (SHA-256). If jsDelivr does not answer, stops in the middle or
// sends anything else, this site's own copy is used. my build script (big.py) writes the next two values
const COMMIT = '1da833ca7288fd5c129c5ccf9fc2d752fa5492e0';
const PRINTS = {'atlas/engine.bin': '969ba4e7dc0d5c89aa4b5b308b4b2a04678721b9b491be5d0cde8a32d2aef571', 'atlas/index.bin': '4237ed5dd16ffdcc69906a16c8d510e1992e1b4b726b83b0ba6a588b13c5755f', 'redis/engine.bin': '070ac593d76da1d8a23f95964f8c2cc11b2c37ad925acadf4d1af5e78b3f46db', 'shell/engine.bin': '336043f4581afc7e592991a6e02b9bbdc1e78a94468a13e8ffe4d962b87360c5', 'finder/engine.bin': '72a8b34bec43ef2beef7c76ad4456abf651347868594e71f8fcd83f1144f98e2'};
const own = self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1'; // while working on the site, always the files in this folder
async function download(url, step, patience) { // patience: how many ms without any new data
  const stop = new AbortController(); let timer = 0, got = 0; const alive = () => { clearTimeout(timer); if (patience) timer = setTimeout(() => stop.abort(), patience); };
  try {
    alive(); const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw Error(url + ' did not load');
    const parts = [], reader = r.body.getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; alive(); parts.push(value); got += value.length; step(value.length); }
    return new Blob(parts);
  } catch (e) { step(-got); throw e; } finally { clearTimeout(timer); }
}
async function big(path, step = () => {}) { // gives the unpacked file. step gets the number of new bytes, or a negative number when it starts again
  const unzip = blob => new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (!own && PRINTS[path] && self.crypto?.subtle) try {
    const blob = await download(`https://cdn.jsdelivr.net/gh/hemantnagar123/hemantnagar123.github.io@${COMMIT}/${path}`, step, 5000);
    const print = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (print === PRINTS[path]) return await unzip(blob);
    step(-blob.size);
  } catch {}
  return unzip(await download(path, step));
}
