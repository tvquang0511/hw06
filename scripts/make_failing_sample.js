const fs = require('fs');
const f = 'postman/eshop_hw06_ci.postman_collection.json';
const c = JSON.parse(fs.readFileSync(f, 'utf8'));
let n = 0;
for (const folder of c.item) for (const it of folder.item) for (const e of it.event || []) {
  e.script.exec = e.script.exec.map((l) => {
    if (l.includes('LOG-02: Role is admin')) { n++; return l.replace('.to.eql("admin")', '.to.eql("superadmin")'); }
    return l;
  });
}
fs.writeFileSync(f, JSON.stringify(c, null, 2));
console.log('modified', n);
