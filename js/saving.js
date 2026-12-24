/* Arabic lab: choosing where progress is saved. Used by the welcome screen and Me, Settings; the saving itself is in engine.js. */
(function (AL) {
const E = AL.E, esc = E.esc;
const native = () => !!(window.claude && window.claude.native);
const here = () => native() ? 'on this Mac' : 'in this browser';
const err = () => E.sync.err ? ` <b>${esc(E.sync.err)}</b>` : '';

const S = AL.saving = {};
/* The sentence at the top of the card on Me, Settings. */
S.status = () => E.sync.mode === 'folder' ? `<p><b>Saved on this Mac and in ${esc(E.sync.place || 'your cloud folder')}.</b> Your other Macs pick it up when they open Arabic lab, once you choose the same place there.${err()}</p>`
  : E.sync.mode === 'account' ? `<p><b>Saved to your Claude account.</b> Open this page anywhere you’re signed in and your progress is there.${err()}</p>`
  : `<p><b>Saved only ${here()}.</b> You’re using Arabic lab as a guest, with no account.${native() ? ' You can also keep a copy in iCloud Drive or Google Drive.' : ''}</p>`;
S.welcome = () => `<p class="mut" style="margin:18px 0 0">You can start as a guest, with no account. <button class="btn sm" data-save="open">Choose where to save</button></p>`;

/* Every choice: [id for E.saveTo, title, explanation]. */
const choices = async () => {
  const guest = ['device', native() ? 'Only on this Mac' : 'Only in this browser', 'Continue as a guest. No account, and your progress stays on this device.'];
  if (native()) {
    const p = await E.places();
    return { now: p.current || 'device', list: [guest, ...p.places.map(x => [x.id, x.name, `${x.detail ? x.detail + '. ' : ''}Keeps a copy in a folder called Arabic lab, so your other Macs can pick it up.`]), ['folder', 'Another folder…', p.current === 'folder' ? `Now using “${p.name}”.` : 'Pick any folder yourself.']],
      missing: [['icloud', 'iCloud Drive', 'turn it on in System Settings, under your name, then iCloud'], ['GoogleDrive', 'Google Drive', 'install <a href="https://www.google.com/drive/download/" target="_blank" rel="noopener">Google Drive for desktop</a> and sign in there with Google']].filter(([id]) => !p.places.some(x => x.id.startsWith(id))) };
  }
  const claude = window.claude && window.claude.use && await window.claude.use('user').catch(() => null);
  return { now: E.sync.mode, missing: [], list: [guest, ...(claude ? [['account', 'Your Claude account', 'Follows you to any device where you’re signed in to Claude.']] : [])] };
};
S.open = async () => {
  const { now, list, missing } = await choices();
  const v = AL.modal('Where should your progress be saved?', `<p>Your progress so far comes with you, whichever you choose. If the new place already has some, the two are combined.</p>
    <div class="grid" style="gap:10px">${list.map(([id, t, d]) => `<button class="opt${id === now ? ' sel' : ''}" style="text-align:left" data-save="${esc(id)}" aria-pressed="${id === now}">${esc(t)}${id === now ? ' <span class="pill s">Now</span>' : ''}<br><small class="mut" style="font-weight:400">${esc(d)}</small></button>`).join('')}</div>
    ${missing.map(([, t, how]) => `<p class="mut" style="margin:12px 0 0">To use ${t}, ${how}. Then come back here.</p>`).join('')}
    ${!native() && list.length === 1 ? '<p class="mut" style="margin:12px 0 0">To save to iCloud Drive or Google Drive, use the Mac app.</p>' : ''}`, [{ l: 'Close' }]);
  v.addEventListener('click', async e => {
    const b = e.target.closest('[data-save]'); if (!b) return;
    const to = b.dataset.save; v.remove();
    if (to === now && to !== 'folder' && !E.sync.err) return;
    let ok = false; try { ok = await E.saveTo(to); } catch (e) { }
    AL.render();
    if (E.sync.err) AL.toast(E.sync.err); else if (ok) AL.toast(to === 'device' ? `Saved only ${here()} from now on. Any copy elsewhere stays where it is.` : `Saved to ${E.sync.mode === 'account' ? 'your Claude account' : E.sync.place}.`);
  });
};
document.addEventListener('al-sync', () => { if (location.hash === '#settings') AL.render(); });
document.addEventListener('click', e => { if (e.target.closest('[data-save=open]')) S.open(); });
})(window.AL = window.AL || {});
