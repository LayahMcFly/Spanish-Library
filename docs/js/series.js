'use strict';
/* ───────────── series: slow Spanish stories, one chapter per animated episode ───────────── */
const Series = (() => {
  const STORY = {
    book: 'rosas', no: 1,
    title: 'La familia del reino de las rosas',
    titleEn: 'The Family of the Kingdom of Roses',
    bg: c => `img/series/bg-${c + 1}.jpg`
  };
  const book = () => BOOKS.find(b => b.id === STORY.book);
  const chOf = c => { const b = book(); return b && b.chapters[c]; };
  const sentsOf = c => { const ch = chOf(c); return ch ? ch.paras.flat() : []; };
  const watched = c => !!(ST.eps && ST.eps[STORY.book + ':' + c]);
  const quizOf = c => { const pr = ST.progress[STORY.book]; return (pr && pr.chapters && pr.chapters[c]) || {}; };
  const mins = n => Math.max(1, Math.round(n * 5 / 60));

  /* ───────────── the cast ─────────────
     The characters are drawn here, not painted into the backdrops, so they are the same
     people in every episode: same face, same clothes, same colours. Feet sit at y = 0. */
  const PAL = {
    isabella: { skin: '#f4cba8', hair: '#91462c', cloth: '#c05469', cloth2: '#a8435a', trim: '#f2e3bf', legs: '#f4cba8', type: 'dress', crown: true, hairStyle: 'long' },
    alejandro: { skin: '#eec19c', hair: '#4a2d20', cloth: '#6f2033', cloth2: '#5f1a2b', belt: '#c9a24d', trim: '#e7c884', legs: '#4a3a34', type: 'tunic', crown: true, hairStyle: 'short', cape: true, beard: true },
    emilia: { skin: '#f4cba8', hair: '#2f2320', cloth: '#4f7f78', cloth2: '#3d6a63', trim: '#f3e6c8', legs: '#f4cba8', type: 'dress', hairStyle: 'braids', apron: true },
    lucas: { skin: '#f0c39c', hair: '#2f2320', cloth: '#e9d9bb', cloth2: '#8a5a3a', trim: '#8a5a3a', legs: '#4a3a34', type: 'tunic', hairStyle: 'short' },
    ricardo: { skin: '#e8bda0', hair: '#9d9d9d', cloth: '#3a3340', cloth2: '#241f2b', trim: '#c9a24d', legs: '#241f2b', type: 'tunic', hairStyle: 'short', cape: true, collar: true, beard: true }
  };
  const INK = '#3a2018';

  function actor(id, x, s, delay) {
    const p = PAL[id]; if (!p) return '';
    const dress = p.type === 'dress';
    /* hair behind the head, hair falling over the shoulders in front, and a fringe */
    const hairBack = p.hairStyle === 'long' ? `<ellipse cx="0" cy="-150" rx="28" ry="31" fill="${p.hair}"/>` : '';
    const hairOver = p.hairStyle === 'long'
      ? `<path d="M-27 -160 q-6 34 -3 56 q6 4 12 0 q-4 -26 1 -52 z" fill="${p.hair}"/><path d="M27 -160 q6 34 3 56 q-6 4 -12 0 q4 -26 -1 -52 z" fill="${p.hair}"/>`
      : p.hairStyle === 'braids'
        ? `<rect x="-36" y="-150" width="12" height="46" rx="6" fill="${p.hair}" stroke="${INK}" stroke-width="1.5"/><rect x="24" y="-150" width="12" height="46" rx="6" fill="${p.hair}" stroke="${INK}" stroke-width="1.5"/>`
        : '';
    const hairFront = `<path d="M-25 -151 a25 26 0 0 1 50 0 q-8 -6 -25 -6 q-17 0 -25 6 z" fill="${p.hair}" stroke="${INK}" stroke-width="2"/>`;
    const beard = p.beard ? `<path d="M-15 -138 q15 17 30 0 q-3 17 -15 17 q-12 0 -15 -17 z" fill="${p.hair}" stroke="${INK}" stroke-width="1.5"/>` : '';
    const cape = p.cape ? `<path d="M-30 -126 q-16 60 -18 122 h96 q-2 -62 -18 -122 z" fill="${p.cloth2}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : '';
    const body = dress
      ? `<path d="M-30 -34 L30 -34 L24 -124 L-24 -124 Z" fill="${p.cloth}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        (p.apron ? `<path d="M-15 -34 L15 -34 L10 -90 L-10 -90 Z" fill="#f7ecd6" stroke="${INK}" stroke-width="2"/>` : '')
      : `<rect x="-24" y="-124" width="48" height="90" rx="9" fill="${p.cloth}" stroke="${INK}" stroke-width="3"/>` +
        `<rect x="-25" y="-72" width="50" height="10" rx="3" fill="${p.belt || p.cloth2}"/>` +
        (p.collar ? `<path d="M-20 -124 l20 16 l20 -16 z" fill="${p.cloth2}" stroke="${INK}" stroke-width="2"/>` : '');
    const legs = dress ? '' :
      `<rect x="-16" y="-40" width="13" height="38" rx="6" fill="${p.legs}" stroke="${INK}" stroke-width="2.5"/>` +
      `<rect x="3" y="-40" width="13" height="38" rx="6" fill="${p.legs}" stroke="${INK}" stroke-width="2.5"/>`;
    const crown = p.crown
      ? `<path d="M-17 -182 l0 -12 l8 7 l9 -13 l9 13 l8 -7 l0 12 z" fill="${p.trim}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
      : '';
    return `<g class="actor" data-id="${id}" style="--d:${delay}s" transform="translate(${x},212) scale(${s})">
      <ellipse class="act-shadow" cx="2" cy="2" rx="40" ry="8"/>
      <g class="act-bob" style="animation-delay:${delay}s">
        ${cape}
        ${hairBack}
        ${body}
        ${hairOver}
        ${legs}
        <ellipse cx="-13" cy="0" rx="13" ry="6" fill="${INK}"/><ellipse cx="13" cy="0" rx="13" ry="6" fill="${INK}"/>
        <g class="act-arm act-arm-l"><rect x="-38" y="-118" width="13" height="56" rx="6.5" fill="${p.cloth}" stroke="${INK}" stroke-width="2.5"/></g>
        <g class="act-arm act-arm-r"><rect x="25" y="-118" width="13" height="56" rx="6.5" fill="${p.cloth}" stroke="${INK}" stroke-width="2.5"/></g>
        <g class="act-head">
          <circle cx="0" cy="-150" r="25" fill="${p.skin}" stroke="${INK}" stroke-width="3"/>
          ${hairFront}
          <g class="act-eyes"><ellipse cx="-9" cy="-153" rx="3" ry="4.2" fill="${INK}"/><ellipse cx="9" cy="-153" rx="3" ry="4.2" fill="${INK}"/></g>
          ${beard}
          <ellipse class="act-mouth" cx="0" cy="-134" rx="5" ry="2.8" fill="${INK}"/>
          ${crown}
        </g>
      </g>
    </g>`;
  }

  /* who stands in each episode, and where (0–400 across the stage) */
  const PLAN = [
    [['isabella', 146, .72], ['alejandro', 252, .74]],
    [['isabella', 134, .7], ['emilia', 272, .58]],
    [['isabella', 108, .7], ['emilia', 206, .58], ['lucas', 302, .58]],
    [['alejandro', 124, .74], ['emilia', 214, .58], ['lucas', 302, .58]],
    [['alejandro', 92, .72], ['isabella', 168, .7], ['emilia', 246, .58], ['lucas', 324, .58]],
    [['emilia', 146, .6], ['lucas', 262, .6]],
    [['emilia', 136, .6], ['lucas', 256, .6]],
    [['alejandro', 84, .72], ['isabella', 154, .7], ['emilia', 230, .58], ['lucas', 314, .58]],
    [['alejandro', 136, .73], ['ricardo', 260, .74]],
    [['alejandro', 128, .72], ['isabella', 218, .7], ['emilia', 300, .58]],
    [['alejandro', 104, .72], ['ricardo', 196, .73], ['isabella', 290, .7]],
    [['alejandro', 78, .72], ['isabella', 146, .7], ['emilia', 214, .58], ['lucas', 282, .58], ['ricardo', 346, .7]]
  ];
  const castHTML = c => `<svg class="epcast" viewBox="0 0 400 225" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${(PLAN[c] || PLAN[0]).map(([id, x, s], i) => actor(id, x, s, (i * 0.7).toFixed(1))).join('')}</svg>`;

  /* ───────────── the player ───────────── */
  const P = { c: 0, i: 0, list: [], playing: false, timer: null, speakOn: ST.seriesVoice !== false };

  function stop() {
    if (P.timer) { clearTimeout(P.timer); P.timer = null; }
    P.playing = false;
    muteSpeech();
  }
  const muteSpeech = () => { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  /* leaving the section silences the narration, so it never talks over another screen */
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/series')) stop(); });

  function say(text) {
    if (!P.speakOn || !text || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      const v = typeof spanishVoice === 'function' ? spanishVoice() : null;
      if (v) u.voice = v;
      u.rate = Math.min(1, Math.max(0.5, S.rate || 0.8));   // the same slow rate the books use
      speechSynthesis.speak(u);
    } catch (e) { /* a phone without speech keeps the episode silent instead of breaking it */ }
  }

  /* the character who is "talking" changes with each sentence, so the scene feels alive */
  function speaker() {
    const plan = PLAN[P.c] || PLAN[0];
    $$('.epcast .actor').forEach(a => a.classList.remove('talking'));
    if (!plan.length) return;
    const el = $(`.epcast .actor[data-id="${plan[P.i % plan.length][0]}"]`);
    if (el) el.classList.add('talking');
  }

  function paint() {
    const s = P.list[P.i]; if (!s) return;
    const big = $('#epBig'), second = $('#epSecond');
    if (!big) return;
    big.textContent = S.lang === 'en' ? s.en : s.es;
    second.textContent = S.lang === 'en' ? s.es : s.en;
    $('#epProg').style.width = Math.round((P.i + 1) / P.list.length * 100) + '%';
    $('.eppos').textContent = `Sentence ${P.i + 1} of ${P.list.length} · Episode ${P.c + 1} of ${book().chapters.length}`;
    $('#epPlayBtn').textContent = P.playing ? 'Pause' : 'Play';
    $('[data-act="epPrev"]').disabled = P.i === 0;
    speaker();
  }

  function tick() {
    if (!P.playing) return;
    const s = P.list[P.i]; if (!s) return end();
    say(s.es);
    const words = s.es.split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2400, 800 + words * 480);       // slow on purpose: a reader can follow every word
    P.timer = setTimeout(() => {
      if (!P.playing) return;
      P.i++;
      if (P.i >= P.list.length) return end();
      paint(); tick();
    }, dur);
  }
  function play() {
    if (P.playing || !P.list.length) return;
    if (P.i >= P.list.length) P.i = 0;
    P.playing = true; paint(); tick();
  }
  function pause() { stop(); paint(); }

  function episode(bid, c) {
    stop();
    P.c = Math.max(0, +c || 0); P.i = 0;
    P.list = sentsOf(P.c);
    if (!P.list.length) return go('/series');
    const ch = chOf(P.c);
    setMain(`<section class="ep">
      <div class="epbar"><a class="iconbtn" href="#/series" aria-label="Back to series">‹</a>
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.title)} · ${esc(ch.titleEn)}</span></div>
        <button class="iconbtn" data-act="epSound" aria-label="${P.speakOn ? 'Mute the narration' : 'Turn the narration on'}" aria-pressed="${P.speakOn}">${P.speakOn ? '🔊' : '🔇'}</button></div>
      <div class="epstage epfilm">
        <img class="epbg" src="${STORY.bg(P.c)}" alt="">
        ${castHTML(P.c)}
        <div class="eppetals" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="epbar-prog"><i id="epProg" style="width:0"></i></div>
      </div>
      <div class="eptext"><p class="epbig" id="epBig" aria-live="polite"></p><p class="epsecond" id="epSecond"></p></div>
      <div class="epnav"><button class="btn ghost" data-act="epPrev" disabled>‹ Back</button>
        <button class="btn primary big" data-act="epPlay" id="epPlayBtn">Pause</button>
        <button class="btn ghost" data-act="epNext">Next ›</button></div>
      <p class="small eppos"></p>
      <p class="small center muted">Slow Spanish, one sentence at a time. The chapter quiz comes at the end of the episode.</p>
    </section>`);
    P.playing = true; P.i = 0; paint(); tick();
  }

  function end() {
    stop();
    ST.eps = ST.eps || {}; ST.eps[STORY.book + ':' + P.c] = Date.now(); save();
    const b = book(), ch = chOf(P.c), last = P.c >= b.chapters.length - 1, q = quizOf(P.c);
    setMain(`<section class="ep epend">
      <div class="epbar"><a class="iconbtn" href="#/series" aria-label="Back to series">‹</a>
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.titleEn)}</span></div><span class="lvl">${mins(P.list.length)} min</span></div>
      <div class="epstage"><img class="epbg" src="${STORY.bg(P.c)}" alt=""></div>
      <div class="qcard center">${ORNAMENT}<span class="label">Episodio ${P.c + 1} · fin</span><h1>Fin del episodio</h1>
        <p class="sub">${esc(ch.titleEn)} — watched to the end.</p>
        ${q.done ? `<p class="okline">Quiz done · best score ${q.best}%</p>` : `<p class="small">The quiz for this chapter comes now: it is what unlocks episode ${P.c + 2}.</p>`}
        <div class="stack">
          <a class="btn primary big" href="#/quiz/${STORY.book}/${P.c}">${q.done ? 'Retake the quiz' : 'Take the quiz'}</a>
          <a class="btn gold big" href="${last ? '#/library' : `#/series/${STORY.book}/${P.c + 1}`}">${last ? 'Read the book again' : 'Next episode →'}</a>
          <button class="btn ghost" data-act="epReplay">Watch this episode again</button>
          <a class="btn ghost" href="#/series">All episodes</a></div></div></section>`);
  }

  ACT.epPlay = () => { P.playing ? pause() : play(); };
  /* stepping by hand pauses the player and speaks the sentence you landed on */
  const step = d => {
    stop();
    if (P.i + d >= P.list.length) return end();
    P.i = Math.max(0, P.i + d);
    paint(); say(P.list[P.i].es);
  };
  ACT.epNext = () => step(1);
  ACT.epPrev = () => step(-1);
  ACT.epSound = el => {
    P.speakOn = !P.speakOn; ST.seriesVoice = P.speakOn; save();
    el.textContent = P.speakOn ? '🔊' : '🔇';
    el.setAttribute('aria-pressed', P.speakOn);
    el.setAttribute('aria-label', P.speakOn ? 'Mute the narration' : 'Turn the narration on');
    if (P.speakOn) say(P.list[P.i] && P.list[P.i].es); else muteSpeech();
  };
  ACT.epReplay = () => episode(STORY.book, P.c);

  /* ───────────── the section: the story, then its episodes ───────────── */
  function render() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    setMain(`<section class="series">
      <header class="shead2"><div class="label">En vídeo</div><h1>Series</h1><p class="sub">Slow Spanish stories told as short animated episodes. One chapter is one episode, and the quiz waits at the end of it.</p></header>
      <article class="sfeature"><a class="sfart" href="#/series/${STORY.book}/0" aria-label="Play episode 1"><img src="${STORY.bg(0)}" alt=""><span class="splay" aria-hidden="true">▶</span></a>
        <div class="sfbody"><span class="label">Historia ${STORY.no}</span><h2>${esc(STORY.title)}</h2><p class="small">${esc(STORY.titleEn)}</p>
          <p class="small">${eps.length} episodes · ${seen} watched · ${mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0))} min in all</p>
          <div class="bar"><i style="width:${Math.round(seen / eps.length * 100)}%"></i></div>
          <a class="btn primary" href="#/series/${STORY.book}/0">${seen ? 'Keep watching' : 'Start episode 1'}</a></div></article>
      <h2 class="h2">Episodes</h2>
      <ol class="eplist">${eps.map((ch, i) => {
        const q = quizOf(i), w = watched(i), n = sentsOf(i).length;
        const stat = q.done ? `<span class="stat st-learned">Quiz ${q.best}%</span>` : w ? '<span class="stat st-review">Watched</span>' : '<span class="stat st-new">New</span>';
        return `<li><a href="#/series/${STORY.book}/${i}"><img src="${STORY.bg(i)}" alt="" loading="lazy"><span class="epno">${i + 1}</span><span class="ept"><b>${esc(ch.title)}</b><i>${esc(ch.titleEn)}</i><small>${n} sentences · ~${mins(n)} min · quiz at the end</small></span>${stat}</a></li>`;
      }).join('')}</ol>
      <div class="note left"><span class="label">More series</span><p>This is the first one. Each story becomes a series once its episodes and pictures are ready.</p></div>
    </section>`);
  }

  return { render, episode, stop };
})();
Routes.series = (b, c) => (b ? Series.episode(b, +c || 0) : Series.render());
