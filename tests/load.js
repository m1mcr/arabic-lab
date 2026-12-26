/* Loads the app's plain scripts into a sandbox, so checks can read the course data without a browser. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

module.exports = (...files) => {
  const window = {};
  const sandbox = vm.createContext({ window });
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  return window;
};
module.exports.ROOT = ROOT;
/* A stand-in for localStorage that keeps its entries in the object given. room: the most characters it holds. */
module.exports.storage = (kept, room = Infinity) => ({
  get length() { return Object.keys(kept).length; }, key: i => Object.keys(kept)[i], getItem: k => kept[k] ?? null, removeItem: k => { delete kept[k]; },
  setItem: (k, v) => { if (Object.entries(kept).reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), k.length + v.length) > room) throw new Error('full'); kept[k] = String(v); },
});
