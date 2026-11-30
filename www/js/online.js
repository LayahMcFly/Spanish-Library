'use strict';
/* ───────────── books from the internet: search free public-domain texts, bring them in,
   and put Spanish on one side and English on the other ─────────────
   Catalogue: Open Library (openlibrary.org). Text: the Internet Archive copy of the book.
   Translation: the free MyMemory service, one sentence at a time, cached so nothing is ever
   paid for twice. Imported books live in IndexedDB, so they are readable offline afterwards. */

const Online = (() => {
  const OL = 'https://openlibrary.org/search.json';
  const IA = 'https://archive.org';
  const MT = 'https://api.mymemory.translated.net/get';
  const BATCH = 400;                       // sentences translated per run, so one import stays short
  const LANGS = [['all', 'Cualquier idioma'], ['spa', 'Español'], ['eng', 'Inglés']];
  const busy = { running: false };
  let seq = 0;                             // only the newest search may write its results
  let shownT = null, shownA = null;        // the text this sheet last put in each search box

  const st = {
    title: '', author: '', lang: 'all', results: null, loading: false, err: '', pair: null, langMiss: false,
    job: null            // { title, author, step, pct, msg, book, total, done, quota, cancelled, error }
  };

  /* ── little helpers ── */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function unentities(s) {
    return String(s || '').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();

  /* ── storage: the shelf is BOOKS; imported books also live in IndexedDB ── */
  const metaList = () => (ST.imported = ST.imported || []);
  function importedMeta(b) {
    return {
      id: b.id, title: b.title, author: b.author || '', source: b.source || '', lang: b.lang,
      level: b.level, ts: b.ts, sents: b.nSents || 0, done: translatedCount(b)
    };
  }
  function noteMeta(b) {
    const list = metaList(), rec = importedMeta(b), i = list.findIndex(x => x.id === b.id);
    if (i >= 0) Object.assign(list[i], rec); else list.push(rec);
    save();
  }
  async function store(b) {
    noteMeta(b);
    try { await DB.set('book:' + b.id, JSON.parse(JSON.stringify({ ...b, quiz: undefined }))); } catch (e) { /* quota */ }
  }
  async function load() {
    const keep = [];
    for (const m of metaList()) {
      if (BOOKS.some(b => b.id === m.id)) { keep.push(m); continue; }
      let b = null;
      try { b = await DB.get('book:' + m.id); } catch (e) { /* ignore */ }
      if (b && Array.isArray(b.chapters) && b.chapters.length) { BOOKS.push(b); keep.push(m); }
    }
    if (DB.db) { ST.imported = keep; save(); }   // drop index entries whose text is gone
  }
  const sentencesOfBook = b => b.chapters.reduce((n, c) => n + c.paras.reduce((k, p) => k + p.length, 0), 0);
  const translatedCount = b => b.chapters.reduce((n, c) => n + c.paras.reduce((k, p) => k + p.filter(s => s.es && s.en).length, 0), 0);
  const translatedPct = b => {
    const total = sentencesOfBook(b) || 1;
    return Math.min(100, Math.round(translatedCount(b) / total * 100));
  };

  /* ── searching the free catalogue ── */
  const junkIds = id => /^(isbn_|bwb_|trent_|synapseml_|librivox|.*_librivox$)/i.test(id);
  function orderIds(ids) {
    const rank = id => (/gut$/.test(id) ? 0 : /^(alice|synapse)/.test(id) ? 2 : 1);
    return [...new Set(ids.filter(id => typeof id === 'string' && !junkIds(id)))]
      .sort((a, b) => rank(a) - rank(b)).slice(0, 6);
  }
  /* people write "Alice por Lewis Carroll" or "Alice by Lewis Carroll": a title and its author */
  function splitBy(q) {
    const m = /\s+(?:by|por|de)\s+/i.exec(q);
    if (!m) return null;
    const title = q.slice(0, m.index).trim(), author = q.slice(m.index + m[0].length).trim();
    if (title.length < 2 || author.length < 2) return null;
    /* "cuentos de terror" is a subject, not a title and an author */
    if (author.split(/\s+/).length > 5) return null;
    return { title, author };
  }
  /* a title the way a person compares titles: no accents, no leading article, no punctuation */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^(the|a|an|el|la|los|las|un|una)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  async function catalogue(query, lang) {
    const p = new URLSearchParams({
      q: query, has_fulltext: 'true', public_scan_b: 'true', limit: '40',
      fields: 'key,title,author_name,first_publish_year,language,ia,ebook_access,page_count,public_scan_b'
    });
    if (lang !== 'all') p.set('language', lang);
    const r = await fetch(OL + '?' + p);
    if (!r.ok) throw new Error('catalogue ' + r.status);
    const j = await r.json();
    return j.docs || [];
  }
  async function search(title, author, lang) {
    let t = clean(title || ''), a = clean(author || '');
    /* the one-box habit still works: "Alicia por Lewis Carroll" is read as a title and its author */
    if (!a) { const pair = splitBy(t); if (pair) { t = pair.title; a = pair.author; } }
    st.title = t; st.author = a; st.lang = lang; st.err = ''; st.results = null; st.pair = null; st.langMiss = false;
    /* empty boxes are not a failed search: hand back the start of the sheet, ideas and all */
    if (!t && !a) {
      st.loading = false; st.jump = false; render();
      const box = document.getElementById('aoTitle');
      if (box) box.focus();
      return;
    }
    const my = ++seq;
    st.loading = true; render();
    try {
      const field = s => s.replace(/["()]/g, ' ').replace(/\s+/g, ' ').trim();
      const loose = [t, a].filter(Boolean).join(' ');
      /* both boxes filled: ask for that title by that author. Only an author: ask by author. */
      const tight = t && a ? `title:("${field(t)}") author:("${field(a)}")` : (!t && a ? `author:("${field(a)}")` : '');
      const queries = tight ? [tight, loose] : [t || loose];
      let docs = [], fielded = false;
      for (const query of queries) {
        docs = await catalogue(query, lang);
        fielded = !!(tight && query === tight);
        if (docs.length) break;
      }
      if (my !== seq) return;              // someone searched again while this was loading
      /* only say "«title» de author" when that pairing actually found the book */
      st.pair = fielded && docs.length ? { title: t, author: a } : null;
      /* rank by how much of what was typed appears in the title and the author, so the
         book asked for is not buried under look-alikes from the same catalogue */
      const qWords = norm(loose).split(' ').filter(w => w.length > 2);
      const hits = text => { const n = norm(text); return qWords.reduce((k, w) => k + (n.includes(w) ? 1 : 0), 0); };
      const seen = new Set();
      const rows = docs
        .filter(d => d && (d.ebook_access === 'public' || d.public_scan_b) && d.ia && d.ia.length)
        .map(d => ({
          key: d.key, title: d.title || 'Sin título',
          author: (d.author_name || []).slice(0, 2).join(', '),
          year: d.first_publish_year || '', pages: d.page_count || 0,
          langs: d.language || [], ids: orderIds(d.ia),
          score: hits(d.title) * 3 + hits((d.author_name || []).join(' ')) * 2
        }))
        .filter(d => d.ids.length)
        .sort((a, b) => b.score - a.score);
      /* the language chips: keep that language, but never down to an empty list */
      const want = lang && lang !== 'all' ? lang : null;
      const inLang = want ? rows.filter(d => (d.langs || []).includes(want)) : rows;
      st.langMiss = !!(want && rows.length && !inLang.length);
      st.results = (want && inLang.length ? inLang : rows).filter(d => {
        const k = norm(d.title);
        if (seen.has(k)) return false;
        seen.add(k); return true;
      }).slice(0, 20);
      if (!st.results.length) st.err = 'No free, downloadable book came back for that. Try another word or another language.';
    } catch (e) {
      if (my !== seq) return;
      st.err = navigator.onLine === false
        ? 'You are offline. Connect to the internet to search for books; after that they stay on your shelf.'
        : 'The catalogue could not be reached. Try again in a moment.';
    }
          st.loading = false; st.jump = true; render();
  }

  /* ── the text of one copy of a book ── */
  function bestTextFile(files) {
    const good = files
      .filter(f => f && /\.txt$/i.test(f.name || ''))
      .filter(f => !/(_meta|_hocr|_chocr|_scandata|_files|_djvu\.xml|_librivox|_reviews|_example)/i.test(f.name))
      .map(f => ({ name: f.name, size: +f.size || 0 }))
      .filter(f => f.size > 4000 && f.size < 3e6);
    const djvu = good.filter(f => /_djvu\.txt$/i.test(f.name)).sort((a, b) => b.size - a.size);
    if (djvu.length) return djvu[0];
    return good.sort((a, b) => b.size - a.size)[0] || null;
  }
  /* OCR of an old scan can be mostly punctuation; a real page is mostly letters and small words */
  function looksReadable(t) {
    const from = Math.floor(t.length * 0.25);
    const sample = t.slice(from, from + 4000);
    if (sample.length < 800) return false;
    const letters = (sample.match(/[\p{L}]/gu) || []).length;
    const bare = sample.replace(/\s+/g, '').length || 1;
    const words = (sample.match(/[\p{L}]{2,}/gu) || []).length;
    const tokens = sample.split(/\s+/).filter(Boolean).length || 1;
    const stops = (sample.toLowerCase().match(/\b(the|and|of|to|his|her|was|de|la|que|el|en|y|los|las|una|por)\b/g) || []).length;
    return letters / bare > 0.72 && words / tokens > 0.6 && stops / tokens > 0.02;
  }
  /* Project Gutenberg transcripts on the Archive are clean text, so look for one by title first */
  async function gutenbergCopies(doc) {
    const title = clean(doc.title).split(/[:/(]/)[0].split(/\s+/).slice(0, 6).join(' ').replace(/["]/g, '');
    if (title.length < 3) return [];
    try {
      const q = `title:("${title}") AND collection:(gutenberg)`;
      const u = 'https://archive.org/advancedsearch.php?' + new URLSearchParams({ q, rows: '8', page: '1', output: 'json' }) + '&fl%5B%5D=identifier&fl%5B%5D=language';
      const r = await fetch(u);
      if (!r.ok) return [];
      const j = await r.json();
      const docs = (j.response && j.response.docs) || [];
      const want = (doc.langs || []).includes('spa') ? 'spa' : (doc.langs || []).includes('eng') ? 'eng' : '';
      return docs.filter(d => !want || !d.language || d.language === want || d.language === 'eng' && !want).map(d => d.identifier).filter(Boolean);
    } catch (e) { return []; }
  }
  async function fetchText(doc) {
    const copies = [...(await gutenbergCopies(doc)), ...doc.ids];
    for (const id of copies) {
      let m = null;
      try {
        const r = await fetch(IA + '/metadata/' + encodeURIComponent(id));
        if (r.ok) m = await r.json();
      } catch (e) { /* try the next copy */ }
      const f = m && m.files ? bestTextFile(m.files) : null;
      if (!f) continue;
      try {
        const r = await fetch(IA + '/download/' + encodeURIComponent(id) + '/' + encodeURIComponent(f.name));
        if (!r.ok) continue;
        const t = tidy(await r.text());
        if (t.length > 3000 && looksReadable(t)) return t;
      } catch (e) { /* try the next copy */ }
    }
    return '';
  }

  /* ── text cleaning: Gutenberg wrapper, OCR line breaks, page numbers ── */
  function tidy(raw) {
    let t = String(raw || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
    const a = t.search(/\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG/i);
    const b = t.search(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG/i);
    if (a >= 0) t = t.slice(t.indexOf('\n', a) + 1);
    if (b >= 0) t = t.slice(0, Math.max(0, t.search(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG/i)));
    /* lines that are only a page number, a running head or a scanner note */
    t = t.split('\n').filter(line => {
      const l = line.trim();
      if (!l) return true;
      if (/^\d{1,4}$/.test(l)) return false;
      if (/^(digitized by|produced by|transcribed|transcriber|scanned by|www\.|http)/i.test(l)) return false;
      if (/^[-—–\s·*]+$/.test(l)) return false;
      return true;
    }).join('\n');
    /* a word broken at the end of a line */
    t = t.replace(/([a-záéíóúñüA-ZÁÉÍÓÚÑÜ])-\n([a-záéíóúñü])/g, '$1$2');
    return t.trim();
  }
  function blocksOf(text) {
    return text.split(/\n\s*\n/)
      .map(b => b.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(b => b.length > 24)
      .filter(b => !/^(índice|index|contents|tabla de contenidos)$/i.test(b));
  }
  const HEADING = /^(cap[ií]tulo|chapter|parte|part|libro|book|cuento|relato|acto|escena|poema|soneto|prólogo|prologo|prefacio|introducci[óo]n)\b/i;
  const isHeading = b => b.length < 90 && b.split(/\s+/).length <= 12 && HEADING.test(b);

  function splitSentences(text) {
    const out = [];
    let start = 0;
    const close = '»"’”\')]';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c !== '.' && c !== '!' && c !== '?' && c !== '…') continue;
      let j = i + 1;
      while (j < text.length && close.includes(text[j])) j++;
      const next = text[j];
      if (j < text.length && next !== ' ') continue;
      const seg = text.slice(start, j).trim();
      if (!seg) { start = j; continue; }
      /* do not break "Sr." or "pág." or a single initial */
      const last = (seg.match(/([A-Za-zÁÉÍÓÚÑÜáéíóúñü]+)\.$/) || [])[1];
      if (last && /^(sr|sra|srta|dr|dra|mr|mrs|ms|st|prof|etc|ej|pág|pag|cap|vol|vs|núm|num|no|s|d)$/i.test(last)) continue;
      out.push(seg);
      start = j;
      i = j - 1;
    }
    const tail = text.slice(start).trim();
    if (tail) out.push(tail);
    /* merge fragments that are too short to stand alone */
    const merged = [];
    for (const s of out) {
      const prev = merged[merged.length - 1];
      if (prev && (prev.length < 28 || /^[a-záéíóúñü]/.test(s))) merged[merged.length - 1] = prev + ' ' + s;
      else merged.push(s);
    }
    return merged.flatMap(s => (s.length > 430 ? s.match(new RegExp(`[\\s\\S]{1,400}(?:\\s|$)`, 'g')).map(x => x.trim()).filter(Boolean) : [s]));
  }
  const ES_STOP = new Set('de la que el y en los las por para con una es no se al del lo su sus como más pero este esta entre cuando muy sin sobre también'.split(' '));
  const EN_STOP = new Set('the and of to in a is that it was for with as on be this his her they you not have from at which but were'.split(' '));
  function detectLang(t) {
    const w = (t.toLowerCase().match(/[a-záéíóúñü]+/g) || []).slice(0, 1500);
    if (!w.length) return 'other';
    let es = 0, en = 0;
    for (const x of w) { if (ES_STOP.has(x)) es++; if (EN_STOP.has(x)) en++; }
    if ((es + en) / w.length < 0.03) return 'other';
    return es >= en ? 'es' : 'en';
  }
  const levelOf = avg => (avg <= 10 ? 'A1' : avg <= 15 ? 'A2' : avg <= 20 ? 'B1' : avg <= 26 ? 'B2' : 'C1');
  const MOTIFS = ['sun', 'moon', 'sea', 'tree', 'key', 'lantern', 'mountain', 'bird', 'book', 'rose', 'train', 'basket', 'compass'];

  function makeBook(doc, text) {
    const lang = detectLang(text.slice(0, 5000));
    if (lang === 'other') { const e = new Error('unsupported'); e.friendly = true; throw e; }
    const blocks = blocksOf(text);
    /* group blocks into sections, using the book's own chapter headings when it has them */
    const sections = [];
    let cur = { title: '', blocks: [] };
    for (const b of blocks) {
      if (isHeading(b)) {
        if (cur.blocks.length) sections.push(cur);
        cur = { title: b.replace(/[.:]+$/, '').trim(), blocks: [] };
      } else cur.blocks.push(b);
    }
    if (cur.blocks.length) sections.push(cur);
    if (!sections.length) sections.push({ title: '', blocks });

    let words = 0, sents = 0;
    const chapters = [];
    let n = 0;
    for (const sec of sections) {
      let bufWords = 0, chap = { title: sec.title, paras: [] };
      const flush = () => {
        if (chap.paras.length) chapters.push(chap);
        chap = { title: '', paras: [] };
        bufWords = 0;
      };
      for (const block of sec.blocks) {
        const list = splitSentences(block);
        let para = [];
        for (const s of list) {
          const w = s.split(/\s+/).length;
          const item = lang === 'es' ? { es: s, en: '' } : { es: '', en: s };
          para.push(item);
          bufWords += w; words++; sents++;
          if (para.length >= 3) { chap.paras.push(para); para = []; }
          if (bufWords >= 900) { if (para.length) { chap.paras.push(para); para = []; } flush(); n++; }
        }
        if (para.length) { chap.paras.push(para); para = []; }
      }
      if (chap.paras.length) { chap.title = chap.title || `Capítulo ${n + 1}`; chapters.push(chap); n++; }
    }
    const cleanChapters = chapters.filter(c => c.paras.length).map((c, i) => ({
      title: c.title || `Capítulo ${i + 1}`,
      titleEn: lang === 'es' ? '' : (c.title || `Chapter ${i + 1}`),
      summary: clean(c.paras[0][0].es || c.paras[0][0].en).slice(0, 140),
      paras: c.paras,
      quiz: [],
      imported: true
    }));
    if (!cleanChapters.length) { const e = new Error('empty'); e.friendly = true; throw e; }
    const avg = Math.round(words / Math.max(1, sents) * 10) / 10;
    const id = 'web-' + hash((doc.key || '') + doc.title + (doc.author || ''));
    return {
      id, title: doc.title, titleEn: lang === 'es' ? '' : doc.title,
      level: levelOf(avg), genre: lang === 'es' ? 'De internet · en español' : 'De internet · traducido al español',
      desc: `${doc.author ? doc.author + '. ' : ''}${doc.year ? doc.year + '. ' : ''}A free public-domain book from the Internet Archive, brought into your library${lang === 'es' ? '' : ' and translated into Spanish'}.`,
      cover: MOTIFS[parseInt(hash(id), 36) % MOTIFS.length],
      imported: true, lang, author: doc.author || '', source: 'Internet Archive', ts: Date.now(),
      chapters: cleanChapters
    };
  }

  /* ── translation ── */
  function chunk(s, n) {
    const out = [];
    let rest = s;
    while (rest.length > n) {
      let cut = rest.lastIndexOf(' ', n);
      if (cut < n * 0.5) cut = n;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  }
  async function mtOne(text, from, to) {
    const src = clean(text);
    if (src.length < 2) return '';
    const key = 'tr:' + hash(from + to + src);
    let hit = null;
    try { hit = await DB.get(key); } catch (e) { /* ignore */ }
    if (hit) return hit;
    let out = '';
    for (const piece of chunk(src, 440)) {
      let r = null, j = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        r = await fetch(MT + '?' + new URLSearchParams({ q: piece, langpair: from + '|' + to }));
        /* the free service asks for a pause when it is busy: back off and try again */
        if (r.ok) { j = await r.json(); break; }
        if (r.status !== 429 && r.status < 500) { const e = new Error('translate ' + r.status); throw e; }
        await wait(1500 + attempt * 2500);
      }
      if (!j) { const e = new Error('quota'); e.quota = true; e.busy = true; throw e; }
      const t = j.responseData && j.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUOTA|AVAILABLE FREE TRANSLATIONS/i.test(t)) {
        const e = new Error('quota'); e.quota = true; throw e;
      }
      out += (out ? ' ' : '') + unentities(t);
      await wait(120);
    }
    out = clean(out);
    try { DB.set(key, out); } catch (e) { /* ignore */ }
    return out;
  }
  /* One request for a whole group of sentences: the service keeps the line breaks, so the answer
     can be split again. Far fewer requests means far fewer "too many requests" refusals. */
  async function mtBatch(srcs, from, to) {
    const out = new Map();
    const groups = [];
    let cur = [], chars = 0;
    for (const raw of srcs) {
      const src = clean(raw);
      if (src.length < 2 || src.length > 420) continue;
      if (chars + src.length > 400 && cur.length) { groups.push(cur); cur = []; chars = 0; }
      cur.push(src); chars += src.length + 1;
    }
    if (cur.length) groups.push(cur);
    for (const g of groups) {
      const text = g.join('\n');
      const key = 'tb:' + hash(from + to + text);
      let hit = null;
      try { hit = await DB.get(key); } catch (e) { /* ignore */ }
      if (!hit) {
        let j = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          let r = null;
          try { r = await fetch(MT + '?' + new URLSearchParams({ q: text, langpair: from + '|' + to })); }
          catch (e) { await wait(1500 + attempt * 2000); continue; }
          if (r.ok) { j = await r.json(); break; }
          if (r.status !== 429 && r.status < 500) break;
          await wait(1500 + attempt * 2500);
        }
        const t = j && j.responseData && j.responseData.translatedText;
        if (t && !/MYMEMORY WARNING|QUOTA|AVAILABLE FREE TRANSLATIONS/i.test(t)) {
          hit = unentities(t);
          try { DB.set(key, hit); } catch (e) { /* ignore */ }
        }
      }
      if (hit) {
        const parts = String(hit).split('\n').map(x => x.trim());
        if (parts.length === g.length) g.forEach((src, i) => { if (parts[i]) out.set(src, parts[i]); });
      }
      await wait(150);
    }
    return out;
  }
  function untranslated(book) {
    const out = [];
    for (const c of book.chapters) for (const p of c.paras) for (const s of p) if (!s.es || !s.en) out.push(s);
    return out;
  }
  /* translate a handful of sentences (the page being read) and let the reader redraw */
  async function warmPage(book, page) {
    if (busy.running || !navigator.onLine) return;
    const list = page.flat().filter(s => !s.es || !s.en).slice(0, 8);
    if (!list.length) return;
    busy.running = true;
    let got = 0;
    try {
      /* a page is one request, not eight */
      const toEs = !list[0].es;
      const group = list.filter(s => (!s.es) === toEs);
      const res = await mtBatch(group.map(s => s.es || s.en), toEs ? 'en' : 'es', toEs ? 'es' : 'en');
      for (const s of group) {
        const out = res.get(clean(s.es || s.en));
        if (out) { if (toEs) s.es = out; else s.en = out; got++; }
      }
    } catch (e) { /* offline, quota or a hiccup: the page keeps what it has */ }
    busy.running = false;
    if (got) {
      await store(book);
      if (typeof Reader !== 'undefined' && Reader.R && Reader.R.book === book.id) Reader.redraw();
    }
  }
  async function translateBook(book, job) {
    const queue = untranslated(book);
    job.total = queue.length;
    job.done = 0;
    job.pct = job.total ? 0 : 100;
    if (!job.total) return;
    const limit = job.limit || BATCH;
    let i = 0, sinceStore = 0;
    while (i < queue.length && !job.cancelled && job.done < limit) {
      const toEs = !queue[i].es;
      const from = toEs ? 'en' : 'es', to = toEs ? 'es' : 'en';
      /* a group of sentences going the same way, about one request's worth */
      const group = [];
      let chars = 0;
      while (i < queue.length && group.length < 12 && job.done + group.length < limit) {
        const s = queue[i];
        if ((!s.es) !== toEs) break;
        const src = clean(s.es || s.en);
        if (chars + src.length > 400 && group.length) break;
        group.push(s); chars += src.length + 1; i++;
      }
      if (!group.length) { i++; continue; }
      let res = new Map();
      try { res = await mtBatch(group.map(s => s.es || s.en), from, to); } catch (e) { /* handled below */ }
      let got = 0;
      for (const s of group) {
        const out = res.get(clean(s.es || s.en));
        if (out) { if (toEs) s.es = out; else s.en = out; job.done++; got++; }
      }
      /* anything the batch did not come back with is tried on its own */
      for (const s of group) {
        if (res.get(clean(s.es || s.en))) continue;
        try {
          const out = await mtOne(s.es || s.en, from, to);
          if (out) { if (toEs) s.es = out; else s.en = out; job.done++; got++; }
        } catch (e) { /* leave it for the next run */ }
      }
      if (!got) { job.quota = true; break; }      // the service refused the whole group
      sinceStore += group.length;
      job.pct = Math.min(100, Math.round((job.base + job.done) / (job.all || job.total) * 100));
      renderJob();
      if (sinceStore >= 24) { sinceStore = 0; await store(book); }
      await wait(80);
    }
    job.pct = Math.min(100, Math.round((job.base + job.done) / (job.all || job.total || 1) * 100));
    job.more = job.done < job.total;
    await store(book);
  }
  let jobChain = Promise.resolve();
  function startJob(book, limit) {
    if (busy.running) { toast('Ya hay un libro traduciéndose.'); return; }
    busy.running = true;
    const base = translatedCount(book), all = sentencesOfBook(book);
    const job = {
      book, title: book.title, author: book.author || '', step: 'translate', msg: '',
      pct: all ? Math.round(base / all * 100) : 0, base, all, done: 0, total: 0, limit,
      cancelled: false, quota: false, more: false
    };
    st.job = job;
    render();
    jobChain = translateBook(book, job)
      .catch(e => { job.error = e && e.message || 'Translation stopped.'; })
      .then(() => {
        busy.running = false;
        job.step = 'done';
        job.msg = job.quota
          ? 'El servicio gratuito de traducción está pidiendo una pausa (o ha llegado a su límite de hoy). El libro ya está en tu estantería; sigue más tarde con “Continuar traduciendo”.'
          : job.cancelled ? 'Traducción detenida. El libro ya está en tu estantería.'
            : job.more ? 'Las primeras páginas ya están en español. El libro está en tu estantería: cada página se traduce sola al abrirla, y puedes traducir el resto de una vez cuando quieras.'
              : '';
        if (st.job === job) render();
        if (currentRoute === 'library') renderLibrary();
        setTimeout(() => { if (currentRoute === 'book') renderBook(book.id); }, 10);
      });
  }
  async function resume(id) {
    const book = BOOKS.find(b => b.id === id);
    if (!book) return;
    if (busy.running) { toast('Espera a que termine la traducción en curso.'); return; }
    const done = translatedCount(book), total = sentencesOfBook(book);
    if (done >= total) { toast('Este libro ya está traducido.'); return; }
    openSheet('', 'tall');
    startJob(book);
  }

  /* ── adding a search result ── */
  async function add(i) {
    const doc = st.results && st.results[i];
    if (!doc) return;
    if (busy.running) { toast('Ya hay un libro traduciéndose.'); return; }
    st.job = { step: 'download', title: doc.title, author: doc.author, pct: 0, msg: 'Descargando el texto…' };
    render();
    try {
      const text = await fetchText(doc);
      if (!text || text.length < 3000) throw Object.assign(new Error('notext'), { friendly: true });
      st.job = { step: 'prepare', title: doc.title, author: doc.author, pct: 0, msg: 'Preparando los capítulos…' };
      render();
      const book = makeBook(doc, text);
      if (BOOKS.some(b => b.id === book.id)) {
        st.job = { step: 'error', title: doc.title, msg: 'Ya tienes este libro en la biblioteca.' };
        render(); return;
      }
      BOOKS.push(book);
      finalizeBooks();
      await store(book);
      /* translate the first chapter now, so there is something to read at once */
      startJob(book, sentencesOfBook({ chapters: [book.chapters[0]] }));
      toast(`“${book.title}” está en tu estantería.`, 4000);
      if (currentRoute === 'library') renderLibrary();
    } catch (e) {
      st.job = {
        step: 'error', title: doc.title,
        msg: e && e.message === 'unsupported'
          ? 'Ese libro no está en inglés ni en español, así que no se puede convertir. Prueba con otro.'
          : e && e.friendly
            ? 'No se encontró un texto legible de este libro en Internet Archive. Prueba con otra edición o con otro libro.'
            : 'No se pudo descargar el texto. Comprueba la conexión e inténtalo otra vez.'
      };
      render();
    }
  }

  async function remove(id) {
    const book = BOOKS.find(b => b.id === id);
    if (!book) return;
    if (!(await confirmBox(`Quitar “${book.title}” de tu biblioteca? Se borra el texto descargado y tu progreso en él.`, 'Quitar', 'Cancelar'))) return;
    const i = BOOKS.indexOf(book);
    if (i >= 0) BOOKS.splice(i, 1);
    ST.imported = metaList().filter(m => m.id !== id);
    delete ST.progress[id]; delete ST.saved[id];
    ST.recent = ST.recent.filter(x => x !== id);
    ST.bookmarks = ST.bookmarks.filter(b => b.book !== id);
    save();
    try { await DB.set('book:' + id, null); } catch (e) { /* ignore */ }
    toast('Libro quitado de la biblioteca');
    go('/library');
  }

  /* ── the sheet ── */
  function sheetOpen() {
    const w = document.getElementById('sheetWrap');
    /* the panel is really there as soon as hidden is cleared; its "open" class only arrives a
       frame later for the slide-in, and waiting for it drew a freshly opened sheet blank */
    return !!w && !w.hidden;
  }
  function renderJob() {
    const j = st.job;
    if (!j) return;
    const host = document.getElementById('aoJob');
    if (!host) return;
    const pct = j.pct || 0;
    host.innerHTML = `
      <h3 class="h3">${esc(j.title || '')}</h3>
      ${j.author ? `<p class="small">${esc(j.author)}</p>` : ''}
      <div class="bar"><i style="width:${pct}%"></i></div>
      <p class="small">${esc(j.step === 'translate' ? `Traduciendo · ${j.done || 0} de ${j.total || 0} frases · ${pct}% del libro`
        : j.step === 'done' ? `Traducción al ${pct}% del libro` : j.msg || '')}</p>
      ${j.step === 'translate' && j.msg ? `<p class="small">${esc(j.msg)}</p>` : ''}
      ${j.step === 'done' && j.msg ? `<p class="small">${esc(j.msg)}</p>` : ''}
      <div class="row wrap">
        ${j.book ? `<a class="btn primary" href="#/book/${j.book.id}" data-act="aoClose">Abrir el libro</a>` : ''}
        ${j.step === 'translate' ? `<button class="btn ghost" data-act="aoStop">Detener</button>` : ''}
        ${j.step === 'done' && j.book && translatedPct(j.book) < 100 ? `<button class="btn gold" data-act="aoResume" data-b="${j.book.id}">Continuar traduciendo</button>` : ''}
        <button class="btn ghost" data-act="aoBack">Buscar otro</button>
      </div>`;
  }
  function render() {
    if (!sheetOpen()) return;
    if (st.job) {
      const j = st.job;
      const head = `<div class="shead"><span class="label">De internet</span><button class="x" data-act="closeSheet" aria-label="Cerrar">✕</button></div>`;
      const html = j.step === 'error'
        ? `${head}<div class="ao-job"><h3 class="h3">${esc(j.title || '')}</h3><p class="small">${esc(j.msg || '')}</p><div class="row"><button class="btn primary" data-act="aoBack">Buscar otro libro</button></div></div>`
        : `${head}<div class="ao-job" id="aoJob">${j.step === 'download' || j.step === 'prepare'
          ? `<h3 class="h3">${esc(j.title || '')}</h3><p class="small">${esc(j.msg || 'Un momento…')}</p><div class="bar"><i class="indet"></i></div>`
          : ''}</div>`;
      const sheet = document.getElementById('sheet');
      sheet.innerHTML = html;
      if (j.step === 'translate' || j.step === 'done') renderJob();
      return;
    }
    const searched = st.results !== null;
    /* a re-render must not eat what is being typed, or close the phone keyboard */
    const beforeT = document.getElementById('aoTitle'), beforeA = document.getElementById('aoAuthor');
    const typedT = beforeT ? beforeT.value : null, typedA = beforeA ? beforeA.value : null;
    const focusedId = document.activeElement ? document.activeElement.id : '';
    const hadFocus = focusedId === 'aoTitle' || focusedId === 'aoAuthor';
    const caret = hadFocus && document.activeElement.selectionStart != null ? document.activeElement.selectionStart : null;
    const html = `<div class="shead"><span class="label">De internet</span><button class="x" data-act="closeSheet" aria-label="Cerrar">✕</button></div>
      ${searched ? '' : `<h2 class="h3">Add a free book from the internet</h2>
      <p class="small">Free, legal, public-domain books from Open Library and the Internet Archive. English books are translated into Spanish sentence by sentence; books already in Spanish get an English line so you can still check yourself. Put the book's name in the first box and its creator in the second; either one on its own works too.</p>`}
      <form class="ao-form" id="aoForm">
        <input class="field" id="aoTitle" type="search" value="${esc(st.title)}" placeholder="Título del libro…" aria-label="Book name" autocomplete="off">
        <input class="field" id="aoAuthor" type="search" value="${esc(st.author)}" placeholder="Autor o creador…" aria-label="Creator name" autocomplete="off">
        <button class="btn primary" type="submit">Buscar</button>
      </form>
      <div class="chips">${LANGS.map(([v, l]) => `<button class="chip${st.lang === v ? ' on' : ''}" data-act="aoLang" data-v="${v}">${l}</button>`).join('')}</div>
      ${st.loading ? '<p class="small">Buscando en el catálogo…</p>' : ''}
      ${st.results === null ? `<div class="chips"><button class="chip alt" data-act="aoTry" data-q="cuentos">cuentos</button><button class="chip alt" data-act="aoTry" data-q="fábulas">fábulas</button><button class="chip alt" data-act="aoTry" data-q="aventuras">aventuras</button><button class="chip alt" data-act="aoTry" data-q="poesía">poesía</button><button class="chip alt" data-act="aoTry" data-q="misterio">misterio</button></div>` : ''}
      ${st.err ? `<p class="note">${esc(st.err)}</p>` : ''}
      ${st.langMiss && st.results && st.results.length ? '<p class="small">No free book in that language came back, so the rest of the catalogue is shown.</p>' : ''}
      ${st.results && st.results.length && st.pair ? `<p class="small">${st.pair.title ? `Buscando «${esc(st.pair.title)}» de ${esc(st.pair.author)}.` : `Libros de ${esc(st.pair.author)}.`}</p>` : ''}
      ${st.results && st.results.length ? `<div class="ao-list">${st.results.map((d, i) => `<div class="ao-row">
          <div class="ao-t"><b>${esc(d.title)}</b><small>${esc(d.author || 'Anónimo')}${d.year ? ' · ' + d.year : ''}${d.pages ? ' · ' + d.pages + ' págs.' : ''}</small></div>
          <button class="btn gold sm" data-act="aoAdd" data-i="${i}">Añadir y traducir</button>
        </div>`).join('')}</div>` : ''}
      ${st.results && !st.results.length && !st.err ? '<p class="small">Escribe un título, un autor o una palabra para empezar.</p>' : ''}`;
    const sheet = document.getElementById('sheet');
    sheet.innerHTML = html;
    const tbox = document.getElementById('aoTitle'), abox = document.getElementById('aoAuthor');
    if (tbox) { if (typedT !== null && typedT !== shownT) tbox.value = typedT; shownT = tbox.value; }
    if (abox) { if (typedA !== null && typedA !== shownA) abox.value = typedA; shownA = abox.value; }
    if (hadFocus) {
      const back = document.getElementById(focusedId);
      if (back) { back.focus(); if (caret != null) { try { back.setSelectionRange(caret, caret); } catch (e) { /* some inputs refuse */ } } }
    }
    const f = document.getElementById('aoForm');
    if (f) f.addEventListener('submit', e => {
      e.preventDefault();
      const t = document.getElementById('aoTitle'), a = document.getElementById('aoAuthor');
      search(t ? t.value : '', a ? a.value : '', st.lang);
    });
    /* a new list of results should be on screen at once, not below the search box */
    if (st.jump) {
      st.jump = false;
      const list = sheet.querySelector('.ao-list');
      requestAnimationFrame(() => { if (list) sheet.scrollTop = Math.max(0, list.offsetTop - 52); });
    }
  }

  function open(title, author) {
    st.job = null;
    st.err = '';
    openSheet('', 'tall');
    const t = clean(title || ''), a = clean(author || '');
    if (t || a) search(t, a, st.lang);
    else { st.title = ''; st.author = ''; st.results = null; render(); }
  }

  return {
    open, search, add, remove, resume, load, render, renderJob, warmPage, untranslated, st,
    /* one word, for the reader's word panel when the offline dictionary is missing it */
    gloss: (word, from, to) => mtOne(word, from, to),
    translatedPct, translatedCount, sentencesOfBook, cancel: () => { if (st.job) st.job.cancelled = true; }
  };
})();

/* ── actions (the app has one delegated click handler) ── */
ACT.aoOpen = () => Online.open('', '');
ACT.aoBack = () => { Online.cancel(); Online.st.job = null; Online.st.results = null; Online.st.err = ''; Online.st.title = ''; Online.st.author = ''; Online.render(); };
ACT.aoLang = el => { Online.st.lang = el.dataset.v; if (Online.st.title || Online.st.author) Online.search(Online.st.title, Online.st.author, el.dataset.v); else Online.render(); };
ACT.aoTry = el => { Online.st.title = el.dataset.q; Online.st.author = ''; Online.search(el.dataset.q, '', Online.st.lang); };
ACT.aoAdd = el => Online.add(+el.dataset.i);
ACT.aoStop = () => { Online.cancel(); toast('Parando después de la frase actual…'); };
ACT.aoResume = el => Online.resume(el.dataset.b);
ACT.aoRemove = el => Online.remove(el.dataset.b);
ACT.aoClose = () => closeSheet();
