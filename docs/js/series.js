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
  const INK = '#3a2018';
  const PAL = {
    isabella: { skin: '#f4cba8', skin2: '#dda985', hair: '#91462c', hair2: '#b2613d', cloth: '#c05469', cloth2: '#a8435a', trim: '#f2e3bf', legs: '#f4cba8', boot: '#5b3a2a', type: 'dress', crown: true, hairStyle: 'long' },
    alejandro: { skin: '#eec19c', skin2: '#d6a17d', hair: '#4a2d20', hair2: '#63402c', cloth: '#6f2033', cloth2: '#5a1828', belt: '#c9a24d', trim: '#e7c884', legs: '#4a3a34', boot: '#2b1f1a', type: 'tunic', crown: true, hairStyle: 'short', cape: true, beard: true },
    emilia: { skin: '#f4cba8', skin2: '#dda985', hair: '#2f2320', hair2: '#4a3830', cloth: '#4f7f78', cloth2: '#3d6a63', trim: '#f3e6c8', legs: '#f4cba8', boot: '#5b3a2a', type: 'dress', hairStyle: 'braids', apron: true },
    lucas: { skin: '#f0c39c', skin2: '#d8a17d', hair: '#2f2320', hair2: '#4a3830', cloth: '#e9d9bb', cloth2: '#8a5a3a', belt: '#8a5a3a', trim: '#8a5a3a', legs: '#4a3a34', boot: '#2b1f1a', type: 'tunic', hairStyle: 'short' },
    ricardo: { skin: '#e8bda0', skin2: '#cfa080', hair: '#9d9d9d', hair2: '#bcbcbc', cloth: '#3a3340', cloth2: '#241f2b', trim: '#c9a24d', legs: '#241f2b', boot: '#191519', type: 'tunic', hairStyle: 'short', cape: true, collar: true, beard: true, stern: true }
  };

  /* A figure is built in layers, feet at y = 0: shadow, cape, legs, body, two arms with an
     elbow and a hand, then the head on top (hair, brows, eyes with whites, nose, lips, and
     the props the action needs: tears, a book, a crown, a cup). The CSS keeps it alive. */
  function actor(id, x, s, delay) {
    const p = PAL[id]; if (!p) return '';
    const dress = p.type === 'dress', boot = p.boot || '#3a2a22';
    const d = n => (Number(delay) + n).toFixed(2);
    const long = p.hairStyle === 'long', braids = p.hairStyle === 'braids';

    const hairBack = long ? `<ellipse cx="0" cy="-150" rx="28.5" ry="32" fill="${p.hair}"/>` : '';
    const hairSide = long
      ? `<path d="M-25 -166 q-8 24 -5 44 q2 13 9 15 q-6 -26 0 -59z" fill="${p.hair}"/>
         <path d="M25 -166 q8 24 5 44 q-2 13 -9 15 q6 -26 0 -59z" fill="${p.hair}"/>`
      : braids
        ? `<g stroke="${INK}" stroke-width="1.5">
             <rect x="-34" y="-159" width="11" height="26" rx="5.5" fill="${p.hair}"/>
             <rect x="-33.6" y="-135" width="10.4" height="22" rx="5" fill="${p.hair2}"/>
             <rect x="-33.2" y="-114" width="9.4" height="16" rx="4.6" fill="${p.hair}"/>
             <rect x="23" y="-159" width="11" height="26" rx="5.5" fill="${p.hair}"/>
             <rect x="23.2" y="-135" width="10.4" height="22" rx="5" fill="${p.hair2}"/>
             <rect x="23.8" y="-114" width="9.4" height="16" rx="4.6" fill="${p.hair}"/>
           </g>`
        : `<path d="M-23 -161 q-2 8 2 13" stroke="${p.hair}" stroke-width="5" fill="none" stroke-linecap="round"/>
           <path d="M23 -161 q2 8 -2 13" stroke="${p.hair}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    const hairFront = `<path d="M-24 -154 q0 -24 24 -24 q24 0 24 24 q-8 -12 -24 -12 q-16 0 -24 12z" fill="${p.hair}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-15 -170 q9 -6 17 -4 q-9 2 -13 8z" fill="${p.hair2}" opacity=".55"/>`;
    const beard = p.beard
      ? (id === 'ricardo'
        ? `<path d="M-7.5 -137.5 q7.5 -3.6 15 0 q-7.5 3.2 -15 0z" fill="${p.hair}"/>
           <path d="M-5 -129 q5 5 10 0 q-2 9 -5 9 q-3 0 -5 -9z" fill="${p.hair}" stroke="${INK}" stroke-width="1.2"/>`
        : `<path d="M-20.5 -146 q1 22 20.5 22 q19.5 0 20.5 -22 q-6 9 -20.5 9 q-14.5 0 -20.5 -9z" fill="${p.hair}" stroke="${INK}" stroke-width="1.6"/>
           <path d="M-8 -137.5 q8 -3.4 16 0 q-8 3 -16 0z" fill="${p.hair}"/>`)
      : '';
    const crown = p.crown
      ? `<g class="act-crowng"><path d="M-15 -176 l-1 -13 l8 7 l8 -12 l8 12 l8 -7 l-1 13z" fill="${p.trim}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
         <rect x="-15.5" y="-178" width="31" height="5.4" rx="2" fill="${p.trim}" stroke="${INK}" stroke-width="1.5"/>
         <circle cx="0" cy="-175.4" r="2.1" fill="#b8495f"/></g>`
      : '';
    const gift = `<g class="act-gift"><path d="M-13 -186 l-1 -11 l6 5 l8 -11 l8 11 l6 -5 l-1 11z" fill="#e7c884" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="-183" r="2" fill="#b8495f"/></g>`;
    const tears = `<g class="act-tears"><path d="M-14 -147 q-1.5 4.2 0 7 q1.7 -2.6 0 -7z" fill="#bfe3f4" stroke="#7fb4cd" stroke-width=".5"/><path d="M14 -147 q-1.5 4.2 0 7 q1.7 -2.6 0 -7z" fill="#bfe3f4" stroke="#7fb4cd" stroke-width=".5"/></g>`;
    const zzz = `<g class="act-zzz"><text x="15" y="-176" font-size="16" font-family="Georgia,serif" font-weight="700" fill="#fdf6e9" stroke="${INK}" stroke-width=".5">z</text><text x="27" y="-187" font-size="12" font-family="Georgia,serif" font-weight="700" fill="#fdf6e9" stroke="${INK}" stroke-width=".4">z</text><text x="35" y="-196" font-size="8.5" font-family="Georgia,serif" font-weight="700" fill="#fdf6e9" stroke="${INK}" stroke-width=".35">z</text></g>`;

    const cape = p.cape
      ? `<path d="M-27 -122 q-17 56 -19 110 q46 9 92 0 q-2 -54 -19 -110 q-27 -7 -54 0z" fill="${p.cloth2}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
         <circle cx="-21" cy="-120" r="3.4" fill="${p.trim}" stroke="${INK}" stroke-width="1.4"/>
         <circle cx="21" cy="-120" r="3.4" fill="${p.trim}" stroke="${INK}" stroke-width="1.4"/>`
      : '';
    const legs = dress
      ? `<g class="act-leg act-leg-l"><path d="M-13 -7 q0 -5.5 5 -5.5 q5 0 5 5.5 l0 5 q0 2 -2 2 h-6 q-2 0 -2 -2z" fill="${boot}" stroke="${INK}" stroke-width="2"/></g>
         <g class="act-leg act-leg-r"><path d="M3 -7 q0 -5.5 5 -5.5 q5 0 5 5.5 l0 5 q0 2 -2 2 h-6 q-2 0 -2 -2z" fill="${boot}" stroke="${INK}" stroke-width="2"/></g>`
      : `<g class="act-leg act-leg-l"><rect x="-16" y="-42" width="12.5" height="34" rx="6" fill="${p.legs}" stroke="${INK}" stroke-width="2.4"/>
           <path d="M-18 -12 h17 q3 0 3 3 v8 q-11 3 -22 0 v-8 q0 -3 2 -3z" fill="${boot}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></g>
         <g class="act-leg act-leg-r"><rect x="3.5" y="-42" width="12.5" height="34" rx="6" fill="${p.legs}" stroke="${INK}" stroke-width="2.4"/>
           <path d="M2 -12 h17 q3 0 3 3 v8 q-11 3 -22 0 v-8 q0 -3 2 -3z" fill="${boot}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></g>`;
    const torso = dress
      ? `<path d="M-23 -124 q23 -7 46 0 l-3 34 q-20 5 -40 0z" fill="${p.cloth}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M-20 -90 q20 -5 40 0 l9 84 q-29 10 -58 0z" fill="${p.cloth}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M-20 -90 q20 -5 40 0 l2 8 q-22 -5 -44 0z" fill="${p.cloth2}"/>
         ${p.apron ? `<path d="M-11 -85 l22 0 l4 43 q-15 4 -30 0z" fill="#f7ecd6" stroke="${INK}" stroke-width="1.5"/>` : ''}
         <path d="M-9 -8 q2 -40 4 -80 M9 -8 q-2 -40 -4 -80" stroke="${p.cloth2}" stroke-width="1.6" fill="none" opacity=".7"/>`
      : `<path d="M-25 -123 q25 -7 50 0 l-2 48 q-1 8 2 40 q-25 6 -50 0 q3 -32 2 -40z" fill="${p.cloth}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M-8 -126 l8 12 l8 -12 q-8 -3 -16 0z" fill="${p.skin}" stroke="${INK}" stroke-width="1.6"/>
         <rect x="-25" y="-74" width="50" height="9" rx="3" fill="${p.belt || p.cloth2}" stroke="${INK}" stroke-width="1.4"/>
         <rect x="-5.5" y="-73" width="11" height="7" rx="2" fill="${p.trim}" stroke="${INK}" stroke-width="1.2"/>
         <circle cx="0" cy="-101" r="1.9" fill="${p.trim}" opacity=".9"/><circle cx="0" cy="-89" r="1.9" fill="${p.trim}" opacity=".9"/>
         ${p.collar ? `<path d="M-21 -123 q21 11 42 0 q0 -11 -21 -11 q-21 0 -21 11z" fill="${p.cloth2}" stroke="${INK}" stroke-width="2"/>` : ''}`;
    const neck = `<path d="M-6.5 -139 h13 v13 q-6.5 4 -13 0z" fill="${p.skin}" stroke="${INK}" stroke-width="2"/>`;
    const cup = `<g class="act-cup"><path d="M-4.6 -7 h9.2 l-1.4 8.4 h-6.4z" fill="#c9a24d" stroke="${INK}" stroke-width="1.2"/><path d="M4.6 -4 q4.6 1.2 0 5" fill="none" stroke="${INK}" stroke-width="1.2"/></g>`;
    const arm = (side, tx) => `<g class="act-arm act-arm-${side}"><g transform="translate(${tx},-119)">
      <rect x="-6" y="-4" width="12" height="30" rx="6" fill="${p.cloth}" stroke="${INK}" stroke-width="2.2"/>
      <g transform="translate(0,25)"><g class="act-fore">
        <rect x="-5.4" y="-2" width="10.8" height="27" rx="5.4" fill="${p.cloth}" stroke="${INK}" stroke-width="2"/>
        <rect x="-5.4" y="16" width="10.8" height="7" rx="3.4" fill="${p.trim}" stroke="${INK}" stroke-width="1.3"/>
        <circle class="act-hand" cx="0" cy="28" r="5.8" fill="${p.skin}" stroke="${INK}" stroke-width="2"/>
        ${side === 'r' ? cup : ''}
      </g></g>
    </g></g>`;
    const knees = `<g class="act-knees"><ellipse cx="-10" cy="-5" rx="10.5" ry="7" fill="${p.cloth2}" stroke="${INK}" stroke-width="1.8"/><ellipse cx="10" cy="-5" rx="10.5" ry="7" fill="${p.cloth2}" stroke="${INK}" stroke-width="1.8"/></g>`;
    const book = `<g class="act-book" transform="translate(0,-86)"><path d="M-16 0 q16 -5 16 -5 q0 0 16 5 l0 12 q-16 -5 -16 -5 q0 0 -16 5z" fill="#f7ecd6" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M0 -5 l0 12" stroke="${INK}" stroke-width="1.1"/></g>`;
    const eye = ex => `<g class="act-eye"><ellipse cx="${ex}" cy="-153" rx="4.4" ry="4.8" fill="#fbf3e6" stroke="${INK}" stroke-width="1.1"/><circle cx="${ex}" cy="-152.6" r="2.2" fill="#3a2018"/><circle cx="${ex - 0.8}" cy="-153.6" r=".8" fill="#fff"/></g>`;

    return `<g class="actor${p.stern ? ' stern' : ''}${p.type === 'dress' ? ' dressy' : ''}" data-id="${id}" style="--d:${delay}s;--br:${d(0.4)}s;--ht:${d(1.1)}s;--al:${d(0.6)}s;--ar:${d(1.7)}s">
      <g transform="translate(${x},212) scale(${s})">
        <ellipse class="act-shadow" cx="0" cy="1" rx="33" ry="6.5"/>
        <g class="act-bob">
          ${cape}
          ${legs}
          ${knees}
          <g class="act-torso">${torso}</g>
          ${arm('l', -26)}
          ${arm('r', 26)}
          ${book}
          ${neck}
          <g class="act-head">
            ${hairBack}
            <circle cx="-24.5" cy="-149" r="4.6" fill="${p.skin}" stroke="${INK}" stroke-width="1.8"/>
            <circle cx="24.5" cy="-149" r="4.6" fill="${p.skin}" stroke="${INK}" stroke-width="1.8"/>
            <circle cx="0" cy="-151" r="24" fill="${p.skin}" stroke="${INK}" stroke-width="2.6"/>
            ${hairFront}
            ${hairSide}
            <g class="act-brows">
              <path class="act-brow act-brow-l" d="M-13.5 -161 q4.8 -3 9.6 -1.2" stroke="${p.hair}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
              <path class="act-brow act-brow-r" d="M4 -162.2 q4.8 -1.8 9.6 1.2" stroke="${p.hair}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
            </g>
            <g class="act-eyes">${eye(-8.6)}${eye(8.6)}</g>
            <path class="act-lid" d="M-13 -152.5 q4.5 4 9 .5" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path class="act-lid" d="M4 -152 q4.5 3.5 9 -.5" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path d="M1.4 -151 q2.6 5.4 -2.4 6.4" stroke="${p.skin2}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <ellipse cx="-14" cy="-144" rx="4.4" ry="2.5" fill="#e2856c" opacity=".2"/>
            <ellipse cx="14" cy="-144" rx="4.4" ry="2.5" fill="#e2856c" opacity=".2"/>
            ${beard}
            <g class="act-mouths">
              <path class="act-lip" d="M-6.5 -135 q6.5 4.6 13 0" stroke="${INK}" stroke-width="2.3" fill="none" stroke-linecap="round"/>
              <path class="act-lipstern" d="M-6.5 -134 q6.5 -1 13 0" stroke="${INK}" stroke-width="2.3" fill="none" stroke-linecap="round"/>
              <path class="act-lipsmile" d="M-7 -136 q7 9 14 0 q-7 4.6 -14 0z" fill="#7a3a2c" stroke="${INK}" stroke-width="1.3"/>
              <path class="act-lipfrown" d="M-6.5 -131.6 q6.5 -3.8 13 0" stroke="${INK}" stroke-width="2.3" fill="none" stroke-linecap="round"/>
              <path class="act-lipo" d="M-3.4 -135.5 q3.4 -6.4 6.8 0 q-3.4 6.4 -6.8 0z" fill="#7a3a2c" stroke="${INK}" stroke-width="1.2"/>
              <ellipse class="act-mouth" cx="0" cy="-134.5" rx="4.6" ry="2.6" fill="#6a2e24" stroke="${INK}" stroke-width="1.2"/>
            </g>
            ${tears}
            ${crown}
            ${gift}
            ${zzz}
          </g>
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
      { at: 32, bg: 0, cast: [['isabella', 190, .72]], place: 'El castillo' }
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
      { at: 27, bg: 11, cast: [['alejandro', 84, .7], ['isabella', 150, .68], ['lucas', 216, .56], ['emilia', 300, .58]], place: 'El jardín secreto' },
      { at: 28, bg: 11, cast: [['isabella', 160, .7], ['emilia', 226, .6]], place: 'El jardín secreto' }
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
  const castInner = list => (list || []).map(([id, x, s], i) => actor(id, x, s, (i * 0.7).toFixed(1))).join('') + '<g class="eplinks"></g>';
  const castHTML = list => `<svg class="epcast" viewBox="0 0 400 225" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${castInner(list)}</svg>`;

  /* ───────────── the player ───────────── */
  const P = { c: 0, i: 0, list: [], playing: false, timer: null, speakOn: ST.seriesVoice !== false, shot: null, layer: 0, speakers: [], lastWho: null, lastM: null, lastF: null, focus: null };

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

  /* ───────────── what the sentence has them doing ─────────────
     The sentence is the script. Spanish puts the actor right before the verb («El rey tomó
     la mano»), and «su esposo», «el duque» or «los gemelos» name the partner, so the same
     reading that finds the speaker finds who acts, and with whom. Only people drawn in the
     shot move: a crowd, a servant, or somebody offstage animates nobody. */
  const ALIAS = {
    isabella: ['isabella', 'reina', 'madre', 'mama', 'esposa'],
    alejandro: ['alejandro', 'rey', 'padre', 'papa', 'esposo'],
    emilia: ['emilia', 'nina', 'hermana', 'gemela'],
    lucas: ['lucas', 'nino', 'hermano', 'gemelo'],
    ricardo: ['ricardo', 'duque', 'primo']
  };
  const GROUPS = [
    [/\b(los reyes|los dos reyes|los padres|sus padres)\b/, ['alejandro', 'isabella']],
    [/\b(los gemelos|los hermanos|los ninos|los hijos)\b/, ['emilia', 'lucas']]
  ];
  function mentionsIn(t, ids) {
    const out = [];
    GROUPS.forEach(([re, group]) => {
      const g = re.exec(t);
      if (g) out.push({ ids: group.filter(i => ids.includes(i)), at: g.index, end: g.index + g[0].length });
    });
    ids.forEach(id => (ALIAS[id] || [id]).forEach(w => {
      const re = new RegExp('(^|[^a-z])' + w + '(?![a-z])', 'g');
      let m;
      while ((m = re.exec(t))) out.push({ ids: [id], at: m.index + m[1].length, end: m.index + m[1].length + w.length });
    }));
    return out.filter(x => x.ids.length).sort((a, b) => a.at - b.at || a.end - b.end);
  }
  /* what is worth animating, most specific first; the last field is a guard that cancels
     the verb when the sentence says it did not happen («no pudo dormir», «nadie me abrazó») */
  const DO = [
    ['hold', /\btomo la mano\b|\btomaron la mano\b|\bse dieron la mano\b/, 'pair'],
    ['hug', /\babraz/, 'pair', /\bnadie\b/],
    ['crown', /\bpuso una corona\b/, 'gift'],
    ['carry', /\ben los brazos\b/, 'owner'],
    ['lean', /\bapoyo la cabeza\b/, 'lean'],
    ['hands', /\bse tapo la boca\b|\bpara no reir\b/, 'self'],
    ['cry', /\blloro\b|\blloraba\b|\blloraron\b|\bllorando\b|\bllorar\b/, 'self'],
    ['laugh', /\bse rio\b|\bse reia\b|\bse rieron\b|\brieron\b|\briendo\b|\brisas?\b|\bcarcajada\b|\bempezo a reir\b/, 'self'],
    ['wow', /\babrio mucho los ojos\b|\bde sorpresa\b|\bsorpresa\b/, 'self'],
    ['sleep', /\bdurmio\b|\bdurmieron\b|\bdurmiendo\b|\bdormir\b|\bdormia\b/, 'self', /\b(no pudo|no pudieron|ninguno|antes de dormir)\b/],
    ['sip', /\btomo (un poco de )?te\b|\bbebio\b/, 'self'],
    ['reach', /\btoco\b|\btocaba\b|\btocar\b/, 'self'],
    ['eat', /\bcomio\b|\bcomieron\b|\bcomiendo\b|\bcomer\b|\bcomia\b/, 'self', /\bdejaron de comer\b/],
    ['read', /\bleyo\b|\bleer\b|\bleyendo\b|\bleia\b/, 'self'],
    ['write', /\bescrib/, 'self'],
    ['sit', /\bse sento\b|\bse sentaron\b|\bsentada\b|\bsentado\b|\bsentados\b|\bse sienta\b|\bcenaron\b/, 'self'],
    ['crouch', /\bse agacho\b/, 'self'],
    ['shiver', /\btemblando\b|\btemblor\b/, 'self'],
    ['jump', /\bsalto\b|\bsaltaron\b|\bsaltar\b/, 'self'],
    ['run', /\bcorrio\b|\bcorrieron\b|\bcorriendo\b|\bcorria\b|\bcorrer\b/, 'self'],
    ['wave', /\bsalud(aba|aban|o|aron|ar|ando)\b/, 'self'],
    ['clap', /\baplaud/, 'self'],
    ['toast', /\blevanto su copa\b/, 'self'],
    ['away', /\bmiro hacia otro lado\b|\bmiro a otro lado\b/, 'self'],
    ['head-down', /\bbajo la cabeza\b/, 'self'],
    ['step', /\bdio un paso\b/, 'self'],
    ['smile', /\bsonrio\b|\bsonreia\b|\bsonrie\b|\bsonriendo\b|\bsonrisa\b/, 'smile', /\bno sonr/],
    ['sad', /\btriste|\blagrima|\bno sonr/, 'sad'],
    ['look', /\bse miraron\b|\bse miran\b|\bmiro\b|\bmiraba\b|\bmirando\b|\bmirar\b|\bmira\b|\bvio\b/, 'look']
  ];

  function actsFor(text) {
    const cast = (P.shot && P.shot.cast) || [];
    const ids = cast.map(c => c[0]);
    const res = { kind: {}, lean: {}, face: {}, links: [] };
    if (!ids.length) return res;
    /* actions live in the narration, not inside the quotation marks: «estás triste?» is
       what somebody says, not something the cast does */
    const t = plain((text || '').replace(/«[^»]*»/g, ' ').replace(/"[^"]*"/g, ' '));
    const ms = mentionsIn(t, ids);
    const everywhere = mentionsIn(t, Object.keys(PAL));   // who the whole sentence names
    const xOf = id => { const c = cast.find(x => x[0] === id); return c ? c[1] : 0; };
    const faceTo = (a, b) => { if (a && b && a !== b) res.face[a] = xOf(b) > xOf(a) ? 'r' : 'l'; };
    const nearest = id => {
      let best = null, bd = 1e9;
      cast.forEach(([i, x]) => { if (i === id) return; const d = Math.abs(x - xOf(id)); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const put = (id, k) => { if (id && ids.includes(id) && !res.kind[id]) res.kind[id] = k; };
    let last = null;
    /* who does the verb: the closest name before it, but only inside its own clause — a
       name in the clause before («Lucas saltó … y abrazó al rey») is the actor, while a
       name after a comma usually belongs to something else. */
    const subjectIn = (list, at) => {
      const from = Math.max(0, at - 70), chunk = t.slice(from, at + 26);
      let start = from;
      const sep = /(\s+y\s+|\s+pero\s+|,\s*|;\s*|\.\s*)/g;
      let m;
      while ((m = sep.exec(chunk))) {
        const end = from + m.index + m[0].length;
        if (end <= at) start = end; else break;
      }
      let before = null, after = null;
      /* the after-window must not reach across a comma into the next clause */
      const rest = t.slice(at + 1).search(/(\s+y\s+|\s+pero\s+|,\s*|;\s*|\.\s*)/);
      const clauseEnd = rest < 0 ? t.length : at + 1 + rest;
      /* a name right after the verb is only the subject if no preposition introduces it:
         «se sentaron con los gemelos» is the parents sitting, not the twins */
      const objectish = x => /(^|[^a-z])(con|a|de|para|por|en|al|del|sin|hacia|sobre)\s+(la|el|los|las|un|una|su|sus|mi|mis)?\s*$/.test(t.slice(Math.max(0, x.at - 16), x.at));
      list.forEach(x => {
        if (x.at >= start && x.end <= at + 2 && (!before || x.at > before.at)) before = x;
        if (x.at >= at && x.at - at < 18 && x.at < clauseEnd && !objectish(x) && (!after || x.at < after.at)) after = x;
      });
      if (before) return before.ids;
      if (after) return after.ids;
      return null;
    };
    const subjectAt = at => subjectIn(ms, at);
    /* a sentence about somebody the shot does not draw animates nobody, rather than the
       nearest figure standing there */
    const elsewhere = () => Object.keys(PAL).some(id => !ids.includes(id) &&
      (ALIAS[id] || [id]).some(w => wordAt(t, w, 0) >= 0));
    const plural = m => /(aron|ieron|eron|aban|ian)\s*$/.test(m);
    DO.forEach(([kind, re, mode, ban]) => {
      if (ban && ban.test(t)) return;
      const m = re.exec(t);
      if (!m) return;
      if (OFFSTAGE.some(n => wordAt(t, n, 0) >= 0)) return;
      /* the verb's actor, read from the whole sentence: «Alejandro leyó cuentos a los
         niños» is Alejandro's line even when only the children are drawn — then nobody
         here does anything, because the one doing it is not in this shot */
      const any = subjectIn(everywhere, m.index);
      if (any && !any.some(x => ids.includes(x))) return;
      const subj = any && any.some(x => ids.includes(x)) ? any.filter(x => ids.includes(x)) : subjectAt(m.index);
      if (subj) last = subj[0];
      const s = (subj || [last]).filter(x => x && ids.includes(x))[0] || null;
      if (mode === 'look') {
        if (/\bmiro hacia otro lado\b|\bmiro a otro lado\b/.test(t)) return;   // the away rule owns this one
        if (/\bse miraron\b|\bse miran\b/.test(t)) cast.forEach(([id]) => faceTo(id, nearest(id)));
        else {
          const target = ms.find(x => x.at >= m.index && x.at - m.index < 44) || ms.find(x => x.ids[0] !== s);
          if (s && target) faceTo(s, target.ids[0]);
        }
        return;
      }
      if (mode === 'pair') {
        /* the actor may be named in the clause before the verb («Isabella corrió … y la
           abrazó»), so fall back to the first person the sentence names */
        const actor = s || (ms[0] && ms[0].ids.filter(x => ids.includes(x))[0]) || last;
        let partner = null;
        ms.forEach(x => { if (!partner && x.at >= m.index && x.ids.length === 1 && x.ids[0] !== actor) partner = x.ids[0]; });
        if (!partner) ms.forEach(x => { if (!partner && x.ids.length === 1 && x.ids[0] !== actor) partner = x.ids[0]; });
        if (!partner && P.focus && P.focus !== actor) partner = P.focus;
        if (!partner) partner = nearest(actor);
        if (!actor || !partner || actor === partner || !ids.includes(partner)) return;
        res.kind[actor] = kind; res.kind[partner] = kind;
        res.links.push({ kind, a: actor, b: partner });
        faceTo(actor, partner); faceTo(partner, actor);
        res.lean[actor] = xOf(partner) > xOf(actor) ? 'r' : 'l';
        res.lean[partner] = xOf(actor) > xOf(partner) ? 'r' : 'l';
        return;
      }
      if (mode === 'gift') {
        const targets = [];
        ms.forEach(x => { if (x.at > m.index) x.ids.forEach(i => { if (i !== s && !targets.includes(i)) targets.push(i); }); });
        (targets.length ? targets : ids.filter(i => i !== s)).forEach(i => put(i, kind));
        return;
      }
      if (mode === 'owner') {
        const own = ms.find(x => x.at > m.index);
        if (own) put(own.ids[0], kind);
        return;
      }
      if (mode === 'lean') {
        const target = ms.find(x => x.at >= m.index && x.ids[0] !== s);
        if (s && target) {
          put(s, kind);
          res.face[s] = xOf(target.ids[0]) > xOf(s) ? 'r' : 'l';
          res.lean[s] = res.face[s];
        }
        return;
      }
      if (mode === 'smile' || mode === 'sad') {
        let who = subj ? subj.filter(x => ids.includes(x)) : [];
        if (!who.length) {                       // «la reina ... siempre sonreía»: the name is earlier in the sentence
          let near = null;
          ms.forEach(x => { if (x.end <= m.index && m.index - x.at < 46 && (!near || x.at > near.at)) near = x; });
          if (near) who = near.ids.filter(x => ids.includes(x));
        }
        /* «los dos» is a pair, never whoever happens to be focused */
        if (!who.length && /\blos dos\b/.test(t)) {
          const twins = P.focus === 'emilia' || P.focus === 'lucas';
          who = (twins ? ['emilia', 'lucas'] : ['alejandro', 'isabella']).filter(x => ids.includes(x));
        }
        /* «…», dijo con una sonrisa: the smile belongs to whoever spoke, and if that
           person is not drawn it is nobody here — not the whole room */
        if (!who.length && /[«»\"]/.test(text || '') && !(P.speakers && P.speakers.length)) return;
        /* a stranger the story names but the shot does not draw («una señora mayor») smiles,
           not the nearest figure standing there */
        if (!who.length && /\b(una|un|otra|otro|la|el) (señora|senora|mujer|hombre|muchacha|muchacho|joven|anciana|anciano|gente|personas?|guardias?|soldados?|criada|cocinera|vecina|vecino)\b/.test(t)) return;
        if (!who.length && P.focus && ids.includes(P.focus)) who = [P.focus];   // «no sonreía casi nunca»: the one the story is with
        if (!who.length && elsewhere()) return;
        (who.length ? who : (P.speakers && P.speakers.length ? P.speakers : ids)).forEach(id => put(id, kind));
        return;
      }
      let who = subj ? subj.filter(x => ids.includes(x)) : [];
      if (!who.length && kind === 'clap') return;      // a crowd applauds; nobody drawn does
      if (!who.length && /\b(las personas|la gente|los guardias|los soldados|los vecinos|la multitud)\b/.test(t)) return;
      /* «los dos» is a pair already in the story: the two parents, or the twins, never
         whoever happens to stand beside them */
      if (!who.length && /\blos dos\b/.test(t)) {
        const twins = P.focus === 'emilia' || P.focus === 'lucas';
        who = (twins ? ['emilia', 'lucas'] : ['alejandro', 'isabella']).filter(x => ids.includes(x));
      }
      /* a plural verb takes everyone it names: «Isabella y Alejandro se sentaron»; with no
         subject at all («se sentaron con los gemelos») it is everyone in the shot */
      if (plural(m[0])) {
        if (!who.length) who = ids.slice();
        else who = who.concat(...ms.map(x => x.ids)).filter((v, i, a) => a.indexOf(v) === i && ids.includes(v));
      }
      if (kind === 'away' && who.length) who.forEach(id => {
        const o = nearest(id);
        if (o) res.face[id] = xOf(o) > xOf(id) ? 'l' : 'r';   // face the other way
      });
      if (!who.length && ms.length) who = ms[0].ids.filter(x => ids.includes(x));
      if (!who.length && elsewhere()) return;
      who.forEach(id => put(id, kind));
    });
    return res;
  }

  /* the arms that are not on the figure: two sleeves reaching to a shared clasp, or two
     arms over the other's shoulder. Drawn above the bodies so the hands read clearly. */
  function pairArt(link) {
    const cast = (P.shot && P.shot.cast) || [];
    const A = cast.find(c => c[0] === link.a), B = cast.find(c => c[0] === link.b);
    if (!A || !B) return '';
    const [ia, xa, sa] = A, [ib, xb, sb] = B;
    const L = xa <= xb ? { id: ia, x: xa, s: sa } : { id: ib, x: xb, s: sb };
    const R = xa <= xb ? { id: ib, x: xb, s: sb } : { id: ia, x: xa, s: sa };
    const pl = PAL[L.id], pr = PAL[R.id];
    const sc = (L.s + R.s) / 2, w = 9.6 * Math.min(L.s, R.s);
    const f = n => n.toFixed(1);
    const shL = { x: L.x + 25 * L.s, y: 212 - 118 * L.s };
    const shR = { x: R.x - 25 * R.s, y: 212 - 118 * R.s };
    const sleeve = (a, c, b, col) => `<path d="M${f(a.x)} ${f(a.y)} Q${f(c.x)} ${f(c.y)} ${f(b.x)} ${f(b.y)}" fill="none" stroke="${INK}" stroke-width="${f(w + 2.2)}" stroke-linecap="round" opacity=".85"/>` +
      `<path d="M${f(a.x)} ${f(a.y)} Q${f(c.x)} ${f(c.y)} ${f(b.x)} ${f(b.y)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
    const hand = (p, pt, r) => `<circle cx="${f(pt.x)}" cy="${f(pt.y)}" r="${f(r)}" fill="${p.skin}" stroke="${INK}" stroke-width="1.7"/>`;
    /* an embrace: the figures lean in and their arms close, and a small heart appears
       over the pair so the gesture reads at a glance. If somebody stands between them
       the heart would float over a stranger, so it is left out. */
    if (link.kind === 'hug') {
      if (Math.abs(xa - xb) > 150) return '';
      if (cast.some(c => c[0] !== ia && c[0] !== ib && c[1] > Math.min(xa, xb) + 8 && c[1] < Math.max(xa, xb) - 8)) return '';
      const hx = (xa + xb) / 2, hy = 212 - 196 * sc;
      return `<g transform="translate(${f(hx)},${f(hy)}) scale(${sc.toFixed(2)})">` +
        `<path class="epheart" d="M0 15 C-17 3 -15 -11 -5.4 -11 C-1.4 -11 0 -7 0 -4.6 C0 -7 1.4 -11 5.4 -11 C15 -11 17 3 0 15z" fill="#d8495f" stroke="${INK}" stroke-width="2"/></g>`;
    }
    const hy = 212 - 88 * sc, hx = (shL.x + shR.x) / 2;
    const B1 = { x: hx - 3, y: hy }, B2 = { x: hx + 3, y: hy };
    const C1 = { x: (shL.x + B1.x) / 2, y: hy + 18 };
    const C2 = { x: (shR.x + B2.x) / 2, y: hy + 18 };
    const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const cuff = (a, b, p) => { const q = mix(a, b, .74); return `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${f(4.6 * sc)}" fill="${p.trim}" stroke="${INK}" stroke-width="1.3"/>`; };
    return sleeve(shL, C1, B1, pl.cloth) + sleeve(shR, C2, B2, pr.cloth) +
      cuff(shL, B1, pl) + cuff(shR, B2, pr) +
      hand(pl, B1, 5.8 * sc) + hand(pr, B2, 5.8 * sc);
  }

  /* put the pose on the figures drawn in the shot */
  function applyActs() {
    const acts = actsFor(P.list[P.i] && P.list[P.i].es);
    const cast = (P.shot && P.shot.cast) || [];
    $$('.epcast .actor').forEach(el => {
      const id = el.getAttribute('data-id');
      const cls = ['actor'];
      if (PAL[id] && PAL[id].stern) cls.push('stern');
      if (PAL[id] && PAL[id].type === 'dress') cls.push('dressy');
      if (acts.kind[id]) cls.push('x-' + acts.kind[id]);
      if (acts.face[id]) cls.push('f-' + acts.face[id]);
      if (acts.lean[id]) cls.push('t-' + acts.lean[id]);
      acts.links.forEach(l => {
        if (l.kind === 'hug' || (l.a !== id && l.b !== id)) return;   // a hug keeps both arms
        const me = cast.find(c => c[0] === id), other = cast.find(c => c[0] === (l.a === id ? l.b : l.a));
        if (me && other) cls.push(other[1] > me[1] ? 'h-r' : 'h-l');
      });
      el.setAttribute('class', cls.join(' '));
      el.style.removeProperty('--mx');
    });
    /* an embrace is contact: the one doing the hugging steps up to the other, as long as
       nobody stands between them. */
    acts.links.filter(l => l.kind === 'hug').forEach(l => {
      const A = cast.find(c => c[0] === l.a), B = cast.find(c => c[0] === l.b);
      if (!A || !B) return;
      const lo = Math.min(A[1], B[1]), hi = Math.max(A[1], B[1]), gap = hi - lo;
      if (gap > 150 || gap < 62) return;
      if (cast.some(c => c[0] !== l.a && c[0] !== l.b && c[1] > lo + 8 && c[1] < hi - 8)) return;
      const dir = B[1] > A[1] ? 1 : -1;
      const mv = Math.min(46, gap - 64);
      const ea = document.querySelector('.epcast .actor[data-id="' + l.a + '"]');
      if (ea) ea.style.setProperty('--mx', (dir * mv) + 'px');
    });
    const front = $('.eplinks');
    if (front) front.innerHTML = acts.links.map(pairArt).join('');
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
    if (cast) cast.innerHTML = castInner(shot.cast);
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
    applyActs();
    big.textContent = S.lang === 'en' ? s.en : s.es;
    second.textContent = S.lang === 'en' ? s.es : s.en;
    $('#epProg').style.width = Math.round((P.i + 1) / P.list.length * 100) + '%';
    $('.eppos').textContent = `Sentence ${P.i + 1} of ${P.list.length} · Episode ${P.c + 1} of ${book().chapters.length}`;
    P.focus = here || P.focus;                  // who the story is following, for «la abrazó»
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
    P.speakers = []; P.lastWho = null; P.lastM = null; P.lastF = null; P.focus = null;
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
      <p class="nffoot">La historia en vídeo es <a href="#/series/${STORY.book}">La familia del reino de las rosas</a>, con ${book().chapters.length} episodios. Las demás llegarán una por una.</p>
    </section>`);
  }

  /* ───────────── the section: the home, rows of every story ─────────────
     This is the shelf you land on, not any one title's page: a featured story,
     then the posters of every story. No episode belongs here: the episodes of a
     story live on its own page, one tap away. */
  function render() {
    stop();
    const b = book();
    if (!b) return go('/library');
    const eps = b.chapters, seen = eps.filter((_, i) => watched(i)).length;
    const totalMin = mins(eps.reduce((n, _, i) => n + sentsOf(i).length, 0));
    const resume = seen ? Math.max(0, eps.findIndex((_, i) => !watched(i))) : 0;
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
      <p class="nffoot">Cada historia tendrá su propia serie animada, capítulo a capítulo y con su cuestionario. Las demás te esperan en <a href="#/series">Todas las series</a>.</p>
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
