'use strict';
/* ───────────── series: slow Spanish stories, one chapter per animated episode ───────────── */
const Series = (() => {
  const STORY = {
    book: 'rosas', no: 1,
    title: 'La familia del reino de las rosas',
    titleEn: 'The Family of the Kingdom of Roses',
    art: c => `img/series/rosas-${c + 1}.jpg`
  };
  const book = () => BOOKS.find(b => b.id === STORY.book);
  const chOf = c => { const b = book(); return b && b.chapters[c]; };
  const sentsOf = c => { const ch = chOf(c); return ch ? ch.paras.flat() : []; };
  const watched = c => !!(ST.eps && ST.eps[STORY.book + ':' + c]);
  const quizOf = c => { const pr = ST.progress[STORY.book]; return (pr && pr.chapters && pr.chapters[c]) || {}; };
  const mins = n => Math.max(1, Math.round(n * 5 / 60));

  /* ── the player: one sentence at a time, spoken slowly ── */
  const P = { c: 0, i: 0, list: [], playing: false, timer: null, speakOn: ST.seriesVoice !== false };

  function stop() {
    if (P.timer) { clearTimeout(P.timer); P.timer = null; }
    P.playing = false;
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  }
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

  function paint() {
    const big = $('#epBig'), second = $('#epSecond');
    if (!big || !second) return;
    const s = P.list[P.i]; if (!s) return;
    const es = S.lang === 'en' ? s.en : s.es, en = S.lang === 'en' ? s.es : s.en;
    big.textContent = es; second.textContent = en;
    $('#epProg').style.width = Math.round((P.i + 1) / P.list.length * 100) + '%';
    $('.eppos').textContent = `Sentence ${P.i + 1} of ${P.list.length} · Episode ${P.c + 1} of ${book().chapters.length}`;
    $('#epPlayBtn').textContent = P.playing ? 'Pause' : 'Play';
    $('[data-act="epPrev"]').disabled = P.i === 0;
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
    P.c = Math.max(0, +c || 0);
    P.i = 0;
    P.list = sentsOf(P.c);
    if (!P.list.length) return go('/series');
    const ch = chOf(P.c);
    setMain(`<section class="ep">
      <div class="epbar"><a class="iconbtn" href="#/series" aria-label="Back to series">‹</a>
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.title)} · ${esc(ch.titleEn)}</span></div>
        <button class="iconbtn" data-act="epSound" aria-label="${P.speakOn ? 'Mute the narration' : 'Turn the narration on'}" aria-pressed="${P.speakOn}">${P.speakOn ? '🔊' : '🔇'}</button></div>
      <div class="epstage"><img src="${STORY.art(P.c)}" alt="Illustration for episode ${P.c + 1}: ${esc(ch.titleEn)}">
        <div class="epbar-prog"><i id="epProg" style="width:0"></i></div></div>
      <div class="eptext" aria-live="polite"><p class="epbig" id="epBig"></p><p class="epsecond" id="epSecond"></p></div>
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
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.titleEn)}</span></div><span class="lvl">${Math.round(P.list.length * 5 / 60) || 1} min</span></div>
      <div class="epstage"><img src="${STORY.art(P.c)}" alt="Illustration for episode ${P.c + 1}"></div>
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
  const muteSpeech = () => { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  ACT.epReplay = () => episode(STORY.book, P.c);

  /* ── the section: the story, then its episodes ── */
  function render() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    setMain(`<section class="series">
      <header class="shead2"><div class="label">En vídeo</div><h1>Series</h1><p class="sub">Slow Spanish stories told as short animated episodes. One chapter is one episode, and the quiz waits at the end of it.</p></header>
      <article class="sfeature"><a class="sfart" href="#/series/${STORY.book}/0" aria-label="Play episode 1"><img src="${STORY.art(0)}" alt=""><span class="splay" aria-hidden="true">▶</span></a>
        <div class="sfbody"><span class="label">Historia ${STORY.no}</span><h2>${esc(STORY.title)}</h2><p class="small">${esc(STORY.titleEn)}</p>
          <p class="small">${eps.length} episodes · ${seen} watched · ${mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0))} min in all</p>
          <div class="bar"><i style="width:${Math.round(seen / eps.length * 100)}%"></i></div>
          <a class="btn primary" href="#/series/${STORY.book}/0">${seen ? 'Keep watching' : 'Start episode 1'}</a></div></article>
      <h2 class="h2">Episodes</h2>
      <ol class="eplist">${eps.map((ch, i) => {
        const q = quizOf(i), w = watched(i), n = sentsOf(i).length;
        const stat = q.done ? `<span class="stat st-learned">Quiz ${q.best}%</span>` : w ? '<span class="stat st-review">Watched</span>' : '<span class="stat st-new">New</span>';
        return `<li><a href="#/series/${STORY.book}/${i}"><img src="${STORY.art(i)}" alt="" loading="lazy"><span class="epno">${i + 1}</span><span class="ept"><b>${esc(ch.title)}</b><i>${esc(ch.titleEn)}</i><small>${n} sentences · ~${mins(n)} min · quiz at the end</small></span>${stat}</a></li>`;
      }).join('')}</ol>
      <div class="note left"><span class="label">More series</span><p>This is the first one. Each story becomes a series once its episodes and pictures are ready.</p></div>
    </section>`);
  }

  return { render, episode, stop };
})();
Routes.series = (b, c) => (b ? Series.episode(b, +c || 0) : Series.render());
