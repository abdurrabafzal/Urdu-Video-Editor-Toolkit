// Build an offline, single-file editor. No package downloads or network access.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const script = [
  'const DEMO = ' + JSON.stringify(read('lahore.srt')).replace(/</g, '\\u003c') + ';',
  read('roman.js'),
  read('core.js'),
  read('project.js'),
  read('app.js'),
].join('\n');
const html = read('shell.html')
  .replace('<html lang="en">', () => '<!--\n' + read('LICENSE') + '-->\n<html lang="en">')
  .replace('/* STYLES */', () => read('style.css'))
  .replace('<!-- ART -->', () => read('scene.svg'))
  .replace('/* LOGIC */', () => script);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
