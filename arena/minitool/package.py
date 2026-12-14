"""Check and package the offline arena. Only explicit release assets are allowed."""
import argparse
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile
from html.parser import HTMLParser


MAX_BYTES = 10_000_000
SCRIPTS = ['fighters.js', 'maps.js', 'game.js']
MEDIA = ['emblem.webp', 'title.woff2', 'cinzel.woff2', 'eclipse.webp',
         'stage0.webp', 'stage1.webp', 'stage2.webp']
NAMES = ['index.html', 'style.css'] + SCRIPTS + ['licenses.json'] + ['media/'+s for s in MEDIA]
FIGHTERS = ['lin', 'iori', 'star', 'star2', 'zhuge', 'cai', 'lu']
BAD = [
    r'\bfetch\s*\(', r'\bXMLHttpRequest\b',
    r'\b(?:WebSocket|EventSource|RTCPeerConnection|Worker|SharedWorker|WebAssembly|OffscreenCanvas)\b',
    r'\b(?:Accelerometer|Gyroscope|Magnetometer|DeviceMotionEvent|DeviceOrientationEvent|AmbientLightSensor)\b',
    r'\b(?:deviceorientation|devicemotion|watchPosition|execCommand|getDisplayMedia|enumerateDevices|requestPointerLock)\b',
    r'\bnavigator\s*\.\s*(?:geolocation|clipboard|bluetooth|usb|hid|serial|connection|getBattery|serviceWorker|'
    r'credentials|locks|mediaDevices|xr|sendBeacon|storage\.persist|requestMIDIAccess)\b',
    r'\b(?:new\s+Function|eval|webkitRequestFullscreen|requestFullscreen|requestStorageAccess|postMessage)\s*\(',
    r'\b(?:PaymentRequest|Notification|NDEFReader)\b',
    r'\bwindow\.(?:open|prompt)\s*\(', r'\blocation\s*\.\s*(?:href\s*=|assign\(|replace\()',
    r'<(?:iframe|object|base|form|embed|audio|video)\b', r'<a\b[^>]*\bdownload\b',
    r'target\s*=\s*["\x27]_blank', r'\b(?:https?|wss?)://|\bjavascript:',
    r'\bdata:(?:font|audio|video|text/javascript|application/javascript)',
    r'\b(?:import\s*(?:\(|[{*]|\w+\s+from)|export\s+(?:[{*]|const|default|function|let|var))',
    r'\bon(?:click|load|error|touch\w+|pointer\w+)\s*=\s*["\x27]',
]


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def local(ref):
    check(ref.startswith('./') and ref[2:] in NAMES, 'Missing or non-relative reference: '+ref[:80])
    return ref[2:]


class Entry(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts, self.inline, self.viewport, self.chinese, self.charset = [], False, False, False, False

    def handle_starttag(self, name, attrs):
        a = dict(attrs)
        check(not any(k.startswith('on') for k in a), 'Inline handler')
        for ref in ('src', 'href'):
            if ref in a:
                local(a[ref])
        if name == 'html':
            self.chinese = a.get('lang') == 'zh-CN'
        if name == 'meta':
            check('http-equiv' not in a, 'No page policy or redirect allowed')
            if a.get('name') == 'viewport':
                self.viewport = all(s in a['content'] for s in ('width=device-width', 'initial-scale=1', 'viewport-fit=cover'))
            if a.get('charset', '').lower() == 'utf-8':
                self.charset = True
        if name == 'script':
            check('type' not in a and 'defer' in a and 'async' not in a, 'Use ordered classic scripts')
            self.scripts.append(local(a['src']))
            self.inline = True

    def handle_endtag(self, name):
        if name == 'script':
            self.inline = False

    def handle_data(self, text):
        check(not self.inline or not text.strip(), 'Inline JS')


def webp(data):
    check(data[:4] == b'RIFF' and data[8:12] == b'WEBP' and
          int.from_bytes(data[4:8], 'little')+8 == len(data), 'Invalid WEBP file')


def dictionary(buf, prefix):
    src = buf.decode().strip()
    check(src.startswith(prefix) and src.endswith(';'), 'Unexpected data script '+prefix)
    return json.loads(src[len(prefix):-1])


def validate(source):
    paths = list(source.rglob('*'))
    check(not any(p.is_symlink() for p in paths), 'No links in release')
    entries = {p.relative_to(source).as_posix(): p.read_bytes() for p in paths if p.is_file()}
    check(set(entries) == set(NAMES), 'Unexpected or missing release files '+str(set(entries) ^ set(NAMES)))
    html, css, game = (entries[name].decode('utf8') for name in ['index.html', 'style.css', 'game.js'])
    check(html.lower().startswith('<!doctype html>'), 'Missing doctype')
    entry = Entry()
    entry.feed(html)
    entry.close()
    check(entry.chinese and entry.charset and entry.viewport, 'Invalid viewport, language or charset')
    check(entry.scripts == SCRIPTS, 'Incorrect script order')
    for ref in re.findall(r'url\(["\x27]?([^)"\x27]+)', css):
        local(ref)
    check('@import' not in css and all('--safe-area-inset-'+d in css for d in ('left', 'right', 'top', 'bottom')), 'CSS')
    for name in SCRIPTS:
        subprocess.run(['node', '--check', str(source/name)], check=True)
    for name in ['index.html', 'style.css', 'game.js']:
        code = entries[name].decode()
        # Limit the capability scan to executable code, excluding large sample strings.
        code = re.sub(r'["\x27][a-zA-Z0-9+/=]{2000,}["\x27]', '""', code)
        for pattern in BAD:
            m = re.search(pattern, code)
            check(m is None, name+' contains '+(m.group()[:64] if m else pattern))
    check(set(re.findall(r'\bminiTool\??\.(\w+)', game)) == {'saveImageToPhotosAlbum', 'writeTempFile'}, 'Unexpected bridge API')
    check(len(json.loads(entries['licenses.json'])) >= 3, 'Missing package credits')
    for name in MEDIA:
        data = entries['media/'+name]
        if name.endswith('.webp'):
            webp(data)
        if name.endswith('.woff2'):
            check(data.startswith(b'wOF2'), 'Invalid WOFF2 file')
    models = dictionary(entries['fighters.js'], 'window.RiftMeshes=')
    check(set(models) == set(FIGHTERS), 'Incomplete cast')
    for m in models.values():
        check(m['count'] and m['length'] and m['joints'], 'Invalid rig')
        for key in ['bind', 'data']:
            base64.b64decode(m[key], validate=True)
    maps = dictionary(entries['maps.js'], 'window.rrMedia=')
    expected = {name+'-'+kind for name in FIGHTERS for kind in ('color', 'surface', 'normal', 'card')}
    expected.update(['court', 'reef', 'overtime'])
    check(set(maps) == {'./media/'+n+'.webp' for n in expected}, 'Missing local texture or portrait')
    for name, url in maps.items():
        prefix = 'data:image/webp;base64,'
        check(url.startswith(prefix), 'Invalid media '+name)
        webp(base64.b64decode(url[len(prefix):], validate=True))
    print('Validated HTML, CSS, scripts, local capabilities, %d maps, %d rigs and %d fonts.' %
          (len(maps), len(models), sum(f.endswith('woff2') for f in entries)))
    return entries


def pack(source, dest, extract):
    entries = validate(source)
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as bundle:
        for name in NAMES:
            info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, entries[name], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    payload = stream.getvalue()
    check(len(payload) <= MAX_BYTES, 'Over the 10 MB limit')
    with zipfile.ZipFile(stream) as archive:
        check(archive.namelist() == NAMES and archive.testzip() is None, 'Incorrect ZIP layout or CRC')
        check(all(archive.read(n) == entries[n] for n in NAMES), 'Readback failed')
        if extract:
            extract.mkdir(parents=True, exist_ok=True)
            check(not list(extract.iterdir()), 'Choose a fresh verification directory')
            archive.extractall(extract)
    check(dest.suffix.lower() == '.zip' and source not in dest.parents, 'Specify a ZIP outside the release directory')
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        tmp.write(payload)
    os.chmod(tmp.name, 0o644)
    os.replace(tmp.name, dest)
    print('%s — %d files, %d bytes, %.2f MB' % (dest.name, len(entries), len(payload), len(payload)/1e6))
    print('SHA-256', hashlib.sha256(payload).hexdigest())


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source', type=Path)
    cli.add_argument('zip', type=Path)
    cli.add_argument('--extract', type=Path, help='Unpack into an empty directory to smoke test')
    args = cli.parse_args()
    pack(args.source.resolve(), args.zip.resolve(), args.extract)
