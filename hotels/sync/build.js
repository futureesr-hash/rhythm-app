/* يبني hotels/index.html من نفس الملف + بلوكات الإضافات.
   الاستخدام: node hotels/sync/build.js  */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');           // rhythm-app
const target = path.join(root, 'hotels', 'index.html');
const blocks = [
  ['sync', path.join(root, 'hotels', 'sync', 'client.js')],
  ['start', path.join(root, 'hotels', 'start', 'panel.js')],
];
let html = fs.readFileSync(target, 'utf8');
for (const [name, file] of blocks) {
  const START = `<!-- ${name.toUpperCase()}-BLOCK-START -->`;
  const END = `<!-- ${name.toUpperCase()}-BLOCK-END -->`;
  html = html.replace(new RegExp(START + '[\\s\\S]*?' + END, 'g'), '');
}
if (!html.includes('</body>')) throw new Error('no </body> in hotels/index.html');
let tail = '';
for (const [name, file] of blocks) {
  const START = `<!-- ${name.toUpperCase()}-BLOCK-START -->`;
  const END = `<!-- ${name.toUpperCase()}-BLOCK-END -->`;
  const code = fs.readFileSync(file, 'utf8');
  tail += `${START}\n<script type="module">\n${code}\n</script>\n${END}\n`;
}
html = html.replace('</body>', tail + '</body>');
fs.writeFileSync(target, html);
console.log('built hotels/index.html', Buffer.byteLength(html), 'bytes');
