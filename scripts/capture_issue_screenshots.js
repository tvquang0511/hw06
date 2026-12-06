// Captures screenshots of the GitHub Issues list and Issues #1..#11 into docs/screenshots/issues/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'docs', 'screenshots', 'issues');
fs.mkdirSync(outDir, { recursive: true });
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const targets = [
  { name: 'issues_list.png', url: 'https://github.com/tvquang0511/hw06/issues', size: '1280,1100' },
  ...Array.from({ length: 11 }, (_, i) => {
    const n = i + 1;
    return {
      name: `issue_${String(n).padStart(2, '0')}.png`,
      url: `https://github.com/tvquang0511/hw06/issues/${n}`,
      size: '1280,1500',
    };
  }),
];

for (const t of targets) {
  const out = path.join(outDir, t.name);
  execFileSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--virtual-time-budget=6000',
    `--window-size=${t.size}`,
    `--screenshot=${out}`,
    t.url,
  ]);
  console.log('Captured', t.name);
}
