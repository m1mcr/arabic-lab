"""Makes js/photo-engine.js: the reader for Arabic in photos, which js/photo.js starts the first time it is needed.
It is Tesseract compiled for browsers (tesseract.js-core) and Tesseract's own Arabic model, both unchanged, from their npm packages. See PHOTO-SOURCES.md.
Run from the repository's top folder: python3 tools/photo/build.py"""
import base64, gzip, hashlib, io, json, tarfile, urllib.request

CORE = ('https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-7.0.0.tgz', 'ba584355515eaff877552022853c0e71f2cb70466e759d1d6940484929718ee0')
ARA = ('https://registry.npmjs.org/@tesseract.js-data/ara/-/ara-1.0.0.tgz', '4c99e2da3702a8a95526a78f3c631869ca14bb42cba3c62c07336dec56934689')

def package(url, sha):
    data = urllib.request.urlopen(url).read()
    assert hashlib.sha256(data).hexdigest() == sha, 'not the package this was made from: ' + url
    return tarfile.open(fileobj=io.BytesIO(data))

with package(*CORE) as t:
    glue, wasm = (t.extractfile(f'package/tesseract-core-simd-lstm.{x}').read() for x in ('js', 'wasm'))
with package(*ARA) as t:
    model = gzip.decompress(t.extractfile('package/4.0.0_best_int/ara.traineddata.gz').read())
pack = lambda b: base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()
with open('js/photo-engine.js', 'w') as f:
    f.write('/* tesseract.js-core 7.0.0 and Tesseract\'s Arabic model, Apache License 2.0, https://github.com/naptha/tesseract.js-core. Made by tools/photo/build.py; not to be edited by hand. */\n')
    f.write('window.AL_PHOTO = ' + json.dumps({'glue': glue.decode(), 'wasm': pack(wasm), 'model': pack(model)}, ensure_ascii=True).replace('</', '<\\/') + ';\n')
print(f'js/photo-engine.js: {len(wasm):,} bytes of engine, {len(model):,} of model')
