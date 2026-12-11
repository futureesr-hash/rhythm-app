/* يبني index.html من نفسه + بلوك المزامنة (sync/client.js).
   الاستخدام: node sync/build.js  */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const target = path.join(root, 'index.html');
const START = '<!-- MAIN-SYNC-BLOCK-START -->', END = '<!-- MAIN-SYNC-BLOCK-END -->';
const client = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8');
let html = fs.readFileSync(target, 'utf8');
html = html.replace(new RegExp(START + '[\\s\\S]*?' + END, 'g'), '');
if (!html.includes('</body>')) throw new Error('no </body> in index.html');
html = html.replace('</body>', `${START}\n<script type="module">\n${client}\n</script>\n${END}\n</body>`);
fs.writeFileSync(target, html);
console.log('built index.html', Buffer.byteLength(html), 'bytes');
