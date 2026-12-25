/* Which of the famous reciters' recordings may the apps use today? Run by .github/workflows/reciters.yml, with the keys from the
   repository's secrets. Writes { checked, ok: { husary: '111…' } }: one character for each surah, 1 when Quran Foundation still
   offers the recording and it is the file our word times were made for, else 0. The apps delete a downloaded surah marked 0.
   Its data stays in memory: nothing it sends is written or printed. */
import { readFileSync, writeFileSync } from 'node:fs';

const API = 'https://apis.quran.foundation', { QF_CLIENT_ID: id, QF_CLIENT_SECRET: secret } = process.env;
globalThis.window = { AL_QURAN: {} };
(0, eval)(readFileSync(new URL('../../js/quran/reciters.js', import.meta.url), 'utf8'));
const ours = window.AL_QURAN.reciters.filter(r => r.from === 'qf');
const wait = ms => new Promise(r => setTimeout(r, ms));

const answer = async () => {
  if (!id || !secret) throw new Error('The secrets QF_CLIENT_ID and QF_CLIENT_SECRET are not set.');
  /* Only the service's own error word is shown, never the keys or what it sends. */
  const signIn = async (host, scope) => {
    const r = await fetch(`https://${host}/oauth2/token`, { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${id.trim()}:${secret.trim()}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=client_credentials${scope}` });
    const d = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, token: d.access_token, why: String(d.error || '').replace(/[^a-z_]/g, '') };
  };
  const need = '&scope=' + encodeURIComponent('content.sync.read content.audio.read');
  const t = await signIn('oauth2.quran.foundation', need);
  if (!t.ok) {
    const test = t.status < 500 && await signIn('prelive-oauth2.quran.foundation', need).catch(() => ({}));
    throw Object.assign(new Error(`No access: the sign-in answered ${t.status} ${t.why}.${test && test.ok ? ' These are keys for the test service (pre-live), not production.' : ''}`), { refused: t.status === 400 || t.status === 401 || t.status === 403 });
  }
  const headers = { 'x-auth-token': t.token, 'x-client-id': id };
  const get = async path => {
    for (let n = 0; ; n++) {
      const r = await fetch(new URL(path.replace(/^\/api\//, '/content/api/'), API), { headers });
      if (r.ok) return r.json();
      if (n < 4 && (r.status === 429 || r.status >= 500)) { await wait(2000 * 2 ** n); continue; }
      throw Object.assign(new Error(`${path.split('?')[0]} answered ${r.status}.`), { status: r.status, refused: r.status === 401 || r.status === 403 });
    }
  };
  /* What Content Sync offers now, from the start each time, so there is no state to keep. */
  const offered = new Set(); let page = `/content/api/v4/resources/sync?bootstrap=true&per_page=100&resources=chapter_recitations:${ours.map(r => r.qf).join(',')}`;
  while (page) {
    const { sync } = await get(page);
    for (const m of [...sync.mutations].sort((a, b) => a.sequence - b.sequence)) { if (m.type === 'RESOURCE_DELETE') offered.delete(m.resource_id); else if (m.type === 'RESOURCE_CREATE') offered.add(m.resource_id); }
    page = sync.has_more ? sync.next_page_url : null;
  }
  const ok = {};
  for (const r of ours) {
    if (!offered.has(r.qf)) { ok[r.id] = '0'.repeat(114); continue; }
    const files = {}; let next = `/content/api/v4/resources/snapshots/chapter_recitations/${r.qf}`;
    while (next) {
      const d = await get(next), s = d.snapshot || d;
      for (const x of s.records || d.records || []) if (x.record_type === 'chapter_audio_file') { const f = x.data || x; files[f.chapter_id] = f; }
      next = s.has_more ? s.next_page_url : null;
    }
    if (!Object.keys(files).length) throw new Error(`The copy of ${r.id} held no recordings we could read.`);
    const same = await Promise.all(Array.from({ length: 114 }, async (_, i) => {
      const f = files[i + 1], url = r.url.replace('{s}', i + 1).replace('{sss}', String(i + 1).padStart(3, '0')); if (!r.bytes[i] || !f || !f.audio_url) return 0;
      if (new URL(f.audio_url, 'https://download.quranicaudio.com/').pathname !== new URL(url).pathname) return 0;
      const h = await fetch(url, { method: 'HEAD' }); if (h.status === 404 || h.status === 410) return 0;
      if (!h.ok) throw new Error(`A recording answered ${h.status}.`);
      return +(+h.headers.get('content-length') === r.bytes[i]);
    }));
    ok[r.id] = same.join('');
  }
  return ok;
};

let ok;
try { ok = await answer(); } catch (e) {
  if (!e.refused) { console.error(`${e.message} The last answer stays as it was.`); process.exit(1); }
  /* Our access has ended, so the recordings must go too. */
  console.error(`${e.message} Turning the recordings off.`); ok = Object.fromEntries(ours.map(r => [r.id, '0'.repeat(114)])); process.exitCode = 0;
}
/* The King Fahd Complex's recordings are on our own site: they only have to be there (.github/workflows/recitation.yml puts them). */
for (const r of window.AL_QURAN.reciters.filter(r => r.from === 'kfc')) ok[r.id] = (await Promise.all(Array.from({ length: 114 }, (_, i) => fetch(r.url.replace('{sss}', String(i + 1).padStart(3, '0')), { method: 'HEAD' }).then(h => +h.ok, () => 0)))).join('');
writeFileSync(process.argv[2], JSON.stringify({ checked: new Date().toISOString().slice(0, 10), ok }) + '\n');
for (const [k, v] of Object.entries(ok)) console.log(`${k}: ${v.replace(/0/g, '').length} of 114 surahs may be used`);
