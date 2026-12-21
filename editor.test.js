'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Cut = require('./core');
const Roman = require('./roman');
const Project = require('./project');
const sampleName = path.join(__dirname, 'lahore.srt');
const sample = fs.readFileSync(sampleName, 'utf8');
const demo = () => Project.decode(sample, 'demo.srt');
const row = (start, end, text = 'Sample') => ({ start, end, text });

test('hours and milliseconds survive both time formats', () => {
  for (const t of [0, 8, 79, 100, 1234, 59000, 60000, 3600011, 360000000]) {
    for (const format of ['long', 'srt']) assert.equal(Cut.parseTime(Cut.clock(t, format)), t);
  }
  assert.equal(Cut.parseTime('03:12.4'), 192400);
  assert.throws(() => Cut.parseTime('00:60:12'));
});
test('BOM, CRLF, multiline cues, HTML styling and missing separators', () => {
  const src =
    '\uFEFF2\r\n00:00:00,250 --> 00:00:01,000\r\n<i>Hello</i>\r\nworld\r\n3\r\n00:00:01.000 --> 00:00:03.500\r\nسلام';
  assert.deepEqual(Cut.repair(Cut.parse(src)).rows, [
    row(250, 1000, 'Hello\nworld'),
    row(1000, 3500, 'سلام'),
  ]);
});
test('empty or broken inputs stop with a readable error', () => {
  for (const str of [
    '',
    '1\n00:00:00,000 --> 00:00:01,000',
    '00:00:01,010 --> broken\nxx',
    'hi\nthere',
  ])
    assert.throws(() => Cut.parse(str));
});
test('repairs are ordered and original rows are not mutated', () => {
  const a = [row(4000, 3000), row(0, 4100), row(0, 1200, 'Other')];
  assert.deepEqual(Cut.repair(a).rows, [row(0, 4000, 'Sample\nOther'), row(4000, 6000)]);
  assert.equal(a[0].end, 3000);
});
test('an exact duplicate at the same start is combined', () => {
  assert.deepEqual(Cut.repair([row(10, 20), row(10, 20)]).rows, [row(10, 20)]);
});
test('negative shift cannot erase early captions', () => {
  assert.throws(() => Cut.repair([row(200, 800)], -300));
  assert.deepEqual(Cut.repair([row(200, 800)], -200).rows, [row(0, 600)]);
});
test('SRT and basic WebVTT export round trips', () => {
  const { rows } = demo();
  for (const kind of ['srt', 'vtt']) {
    const text = Cut.subtitle(rows, kind);
    const result = Cut.repair(Cut.parse(text)).rows;
    assert.deepEqual(
      result,
      rows.map((r) => row(r.start, r.end, r.text)),
    );
  }
});
test('Urdu punctuation, Urdu digits, Arabic keyboard forms and English', () => {
  assert.equal(Roman.convert('آج ہم لاہور میں ہیں۔').text, 'aaj hum Lahore mein hain.');
  assert.equal(Roman.convert('كيا آپ ۱۲۳، ready ہیں؟').text, 'kya aap 123, ready hain?');
  assert.equal(Roman.convert('میں ٹھیک ہوں۔').text, 'main theek hoon.');
  assert.equal(Roman.convert('100% English').text, '100% English');
});
test('unknown words need review and can be given a spelling', () => {
  const word = 'فیصل';
  assert.deepEqual(Roman.convert(word + ' ' + word).unknown, [word]);
  assert.deepEqual(Roman.convert(word, new Map([[word, 'Faisal']])), {
    text: 'Faisal',
    unknown: [],
  });
});
test('sample headings override time-based suggestions', () => {
  const { rows, heads } = demo(),
    chapters = Cut.chapterList(rows, heads);
  assert.equal(chapters.text, '00:00 LAHORE AT DAWN\n00:21 CHAI BREAK\n00:44 OLD CITY WALK\n');
  assert.equal(chapters.warnings.length, 0);
});
test('headings at fractional seconds use integer YouTube timestamps', () => {
  const r = [row(3500, 8000, 'Intro'), row(10250, 12000, '# Tea'), row(19000, 21000, '# End')];
  const ch = Cut.chapterList(r, Cut.suggest(r));
  assert.deepEqual(
    ch.items.map((x) => x.start),
    [0, 10000, 19000],
  );
  assert.equal(ch.warnings.length, 2);
});
test('long unmarked dialogue creates time-based suggestions', () => {
  const r = Array.from({ length: 60 }, (_, i) => row(i * 2000, i * 2000 + 1900, 'some words'));
  assert.ok(Cut.suggest(r).size >= 3);
});
test('headings produce separate clip SRT files from zero', () => {
  const { rows, heads } = demo();
  const c = Cut.clips(rows, heads, 60);
  assert.deepEqual(
    c.map((x) => [x.start, x.end]),
    [
      [0, 20200],
      [21000, 43000],
      [44000, 72000],
    ],
  );
  for (const entry of c) {
    const sliced = Cut.slice(rows, entry);
    assert.equal(sliced[0].start, 0);
    assert.equal(sliced.at(-1).end, entry.end - entry.start);
  }
});
test('single overlong captions split without loss of speech time', () => {
  const rows = [row(1250, 137250, 'One long cue')];
  const cuts = Cut.clips(rows, new Map(), 60);
  assert.deepEqual(
    cuts.map((x) => x.end - x.start),
    [60000, 60000, 16000],
  );
  for (const cut of cuts) assert.equal(Cut.slice(rows, cut)[0].start, 0);
});
test('cutting avoids long silences and never crosses headings', () => {
  const r = [row(0, 2000), row(306000, 310000), row(310000, 320000)];
  const cuts = Cut.clips(r, new Map([[2, 'Ending']]), 30);
  assert.deepEqual(
    cuts.map((c) => [c.start, c.end]),
    [
      [0, 2000],
      [306000, 310000],
      [310000, 320000],
    ],
  );
  for (const bad of [0, -1, 181, NaN, 1.3]) assert.throws(() => Cut.clips(r, new Map(), bad));
});
test('clip coverage on 300 irregular cues with gaps and long cues', () => {
  const rows = [];
  let end = 0;
  for (let i = 0; i < 300; i++) {
    const start = end + (i % 7) * 137;
    end = start + 1 + ((i * 773) % 77013);
    rows.push(row(start, end, 'line ' + i));
  }
  for (const max of [30, 45, 60, 90, 180]) {
    const cuts = Cut.clips(
      rows,
      new Map([
        [17, 'Flag'],
        [193, 'Flag 2'],
      ]),
      max,
    );
    const spent = Array(rows.length).fill(0);
    for (const c of cuts) {
      assert.ok(c.end > c.start && c.end - c.start <= max * 1000);
      for (const r of Cut.slice(rows, c)) spent[Number(r.text.split(' ')[1])] += r.end - r.start;
    }
    assert.deepEqual(
      spent,
      rows.map((r) => r.end - r.start),
    );
  }
});
test('CSV keeps punctuation and neutralises formula prefixes', () => {
  assert.match(Cut.csv([{ start: 0, end: 500, title: '=A1,"hi"' }]), /"'=A1,""hi"""/);
});
test('project round trip keeps heading edits, clip length and approved spelling', () => {
  const { rows, heads } = demo();
  rows[9] = Project.prepare(rows[9], 'Reviewed line');
  heads.set(4, 'Breakfast');
  const saved = Project.encode(rows, heads, 45);
  const restored = Project.decode(saved, 'test.urducut.json');
  assert.deepEqual(restored.rows, rows);
  assert.deepEqual(restored.heads, heads);
  assert.equal(restored.limit, 45);
  assert.throws(() => Project.decode('{}', 'a.json'));
});
test('CLI exports a complete set and refuses to overwrite a directory', () => {
  const folder = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'urducut-'));
  try {
    const out = path.join(folder, 'out');
    const run = () =>
      spawnSync(process.execPath, [path.join(__dirname, 'cli.js'), sampleName, out]);
    assert.equal(run().status, 0);
    assert.equal(fs.readdirSync(out).length, 13);
    assert.ok(
      fs.readFileSync(path.join(out, 'clip-002-roman.srt'), 'utf8').includes('chai ki khushboo'),
    );
    assert.notEqual(run().status, 0);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});
