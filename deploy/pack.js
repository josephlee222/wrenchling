// Makes the folder that gets published: a copy of the game plus sw.js, which lists every file and its fingerprint.
//   node deploy/pack.js [site folder] [output folder]
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const site = path.resolve(process.argv[2] || path.join(__dirname, '../site')), out = path.resolve(process.argv[3] || path.join(__dirname, '../dist'));
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const list = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap(f => f.isDirectory() ? list(dir, at + f.name + '/') : [at + f.name]).sort();
const read = f => fs.readFileSync(path.join(out, f)), write = (f, data) => fs.writeFileSync(path.join(out, f), data);

fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(site, out, { recursive: true });
const names = list(site).filter(f => !/(licen[cs]e|ofl)[^/]*\.txt$/i.test(f)); // the licences are published, but a phone has no need to keep them

// Cloudflare tells browsers to keep scripts, styles and pictures for a month. So every link gets the start of the
// file's fingerprint added: a changed file has a new address, and an old copy is never mixed in with new ones.
const stamp = (from, link) => { const f = path.posix.join(path.posix.dirname(from), link); return names.includes(f) ? `${link}?v=${sha(read(f)).slice(0, 12)}` : link; };
for (const f of names.filter(f => f.endsWith('.css'))) write(f, read(f).toString().replace(/url\(([^)"']+)\)/g, (_, link) => `url(${stamp(f, link)})`));
for (const f of names.filter(f => f.endsWith('.html'))) { // last, because pages link to the styles changed above
  write(f, read(f).toString().replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^"]+)"/g, (_, tag, link) => `${tag}${stamp(f, link)}"`));
  fs.copyFileSync(path.join(out, f), path.join(out, f.replace(/html$/, 'raw'))); // sw.js explains why
}

const files = Object.fromEntries(names.map(f => [f, sha(read(f))]));
const worker = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8'), version = sha(worker + JSON.stringify(files)).slice(0, 8);
write('sw.js', worker.replace('__VERSION__', () => version).replace('{/*__FILES__*/}', () => JSON.stringify(files, null, 1)));
write('version.txt', version + '\n');
console.log(`Wrenchling ${version}: ${names.length} files, ${Math.round(names.reduce((n, f) => n + read(f).length, 0) / 1024)} KB`);
