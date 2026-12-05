// Builds test-cases/HW06_TestCases_Summary.xlsx from the markdown test-case files + Newman results.
const fs = require('fs');
const path = require('path');
const ExcelJS = require(path.join(__dirname, 'node_modules', 'exceljs'));

const root = path.join(__dirname, '..');
const tc = (f) => fs.readFileSync(path.join(root, 'test-cases', f), 'utf8');

const apis = [
  { sheet: 'API1_Login', prefix: 'LOG', raw: 'api1_login_ai_raw.md', audit: 'api1_login_audited.md', ext: 'api1_login_extended.md', endpoint: 'POST /api/login' },
  { sheet: 'API2_Checkout', prefix: 'CHK', raw: 'api2_checkout_ai_raw.md', audit: 'api2_checkout_audited.md', ext: 'api2_checkout_extended.md', endpoint: 'POST /api/checkout' },
  { sheet: 'API3_AdminOrderStatus', prefix: 'ORD', raw: 'api3_admin_order_ai_raw.md', audit: 'api3_admin_order_audited.md', ext: 'api3_admin_order_extended.md', endpoint: 'PUT /api/admin/orders/:id/status' },
];

const cells = (line) => line.split('|').slice(1, -1).map((s) => s.trim().replace(/\*\*/g, ''));
const rows = (md, idRe) => md.split(/\r?\n/).filter((l) => l.startsWith('|')).map(cells).filter((c) => idRe.test(c[0]));

// ---- Newman results: TC id -> pass/fail ----
const res = JSON.parse(fs.readFileSync(path.join(root, 'postman', 'reports', 'newman_results.json'), 'utf8'));
const tcResult = {}; // id -> {pass, fail}
const idRe = /\b(LOG|CHK|ORD)-(H?\d+)(?:\.\.(\d+))?/g;
for (const ex of res.run.executions) {
  for (const a of ex.assertions || []) {
    const name = a.assertion || '';
    if (name.startsWith('[Global]')) continue;
    const failed = !!a.error;
    let m;
    idRe.lastIndex = 0;
    while ((m = idRe.exec(name))) {
      const ids = [`${m[1]}-${m[2]}`];
      if (m[3]) for (let n = Number(m[2]) + 1; n <= Number(m[3]); n++) ids.push(`${m[1]}-${String(n).padStart(2, '0')}`);
      for (const id of ids) {
        tcResult[id] = tcResult[id] || { pass: 0, fail: 0 };
        failed ? tcResult[id].fail++ : tcResult[id].pass++;
      }
    }
  }
}
// Also credit TC ids named in request names (e.g. "LOG-28a & LOG-29")
const status = (id) => {
  const r = tcResult[id];
  if (!r) return 'Not automated';
  return r.fail ? 'Fail' : 'Pass';
};
const bugMap = {
  'LOG-27': 'BUG-01', 'LOG-H01': 'BUG-02', 'LOG-32': 'BUG-03', 'CHK-25': 'BUG-04', 'CHK-15': 'BUG-05', 'CHK-16': 'BUG-05',
  'CHK-19': 'BUG-05', 'CHK-02': 'BUG-06', 'CHK-04': 'BUG-06', 'CHK-H02': 'BUG-07', 'ORD-28': 'BUG-08', 'ORD-H04': 'BUG-08',
  'ORD-H03': 'BUG-09', 'ORD-H05': 'BUG-10', 'LOG-22': 'BUG-11',
};
const bugFor = (id) => bugMap[id] || bugMap[id.replace(/[a-z]$/, '')] || '';

(async () => {
  const wb = new ExcelJS.Workbook();
  const summary = wb.addWorksheet('Summary');
  const totals = [];

  for (const api of apis) {
    const re = new RegExp(`^${api.prefix}-(H?\\d+)$`);
    const rawRows = rows(tc(api.raw), re);
    const auditRows = rows(tc(api.audit), re);
    const extRows = rows(tc(api.ext), re);
    const auditById = Object.fromEntries(auditRows.map((c) => [c[0], c]));

    const ws = wb.addWorksheet(api.sheet);
    ws.columns = [
      { header: 'TC ID', key: 'id', width: 12 }, { header: 'Source', key: 'src', width: 16 }, { header: 'Category', key: 'cat', width: 18 },
      { header: 'Title', key: 'title', width: 55 }, { header: 'Input / Steps', key: 'input', width: 55 }, { header: 'Expected Result', key: 'exp', width: 50 },
      { header: 'Audit Label', key: 'label', width: 14 }, { header: 'Audit Reasoning', key: 'why', width: 60 }, { header: 'Correction', key: 'fix', width: 60 },
      { header: 'Why AI Missed (Human-added)', key: 'miss', width: 60 }, { header: 'Newman Result', key: 'res', width: 15 }, { header: 'Bug ID', key: 'bug', width: 10 },
    ];
    let pass = 0, fail = 0, na = 0, valid = 0, invalid = 0, incomplete = 0;
    for (const c of rawRows) {
      const a = auditById[c[0]] || [];
      const label = (a[1] || '').replace(/`/g, '');
      if (label === 'VALID') valid++; else if (label === 'INVALID') invalid++; else if (label === 'INCOMPLETE') incomplete++;
      const st = status(c[0]);
      st === 'Pass' ? pass++ : st === 'Fail' ? fail++ : na++;
      ws.addRow({ id: c[0], src: 'AI-generated', cat: c[1], title: c[2], input: c[3], exp: c[4], label, why: a[2] || '', fix: a[3] || '', miss: '', res: st, bug: bugFor(c[0]) });
    }
    for (const c of extRows) {
      const st = status(c[0]);
      st === 'Pass' ? pass++ : st === 'Fail' ? fail++ : na++;
      ws.addRow({ id: c[0], src: 'Human-added', cat: c[1], title: c[2], input: c[3], exp: c[4], label: 'HUMAN', why: '', fix: '', miss: c[5], res: st, bug: bugFor(c[0]) });
    }
    ws.getRow(1).font = { bold: true };
    ws.eachRow((r) => (r.alignment = { wrapText: true, vertical: 'top' }));
    ws.views = [{ state: 'frozen', ySplit: 1 }];
    totals.push({ api: api.endpoint, gen: rawRows.length, added: extRows.length, valid, incomplete, invalid, pass, fail, na });
  }

  summary.columns = [
    { header: 'API', width: 38 }, { header: 'AI generated', width: 14 }, { header: 'Human added', width: 14 }, { header: 'Total', width: 10 },
    { header: 'VALID', width: 9 }, { header: 'INCOMPLETE', width: 12 }, { header: 'INVALID', width: 10 },
    { header: 'Automated Pass', width: 15 }, { header: 'Automated Fail', width: 15 }, { header: 'Not automated', width: 15 },
  ].map((c, i) => ({ ...c, key: 'c' + i }));
  for (const t of totals) summary.addRow([t.api, t.gen, t.added, t.gen + t.added, t.valid, t.incomplete, t.invalid, t.pass, t.fail, t.na]);
  const sum = (k) => totals.reduce((s, t) => s + t[k], 0);
  summary.addRow(['TOTAL', sum('gen'), sum('added'), sum('gen') + sum('added'), sum('valid'), sum('incomplete'), sum('invalid'), sum('pass'), sum('fail'), sum('na')]);
  summary.getRow(1).font = { bold: true };
  summary.lastRow.font = { bold: true };
  summary.addRow([]);
  summary.addRow(['Newman assertions (main collection)', res.run.stats.assertions.total, 'failed:', res.run.stats.assertions.failed]);
  summary.addRow(['Bugs found', 11]);

  const out = path.join(root, 'test-cases', 'HW06_TestCases_Summary.xlsx');
  await wb.xlsx.writeFile(out);
  console.log('Wrote', out);
  console.table(totals);
})();
