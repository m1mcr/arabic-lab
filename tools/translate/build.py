"""Makes js/translate-engine.js: the translation engine, which js/translate.js starts the first time it is needed.
It is Mozilla and the Bergamot project's bergamot-translator, unchanged, from its npm package (MPL 2.0). See TRANSLATOR-SOURCES.md.
Run from the repository's top folder: python3 tools/translate/build.py"""
import base64, gzip, hashlib, io, json, tarfile, urllib.request

VERSION = '0.4.9'
URL = f'https://registry.npmjs.org/@browsermt/bergamot-translator/-/bergamot-translator-{VERSION}.tgz'
SHA1 = '224cd32c6e89c92a0d4945dc0fceb4400dcb2ae4'

data = urllib.request.urlopen(URL).read()
assert hashlib.sha1(data).hexdigest() == SHA1, 'not the package this was made from'
with tarfile.open(fileobj=io.BytesIO(data)) as t:
    glue, wasm = (t.extractfile(f'package/worker/bergamot-translator-worker.{x}').read() for x in ('js', 'wasm'))
out = {'glue': glue.decode(), 'wasm': base64.b64encode(gzip.compress(wasm, 9, mtime=0)).decode()}
with open('js/translate-engine.js', 'w') as f:
    f.write(f'/* bergamot-translator {VERSION}, Mozilla Public License 2.0, https://github.com/browsermt/bergamot-translator. Made by tools/translate/build.py; not to be edited by hand. */\n')
    f.write('window.AL_TRANSLATOR = ' + json.dumps(out, ensure_ascii=True).replace('</', '<\\/') + ';\n')
print(f'js/translate-engine.js: {len(wasm):,} bytes of engine')
