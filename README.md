# My portfolio

My personal website: https://hemantnagar123.github.io

It is plain HTML, CSS and JavaScript, without a framework or a build step. The black hole is drawn on the graphics card with WebGL. The search engine, the database, the shell and the rules of First PR Finder on their pages are the real Go code, compiled to WebAssembly, so they run in your browser.

To open it on your own computer you need Python:

```
python serve.py 8081
```

Then go to http://127.0.0.1:8081.

The big files of the demos are loaded from jsDelivr, because GitHub Pages can be slow. If that fails, the site uses its own copy. `big.js` does that, and checks every file first.

To add a project, copy a block in `projects.js` and change it.
