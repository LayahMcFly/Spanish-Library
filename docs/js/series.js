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

  /* ── shots ──
     An episode is not one picture: each of these is a cut, at the sentence where the
     story moves somewhere else or someone new walks in. bg indexes img/series/bg-1..12. */
  const SHOTS = {
    0: [
      { at: 0, bg: 0, cast: [], place: 'El reino de las rosas' },
      { at: 4, bg: 0, cast: [['isabella', 146, .72], ['alejandro', 252, .74]] },
      { at: 9, bg: 1, cast: [['isabella', 168, .74]], place: 'La habitación de la reina' },
      { at: 13, bg: 1, cast: [['isabella', 140, .72], ['alejandro', 262, .74]] },
      { at: 17, bg: 0, cast: [['isabella', 146, .72], ['alejandro', 252, .74]], place: 'El reino de las rosas' }
    ],
    1: [
      { at: 0, bg: 0, cast: [['isabella', 190, .72]], place: 'El castillo' },
      { at: 6, bg: 4, cast: [['isabella', 190, .72]], place: 'El mercado del pueblo' },
      { at: 12, bg: 2, cast: [['isabella', 190, .72]], place: 'El orfanato' },
      { at: 17, bg: 14, cast: [['isabella', 120, .7], ['emilia', 232, .58], ['lucas', 312, .58]], place: 'Dentro del orfanato' }
    ],
    2: [
      { at: 0, bg: 3, cast: [['isabella', 110, .7], ['emilia', 226, .58], ['lucas', 312, .58]], place: 'El orfanato' },
      { at: 24, bg: 0, cast: [['isabella', 190, .72]], place: 'El castillo' }
    ],
    3: [
      { at: 0, bg: 1, cast: [['alejandro', 190, .74]], place: 'El castillo' },
      { at: 6, bg: 0, cast: [['alejandro', 140, .72], ['isabella', 258, .72]] },
      { at: 9, bg: 2, cast: [['alejandro', 100, .72], ['isabella', 172, .7], ['emilia', 248, .58], ['lucas', 320, .58]], place: 'El orfanato' }
    ],
    4: [
      { at: 0, bg: 3, cast: [['isabella', 110, .7], ['emilia', 226, .58], ['lucas', 312, .58]], place: 'El orfanato' },
      { at: 17, bg: 15, cast: [['alejandro', 96, .72], ['isabella', 170, .7], ['emilia', 248, .58], ['lucas', 324, .58]], place: 'El jardín del orfanato' }
    ],
    5: [
      { at: 0, bg: 8, cast: [['emilia', 150, .6], ['lucas', 262, .6]], place: 'El castillo' },
      { at: 6, bg: 1, cast: [['isabella', 120, .72], ['emilia', 232, .58], ['lucas', 312, .58]], place: 'La habitación nueva' },
      { at: 14, bg: 5, cast: [['emilia', 150, .6], ['lucas', 262, .6]], place: 'La gran sala' },
      { at: 30, bg: 10, cast: [['alejandro', 90, .72], ['isabella', 160, .7], ['emilia', 236, .58], ['lucas', 314, .58]], place: 'La cena' }
    ],
    6: [
      { at: 0, bg: 1, cast: [['emilia', 190, .62]], place: 'La habitación' },
      { at: 5, bg: 13, cast: [['emilia', 150, .6], ['lucas', 262, .6]], place: 'Los pasillos del castillo' },
      { at: 8, bg: 6, cast: [['emilia', 150, .6], ['lucas', 262, .6]], place: 'El jardín de la reina' },
      { at: 13, bg: 11, cast: [['emilia', 140, .6], ['lucas', 258, .6]], place: 'El jardín secreto' }
    ],
    7: [
      { at: 0, bg: 4, cast: [['alejandro', 130, .72], ['isabella', 230, .7]], place: 'El pueblo' },
      { at: 11, bg: 7, cast: [['alejandro', 84, .72], ['isabella', 152, .7], ['emilia', 228, .58], ['lucas', 312, .58]], place: 'La fiesta de las rosas' }
    ],
    8: [
      { at: 0, bg: 8, cast: [['alejandro', 136, .73], ['ricardo', 260, .74]], place: 'El patio del castillo' },
      { at: 6, bg: 10, cast: [['alejandro', 100, .72], ['isabella', 176, .7], ['ricardo', 288, .72]], place: 'La gran mesa' },
      { at: 15, bg: 12, cast: [['emilia', 150, .6], ['ricardo', 288, .72]], place: 'La biblioteca' },
      { at: 22, bg: 8, cast: [['emilia', 190, .6]], place: 'El patio' }
    ],
    9: [
      { at: 0, bg: 10, cast: [['alejandro', 100, .72], ['isabella', 176, .7], ['ricardo', 290, .72]], place: 'La cena' },
      { at: 7, bg: 1, cast: [['emilia', 190, .62]], place: 'La habitación' },
      { at: 11, bg: 13, cast: [['emilia', 190, .6]], place: 'Los pasillos' },
      { at: 13, bg: 1, cast: [['lucas', 190, .6]] },
      { at: 21, bg: 12, cast: [['alejandro', 110, .72], ['isabella', 196, .7], ['lucas', 300, .58]], place: 'La biblioteca' },
      { at: 24, bg: 9, cast: [['alejandro', 110, .72], ['isabella', 196, .7], ['lucas', 300, .58]], place: 'La tormenta' },
      { at: 27, bg: 11, cast: [['alejandro', 84, .7], ['isabella', 150, .68], ['lucas', 216, .56], ['emilia', 300, .58]], place: 'El jardín secreto' }
    ],
    10: [
      { at: 0, bg: 10, cast: [['alejandro', 104, .72], ['ricardo', 196, .72], ['isabella', 288, .7]], place: 'La sala del trono' },
      { at: 25, bg: 13, cast: [['alejandro', 88, .7], ['ricardo', 160, .72], ['isabella', 230, .68], ['emilia', 300, .56], ['lucas', 344, .56]], place: 'Las puertas' },
      { at: 32, bg: 10, cast: [['alejandro', 104, .7], ['ricardo', 196, .72], ['isabella', 288, .68]], place: 'La sala del trono' }
    ],
    11: [
      { at: 0, bg: 11, cast: [['ricardo', 148, .72], ['emilia', 262, .6]], place: 'El jardín' },
      { at: 14, bg: 7, cast: [['alejandro', 74, .7], ['isabella', 136, .68], ['emilia', 200, .56], ['lucas', 262, .56], ['ricardo', 330, .7]], place: 'La ceremonia' },
      { at: 20, bg: 6, cast: [['alejandro', 90, .7], ['isabella', 156, .68], ['emilia', 224, .56], ['lucas', 292, .56]], place: 'El rosal nuevo' },
      { at: 21, bg: 11, cast: [['alejandro', 74, .7], ['isabella', 136, .68], ['emilia', 200, .56], ['lucas', 262, .56], ['ricardo', 330, .7]], place: 'El jardín' }
    ]
  };
  const shotsOf = c => SHOTS[c] || [{ at: 0, bg: c % 12, cast: [], place: '' }];
  function shotAt(c, i) { let cur = shotsOf(c)[0]; for (const s of shotsOf(c)) if (i >= s.at) cur = s; return cur; }
  const castHTML = list => `<svg class="epcast" viewBox="0 0 400 225" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${(list || []).map(([id, x, s], i) => actor(id, x, s, (i * 0.5).toFixed(1))).join('')}</svg>`;

  /* ───────────── the player ───────────── */
  const P = { c: 0, i: 0, list: [], playing: false, timer: null, speakOn: ST.seriesVoice !== false, shot: null, layer: 0, speakers: [], lastWho: null, lastM: null, lastF: null };

  function stop() {
    if (P.timer) { clearTimeout(P.timer); P.timer = null; }
    P.playing = false;
    muteSpeech();
    mouth(false);
  }
  const muteSpeech = () => { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  /* leaving the section silences the narration, so it never talks over another screen */
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/series')) stop(); });

  /* who is talking: Spanish names the speaker right after the speech verb — «dijo el
     rey», «respondió Emilia» — or right in front of it, «Isabella dijo». A sentence that
     only mentions someone is narration: nobody is talking, so no mouth moves. Quoted
     words with no name carry on the voice that was already speaking. */
  const WHO = {
    isabella: ['isabella', 'reina', 'madre', 'mama'],
    alejandro: ['alejandro', 'rey', 'padre', 'papa'],
    emilia: ['emilia', 'nina', 'hermana', 'muchacha'],
    lucas: ['lucas', 'nino', 'hermano', 'muchacho', 'armadura'],
    ricardo: ['ricardo', 'duque', 'primo']
  };
  /* the verbs Spanish uses to hand a sentence to someone, written without accents */
  const SAY = /\b(dijo|dijeron|dice|decir|decia|respondio|respondieron|responde|pregunto|preguntaron|pregunta|grito|gritaron|grita|susurro|susurraron|susurra|anadio|anadieron|anade|murmuro|murmuraron|murmura|explico|explicaron|explica|prometio|prometieron|promete|conto|contaron|cuenta|contesto|contestaron|contesta|exclamo|exclamaron|repitio|repitieron|repite|comento|comentaron)\b/g;
  /* a group speaks with a plural verb: «respondieron los reyes», «dijeron los dos» */
  const GROUP = [['reyes', ['alejandro', 'isabella']], ['gemelos', ['emilia', 'lucas']],
                 ['hermanos', ['emilia', 'lucas']], ['ninos', ['emilia', 'lucas']],
                 ['hijos', ['emilia', 'lucas']], ['todos', null], ['los dos', null]];
  /* a speaker the story never draws: «dijo una señora» moves no mouth */
  const SOMEBODY = /^\s*(un|una|unos|unas|algun|alguna|alguien|otro|otra|otros|otras)\b/;
  /* somebody new walks in («un hombre mayor salió»): they take the scene, not the cast */
  const NEWCOMER = /\b(un|una)\s+(hombre|mujer|senor|senora|sirviente|jardinero|guardia|muchacho|muchacha)\b/;
  /* people in the story who are never drawn: a line of theirs moves no mouth */
  const OFFSTAGE = ['teodoro', 'benito', 'margarita', 'jardinero', 'sirviente'];
  const SEX = { isabella: 'f', emilia: 'f', alejandro: 'm', lucas: 'm', ricardo: 'm' };
  const plain = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function wordAt(t, w, from) {
    const re = new RegExp('(^|[^a-z])' + w + '($|[^a-z])', 'g');
    re.lastIndex = Math.max(0, from);
    const m = re.exec(t);
    return m ? m.index : -1;
  }
  /* the first cast member a line names, and the nearest one from `from` on */
  function named(t, ids) {
    let at = -1, who = null;
    ids.forEach(id => (WHO[id] || [id]).forEach(w => {
      const i = wordAt(t, w, 0);
      if (i >= 0 && (at < 0 || i < at)) { at = i; who = id; }
    }));
    return who;
  }
  function nearestAfter(t, ids, from) {
    let at = -1, who = null;
    ids.forEach(id => (WHO[id] || [id]).forEach(w => {
      const i = wordAt(t, w, from);
      if (i >= 0 && (at < 0 || i < at)) { at = i; who = id; }
    }));
    return { at, who };
  }
  /* «preguntó a la niña» names who is asked, not who asks */
  const OBJECT = /(^|\s)(a|al|de|del|con|para|sobre|ante|hacia)(\s+(la|el|los|las|su|sus))?\s*$/;

  function speakersFor(text) {
    const ids = ((P.shot && P.shot.cast) || []).map(c => c[0]);
    if (!ids.length) return [];
    const t = plain(text), say = [];
    /* blank out what is inside the quotation marks: «Alejandro» is who is spoken to,
       the verb and the name around it are what tells who speaks */
    const blank = t.replace(/«[^»]*»/g, s => ' '.repeat(s.length)).replace(/"[^"]*"/g, s => ' '.repeat(s.length));
    const all = Object.keys(WHO);
    const mouth = id => ids.includes(id);      // drawn in this shot?
    let heard = false, m;
    SAY.lastIndex = 0;
    while ((m = SAY.exec(blank))) {
      heard = true;
      const verb = m[1], end = m.index + verb.length;
      /* «respondieron los reyes», «dijeron los dos»: a plural verb and a group */
      if (/(ron|an|en)$/.test(verb)) {
        const group = GROUP.map(([w, list]) => ({ at: wordAt(blank, w, end), list }))
          .filter(x => x.at >= 0 && x.at - end < 14).sort((a, b) => a.at - b.at)[0];
        if (group) { say.push(...(group.list || ids).filter(mouth)); break; }
      }
      /* «dijo una señora»: somebody the story never draws — no mouth moves for them */
      if (SOMEBODY.test(blank.slice(end, end + 12))) { P.lastWho = null; return []; }
      /* «no dijo nada»: a verb that says there was no talking */
      if (/^\s+(nada|nunca|silencio)\b/.test(blank.slice(end, end + 12))) return [];
      const after = nearestAfter(blank, all, end);
      if (after.who && after.at - end < 40 && !OBJECT.test(blank.slice(end, after.at))) {
        if (mouth(after.who)) say.push(after.who);
        else P.lastWho = null;                 // named, but not in this shot
        break;
      }
      /* «respondió él» / «dijo ella»: the last man or woman the story named. The accent
         is the difference between the pronoun (él) and the article (el jardinero). */
      const pro = /^\s*(él|ella)\b/.exec((text || '').toLowerCase().slice(end, end + 6));
      if (pro) {
        const want = pro[1] === 'él' ? P.lastM : P.lastF;
        if (want && mouth(want)) say.push(want);
        else if (want) P.lastWho = null;       // the one talking is off this shot
        break;
      }
      /* «Isabella dijo»: a name right in front of the verb, never one inside the quote */
      const front = blank.slice(0, m.index);
      /* an unnamed subject in front — «un niño gritó» — is somebody never drawn */
      if (/(^|\s)(un|una)\s+[a-z]+\s*$/.test(front)) { P.lastWho = null; return []; }
      let hit = null;
      all.forEach(id => (WHO[id] || [id]).forEach(w => {
        const at = front.lastIndexOf(w);
        if (at < 0) return;
        const gap = front.slice(at + w.length);
        if (gap.trim().split(/\s+/).filter(Boolean).length <= 2 && /^[a-z\s,]*$/.test(gap) && !/\bno\b/.test(gap)) hit = hit || id;
      }));
      if (hit) { if (mouth(hit)) say.push(hit); else P.lastWho = null; break; }
    }
    /* quoted words with no name carry on the person the story is already with — but
       never for a speaker the story does not draw (Margarita, Teodoro, Benito) */
    const absent = OFFSTAGE.some(n => wordAt(t, n, 0) >= 0);
    if (!say.length && !absent && /[«»"]/.test(t)) {
      /* a bare quotation with no speech verb: whoever it names around it, else the
         person the story is with; a name that is not in this shot mouths nothing */
      const mine = heard ? null : named(blank, all);
      const pick = mine && mouth(mine) ? mine : (P.lastWho && mouth(P.lastWho) ? P.lastWho : null);
      if (pick) say.push(pick);
    }
    return say;
  }

  /* the mouth only moves while the voice is actually speaking, and only on the person
     the sentence says is talking; everyone else stands still and listens */
  function mouth(on) {
    $$('.epcast .actor').forEach(a => a.classList.remove('talking'));
    if (!on) return;
    (P.speakers || []).forEach(id => {
      const el = $(`.epcast .actor[data-id="${id}"]`);
      if (el) el.classList.add('talking');
    });
  }

  /* ── the picture: a cut swaps the backdrop behind a fade and puts the right people in it ── */
  function setBgNow(n) {
    const layers = $$('.epbg'); if (!layers.length) return;
    layers[0].src = STORY.bg(n); layers[0].style.opacity = 1;
    if (layers[1]) { layers[1].style.opacity = 0; layers[1].removeAttribute('src'); }
    P.layer = 0;
  }
  function fadeBg(n) {
    const layers = $$('.epbg'); if (layers.length < 2) return;
    const cur = layers[P.layer], next = layers[1 - P.layer], src = STORY.bg(n);
    if (cur && cur.getAttribute('src') === src) return;
    next.src = src;
    const show = () => { next.style.opacity = 1; if (cur) cur.style.opacity = 0; P.layer = 1 - P.layer; };
    if (next.complete && next.naturalWidth) requestAnimationFrame(() => setTimeout(show, 30)); else next.onload = show;
  }
  function chyron(text) {
    const el = $('#epChyron'); if (!el || !text) return;
    el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  function applyScene() {
    const shot = shotAt(P.c, P.i);
    if (shot === P.shot) return;
    const first = !P.shot;
    P.shot = shot;
    if (first) setBgNow(shot.bg); else fadeBg(shot.bg);
    const cast = $('.epcast');
    if (cast) { cast.innerHTML = (shot.cast || []).map(([id, x, s], i) => actor(id, x, s, (i * 0.5).toFixed(1))).join(''); }
    if (!first) chyron(shot.place);
    $$('.epcast .actor').forEach(a => a.classList.remove('talking'));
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
    P.text = s.es;
    applyScene();
    const ids = ((P.shot && P.shot.cast) || []).map(c => c[0]);
    const line = plain(s.es);
    /* names inside the quotation are who is spoken to, not the one speaking */
    const outside = line.replace(/«[^»]*»/g, ' ').replace(/"[^"]*"/g, ' ');
    P.speakers = speakersFor(s.es);
    const here = named(outside, Object.keys(WHO));
    if (SEX[here] === 'm') P.lastM = here; else if (here) P.lastF = here;
    P.lastWho = OFFSTAGE.some(n => wordAt(line, n, 0) >= 0) || NEWCOMER.test(outside) ? null : (here || P.lastWho);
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
    P.c = Math.max(0, +c || 0); P.i = 0; P.shot = null; P.layer = 0;
    P.speakers = []; P.lastWho = null; P.lastM = null; P.lastF = null;
    P.list = sentsOf(P.c);
    if (!P.list.length) return go('/series');
    const ch = chOf(P.c), first = shotAt(P.c, 0);
    setMain(`<section class="ep">
      <div class="epbar"><a class="iconbtn" href="#/series/${STORY.book}" aria-label="Back to the series">‹</a>
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.title)} · ${esc(ch.titleEn)}</span></div>
        <button class="iconbtn" data-act="epSound" aria-label="${P.speakOn ? 'Mute the narration' : 'Turn the narration on'}" aria-pressed="${P.speakOn}">${P.speakOn ? '🔊' : '🔇'}</button></div>
      <div class="epstage epfilm">
        <img class="epbg" src="${STORY.bg(first.bg)}" alt="">
        <img class="epbg" alt="" style="opacity:0">
        ${castHTML(first.cast)}
        <div class="eppetals" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="epchyron" id="epChyron" aria-live="polite"></div>
        <div class="epbar-prog"><i id="epProg" style="width:0"></i></div>
      </div>
      <div class="eptext"><p class="epbig" id="epBig" aria-live="polite"></p><p class="epsecond" id="epSecond"></p></div>
      <div class="epnav"><button class="btn ghost" data-act="epPrev" disabled>‹ Back</button>
        <button class="btn primary big" data-act="epPlay" id="epPlayBtn">Pause</button>
        <button class="btn ghost" data-act="epNext">Next ›</button></div>
      <p class="small eppos"></p>
      <p class="small center muted">Slow Spanish, one sentence at a time. The chapter quiz comes at the end of the episode.</p>
    </section>`);
    P.shot = null;
    P.playing = true; P.i = 0; applyScene(); paint(); tick();
  }

  function end() {
    stop();
    ST.eps = ST.eps || {}; ST.eps[STORY.book + ':' + P.c] = Date.now(); save();
    const b = book(), ch = chOf(P.c), last = P.c >= b.chapters.length - 1, q = quizOf(P.c);
    setMain(`<section class="ep epend">
      <div class="epbar"><a class="iconbtn" href="#/series/${STORY.book}" aria-label="Back to the series">‹</a>
        <div class="eptitle"><b>Episodio ${P.c + 1}</b><span>${esc(ch.titleEn)}</span></div><span class="lvl">${mins(P.list.length)} min</span></div>
      <div class="epstage"><img class="epbg" src="${STORY.bg(shotAt(P.c, P.list.length - 1).bg)}" alt=""></div>
      <div class="qcard center">${ORNAMENT}<span class="label">Episodio ${P.c + 1} · fin</span><h1>Fin del episodio</h1>
        <p class="sub">${esc(ch.titleEn)} — watched to the end.</p>
        ${q.done ? `<p class="okline">Quiz done · best score ${q.best}%</p>` : `<p class="small">The quiz for this chapter comes now: it is what unlocks episode ${P.c + 2}.</p>`}
        <div class="stack">
          <a class="btn primary big" href="#/quiz/${STORY.book}/${P.c}">${q.done ? 'Retake the quiz' : 'Take the quiz'}</a>
          <a class="btn gold big" href="${last ? '#/library' : `#/series/${STORY.book}/${P.c + 1}`}">${last ? 'Read the book again' : 'Next episode →'}</a>
          <button class="btn ghost" data-act="epReplay">Watch this episode again</button>
          <a class="btn ghost" href="#/series/${STORY.book}">All episodes</a></div></div></section>`);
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

  /* posters of every story in the library: the one in video, and the ones still being drawn */
  const posterRow = cur => `<div class="nfrow nfposters">${BOOKS.filter(b => !b.imported).map(b => {
    const here = b.id === cur, live = b.id === STORY.book;
    return `<a class="nfposter" href="#/series/${b.id}"${here ? ' aria-current="page"' : ''}>
      <div class="nfpost">${coverHTML(b)}<span class="${live ? 'nfnow' : 'nfsoon'}">${live ? 'En vídeo' : 'Pronto'}</span></div>
      <b>${esc(b.title)}</b><small>${esc(b.titleEn)} · ${esc(b.level)}</small></a>`;
  }).join('')}</div>`;

  /* a story whose animated series does not exist yet: its own title page, and the way to read it */
  function soon(id) {
    stop();
    const b = BOOKS.find(x => x.id === id);
    if (!b) return go('/library');
    const all = BOOKS.filter(x => !x.imported), n = all.findIndex(x => x.id === id) + 1;
    const eps = b.chapters.length;
    setMain(`<section class="series nf">
      <div class="nfbar"><a class="nfback" href="#/series">‹ Todas las series</a><small>Historia ${n} de ${all.length}</small></div>
      <div class="nfhero soonhero">
        <div class="soonbg" aria-hidden="true">${coverHTML(b)}</div>
        <div class="nfheroin">
          <span class="nfkicker">Historia ${n} de ${all.length} · serie animada en preparación</span>
          <h1>${esc(b.title)}</h1>
          <p class="nfen">${esc(b.titleEn)}</p>
          <div class="nfmeta"><span class="nfa">${esc(b.level)}</span><span>${eps} capítulos</span><span>Voz y animación · pronto</span></div>
          <p class="nfdesc">${esc(b.desc)}</p>
          <div class="nfbtns">
            <a class="nfplay" href="#/book/${b.id}"><span aria-hidden="true">▶</span>Leer el libro</a>
            <a class="nfghost" href="#/series">Todas las series</a>
          </div>
        </div></div>
      <div class="soonnote">
        <div class="sooncover">${coverHTML(b)}</div>
        <div>
          <span class="nfkicker">Próximamente</span>
          <h2>Su serie animada</h2>
          <p>Cada capítulo será un episodio: la narración lenta, los personajes animados y el cuestionario al final. Mientras se dibuja, el libro completo —${eps} capítulos con vocabulario y cuestionario— ya está listo para leer.</p>
          <a class="btn" href="#/book/${b.id}">Empezar a leer</a>
        </div>
      </div>
      <div class="nfhead"><h2 class="nfh2">Todas las historias</h2><span class="nfcount">una serie animada por historia</span></div>
      ${posterRow(id)}
      <p class="nffoot">La historia en vídeo es <a href="#/series/${STORY.book}">La familia del reino de las rosas</a>, con ${book().chapters.length} episodios. Las demás llegarán una por una.</p>
    </section>`);
  }

  /* one episode, as it appears in a row */
  const epCard = (ch, i) => {
    const q = quizOf(i), w = watched(i), tag = q.done ? `Quiz ${q.best}%` : w ? 'Visto' : '';
    return `<a class="nfcard" href="#/series/${STORY.book}/${i}"><div class="nfthumb"><img src="${STORY.bg(shotAt(i, 0).bg)}" alt="" loading="lazy"><span class="nfnum">${i + 1}</span><span class="nfdur">${mins(sentsOf(i).length)} min</span>${tag ? `<span class="nfscore">${tag}</span>` : ''}</div><b>${esc(ch.title)}</b><small>${esc(ch.titleEn)}</small></a>`;
  };

  /* ───────────── the section: the home, rows of every story ─────────────
     This is the shelf you land on, not any one title's page: a featured story,
     then the posters, then what to watch next, then the episodes of the one
     series that exists. Tapping a title opens its own page. */
  function render() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    const totalMin = mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0));
    const resume = seen ? Math.max(0, eps.findIndex((_, i) => !watched(i))) : 0;
    const upNext = eps.map((ch, i) => ({ ch, i })).filter(x => !watched(x.i)).slice(0, 6);
    const shelf = BOOKS.filter(x => !x.imported).length;
    setMain(`<section class="series nf nfhome">
      <div class="nfbar"><span>Series</span><small>${shelf} historias · 1 en vídeo</small></div>
      <div class="nfhero"><img src="${STORY.bg(shotAt(resume, 0).bg)}" alt="">
        <div class="nfheroin">
          <span class="nfkicker">Destacado · la única serie que ya está en vídeo</span>
          <h1>${esc(STORY.title)}</h1>
          <p class="nfen">${esc(STORY.titleEn)}</p>
          <div class="nfmeta"><span class="nfa">A1–A2</span><span>${eps.length} episodios</span><span>${totalMin} min</span><span>Español lento</span><span>Subtítulos</span></div>
          <p class="nfdesc">${esc(b.desc)}</p>
          <div class="nfbtns">
            <a class="nfplay" href="#/series/${STORY.book}/${resume}"><span aria-hidden="true">▶</span>${seen ? 'Seguir viendo' : 'Reproducir'} <small>Episodio ${resume + 1}</small></a>
            <a class="nfghost" href="#/series/${STORY.book}">Ver la serie</a>
          </div>
          <div class="nfprog" role="img" aria-label="${seen} of ${eps.length} episodes watched"><i style="width:${Math.round(seen / eps.length * 100)}%"></i></div>
          <p class="nfseen">${seen} de ${eps.length} episodios vistos</p>
        </div></div>
      <div class="nfhead"><h2 class="nfh2">Series</h2><span class="nfcount">1 en vídeo · ${shelf - 1} en preparación</span></div>
      ${posterRow(null)}
      ${seen && upNext.length ? `<div class="nfhead"><h2 class="nfh2">A continuación</h2><span class="nfcount">Episodio ${upNext[0].i + 1}</span></div>
        <div class="nfrow">${upNext.map(x => epCard(x.ch, x.i)).join('')}</div>` : ''}
      <div class="nfhead"><h2 class="nfh2">Episodios</h2><span class="nfcount">${esc(STORY.title)}</span></div>
      <div class="nfrow">${eps.map((ch, i) => epCard(ch, i)).join('')}</div>
      <p class="nffoot">Una serie ya está en vídeo; las demás historias se pueden leer hoy y tendrán su serie capítulo a capítulo. Toca un póster para abrir su ficha.</p>
    </section>`);
  }

  /* ───────────── the title page of the story that is already in video ───────────── */
  function title() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    const totalMin = mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0));
    const nextIdx = Math.max(0, eps.findIndex((_, i) => !watched(i)));
    const resume = seen ? nextIdx : 0;
    const upNext = eps.map((ch, i) => ({ ch, i })).filter(x => !watched(x.i) && x.i > resume).slice(0, 4);
    setMain(`<section class="series nf">
      <div class="nfbar"><a class="nfback" href="#/series">‹ Todas las series</a><small>Historia 1 de ${BOOKS.filter(b => !b.imported).length}</small></div>
      <div class="nfhero"><img src="${STORY.bg(shotAt(resume, 0).bg)}" alt="">
        <div class="nfheroin">
          <span class="nfkicker">Serie original · Historia 1 de ${BOOKS.filter(b => !b.imported).length} · Slow Spanish</span>
          <h1>${esc(STORY.title)}</h1>
          <p class="nfen">${esc(STORY.titleEn)}</p>
          <div class="nfmeta"><span class="nfa">A1–A2</span><span>${eps.length} episodios</span><span>${totalMin} min</span><span>Español lento</span><span>Subtítulos</span></div>
          <p class="nfdesc">${esc(b.desc)}</p>
          <div class="nfbtns">
            <a class="nfplay" href="#/series/${STORY.book}/${resume}"><span aria-hidden="true">▶</span>${seen ? 'Seguir viendo' : 'Reproducir'} <small>Episodio ${resume + 1}</small></a>
            <a class="nfghost" href="#/book/${STORY.book}">Leer el libro</a>
            <a class="nfghost" href="#/series">Todas las series</a>
          </div>
          <div class="nfprog" role="img" aria-label="${seen} of ${eps.length} episodes watched"><i style="width:${Math.round(seen / eps.length * 100)}%"></i></div>
          <p class="nfseen">${seen} de ${eps.length} episodios vistos</p>
        </div></div>
      <div class="nfhead"><h2 class="nfh2">Todas las historias</h2><span class="nfcount">una serie animada por historia</span></div>
      ${posterRow(STORY.book)}
      ${seen && upNext.length ? `<div class="nfhead"><h2 class="nfh2">A continuación</h2></div>
        <div class="nfrow">${upNext.map(({ ch, i }) => `<a class="nfcard" href="#/series/${STORY.book}/${i}"><div class="nfthumb"><img src="${STORY.bg(shotAt(i, 0).bg)}" alt="" loading="lazy"><span class="nfnum">${i + 1}</span><span class="nfdur">${mins(sentsOf(i).length)} min</span></div><b>${esc(ch.title)}</b><small>${esc(ch.summary || '')}</small></a>`).join('')}</div>` : ''}
      <div class="nfhead"><h2 class="nfh2">Episodios</h2><span class="nfcount">${eps.length} · un cuestionario al final de cada uno</span></div>
      <ol class="nflist">${eps.map((ch, i) => {
        const q = quizOf(i), w = watched(i), n = sentsOf(i).length;
        const tag = q.done ? `Quiz ${q.best}%` : w ? 'Visto' : '';
        return `<li class="nfep"><a href="#/series/${STORY.book}/${i}">
          <div class="nfthumb"><img src="${STORY.bg(shotAt(i, 0).bg)}" alt="" loading="lazy"><span class="nfnum">${i + 1}</span><span class="nfdur">${mins(n)} min</span>${tag ? `<span class="nfscore">${tag}</span>` : ''}</div>
          <div class="nfbody"><b>${esc(ch.title)}</b><i>${esc(ch.titleEn)}</i><p>${esc(ch.summary || '')}</p></div>
        </a></li>`;
      }).join('')}</ol>
      <p class="nffoot">Cada historia tendrá su propia serie animada, capítulo a capítulo y con su cuestionario. Toca una en «Todas las historias» para ver su ficha: las que aún no están en vídeo se pueden leer ya.</p>
    </section>`);
  }

  /* one entry point for the tab: the hub, the player, or a story's title page */
  const page = (id, c) => {
    if (id !== STORY.book) return soon(id);
    return c === undefined || c === '' || c === null ? title() : episode(id, +c || 0);
  };

  return { render, title, episode, soon, page, stop };
})();
Routes.series = (b, c) => (b ? Series.page(b, c) : Series.render());
