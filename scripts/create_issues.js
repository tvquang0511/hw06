// Creates one GitHub Issue per bug in docs/bug_report.md. Token is read from env GH_TOKEN (never stored).
const fs = require('fs');
const path = require('path');
const [owner, repo] = process.argv.slice(2);
const token = process.env.GH_TOKEN;
if (!token || !owner || !repo) { console.error('usage: GH_TOKEN=... node create_issues.js <owner> <repo>'); process.exit(1); }

const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'bug_report.md'), 'utf8');
const sections = md.split(/^### (?=BUG-\d+)/m).slice(1);
const severity = (s) => (s.match(/\*\*Severity:\*\*\s*(\w+)/) || [])[1] || 'Medium';

(async () => {
  const out = [];
  for (const sec of sections) {
    const title = sec.split(/\r?\n/)[0].trim();
    const body = sec.split(/\r?\n/).slice(1).join('\n').trim() +
      '\n\n---\nReported by Trần Vũ Quang (23120346). Evidence: `postman/reports/newman_report.html`. Screenshot: see comment below.';
    const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'hw06' },
      body: JSON.stringify({ title: `[${severity(sec)}] ${title}`, body }),
    });
    const j = await r.json();
    if (!r.ok) { console.error('FAILED', title, r.status, j.message); process.exit(2); }
    console.log(j.number, j.html_url, '|', title);
    out.push({ number: j.number, url: j.html_url, title });
  }
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'issue_links.json'), JSON.stringify(out, null, 2));
})();
