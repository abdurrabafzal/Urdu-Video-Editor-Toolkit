/* All times are integer milliseconds. Ranges include the in point, exclude the out. */
const Cut = (() => {
  'use strict';
  const pad = (n, width = 2) => String(n).padStart(width, '0');
  const timeRE = /^(?:(\d{1,5}):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?$/;
  function parseTime(raw) {
    const m = timeRE.exec(String(raw).trim());
    if (!m || +m[2] > 59 || +m[3] > 59)
      throw Error('Invalid time "' + raw + '". Use HH:MM:SS,mmm.');
    return ((+(m[1] || 0) * 60 + +m[2]) * 60 + +m[3]) * 1000 + Number((m[4] || '').padEnd(3, '0'));
  }
  function clock(ms, style = 'long') {
    if (!Number.isSafeInteger(ms) || ms < 0) throw Error('Invalid timestamp');
    const sec = Math.floor(ms / 1000),
      h = Math.floor(sec / 3600);
    const base = pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60);
    if (style === 'yt') return (h ? pad(h) + ':' : '') + base;
    return pad(h) + ':' + base + (style === 'srt' ? ',' : '.') + pad(ms % 1000, 3);
  }
  const clean = (s) =>
    s
      .replace(/<\/?(?:i|b|u|font|c|v|lang|ruby|rt)(?:[ .][^<>\n]*)?>/gi, '')
      .split('\n')
      .map((t) => t.replace(/[ \t\u00a0]+/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
  function parse(source) {
    const lines = String(source)
      .replace(/^\uFEFF/, '')
      .replace(/\r\n?/g, '\n')
      .split('\n');
    const rows = [];
    if (lines[0].startsWith('WEBVTT')) lines[0] = '';
    let i = 0;
    while (i < lines.length) {
      if (!lines[i].trim()) {
        i++;
        continue;
      }
      if (lines[i + 1]?.includes('-->') && !lines[i].includes('-->')) i++;
      const line = i + 1;
      const match = lines[i].trim().match(/^([0-9:.,]+)\s*-->\s*([0-9:.,]+)(?:\s+.*)?$/);
      if (!match)
        throw Error(
          'Line ' + line + ' needs a time range. Check the subtitle number and --> arrow.',
        );
      let start, end;
      try {
        start = parseTime(match[1]);
        end = parseTime(match[2]);
      } catch (e) {
        throw Error('Line ' + line + ' · ' + e.message);
      }
      i++;
      const text = [];
      while (i < lines.length && lines[i].trim()) {
        if (
          lines[i].includes('-->') ||
          (/^\d+$/.test(lines[i].trim()) && text.length && lines[i + 1]?.includes('-->'))
        )
          break;
        text.push(lines[i++]);
      }
      if (!clean(text.join('\n')))
        throw Error('Missing caption after line ' + line + '. Add words or remove that block.');
      rows.push({ start, end, text: text.join('\n'), line });
    }
    if (!rows.length) throw Error('No captions found. Open or paste an SRT file.');
    return rows;
  }
  function repair(rows, offset = 0) {
    if (!Number.isSafeInteger(offset)) throw Error('Use a whole number of milliseconds.');
    if (!rows.length) throw Error('No captions found.');
    const log = [],
      list = [];
    const ordered = rows.map((r, i) => ({ ...r, order: i })).sort((a, b) => a.start - b.start);
    if (ordered.some((r, i) => r.order !== i)) log.push('Sorted captions by start time.');
    for (const row of ordered) {
      if (!Number.isSafeInteger(row.start) || row.start < 0 || !Number.isSafeInteger(row.end))
        throw Error('Invalid cue time.');
      const text = clean(row.text);
      if (!text) throw Error('Caption ' + (row.order + 1) + ' is empty.');
      if (text !== row.text) log.push('Cleaned spacing or styling in cue ' + (row.order + 1) + '.');
      const prev = list[list.length - 1];
      if (prev && prev.start === row.start) {
        if (!prev.text.split('\n').includes(text) && prev.text !== text) prev.text += '\n' + text;
        prev.end = Math.max(prev.end, row.end);
        log.push('Combined captions starting at ' + clock(row.start) + '.');
      } else list.push({ start: row.start, end: row.end, text });
    }
    for (let i = 0; i < list.length; i++) {
      const r = list[i],
        next = list[i + 1];
      if (r.end <= r.start) {
        r.end = Math.min(r.start + 2000, next?.start ?? Infinity);
        log.push('Rebuilt invalid duration in cue ' + (i + 1) + '.');
      }
      if (next && r.end > next.start) {
        r.end = next.start;
        log.push('Trimmed overlap in cue ' + (i + 1) + '.');
      }
      if (r.start + offset < 0)
        throw Error(
          'This shift puts the first caption before zero. Try ' + -list[0].start + ' ms or later.',
        );
      r.start += offset;
      r.end += offset;
    }
    if (offset) log.push('Shifted all times by ' + offset + ' ms.');
    return { rows: list, log };
  }
  function subtitle(rows, kind = 'srt', field = 'text') {
    const vtt = kind === 'vtt';
    return (
      (vtt ? 'WEBVTT\n\n' : '') +
      rows
        .map((r, i) => {
          const t = field === 'roman' ? r.roman : r.text;
          if (!t?.trim()) throw Error('Cue ' + (i + 1) + ' has no text.');
          return (
            i +
            1 +
            '\n' +
            clock(r.start, kind) +
            ' --> ' +
            clock(r.end, kind) +
            '\n' +
            t.trim().replace(/\n\s*\n/g, '\n') +
            '\n'
          );
        })
        .join('\n')
    );
  }
  function titleFor(s) {
    const line = s
      .split('\n')[0]
      .replace(/^(?:#{1,4}\s*|\[?(?:chapter|heading|باب)\s*\d*\s*[:.\-–]\s*)/i, '')
      .replace(/^\[(.*)\]$/, '$1')
      .trim();
    return line.split(/\s+/).slice(0, 7).join(' ').slice(0, 100) || 'Intro';
  }
  function marked(s) {
    const line = s.split('\n')[0].trim();
    return (
      /^(?:#{1,4}\s+|\[?(?:chapter|heading|باب)\s*\d*\s*[:.\-–])/i.test(line) ||
      (/^[A-Z0-9][A-Z0-9 '&!?,:._-]+$/.test(line) && /[A-Z]{3}/.test(line) && line.length <= 55)
    );
  }
  function suggest(rows) {
    const headings = new Map([[0, titleFor(rows[0].text)]]);
    rows.forEach((r, i) => {
      if (marked(r.text)) headings.set(i, titleFor(r.text));
    });
    if (headings.size > 1 || marked(rows[0].text)) return headings;
    const duration = rows[rows.length - 1].end;
    const step = Math.max(10000, Math.min(90000, Math.floor(duration / 3)));
    let last = 0;
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i],
        start = Math.floor(r.start / 1000) * 1000;
      if (duration - start < 10000) break;
      if (
        start - last >= step ||
        (r.start - rows[i - 1].end >= 2000 && start - last >= Math.max(10000, step * 0.55))
      ) {
        headings.set(i, titleFor(r.text));
        last = start;
      }
    }
    return headings;
  }
  function sections(rows, headings) {
    return rows.flatMap((r, i) =>
      i === 0 || headings.has(i)
        ? [{ index: i, start: r.start, title: headings.get(i)?.trim() || titleFor(r.text) }]
        : [],
    );
  }
  function chapterList(rows, headings) {
    const items = sections(rows, headings).map((h, i) => ({
      ...h,
      start: i ? Math.floor(h.start / 1000) * 1000 : 0,
    }));
    const warnings = [];
    if (items.length < 3) warnings.push('Use at least 3 chapter headings.');
    for (let i = 0; i < items.length; i++) {
      const end = items[i + 1]?.start ?? rows[rows.length - 1].end;
      if (end - items[i].start < 10000)
        warnings.push('Chapter ' + (i + 1) + ' is under 10 seconds based on subtitle timings.');
    }
    return {
      items,
      warnings,
      text:
        items.map((h) => clock(h.start, 'yt') + ' ' + h.title.replace(/\s+/g, ' ')).join('\n') +
        '\n',
    };
  }
  // Keep each chapter separate. Split oversized chapters close to a sentence or a pause.
  function clips(rows, headings, limitSec = 60) {
    if (!Number.isInteger(limitSec) || limitSec < 1 || limitSec > 180)
      throw Error('Clip length must be 1 to 180 seconds.');
    const limit = limitSec * 1000,
      parts = sections(rows, headings),
      out = [];
    parts.forEach((h, p) => {
      const stop = parts[p + 1]?.index ?? rows.length;
      let i = h.index,
        start = rows[i].start,
        n = 1;
      while (i < stop) {
        let j = i;
        while (j < stop && rows[j].end <= start + limit) j++;
        let end;
        if (j === i) {
          end = start + limit;
        } else {
          if (j < stop) {
            for (let k = j - 1; k >= i && rows[k].end - start >= limit * 0.68; k--) {
              if (rows[k + 1].start - rows[k].end >= 700 || /[!?؟۔.]\s*$/.test(rows[k].text)) {
                j = k + 1;
                break;
              }
            }
          }
          end = rows[j - 1].end;
        }
        out.push({
          start,
          end,
          title: h.title + (n === 1 ? '' : ' · ' + n),
          first: i,
          last: Math.max(i, j - 1),
        });
        n++;
        if (j === i) start = end;
        else {
          i = j;
          if (i < stop) start = rows[i].start;
        }
      }
    });
    return out;
  }
  function slice(rows, clip) {
    return rows
      .slice(clip.first, clip.last + 1)
      .map((r) => ({
        ...r,
        start: Math.max(0, r.start - clip.start),
        end: Math.min(clip.end, r.end) - clip.start,
      }));
  }
  function csv(cuts) {
    const cell = (t) => '"' + (/^\s*[=+@\-]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"';
    return (
      '\uFEFFNumber,Title,In,Out,Duration_ms\r\n' +
      cuts
        .map((r, i) =>
          [i + 1, cell(r.title), clock(r.start), clock(r.end), r.end - r.start].join(','),
        )
        .join('\r\n') +
      '\r\n'
    );
  }
  const guide = (cuts) =>
    subtitle(cuts.map((c, i) => ({ ...c, text: pad(i + 1) + ' · ' + c.title })));
  return {
    parseTime,
    clock,
    parse,
    repair,
    subtitle,
    suggest,
    sections,
    chapterList,
    clips,
    slice,
    csv,
    guide,
    titleFor,
  };
})();
if (typeof module !== 'undefined') module.exports = Cut;
