"""Serve Weird World locally; browser-cancelled media requests are expected."""
import argparse
import functools
import json
import time
import threading
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DISCONNECTS = (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)

ROOMS = {}
LOCK = threading.Lock()

class GameHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != '/api/multiplayer':
            self.send_error(404); return
        # Only same-origin clients may send game state to this server.
        origin = self.headers.get('Origin')
        if origin and origin.split('://', 1)[-1] != self.headers.get('Host'):
            self.send_error(403); return
        try:
            length = int(self.headers.get('Content-Length', 0))
            if not 0 < length <= 8192: raise ValueError()
            data = json.loads(self.rfile.read(length))
            room, pid = data['room'], data['id']
            if not re.fullmatch(r'[a-zA-Z0-9_-]{1,40}', room) or not re.fullmatch(r'[a-zA-Z0-9-]{1,40}', pid): raise ValueError()
            now = time.monotonic()
            with LOCK:
                for key in list(ROOMS):
                    if now - ROOMS[key]['seen'] > 60: del ROOMS[key]
                if room not in ROOMS and len(ROOMS) >= 100: raise ValueError()
                state = ROOMS.setdefault(room, {'peers': {}, 'messages': [], 'seq': 0, 'seen': now})
                state['seen'] = now
                state['peers'] = {k: v for k, v in state['peers'].items() if now-v['seen'] < 8}
                if data.get('leave'):
                    state['peers'].pop(pid, None)
                else:
                    pose = data['pose']
                    if not all(isinstance(pose.get(k), (int, float)) and abs(pose[k]) < 10000 for k in ('x','y','z','ry')): raise ValueError()
                    if pid not in state['peers'] and len(state['peers']) >= 32: raise ValueError()
                    previous = state['peers'].get(pid, {})
                    last_chat = previous.get('chat', 0)
                    state['peers'][pid] = {'pose': pose, 'seen': now, 'chat': last_chat}
                    for message in data.get('messages', [])[:1]:
                        if now-last_chat < .5: break
                        if message.get('kind') != 'chat' or not isinstance(message.get('text'), str): continue
                        state['seq'] += 1
                        state['messages'].append({'seq': state['seq'], 'id': pid, 'message': {'kind':'chat','text':message['text'][:300]}})
                        state['peers'][pid]['chat'] = now
                    state['messages'] = state['messages'][-100:]
                result = {'peers':[{'id':k, 'pose':v['pose']} for k,v in state['peers'].items() if k != pid], 'messages':[m for m in state['messages'] if m['seq'] > data.get('cursor',0) and m['id'] != pid], 'cursor':state['seq']}
            body = json.dumps(result).encode()
        except (ValueError, KeyError, TypeError, AttributeError):
            self.send_error(400); return
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try: self.wfile.write(body)
        except DISCONNECTS: pass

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
    parser.add_argument('--host', default='127.0.0.1', help='Use 0.0.0.0 to allow friends on your LAN')
    args = parser.parse_args()
    handler = functools.partial(GameHandler, directory=str(Path(__file__).resolve().parent))
    with ThreadingHTTPServer((args.host, args.port), handler) as server:
        print(f'Weird World: http://localhost:{args.port} (Ctrl+C to stop)', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
