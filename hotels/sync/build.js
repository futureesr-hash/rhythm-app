/* يبني hotels/index.html من نفس الملف + بلوك المزامنة (hotels/sync/client.js).
   الاستخدام: node hotels/sync/build.js  */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');           // rhythm-app
const target = path.join(root, 'hotels', 'index.html');
const client = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8');
const START = '<!-- SYNC-BLOCK-START -->', END = '<!-- SYNC-BLOCK-END -->';
let html = fs.readFileSync(target, 'utf8');
html = html.replace(new RegExp(START + '[\\s\\S]*?' + END, 'g'), '');
if (!html.includes('</body>')) throw new Error('no </body> in hotels/index.html');
html = html.replace('</body>', `${START}\n<script type="module">\n${client}\n</script>\n${END}\n</body>`);
fs.writeFileSync(target, html);
console.log('built hotels/index.html', Buffer.byteLength(html), 'bytes');
