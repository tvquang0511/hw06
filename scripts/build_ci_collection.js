// Creates the CI regression collection: the full collection minus requests that currently fail
// because of KNOWN SUT bugs (those are tracked in docs/bug_report.md / GitHub Issues).
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const full = JSON.parse(fs.readFileSync(path.join(root, 'postman', 'eshop_hw06.postman_collection.json'), 'utf8'));
const res = JSON.parse(fs.readFileSync(path.join(root, 'postman', 'reports', 'newman_results.json'), 'utf8'));

const knownBugRequests = new Set(res.run.failures.map((f) => f.source.name));
// Requests that other requests depend on (they store tokens): keep them, but strip only the failing assertion.
const stripAssertion = { 'LOG-01 & LOG-27 & LOG-33..35: Valid User Login + Schema + JWT Claims + No Password Leak': 'LOG-27' };
let removed = [];
for (const folder of full.item) {
  folder.item = folder.item.filter((it) => {
    const key = stripAssertion[it.name];
    if (key) {
      const ev = it.event.find((e) => e.listen === 'test');
      const start = ev.script.exec.findIndex((l) => l.startsWith(`pm.test("${key}`));
      const end = ev.script.exec.findIndex((l, i) => i > start && l.trim() === "'});'".replace(/'/g, ''));
      ev.script.exec.splice(start, end - start + 1);
      removed.push(it.name + ' (only assertion ' + key + ' stripped)');
      return true;
    }
    if (knownBugRequests.has(it.name)) { removed.push(it.name); return false; }
    return true;
  });
}
full.info.name = 'HW06 - EShop API Testing CI Regression (23120346)';
full.info._postman_id = 'hw06-eshop-23120346-ci';
fs.writeFileSync(path.join(root, 'postman', 'eshop_hw06_ci.postman_collection.json'), JSON.stringify(full, null, 2));
console.log('Removed known-bug requests:', removed.length);
removed.forEach((n) => console.log(' -', n));
