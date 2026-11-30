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
    mouth(false);
  }
  const muteSpeech = () => { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  /* leaving the section silences the narration, so it never talks over another screen */
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/series')) stop(); });

  /* the mouth only moves while the voice is actually speaking, and it is the character
     standing in for the current line who moves it */
  function mouth(on) {
    const plan = PLAN[P.c] || PLAN[0];
    $$('.epcast .actor').forEach(a => a.classList.remove('talking'));
    if (!on || !plan.length) return;
    const el = $(`.epcast .actor[data-id="${plan[P.i % plan.length][0]}"]`);
    if (el) el.classList.add('talking');
  }

  /* speaks one sentence and reports back when the sound really starts and stops */
  function speakSentence(text, onStart, onEnd) {
    if (!P.speakOn || !text || !('speechSynthesis' in window)) return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      const v = typeof spanishVoice === 'function' ? spanishVoice() : null;
      if (v) u.voice = v;
      u.rate = Math.min(1, Math.max(0.5, S.rate || 0.8));   // the same slow rate the books use
      u.onstart = () => { if (P.speakOn) onStart && onStart(); };
      u.onend = () => { onEnd && onEnd(); };
      u.onerror = () => { onEnd && onEnd(); };
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }   // a phone without speech keeps the episode silent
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
    mouth(false);
  }

  function tick() {
    if (!P.playing) return;
    const s = P.list[P.i]; if (!s) return end();
    const words = s.es.split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2400, 800 + words * 480);       // slower than speech, so a reader can follow
    let done = false;
    const next = () => {
      if (done) return; done = true;
      if (P.timer) { clearTimeout(P.timer); P.timer = null; }
      mouth(false);
      if (!P.playing) return;
      P.i++;
      if (P.i >= P.list.length) return end();
      paint(); tick();
    };
    let started = false;
    const byClock = () => { P.timer = setTimeout(next, dur); };
    const speaking = speakSentence(s.es,
      () => { started = true; if (P.timer) clearTimeout(P.timer); mouth(true); P.timer = setTimeout(next, Math.max(9000, dur * 3)); },
      () => {
        mouth(false);
        if (!started) return;                        // it failed before saying anything
        if (P.timer) clearTimeout(P.timer);
        P.timer = setTimeout(next, 650);             // the line is done: a short beat, then on
      });
    if (!speaking) { byClock(); return; }           // muted, or no speech on this phone
    /* a device whose engine never starts should read at reading pace, not freeze */
    P.timer = setTimeout(() => {
      if (started) return;
      muteSpeech();
      byClock();
    }, 1800);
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
    paint();
    speakSentence(P.list[P.i].es, () => mouth(true), () => mouth(false));
  };
  ACT.epNext = () => step(1);
  ACT.epPrev = () => step(-1);
  ACT.epSound = el => {
    P.speakOn = !P.speakOn; ST.seriesVoice = P.speakOn; save();
    el.textContent = P.speakOn ? '🔊' : '🔇';
    el.setAttribute('aria-pressed', P.speakOn);
    el.setAttribute('aria-label', P.speakOn ? 'Mute the narration' : 'Turn the narration on');
    if (P.speakOn) speakSentence(P.list[P.i] && P.list[P.i].es, () => mouth(true), () => mouth(false));
    else muteSpeech();
  };
  ACT.epReplay = () => episode(STORY.book, P.c);

  /* ───────────── the section: a streaming-style hub for the story ───────────── */
  function render() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    const totalMin = mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0));
    const nextIdx = Math.max(0, eps.findIndex((_, i) => !watched(i)));
    const resume = seen ? nextIdx : 0;
    const upNext = eps.map((ch, i) => ({ ch, i })).filter(x => !watched(x.i) && x.i > resume).slice(0, 4);
    setMain(`<section class="series nf">
      <div class="nfhero"><img src="${STORY.bg(resume)}" alt="">
        <div class="nfheroin">
          <span class="nfkicker">Serie original · Slow Spanish</span>
          <h1>${esc(STORY.title)}</h1>
          <p class="nfen">${esc(STORY.titleEn)}</p>
          <div class="nfmeta"><span class="nfa">A1–A2</span><span>${eps.length} episodios</span><span>${totalMin} min</span><span>Español lento</span><span>Subtítulos</span></div>
          <p class="nfdesc">${esc(b.desc)}</p>
          <div class="nfbtns">
            <a class="nfplay" href="#/series/${STORY.book}/${resume}"><span aria-hidden="true">▶</span>${seen ? 'Seguir viendo' : 'Reproducir'} <small>Episodio ${resume + 1}</small></a>
            <a class="nfghost" href="#/library">Leer el libro</a>
          </div>
          <div class="nfprog" role="img" aria-label="${seen} of ${eps.length} episodes watched"><i style="width:${Math.round(seen / eps.length * 100)}%"></i></div>
          <p class="nfseen">${seen} de ${eps.length} episodios vistos</p>
        </div></div>
      ${seen && upNext.length ? `<div class="nfhead"><h2 class="nfh2">A continuación</h2></div>
        <div class="nfrow">${upNext.map(({ ch, i }) => `<a class="nfcard" href="#/series/${STORY.book}/${i}"><div class="nfthumb"><img src="${STORY.bg(i)}" alt="" loading="lazy"><span class="nfnum">${i + 1}</span><span class="nfdur">${mins(sentsOf(i).length)} min</span></div><b>${esc(ch.title)}</b><small>${esc(ch.summary || '')}</small></a>`).join('')}</div>` : ''}
      <div class="nfhead"><h2 class="nfh2">Episodios</h2><span class="nfcount">${eps.length} · un cuestionario al final de cada uno</span></div>
      <ol class="nflist">${eps.map((ch, i) => {
        const q = quizOf(i), w = watched(i), n = sentsOf(i).length;
        const tag = q.done ? `Quiz ${q.best}%` : w ? 'Visto' : '';
        return `<li class="nfep"><a href="#/series/${STORY.book}/${i}">
          <div class="nfthumb"><img src="${STORY.bg(i)}" alt="" loading="lazy"><span class="nfnum">${i + 1}</span><span class="nfdur">${mins(n)} min</span>${tag ? `<span class="nfscore">${tag}</span>` : ''}</div>
          <div class="nfbody"><b>${esc(ch.title)}</b><i>${esc(ch.titleEn)}</i><p>${esc(ch.summary || '')}</p></div>
        </a></li>`;
      }).join('')}</ol>
      <p class="nffoot">Cada episodio es un capítulo de la historia, con la narración lenta y la línea en inglés debajo. Al terminar, el cuestionario del capítulo desbloquea el siguiente.</p>
    </section>`);
  }

  return { render, episode, stop };
})();
Routes.series = (b, c) => (b ? Series.episode(b, +c || 0) : Series.render());
