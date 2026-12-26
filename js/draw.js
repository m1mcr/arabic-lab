/* Arabic lab: drawing a page again without starting over. AL.draw(el, html) makes el's contents what html says, and touches only what differs,
   so an unchanged list isn't laid out again and the focus, the caret and sideways scrolling stay where they were. The result is the same as
   el.innerHTML = html, except that what is unchanged is still the same element. */
(function (AL) {
/* These hold something that isn't in their HTML (a drawing, a sound, a chosen file), so they are always made new. */
const FRESH = new Set(['CANVAS', 'VIDEO', 'AUDIO', 'IFRAME', 'OBJECT']);
const mine = el => { let k = el.id; for (const a of el.attributes) if (a.name.startsWith('data-')) k += '\n' + a.name + '=' + a.value; return k; };
/* An element is only kept for one with the same name, id and data: a button never turns into a button that does something else. */
const same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.nodeName === b.nodeName && !FRESH.has(a.nodeName) && a.type !== 'file' && mine(a) === mine(b)));
const change = (a, b) => {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.isEqualNode(b)) return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  inside(a, b);
};
const LOOK = 40;   /* how far ahead to look for an element that has moved up */
const inside = (el, to) => {
  let at = el.firstChild;
  for (let b = to.firstChild, next; b; b = next) {
    next = b.nextSibling;
    let a = at; for (let i = 0; a && i < LOOK && !same(a, b); i++) a = a.nextSibling;
    if (!a || !same(a, b)) { el.insertBefore(b, at); continue; }
    while (at !== a) { const gone = at; at = at.nextSibling; gone.remove(); }
    change(a, b); at = a.nextSibling;
  }
  while (at) { const gone = at; at = at.nextSibling; gone.remove(); }
};
/* What someone typed or chose is not in the HTML: put every box back to what the new page says, as a fresh page would. */
const boxes = el => el.querySelectorAll('input,textarea,select').forEach(x => {
  if (x.type === 'file') return;
  if (x.nodeName === 'SELECT') { [...x.options].forEach(o => { if (o.selected !== o.defaultSelected) o.selected = o.defaultSelected; }); if (x.selectedIndex < 0 && !x.multiple && x.options.length) x.selectedIndex = 0; }
  else if (x.type === 'checkbox' || x.type === 'radio') { if (x.checked !== x.defaultChecked) x.checked = x.defaultChecked; }
  else if (x.value !== x.defaultValue) x.value = x.defaultValue;
});
AL.draw = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; inside(el, t.content); boxes(el); };
})(window.AL = window.AL || {});
