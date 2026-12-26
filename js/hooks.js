/* Arabic lab: memory hooks. The learner's own picture, sound or silly sentence for a word that won't stay. No page of its own: it is offered in a
   lesson after a word has been missed twice, can be looked at before answering, and sits in "More about this word" in stories.
   hooks[id] in the progress is { h: the text, or '' once cleared, t }. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.hooks = {}, MISSES = 2, MOST = 140;
X.get = id => ((E.S().hooks || {})[id] || {}).h || '';
const set = (id, h) => { (E.S().hooks = E.S().hooks || {})[id] = { h: h.trim().slice(0, MOST), t: Date.now() }; E.save(); };
const line = id => `<div class="hook" data-hook="${esc(id)}"><span><small>Your hook</small>${esc(X.get(id))}</span><button class="btn sm" data-hk="edit">Change</button></div>`;
const form = (id, why) => `<form class="hook" data-hook="${esc(id)}" autocomplete="off"><label>${why}<input type="text" dir="auto" maxlength="${MOST}" value="${esc(X.get(id))}" placeholder="A picture, a sound or a silly sentence"></label><button class="btn sm">Save</button></form>`;
/* Under a question. answer is null before it, then true, false or 'fast'. Looking at the hook first keeps the word at its level, as choices do. */
X.inLesson = (st, answer) => {
  const it = st.it; if (!it || ['mistake', 'pair', 'mark'].includes(it.kind)) return ''; const h = X.get(it.id);
  if (answer === null) return !h ? '' : st.hook ? line(it.id).replace(/<button.*?<\/button>/, '') : '<div class="row" style="justify-content:center;margin-top:12px"><button class="btn sm" data-hk="show">Show my hook</button></div>';
  if (h) return line(it.id);
  return answer === false && ((E.rec(it.id) || {}).lapses || 0) >= MISSES ? form(it.id, '<b>This one keeps slipping.</b> Give it a hook only you would think of.') : '';
};
/* In "More about this word", for words that have been met. */
X.row = id => !E.seen(id) ? '' : X.get(id) ? line(id) : form(id, 'Your memory hook');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hk]'); if (!b) return;
  if (b.dataset.hk === 'show') { const st = AL.L.peek(); if (!st || !st.it) return; st.hook = st.helped = true; b.parentElement.outerHTML = X.inLesson(st, null); return; }
  const box = b.closest('[data-hook]'), id = box.dataset.hook; box.outerHTML = form(id, 'Your memory hook'); const f = document.querySelector('form.hook input'); if (f) f.focus();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form.hook'); if (!f) return; e.preventDefault();
  const id = f.dataset.hook, h = f.querySelector('input').value, had = X.get(id); if (!h.trim() && !had) return;
  set(id, h); f.outerHTML = h.trim() ? line(id) : form(id, 'Your memory hook'); AL.toast(h.trim() ? 'Saved. You can look at it whenever this word comes up.' : 'Hook removed.');
});
})(window.AL = window.AL || {});
