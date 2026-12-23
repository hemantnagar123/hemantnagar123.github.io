# Serves this folder on this computer only: python serve.py 8081
# Python's own "http.server" command refuses files when a browser asks for many at once.
import functools, os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ThreadingHTTPServer.request_queue_size = 128

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self): # always the newest files, so a change shows up at once
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8081
handler = functools.partial(Handler, directory=os.path.dirname(os.path.abspath(__file__)))
print(f'http://127.0.0.1:{port}/')
ThreadingHTTPServer(('127.0.0.1', port), handler).serve_forever()
