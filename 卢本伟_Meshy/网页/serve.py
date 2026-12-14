from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from shutil import copyfileobj
from secrets import token_urlsafe
from ipaddress import ip_address
import os
base=Path(__file__).resolve().parent
key=base/'.route'
if not key.exists():
 with os.fdopen(os.open(key,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as f:f.write(token_urlsafe(18))
prefix='/'+key.read_text().strip()+'/'
public={'':(base/'index.html','text/html; charset=utf-8'),'viewer.js':(base/'viewer.js','text/javascript; charset=utf-8'),'LuBenwei_Rigged.glb':(base.parent/'LuBenwei_Rigged.glb','model/gltf-binary'),'portrait.png':(base.parent/'预览/选人定妆.png','image/png'),'Meshy_preview.png':(base.parent/'Meshy_preview.png','image/png'),'three-LICENSE.txt':(base/'three-LICENSE.txt','text/plain; charset=utf-8')}
class Preview(BaseHTTPRequestHandler):
 def do_GET(self):self.answer(True)
 def do_HEAD(self):self.answer(False)
 def log_message(self,*args):pass
 def answer(self,body):
  path=urlsplit(self.path).path
  if not (ip_address(self.client_address[0]).is_private and path.startswith(prefix) and path[len(prefix):] in public):
   self.send_error(404);return
  f,mime=public[path[len(prefix):]]
  if f.is_symlink() or not f.is_file():self.send_error(404);return
  with f.open('rb') as file:
   self.send_response(200)
   self.send_header('Content-Type',mime)
   self.send_header('Cache-Control','private, max-age=1800' if mime.startswith('model/') else 'no-cache')
   self.send_header('Referrer-Policy','no-referrer')
   self.send_header('X-Content-Type-Options','nosniff')
   self.send_header('Content-Length',str(f.stat().st_size))
   self.end_headers()
   if body:
    try:copyfileobj(file,self.wfile)
    except (BrokenPipeError,ConnectionResetError):pass
if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser()
 parser.add_argument('--host',default='127.0.0.1',help='Local IPv4 address for this model preview')
 parser.add_argument('--port',type=int,default=17532)
 args=parser.parse_args()
 with ThreadingHTTPServer((args.host,args.port),Preview) as srv:
  print(f'http://{args.host}:{srv.server_port}'+prefix,flush=True)
  srv.serve_forever()
