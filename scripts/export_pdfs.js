const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { marked } = require(path.join(__dirname, 'node_modules', 'marked'));

const root = path.join(__dirname, '..');
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const tmpDir = path.join(root, 'docs', '_tmp_pdf');
fs.mkdirSync(tmpDir, { recursive: true });

const files = [
  { md: 'docs/main_report.md', pdf: 'docs/main_report.pdf', title: 'Main Report — HW06 API Testing (23120346)' },
  { md: 'docs/ai_audit_report.md', pdf: 'docs/ai_audit_report.pdf', title: 'AI Audit Report — HW06 API Testing (23120346)' },
  { md: 'docs/ai_critique.md', pdf: 'docs/ai_critique.pdf', title: 'AI Critique — HW06 API Testing (23120346)' },
];

for (const f of files) {
  const mdText = fs.readFileSync(path.join(root, f.md), 'utf8');
  const body = marked.parse(mdText);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${f.title}</title>
<style>
  body { font-family: "Segoe UI", Arial, sans-serif; max-width: 860px; margin: 32px auto; padding: 0 20px; color: #1f2328; line-height: 1.55; font-size: 13.5px; }
  h1, h2, h3 { color: #0969da; border-bottom: 1px solid #d0d7de; padding-bottom: 4px; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 12.5px; }
  th, td { border: 1px solid #d0d7de; padding: 6px 10px; text-align: left; }
  th { background: #f6f8fa; }
  code { background: #f6f8fa; padding: 1px 4px; border-radius: 4px; font-family: Consolas, monospace; font-size: 12px; }
  pre { background: #f6f8fa; padding: 10px 12px; border-radius: 6px; overflow-x: auto; }
  blockquote { border-left: 4px solid #0969da; margin: 10px 0; padding: 4px 12px; background: #f6f8fa; }
</style></head><body>${body}</body></html>`;

  const htmlPath = path.join(tmpDir, path.basename(f.md, '.md') + '.html');
  const pdfPath = path.join(root, f.pdf);
  fs.writeFileSync(htmlPath, html, 'utf8');
  execFileSync(chrome, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, htmlPath]);
  console.log('Exported', f.pdf);
}

fs.rmSync(tmpDir, { recursive: true, force: true });
