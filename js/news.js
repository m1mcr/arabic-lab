/* Arabic lab: What's new (#new, linked from Me, Settings). After an update a card on Home says what changed, until it is opened or closed.
   To add an update: put a new entry at the TOP of LIST with a new id (the day, then .2, .3 for later ones that day), and give each feature
   its name, one plain sentence, and the page to try it on. Say only what the update really does. */
(function (AL) {
const E = AL.E, esc = E.esc, X = AL.news = {}, KEY = 'arabic-lab-news';
/* on: the apps a feature is in, when it isn't in all of them. */
const LIST = X.LIST = [
  { id: '2026-12-28', title: 'A new look', about: 'Softer, smoother and easier to move around, with everything still where you left it.', items: [
    { t: 'A menu along the top', d: 'On a computer the menu is one bar at the top, so pages have more room. Path is now called Home.', to: '#path' },
    { t: 'Ink', d: 'Your words, as dark as you remember them. Go in to one word and its letters, or slide the faded ones down to a line and practise them.', to: '#ink' },
    { t: 'The whole Qur’an at a glance', d: 'Every surah as a bar or every verse as a dot, coloured in as you read, with the verse you stopped at and its translation.', to: '#quranhome' },
    { t: 'Qur’an by topic', d: 'See where the Qur’an speaks about each theme and subject. Point at one to light up its verses.', to: '#topics' },
    { t: 'Shelves or groups', d: 'See the Library as books on shelves, or as groups with a description of each tool.', to: '#library' },
    { t: 'Indigo and paper', d: 'A new theme in Appearance.', to: '#appearance' },
  ] },
  { id: '2026-12-26.5', title: 'Lay the app out your way', about: 'Your own order, sizes and blocks, kept through every update.', items: [
    { t: 'Edit layout', d: 'At the foot of the main pages. Drag blocks, resize, rename or hide them, and bring in blocks from other pages.', to: '#path' },
    { t: 'Your own menu', d: 'Put the menu in your order and hide what you don’t use. It’s in Edit layout, under Menu.' },
  ] },
  { id: '2026-12-26.4', title: 'See how far you’ve come', about: 'A check of your level every month, and more help with your mistakes, your handwriting and videos you like.', items: [
    { t: 'Monthly level check', d: 'Reading, listening, writing and speaking on things you haven’t seen, with your recordings kept so you can hear yourself change.', to: '#level' },
    { t: 'Why?', d: 'After a wrong answer, Claude explains that exact mistake, and you can ask more.' },
    { t: 'Check my handwriting', d: 'Write on paper, take a photo, and see which letters to shape or join differently.', to: '#handcheck' },
    { t: 'Learn from a video', d: 'Paste the transcript of a video you like, learn its key words, then watch it and answer questions.', to: '#video' },
  ] },
  { id: '2026-12-26.3', title: 'Lighter and sturdier', about: 'Less to load, and safer when something goes wrong.', items: [
    { t: 'Opens with less to load', d: 'Mysteries and other big parts wait until you open them.' },
    { t: 'Faster Qur’an search', d: 'The first search no longer reads the whole Qur’an, only the verses it shows.', to: '#search/mercy' },
    { t: 'Lighter saving', d: 'Only what you changed is saved, so it stays quick as your progress grows.' },
    { t: 'Recovers by itself', d: 'If the page crashes, the app opens it again where you were.', on: ['mac', 'windows', 'android'] },
  ] },
  { id: '2026-12-26.2', title: 'Smoother and safer', about: 'Less waiting and fewer menus, and your progress is backed up by itself.', items: [
    { t: 'Start today', d: 'One button on Home runs your whole day, one task after another.', to: '#path' },
    { t: 'Leave halfway', d: 'Leave a lesson or review whenever you like, and pick it up from the same question on this device.' },
    { t: 'Undo a wrong tap', d: 'Take back an answer in lessons, reviews and flashcards.' },
    { t: 'Focus mode', d: 'Press F, or the button in the corner, to see only the question.' },
    { t: 'Soft sounds and small animations', d: 'A quiet note after each answer. You can turn either one off.', to: '#settings' },
    { t: 'A faster app', d: 'It opens with less to load, pages change without starting over, and long lists draw sooner.' },
    { t: 'Automatic copies of your progress', d: 'One is kept every day you study, and you can go back to any of them.', to: '#backups' },
    { t: 'Report a problem', d: 'One button copies what went wrong, ready to paste into your chat with Claude.', do: 'report' },
    { t: 'Updates in one click', d: 'Choose Update and restart, and the new version puts itself in place.', on: ['mac'] },
    { t: 'What’s new', d: 'This page, after every update, with a link to try each feature.' },
    { t: 'Back to where you were', d: 'Go back to a page or a long list and it opens at the same place.' },
    { t: 'Pinned tools', d: 'Press Arrange in the Library to keep your favourites at the top.', to: '#library' },
    { t: 'Hidden tools', d: 'Arrange also hides the ones you never use. Search still finds them.', to: '#library' },
    { t: 'Recently used', d: 'The last few tools you opened, in a row at the top of the Library.', to: '#library' },
    { t: 'Keyboard shortcuts', d: 'Open any main page from the keyboard. Press ? for the list.', on: ['', 'mac', 'windows'] },
    { t: 'Check this device', d: 'See what works here, and try the few things only you can test.', to: '#check' },
  ] },
  { id: '2026-12-26', title: 'Twenty-five new features', about: 'New ways to look things up, listen, speak, and hold on to what you learn.', items: [
    { t: 'Search everything', d: 'Meanings, roots, verb tables, stories and Qur’an verses in one search.', to: '#search' },
    { t: 'Look up Arabic in any app', d: 'Select an Arabic word anywhere on your Mac and press ⇧⌘E.', on: ['mac'] },
    { t: 'Read a photo', d: 'Take a picture of a sign or a menu and see what the words mean.', to: '#photo' },
    { t: 'Your month in Arabic', d: 'Your hours, the words that stuck, and what to work on next.', to: '#month' },
    { t: 'Talk like a phone call', d: 'Speak with Claude and get your corrections at the end. There are 60-second answers there too.', to: '#talk' },
    { t: 'Shadowing', d: 'Speak along with a voice, then hear the two together.', to: '#shadow' },
    { t: 'Listen on the go', d: 'Review with your hands and eyes free.', to: '#listen' },
    { t: 'Real-life listening', d: 'Fast speech, numbers and background noise.', to: '#realears' },
    { t: 'Arabic diary', d: 'Write a few lines and see how to say them better.', to: '#diary' },
    { t: 'Mistake notebook', d: 'Your own mistakes come back until you get them right.', to: '#mistakes' },
    { t: 'Word partners and opposites', d: 'Words that go together, and near-twins that get mixed up.', to: '#partners' },
    { t: 'Timed rereading', d: 'Read a text again, faster, with questions that check you understood it.', to: '#timed' },
    { t: 'Real-world reading', d: 'Menus, signs and messages as they really look.', to: '#realread' },
    { t: 'Missions and a trip plan', d: 'Small things to do in Arabic in real life.', to: '#missions' },
    { t: 'Similar verses', d: 'Verses that are easy to confuse, side by side.', to: '#similar' },
    { t: 'The prayer, line by line', d: 'What you say in the prayer, one line at a time.', to: '#quran/line' },
  ] },
];
X.latest = () => LIST[0].id;
const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return LIST[0].id; } }, seen = () => { try { localStorage.setItem(KEY, LIST[0].id); } catch (e) { } };
const has = i => !i.on || i.on.includes(E.app());
/* Updates since the last one this device was told about. Someone who used the app before this page existed is told about the newest only. */
const fresh = () => { const was = get(); if (was === LIST[0].id) return []; const i = LIST.findIndex(x => x.id === was); return LIST.slice(0, i < 0 ? 1 : i); };
/* A new learner has nothing to compare with, so everything counts as seen. */
if (get() === null && !Object.keys(E.S().items).length && !E.S().earned) seen();
X.card = () => {
  const list = fresh(); if (!list.length) return '';
  const all = list.flatMap(x => x.items.filter(i => has(i) && (i.to || i.do || i.on)));
  return `<div class="card notice"><div><h3>What’s new: ${esc(list[0].title.toLowerCase())}</h3><p>${all.slice(0, 3).map(i => esc(i.t)).join(', ')}${all.length > 3 ? ` and ${all.length - 3} more` : ''}.</p></div><div class="row"><a class="btn sm p" href="#new">See what’s new</a><button class="btn sm" data-news="close">Close</button></div></div>`;
};
X.page = () => {
  seen();
  return `${AL.parts.pageHead('<a class="crumb" href="#settings">Settings</a>', null, 'new', 'What’s new', 'The latest updates, with a link to try each part.')}
  ${LIST.map(x => `<div class="sec"><h2>${esc(x.title)}</h2><p class="lead">${esc(x.about)} <span class="mut">${new Date(x.id.slice(0, 10) + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span></p><div class="card"><ul class="wlist">${x.items.filter(has).map(i => `<li class="wr"><div class="w-en"><b>${esc(i.t)}</b><small>${esc(i.d)}</small></div>${i.to ? `<a class="btn sm" href="${i.to}" aria-label="Try ${esc(i.t)}">Try it</a>` : i.do === 'report' ? '<button class="btn sm" data-report aria-label="Try Report a problem">Try it</button>' : ''}</li>`).join('')}</ul></div></div>`).join('')}`;
};
document.addEventListener('click', e => { if (e.target.closest('[data-news=close]')) { seen(); AL.render(); } });
})(window.AL = window.AL || {});
