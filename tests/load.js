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
