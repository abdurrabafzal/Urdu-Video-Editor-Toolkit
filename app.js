(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls = '', text = '') => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const icon = (name) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + name);
    svg.append(use);
    return svg;
  };
  const button = (label, fn, cls = '', symbol = '') => {
    const b = el('button', cls, label);
    if (symbol) b.prepend(icon(symbol));
    b.onclick = fn;
    return b;
  };
  function tool(label, symbol, fn, active = false) {
    const b = button('', fn, 'small square ghost' + (active ? ' chosen' : ''), symbol);
    b.title = label;
    b.setAttribute('aria-label', label);
    return b;
  }
  const plural = (n, s) => n + ' ' + s + (n === 1 ? '' : 's');
  const idx = (i) => String(i + 1).padStart(2, '0');
  const player = $('player'),
    items = $('items'),
    modal = $('dialog');
  let rows = [],
    log = [],
    heads = new Map(),
    cuts = [],
    chapters = [],
    filename = '',
    demo = true,
    dirty = false;
  let view = 'captions',
    flagOnly = false,
    currentTime = 0,
    active = -1,
    movie = '',
    playing = false,
    playFrom = 0,
    raf,
    toastTimer;
  let selectedNode = null,
    clipStop = null;
  const duration = () => rows[rows.length - 1].end;
  const clipLength = () => Number($('cap').value);
  const shortTime = (t) =>
    Cut.clock(t, 'yt') + (t % 1000 ? '.' + String(t % 1000).padStart(3, '0') : '');
  const span = (a, b) => shortTime(a) + ' – ' + shortTime(b);
  const shownTime = (t) => Cut.clock(t, 'yt');
  function toast(text) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => {
      $('toast').hidden = true;
    }, 3300);
  }
  function dialog(title, ...nodes) {
    pause();
    $('dialogTitle').textContent = title;
    $('body').replaceChildren(...nodes);
    $('actions').replaceChildren();
    $('error').textContent = '';
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  $('dismiss').onclick = () => modal.close();
  function action(label, fn) {
    $('actions').append(
      button('Cancel', () => modal.close()),
      button(
        label,
        () => {
          try {
            fn();
            modal.close();
          } catch (e) {
            $('error').textContent = e.message;
          }
        },
        'primary',
      ),
    );
  }
  function field(label, value, lines = 0) {
    const node = el('label', '', label),
      input = el(lines ? 'textarea' : 'input');
    input.dir = 'auto';
    input.value = value;
    if (lines) input.rows = lines;
    node.append(input);
    return [node, input];
  }
  function report(e) {
    dialog('Check the file', el('p', '', e.message || String(e)));
  }
  function load(source, name, sample = false) {
    const data = Project.decode(source, name);
    const headings = data.heads,
      length = data.limit;
    pause();
    rows = data.rows;
    heads = headings;
    log = data.log;
    $('cap').value = String(length);
    filename =
      name
        .replace(/(?:\.urducut)?\.[^.]+$/i, '')
        .replace(/[\\/:*?"<>|\x00-\x1F]/g, '_')
        .slice(0, 100) || 'captions';
    demo = sample;
    dirty = false;
    $('name').textContent = filename;
    $('demo').hidden = !demo;
    flagOnly = false;
    $('search').value = '';
    view = 'captions';
    refresh(true);
    jump(sample ? 6100 : rows[0].start);
    items.scrollTop = 0;
  }
  function allowChange() {
    return !dirty || confirm('Discard the current edits? Export a project first to keep them.');
  }
  function save(suffix, text, mime = 'text/plain') {
    const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
    const a = el('a');
    a.href = url;
    a.download = filename + suffix;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function readSubtitle(file) {
    if (!file || !allowChange()) return;
    try {
      if (file.size > 12 * 1024 * 1024) throw Error('Please use subtitle files up to 12 MB.');
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      load(raw, file.name);
      toast('Opened ' + file.name);
    } catch (e) {
      report(
        e instanceof TypeError
          ? Error('Check your file. Save subtitles as UTF-8, then open again.')
          : e,
      );
    }
  }
  $('import').onclick = () => $('subtitleFile').click();
  $('subtitleFile').onchange = (e) => {
    readSubtitle(e.target.files[0]);
    e.target.value = '';
  };
  $('paste').onclick = () => {
    if (!allowChange()) return;
    const [label, f] = field('Paste SRT or simple WebVTT captions', '', 9);
    f.placeholder = '1\n00:00:00,000 --> 00:00:03,500\nالسلام علیکم';
    dialog('Paste subtitles', label);
    action('Open captions', () => load(f.value, 'Pasted subtitles.srt'));
    f.focus();
  };
  function removeMedia() {
    pause();
    player.removeAttribute('src');
    player.load();
    if (movie) URL.revokeObjectURL(movie);
    movie = '';
    player.hidden = true;
    $('scene').hidden = false;
    $('posterLabel').hidden = false;
    $('mediaRemove').hidden = true;
    $('videoLabel').textContent = 'Add video';
  }
  function openMedia(file) {
    if (!file) return;
    removeMedia();
    movie = URL.createObjectURL(file);
    player.src = movie;
    player.hidden = false;
    $('scene').hidden = true;
    $('posterLabel').hidden = true;
    $('mediaRemove').hidden = false;
    $('videoLabel').textContent = 'Replace video';
  }
  $('mediaOpen').onclick = () => $('movie').click();
  $('mediaRemove').onclick = removeMedia;
  $('movie').onchange = (e) => {
    openMedia(e.target.files[0]);
    e.target.value = '';
  };
  player.onloadedmetadata = () => {
    if (movie) {
      player.currentTime = currentTime / 1000;
      if (player.duration * 1000 < duration() - 200)
        toast('The video ends before the last caption. Check timing.');
    }
  };
  player.onerror = () => {
    if (movie) {
      removeMedia();
      report(Error('Your browser could not play this file. Try an MP4 or WebM file.'));
    }
  };
  player.onended = () => pause();
  document.ondragover = (e) => e.preventDefault();
  document.ondrop = (e) => {
    e.preventDefault();
    if (modal.open) return;
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (/^(video|audio)\//.test(file.type)) openMedia(file);
    else readSubtitle(file);
  };
  function cueAt(t) {
    let a = 0,
      b = rows.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (rows[m].end <= t) a = m + 1;
      else b = m;
    }
    return a < rows.length && rows[a].start <= t ? a : -1;
  }
  function paint(t, force = false) {
    currentTime = Math.max(0, Math.min(duration(), Math.round(t)));
    $('current').textContent = shownTime(currentTime) + ' / ' + shownTime(duration());
    $('progress').style.width = (100 * currentTime) / duration() + '%';
    $('seek').value = currentTime;
    const i = cueAt(currentTime);
    if (i === active && !force && view === 'captions') return;
    active = i;
    const r = rows[i],
      language = $('language').value;
    $('lineA').textContent = r ? (language === 'roman' ? r.roman : r.text) : '';
    $('lineB').textContent = r && language === 'both' && r.roman !== r.text ? r.roman : '';
    selectedNode?.classList.remove('active');
    selectedNode = null;
    if (view === 'captions') selectedNode = $('cue' + i);
    else if (i !== -1) {
      const list = view === 'shorts' ? cuts : chapters.items;
      const j = list.findLastIndex((entry) => entry.start <= currentTime);
      if (j >= 0 && (view === 'chapters' || currentTime < list[j].end))
        selectedNode = $('entry' + j);
    }
    if (selectedNode) {
      selectedNode.classList.add('active');
      if (playing) {
        const box = selectedNode.getBoundingClientRect(),
          container = items.getBoundingClientRect();
        if (box.top < container.top || box.bottom > container.bottom)
          items.scrollTop += box.top - container.top - 25;
      }
    }
  }
  function jump(t) {
    clipStop = null;
    paint(t, true);
    if (movie) player.currentTime = currentTime / 1000;
    playFrom = performance.now() - currentTime;
  }
  function pause() {
    playing = false;
    clipStop = null;
    cancelAnimationFrame(raf);
    player.pause();
    $('playBtn').replaceChildren(icon('play'));
    $('playBtn').setAttribute('aria-label', 'Play');
  }
  function tick() {
    if (!playing) return;
    const t = movie ? Math.round(player.currentTime * 1000) : performance.now() - playFrom;
    const max = clipStop ?? duration();
    if (t >= max) {
      pause();
      paint(max);
      return;
    }
    paint(t);
    raf = requestAnimationFrame(tick);
  }
  function play(until = null) {
    cancelAnimationFrame(raf);
    if (currentTime >= duration()) jump(0);
    clipStop = until;
    playing = true;
    playFrom = performance.now() - currentTime;
    $('playBtn').replaceChildren(icon('pause'));
    $('playBtn').setAttribute('aria-label', 'Pause');
    if (movie)
      player.play().catch((e) => {
        if (e.name !== 'AbortError') {
          pause();
          toast('Could not play this media.');
        }
      });
    tick();
  }
  $('playBtn').onclick = () => (playing ? pause() : play());
  $('seek').oninput = (e) => jump(Number(e.target.value));
  $('language').onchange = () => paint(currentTime, true);
  function move(forward) {
    pause();
    const r = forward
      ? rows.find((r) => r.start > currentTime)
      : rows.findLast((r) => r.start < (rows[active]?.start ?? currentTime));
    jump(r ? r.start : forward ? rows[rows.length - 1].start : 0);
    if (selectedNode) selectedNode.scrollIntoView({ block: 'nearest' });
  }
  $('prev').onclick = () => move(false);
  $('nextBtn').onclick = () => move(true);
  document.addEventListener('keydown', (e) => {
    if (
      modal.open ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.matches('input,textarea,button,select')
    )
      return;
    if (e.code === 'Space') {
      e.preventDefault();
      $('playBtn').click();
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight');
    }
  });
  $('shift').onclick = () => {
    const [label, f] = field('Milliseconds to add. Use a minus sign to move earlier.', '0');
    f.type = 'number';
    f.step = '1';
    dialog(
      'Shift all captions',
      label,
      el('p', 'dim', 'For example, 500 moves all captions half a second later.'),
    );
    action('Apply shift', () => {
      if (!f.value || !Number.isInteger(+f.value)) throw Error('Enter a whole number.');
      const delta = +f.value;
      if (rows[0].start + delta < 0 || duration() + delta > 359999999999)
        throw Error('Keep all times between zero and 99,999 hours.');
      if (!delta) return;
      rows.forEach((r) => {
        r.start += delta;
        r.end += delta;
      });
      log.push('Shifted all times by ' + delta + ' ms.');
      dirty = true;
      refresh();
      jump(currentTime + delta);
    });
  };
  function edit(i) {
    const r = rows[i],
      pair = el('div', 'two');
    const [inNode, inTime] = field('Start', Cut.clock(r.start)),
      [outNode, outTime] = field('End', Cut.clock(r.end));
    pair.append(inNode, outNode);
    const [a, source] = field('Original caption', r.text, 2),
      [b, roman] = field('Roman Urdu', r.roman, 2);
    const info = el('p', 'dim');
    const update = () => {
      const result = Roman.convert(source.value);
      if (!manual) roman.value = result.text;
      info.textContent = result.unknown.length
        ? 'Check spelling for ' + result.unknown.join(' · ')
        : 'Check names and short vowels before export.';
    };
    let manual = r.manual;
    source.oninput = update;
    roman.oninput = () => {
      manual = true;
    };
    update();
    const regenerate = button(
      'Regenerate Roman Urdu',
      () => {
        manual = false;
        update();
      },
      'small',
    );
    const label = el('label', 'check'),
      check = el('input');
    check.type = 'checkbox';
    check.checked = heads.has(i);
    check.disabled = i === 0;
    label.append(check, document.createTextNode('Start a chapter here'));
    dialog('Edit caption ' + idx(i), pair, a, b, info, regenerate, label);
    action('Save caption', () => {
      const start = Cut.parseTime(inTime.value),
        end = Cut.parseTime(outTime.value);
      if (end <= start || start < (rows[i - 1]?.end ?? 0) || end > (rows[i + 1]?.start ?? Infinity))
        throw Error('Choose a positive duration without overlapping adjacent captions.');
      const clean = (s) => s.trim().replace(/\n\s*\n/g, '\n');
      if (!source.value.trim() || !roman.value.trim()) throw Error('Both captions need text.');
      if ([source.value, roman.value].some((s) => s.includes('-->')))
        throw Error('Remove the timing arrow from caption text.');
      rows[i] = Project.prepare({ text: clean(source.value), start, end }, clean(roman.value));
      if (check.checked) {
        if (!heads.has(i) || heads.get(i) === Cut.titleFor(r.text))
          heads.set(i, Cut.titleFor(rows[i].text));
      } else heads.delete(i);
      log.push('Reviewed caption ' + (i + 1) + '.');
      dirty = true;
      refresh();
      jump(start);
    });
  }
  function showCaptions(frag) {
    const q = $('search').value.trim().toLowerCase();
    rows.forEach((r, i) => {
      if (flagOnly && !r.unknown.length) return;
      if (q && !(r.text + '\n' + r.roman).toLowerCase().includes(q)) return;
      const item = el('div', 'item');
      item.id = 'cue' + i;
      const body = el('div', 'content'),
        head = el('div', 'cueHead');
      const seek = button(span(r.start, r.end), () => jump(r.start), 'time');
      seek.title = Cut.clock(r.start) + ' – ' + Cut.clock(r.end);
      head.append(seek);
      if (r.unknown.length) head.append(el('span', 'question', 'Check'));
      const source = el('div', 'source', r.text);
      source.dir = /[\u0600-\u06ff]/.test(r.text) ? 'rtl' : 'auto';
      body.append(head, source);
      if (r.text !== r.roman) body.append(el('div', 'roman', r.roman));
      const quick = el('div', 'quick');
      const flag = tool(
        i === 0 ? 'Opening chapter' : heads.has(i) ? 'Remove chapter' : 'Start chapter',
        'flag',
        () => {
          if (heads.has(i)) heads.delete(i);
          else heads.set(i, Cut.titleFor(r.text));
          dirty = true;
          refresh();
          toast(heads.has(i) ? 'Chapter added' : 'Chapter removed');
        },
        heads.has(i),
      );
      flag.disabled = i === 0;
      quick.append(
        flag,
        tool('Edit caption ' + (i + 1), 'pencil', () => edit(i)),
      );
      item.append(el('span', 'mono idx', idx(i)), body, quick);
      frag.append(item);
    });
  }
  function showChapters(frag) {
    chapters.items.forEach((h, i) => {
      const item = el('div', 'item');
      item.id = 'entry' + i;
      const content = el('div', 'content'),
        ln = el('div', 'line'),
        name = el('input');
      name.value = h.title;
      name.maxLength = 120;
      name.dir = 'auto';
      name.setAttribute('aria-label', 'Chapter ' + (i + 1));
      name.oninput = () => {
        heads.set(h.index, name.value.trim() || Cut.titleFor(rows[h.index].text));
        dirty = true;
        chapters = Cut.chapterList(rows, heads);
        cuts = Cut.clips(rows, heads, clipLength());
      };
      name.onblur = () => {
        name.value = heads.get(h.index);
      };
      ln.append(name);
      if (i)
        ln.append(
          tool('Remove chapter', 'close', () => {
            heads.delete(h.index);
            dirty = true;
            refresh();
          }),
        );
      content.append(
        button(shownTime(h.start), () => jump(rows[h.index].start), 'time'),
        ln,
      );
      item.append(el('span', 'mono idx', idx(i)), content);
      frag.append(item);
    });
  }
  function showShorts(frag) {
    cuts.forEach((c, i) => {
      const item = el('div', 'item');
      item.id = 'entry' + i;
      const body = el('div', 'content');
      const name = el('strong', '', c.title);
      name.dir = 'auto';
      const line = el('div', 'line');
      line.append(name);
      const tools = el('div', 'line');
      tools.append(
        button(
          'Play',
          () => {
            pause();
            jump(c.start);
            play(c.end);
          },
          'small',
          'play',
        ),
        button(
          'SRT',
          () => save('-clip-' + idx(i) + '.srt', Cut.subtitle(Cut.slice(rows, c))),
          'small',
          'down',
        ),
        button(
          'Roman',
          () =>
            save(
              '-clip-' + idx(i) + '-roman.srt',
              Cut.subtitle(Cut.slice(rows, c), 'srt', 'roman'),
            ),
          'small',
          'down',
        ),
      );
      body.append(
        button(Cut.clock(c.start) + ' – ' + Cut.clock(c.end), () => jump(c.start), 'time'),
        line,
        el('div', 'dim', ((c.end - c.start) / 1000).toFixed(2) + ' seconds'),
        tools,
      );
      item.append(el('span', 'mono idx', idx(i)), body);
      frag.append(item);
    });
  }
  function render(reset = false) {
    const scroll = reset ? 0 : items.scrollTop,
      frag = document.createDocumentFragment();
    $('filter').hidden = view !== 'captions';
    $('shortTools').hidden = view !== 'shorts';
    $('chapterTools').hidden = view !== 'chapters';
    $('flagged').setAttribute('aria-pressed', String(flagOnly));
    $('tabs')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    $('notice').hidden = view !== 'chapters' || chapters.warnings.length === 0;
    $('notice').textContent = chapters.warnings.slice(0, 3).join(' ');
    if (view === 'captions') showCaptions(frag);
    else if (view === 'chapters') showChapters(frag);
    else showShorts(frag);
    const n = frag.childElementCount;
    if (!n)
      frag.append(
        el('p', 'empty', flagOnly ? 'No matching captions need review.' : 'No matching captions.'),
      );
    $('shown').textContent = plural(
      n,
      { captions: 'caption', chapters: 'chapter', shorts: 'clip' }[view],
    );
    $('hint').textContent = {
      captions: 'Select a time to preview',
      chapters: 'Titles are editable',
      shorts: 'Each SRT starts at 00:00',
    }[view];
    items.replaceChildren(frag);
    items.scrollTop = scroll;
    paint(currentTime, true);
  }
  function refresh(reset = false) {
    cuts = Cut.clips(rows, heads, clipLength());
    chapters = Cut.chapterList(rows, heads);
    $('count').textContent = plural(rows.length, 'caption');
    $('total').textContent = shownTime(duration());
    $('seek').max = duration();
    $('fixed').textContent = log.length
      ? plural(log.length, 'change') + ' recorded'
      : 'Timing and spacing checked';
    const n = rows.filter((r) => r.unknown.length > 0).length;
    $('reviewCount').textContent = n ? plural(n, 'caption') + ' to review' : 'No unmatched words';
    $('review').hidden = !n;
    $('warningDot').className = n ? 'warn' : 'ok';
    $('warningDot').replaceChildren(n ? document.createTextNode('!') : icon('check'));
    const frag = document.createDocumentFragment();
    for (const r of rows) {
      const seg = el('span');
      seg.style.left = (100 * r.start) / duration() + '%';
      seg.style.width = (100 * (r.end - r.start)) / duration() + '%';
      frag.append(seg);
    }
    $('segments').replaceChildren(frag);
    render(reset);
  }
  $('review').onclick = () => {
    view = 'captions';
    flagOnly = true;
    $('search').value = '';
    render(true);
  };
  $('log').onclick = () => {
    const list = el('ul');
    for (const entry of log) list.append(el('li', '', entry));
    dialog('Caption changes', log.length ? list : el('p', '', 'Nothing to repair.'));
  };
  $('search').oninput = () => render(true);
  $('flagged').onclick = () => {
    flagOnly = !flagOnly;
    render(true);
  };
  $('tabs')
    .querySelectorAll('button')
    .forEach((b) => {
      b.onclick = () => {
        view = b.dataset.view;
        render(true);
      };
    });
  $('cap').onchange = () => {
    dirty = true;
    refresh(true);
  };
  $('copyChapters').onclick = async () => {
    try {
      await navigator.clipboard.writeText(chapters.text);
      toast('Chapters copied');
    } catch {
      const [node, area] = field('Copy this list', chapters.text, 7);
      dialog('YouTube chapters', node);
      area.select();
    }
  };
  $('cutsCSV').onclick = () => save('-cuts.csv', Cut.csv(cuts), 'text/csv');
  $('export').onclick = () => {
    const choices = [
      ['Original · cleaned', 'SRT', '-clean.srt', () => Cut.subtitle(rows)],
      ['Roman Urdu', 'SRT', '-roman.srt', () => Cut.subtitle(rows, 'srt', 'roman')],
      ['Original · web captions', 'VTT', '-clean.vtt', () => Cut.subtitle(rows, 'vtt')],
      ['YouTube chapters', 'TXT', '-chapters.txt', () => chapters.text],
      ['Shorts cut list', 'CSV', '-cuts.csv', () => Cut.csv(cuts)],
      ['Premiere clip labels', 'SRT', '-guide.srt', () => Cut.guide(cuts)],
      [
        'Save editable project',
        'JSON',
        '.urducut.json',
        () => Project.encode(rows, heads, clipLength()),
      ],
    ];
    const nodes = choices.map(([title, type, suffix, get]) => {
      const btn = button(
        title,
        () => {
          save(suffix, get());
          if (type === 'JSON') dirty = false;
          modal.close();
          toast('Export prepared · ' + type);
        },
        'download',
        'down',
      );
      btn.append(el('small', '', type));
      return btn;
    });
    dialog(
      'Export files',
      el(
        'p',
        'dim',
        'Import clean or Roman SRT into Premiere. The guide SRT adds one caption label per clip. Save JSON to reopen your edits without the video.',
      ),
      ...nodes,
    );
    if (rows.some((r) => r.unknown.length))
      $('body').append(el('p', 'dim', 'Check highlighted Roman spellings before publishing.'));
    if (chapters.warnings.length) $('body').append(el('p', 'dim', chapters.warnings[0]));
  };
  $('helpBtn').onclick = () => {
    dialog(
      'UrduCut · Quick guide',
      el(
        'p',
        '',
        'Open a UTF-8 SRT or paste timed text. Open a saved JSON project with the same button. Add a local video to compare captions with speech.',
      ),
      el(
        'p',
        '',
        'Select a timestamp to seek. The pencil edits both captions and timing. Check unfamiliar names and words, then save. Roman Urdu is a spelling aid and needs review.',
      ),
      el(
        'p',
        '',
        'Mark a caption with the flag to start a chapter. Edit its title under Chapters. Shorts follow these headings and split long sections at the selected limit.',
      ),
      el(
        'p',
        '',
        'Export SRT for Premiere or download a clip’s SRT under Shorts. Save a project before reloading. Everything runs locally.',
      ),
      el(
        'p',
        '',
        'Roman Urdu guide · Apni SRT kholen. Pencil se alfaaz theek karein. Flag se naya chapter banayein. Shorts mein har clip ki SRT alag save karein.',
      ),
      button(
        'Load Lahore demo',
        () => {
          if (allowChange()) {
            removeMedia();
            load(DEMO, 'Lahore at dawn.srt', true);
            modal.close();
          }
        },
        'small',
      ),
    );
  };
  window.addEventListener('beforeunload', (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  load(DEMO, 'Lahore at dawn.srt', true);
})();
