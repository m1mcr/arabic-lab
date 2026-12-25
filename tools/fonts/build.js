/* Makes js/font-*.js: the fonts to choose from on the Appearance page, kept in the app so they work with no internet.
   The font files are Fontsource's, unchanged, with their licence (SIL Open Font License 1.1) at the top of each.
   Run in an empty folder, then point it here:
     npm i @fontsource-variable/nunito@5 @fontsource-variable/literata@5 @fontsource/andika@5 @fontsource/amiri@5 @fontsource/scheherazade-new@5 @fontsource-variable/noto-kufi-arabic@5 @fontsource/aref-ruqaa@6 @fontsource/noto-nastaliq-urdu@6 @fontsource/rakkas@6 @fontsource/playpen-sans-arabic@6
     node <this repository>/tools/fonts/build.js node_modules
   To make only some of them, add their names: node build.js node_modules ruqaa rakkas */
const fs = require('node:fs');
const path = require('node:path');
const [, , from, ...only] = process.argv, out = path.join(__dirname, '..', '..', 'js');
const FONTS = {
  nunito: ['@fontsource-variable/nunito', ['latin', 'latin-ext']], literata: ['@fontsource-variable/literata', ['latin', 'latin-ext']], andika: ['@fontsource/andika', ['latin', 'latin-ext'], [400, 700]],
  amiri: ['@fontsource/amiri', ['arabic'], [400, 700]], scheherazade: ['@fontsource/scheherazade-new', ['arabic'], [400, 700]], kufi: ['@fontsource-variable/noto-kufi-arabic', ['arabic']],
  /* For the Lettering page (js/hands.js). */
  ruqaa: ['@fontsource/aref-ruqaa', ['arabic'], [400]], nastaliq: ['@fontsource/noto-nastaliq-urdu', ['arabic'], [400]], rakkas: ['@fontsource/rakkas', ['arabic'], [400]], playpen: ['@fontsource/playpen-sans-arabic', ['arabic'], [400]],
};
for (const [id, [pkg, subsets, weights]] of Object.entries(FONTS).filter(([id]) => !only.length || only.includes(id))) {
  const dir = path.join(from, pkg), read = f => fs.readFileSync(path.join(dir, f)), slug = pkg.split('/')[1];
  const css = (weights || ['index']).map(w => read(w + '.css').toString()).join('\n');
  const faces = [];
  for (const block of css.match(/@font-face \{[^}]*\}/g)) {
    const file = block.match(/files\/([^)]+\.woff2)/)[1], subset = subsets.find(s => file.startsWith(`${slug}-${s}-${weights ? '' : 'wght'}`) && (!weights || /^\d/.test(file.slice(slug.length + s.length + 2))));
    if (!subset) continue;
    faces.push([block.match(/font-weight: ([^;]+)/)[1], block.match(/unicode-range: ([^;]+)/)[1], read('files/' + file).toString('base64')]);
  }
  if (faces.length !== subsets.length * (weights || [0]).length) throw new Error(`${id}: found ${faces.length} font files`);
  const { version } = JSON.parse(read('package.json'));
  const js = `/* ${pkg} ${version}. Made by tools/fonts/build.js; do not edit by hand.\n\n${read('LICENSE').toString().trim().replace(/\*\//g, '* /')} */\n(window.AL_FONTS = window.AL_FONTS || {}).${id} = ${JSON.stringify(faces)};\n`;
  fs.writeFileSync(path.join(out, `font-${id}.js`), js);
  console.log(id, version, faces.map(f => f[0]).join(' | '), Math.round(js.length / 1024) + ' KB');
}
