// Makes the folder that gets published: a copy of the game plus sw.js, which lists every file and its fingerprint.
//   node deploy/pack.js [site folder] [output folder]
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const site = path.resolve(process.argv[2] || path.join(__dirname, '../site')), out = path.resolve(process.argv[3] || path.join(__dirname, '../dist'));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const list = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap(f => f.isDirectory() ? list(dir, at + f.name + '/') : [at + f.name]).sort();

fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(site, out, { recursive: true });
const files = Object.fromEntries(list(site).filter(f => !f.endsWith('.txt')).map(f => [f, sha(fs.readFileSync(path.join(site, f)))])); // the licences are published, but a phone has no need to keep them
const worker = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'), version = sha(worker + JSON.stringify(files)).slice(0, 8);
fs.writeFileSync(path.join(out, 'sw.js'), worker.replace('__VERSION__', () => version).replace('{/*__FILES__*/}', () => JSON.stringify(files, null, 1)));
for (const f of Object.keys(files)) if (f.endsWith('.html')) fs.copyFileSync(path.join(site, f), path.join(out, f.replace(/html$/, 'raw'))); // sw.js explains why
fs.writeFileSync(path.join(out, 'version.txt'), version + '\n');
console.log(`Wrenchling ${version}: ${Object.keys(files).length} files, ${Math.round(Object.keys(files).reduce((n, f) => n + fs.statSync(path.join(site, f)).size, 0) / 1024)} KB`);
