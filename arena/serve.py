"""Serve only the game assets. No external dependencies or web services are needed."""
import argparse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from ipaddress import ip_address
from pathlib import Path
from urllib.parse import urlsplit
from secrets import token_urlsafe
import os
import shutil
import webbrowser

base = Path(__file__).resolve().parent
root = base / 'dist'
routes = {f: root / f for f in ('style.css', 'arena.js', 'index.html', 'three-LICENSE.txt')}
routes[''] = routes['index.html']
for path in (root/'media').iterdir():
    if path.suffix in ('.glb','.webp','.jpg','.png'):
        routes['media/' + path.name] = path
routes['Rift-Rumble.html'] = base/'Rift-Rumble.html'
routes['Rift-Rumble.zip'] = base/'Rift-Rumble.zip'
types = {'.js':'text/javascript; charset=utf-8', '.html':'text/html; charset=utf-8',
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
            self.send_response(200)
            self.send_header('Content-Type', types[file.suffix])
            if file.name.startswith('Rift-Rumble'):
                self.send_header('Content-Disposition','attachment; filename="'+file.name+'"')
            self.send_header('Cache-Control','private, no-cache')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Length',str(os.fstat(handle.fileno()).st_size))
            self.end_headers()
            if body:
                try:
                    shutil.copyfileobj(handle, self.wfile)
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
