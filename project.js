// Shared project reader for the editor and the command line.
const Project = ((Cut, Roman) => {
  'use strict';
  function prepare(row, manual) {
    const conv = Roman.convert(row.text);
    return {
      ...row,
      roman: manual || conv.text,
      manual: !!manual,
      unknown: manual ? [] : conv.unknown,
    };
  }
  function decode(source, name) {
    let data,
      headings,
      length = 60;
    if (name.toLowerCase().endsWith('.json')) {
      const obj = JSON.parse(source);
      if (obj.format !== 'urducut-1' || !Array.isArray(obj.rows) || !obj.rows.length)
        throw Error('Open a valid UrduCut project.');
      let last = 0;
      const restored = obj.rows.map((r, i) => {
        if (
          !Number.isSafeInteger(r.start) ||
          r.start < last ||
          !Number.isSafeInteger(r.end) ||
          r.end <= r.start ||
          r.end > 359999999999 ||
          typeof r.text !== 'string' ||
          !r.text.trim()
        )
          throw Error('Check project caption ' + (i + 1) + '.');
        last = r.end;
        return prepare(
          { start: r.start, end: r.end, text: r.text },
          typeof r.override === 'string' ? r.override.trim() : '',
        );
      });
      headings = new Map(obj.headings);
      for (const [i, title] of headings)
        if (!Number.isInteger(i) || !restored[i] || typeof title !== 'string')
          throw Error('Invalid chapter in this project.');
      if (!headings.has(0)) headings.set(0, Cut.titleFor(restored[0].text));
      if ([30, 45, 60, 90, 180].includes(obj.limit)) length = obj.limit;
      data = { rows: restored, log: ['Restored saved captions and headings.'] };
    } else {
      data = Cut.repair(Cut.parse(source));
      data.rows = data.rows.map((r) => prepare(r));
      headings = Cut.suggest(data.rows);
    }
    return { ...data, heads: headings, limit: length };
  }
  function encode(rows, heads, limit) {
    return JSON.stringify(
      {
        format: 'urducut-1',
        limit,
        headings: [...heads],
        rows: rows.map((r) => ({
          start: r.start,
          end: r.end,
          text: r.text,
          override: r.manual ? r.roman : null,
        })),
      },
      null,
      2,
    );
  }
  return { prepare, decode, encode };
})(
  typeof module === 'undefined' ? Cut : require('./core'),
  typeof module === 'undefined' ? Roman : require('./roman'),
);
if (typeof module !== 'undefined') module.exports = Project;
