// Deterministic extraction step of the test-generator skill.
// Usage: node agent-skill/extract_endpoint.js "POST /api/checkout"
// Reads api_specification.md and prints the endpoint block + applicable SEC rules as JSON.
const fs = require('fs');
const path = require('path');

const target = process.argv[2];
if (!target) { console.error('usage: node extract_endpoint.js "<METHOD> <path>"'); process.exit(1); }
const [method, route] = target.split(/\s+/);

const specPath = path.join(__dirname, '..', 'eshop-sut', 'api_specification.md');
const lines = fs.readFileSync(specPath, 'utf8').split(/\r?\n/);

const idx = lines.findIndex((l) => l.includes(`\`${method} ${route}\``));
if (idx < 0) { console.error('endpoint not found in spec:', target); process.exit(2); }

// Section = from the nearest preceding "###" heading to the next "###"/"##"
let s = idx; while (s > 0 && !lines[s].startsWith('###')) s--;
let e = idx + 1; while (e < lines.length && !/^#{2,3} /.test(lines[e])) e++;
const block = lines.slice(s, e).join('\n');

const bodyMatch = block.match(/```json\n([\s\S]*?)```/);
let body = null; try { body = bodyMatch ? JSON.parse(bodyMatch[1]) : null; } catch (_) { body = bodyMatch ? bodyMatch[1] : null; }

const needsAuth = /Authorization|Bearer|Admin/i.test(block) || route.startsWith('/api/admin');
const rules = ['FR-10 state machine'].filter(() => /orders|status|cancel/.test(route));
const sec = ['SEC-02'];
if (route.startsWith('/api/admin')) sec.push('SEC-03');
if (body) sec.push('SEC-05');
if (/login|register/.test(route)) sec.push('SEC-01');

console.log(JSON.stringify({ endpoint: target, section: lines[s].replace(/^#+\s*/, ''), body, needsAuth, applicableSEC: sec, stateRules: rules }, null, 2));
