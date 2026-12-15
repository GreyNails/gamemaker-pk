"""Serve only the game assets. No external dependencies or web services are needed."""
import argparse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from ipaddress import ip_address
from pathlib import Path
from urllib.parse import urlsplit
from secrets import token_urlsafe
import os
import re
import webbrowser

base = Path(__file__).resolve().parent
root = base / 'dist'
routes = {f: root / f for f in ('style.css', 'arena.js', 'index.html', 'three-LICENSE.txt')}
routes[''] = routes['index.html']
for path in (root/'media').iterdir():
    if path.suffix in ('.glb','.webp','.jpg','.png','.woff2'):
        routes['media/' + path.name] = path
routes['Rift-Rumble.html'] = base/'Rift-Rumble.html'
routes['Rift-Rumble.zip'] = base/'Rift-Rumble.zip'
routes['Rift-Studio.blend'] = base/'Rift-Studio.blend'
routes['Daiyu-Willow.mp4'] = base/'Daiyu-Willow.mp4'
routes['Showcase.mp4'] = base/'Showcase.mp4'
for name in ('Duel.html', 'Duel-Cover.jpg', 'Duel-Index.jpg',
             'Daiyu-vs-Patrick.mp4', 'Daiyu-vs-Patrick-4K.mp4', 'Daiyu-vs-Patrick-720p.mp4'):
    routes[name] = base/name
for name in ('Voice-Check.mp3', 'Roster-Voices.mp3', 'Signature-Lines.mp3', 'Signature-Lines.mp4'):
    routes[name] = base/name
routes['All-Moves.mp4'] = base/'All-Moves.mp4'
routes['Roster-Moves.mp4'] = base/'Roster-Moves.mp4'
routes['Roster-Moves-HD.mp4'] = base/'Roster-Moves-HD.mp4'
routes['Theatre.html'] = base/'Theatre.html'
routes['New-Moves.mp4'] = base/'New-Moves.mp4'
routes['All-Moves-HD.mp4'] = base/'All-Moves-HD.mp4'
routes['New-Moves-HD.mp4'] = base/'New-Moves-HD.mp4'
routes['Fighter-Clips.zip'] = base/'Fighter-Clips.zip'
routes['Voice-Lines.zip'] = base/'Voice-Lines.zip'
routes['StarPower_Rigged.glb'] = base/'moves'/'star2.glb'
routes['Iori_Rigged.glb'] = base/'moves'/'iori.glb'
types = {'.js':'text/javascript; charset=utf-8', '.html':'text/html; charset=utf-8',
         '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.blend':'application/octet-stream', '.woff2':'font/woff2',
         '.css':'text/css; charset=utf-8', '.glb':'model/gltf-binary', '.png':'image/png',
         '.jpg':'image/jpeg', '.webp':'image/webp', '.zip':'application/zip', '.txt':'text/plain; charset=utf-8'}

class Game(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        self.answer(True)
    def do_HEAD(self):
        self.answer(False)
    def answer(self, body):
        url = urlsplit(self.path).path
        file = routes.get(url[len(prefix):]) if url.startswith(prefix) else None
        if (not ip_address(self.client_address[0]).is_private or not file or
                file.is_symlink() or not file.is_file() or base not in file.resolve().parents):
            self.send_error(404)
            return
        with file.open('rb') as handle:
            size = os.fstat(handle.fileno()).st_size
            start, end = 0, size - 1
            span = re.fullmatch(r'bytes=(\d{0,18})-(\d{0,18})', self.headers.get('Range', ''))
            if span and any(span.groups()):
                first, last = span.groups()
                if first:
                    start = int(first)
                    if last:
                        end = min(int(last), end)
                else:
                    start = max(0, size - int(last))
                if start > end:
                    self.send_response(416)
                    self.send_header('Content-Range', f'bytes */{size}')
                    self.send_header('Content-Length', '0')
                    self.end_headers()
                    return
                self.send_response(206)
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            else:
                self.send_response(200)
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Content-Type', types[file.suffix])
            if file.name.startswith('Rift-Rumble') or file.suffix in ('.blend','.zip') or file.parent == base/'moves':
                self.send_header('Content-Disposition','attachment; filename="'+file.name+'"')
            self.send_header('Cache-Control','private, no-cache')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('X-Content-Type-Options','nosniff')
            remaining = end - start + 1
            self.send_header('Content-Length',str(remaining))
            self.end_headers()
            if body:
                try:
                    handle.seek(start)
                    while remaining:
                        chunk = handle.read(min(remaining, 256 * 1024))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
                except (ConnectionResetError,BrokenPipeError):
                    pass

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--host',default='127.0.0.1')
    parser.add_argument('--port',type=int,default=17532)
    parser.add_argument('--open',action='store_true')
    args=parser.parse_args()
    prefix='/'
    if not ip_address(args.host).is_loopback:
        key=base/'.route'
        if not key.exists():
            with os.fdopen(os.open(key, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600),'w') as f:
                f.write(token_urlsafe(20))
        prefix='/'+key.read_text().strip()+'/'
    with ThreadingHTTPServer((args.host,args.port),Game) as server:
        url='http://'+args.host+':'+str(server.server_port)+prefix
        print(url,flush=True)
        if args.open:
            webbrowser.open(url)
        server.serve_forever()
