"""Serve Weird World locally; browser-cancelled media requests are expected."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DISCONNECTS = (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)

class GameHandler(SimpleHTTPRequestHandler):
    def handle(self):
        try:
            super().handle()
        except DISCONNECTS:
            pass

    def finish(self):
        try:
            super().finish()
        except DISCONNECTS:
            pass

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()
    handler = functools.partial(GameHandler, directory=str(Path(__file__).resolve().parent))
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        print(f'Weird World: http://localhost:{args.port} (Ctrl+C to stop)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
