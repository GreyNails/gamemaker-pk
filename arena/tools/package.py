"""Create the offline player bundle from checked assets and documentation."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import os

root = Path(__file__).resolve().parents[1]
archive = root/'Rift-Rumble.zip'
tmp = root/'Rift-Rumble.zip.part'
files = ['Rift-Rumble.html','windows_multikey.py','README.md','设计.md','新增角色.md','Voice-Check.mp3','Roster-Voices.mp3','Signature-Lines.mp3',
         'fonts/cinzel-OFL.txt','fonts/mashanzheng-OFL.txt','dist/three-LICENSE.txt'
         ]+['dist/media/stage%d.jpg'%i for i in range(3)]
with ZipFile(tmp,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for f in files:
        z.write(root/f, 'Rift-Rumble/'+f)
with ZipFile(tmp) as z:
    assert z.testzip() is None
    for f in files:
        assert z.read('Rift-Rumble/'+f)==(root/f).read_bytes()
os.replace(tmp,archive)
print('Verified',len(files),'entries,',archive.stat().st_size,'bytes')
