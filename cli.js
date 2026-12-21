#!/usr/bin/env node
/* Batch exports and optional local video cutting. Never overwrite an existing folder. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const Cut = require('./core');
const Project = require('./project');
function run([input, dest, ...options]) {
  if (!input || input === '--help' || !dest) {
    console.log(
      'node cli.js <captions.srt|project.json> <new-folder> [--limit 60] [--video footage.mp4]',
    );
    if (input !== '--help') process.exitCode = 1;
    return;
  }
  let video = '',
    limit;
  while (options.length) {
    const key = options.shift(),
      value = options.shift();
    if (!value) throw Error('Missing value for ' + key);
    if (key === '--limit') limit = Number(value);
    else if (key === '--video') video = path.resolve(value);
    else throw Error('Unknown option ' + key);
  }
  if (fs.existsSync(dest)) throw Error('Use a new folder. The output already exists.');
  if (video) {
    if (!/\.(mp4|mov|webm|mkv|m4v)$/i.test(video) || !fs.statSync(video).isFile())
      throw Error('Choose a local MP4, MOV, WebM, MKV or M4V file.');
    const check = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    if (check.error || check.status !== 0)
      throw Error('Install FFmpeg or omit --video for subtitle exports only.');
  }
  const source = new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(input));
  const data = Project.decode(source, input);
  const { rows, heads, log } = data;
  const clips = Cut.clips(rows, heads, limit ?? data.limit);
  const chapters = Cut.chapterList(rows, heads);
  fs.mkdirSync(dest);
  const write = (name, text) => fs.writeFileSync(path.join(dest, name), text, { flag: 'wx' });
  write('clean.srt', Cut.subtitle(rows));
  write('roman.srt', Cut.subtitle(rows, 'srt', 'roman'));
  write('clean.vtt', Cut.subtitle(rows, 'vtt'));
  write('chapters.txt', chapters.text);
  write('cuts.csv', Cut.csv(clips));
  write('premiere-guide.srt', Cut.guide(clips));
  write(
    'review.txt',
    [
      ...log,
      ...chapters.warnings,
      ...rows.flatMap((r, i) =>
        r.unknown.length ? ['Cue ' + (i + 1) + ' · ' + r.unknown.join(' / ')] : [],
      ),
    ].join('\n') + '\n',
  );
  const jobs = clips.map((c, i) => {
    const key = 'clip-' + String(i + 1).padStart(3, '0');
    const local = Cut.slice(rows, c);
    write(key + '.srt', Cut.subtitle(local));
    write(key + '-roman.srt', Cut.subtitle(local, 'srt', 'roman'));
    return { key, start: c.start, end: c.end };
  });
  console.log(
    rows.length +
      ' captions, ' +
      chapters.items.length +
      ' chapters, ' +
      jobs.length +
      ' clip ranges. See review.txt for notes.',
  );
  if (video)
    for (const job of jobs) {
      const out = path.resolve(dest, job.key + '.mp4');
      const result = spawnSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-nostdin',
          '-n',
          '-protocol_whitelist',
          'file',
          '-ss',
          (job.start / 1000).toFixed(3),
          '-i',
          video,
          '-t',
          ((job.end - job.start) / 1000).toFixed(3),
          '-map',
          '0:v:0',
          '-map',
          '0:a:0?',
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-crf',
          '18',
          '-preset',
          'fast',
          '-c:a',
          'aac',
          '-movflags',
          '+faststart',
          out,
        ],
        { stdio: 'inherit' },
      );
      if (result.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 512)
        throw Error(
          'Failed at ' +
            job.key +
            '. Check the video and FFmpeg. Earlier exports are still in the output folder.',
        );
      console.log('Rendered ' + job.key);
    }
}
try {
  run(process.argv.slice(2));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
