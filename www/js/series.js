'use strict';
/* ───────────── series: slow Spanish shows, made for learners (nothing published yet) ───────────── */
const Series = (() => {
  function render() {
    setMain(`<section class="series">
      <header class="shead2"><div class="label">En vídeo</div><h1>Series</h1><p class="sub">Slow Spanish series made for learners: a few minutes per episode, spoken slowly, Spanish with the English underneath.</p></header>
      <div class="empty series-empty">
        ${ORNAMENT}
        <h2>Nothing here yet</h2>
        <p>Our own slow Spanish series are being made now. Each episode will be short enough to watch twice.</p>
        <div class="note left"><span class="label">How it will work</span>
          <p><b>Slower than television.</b> One scene at a time, clear speech, pauses long enough to follow.</p>
          <p><b>Both languages on screen.</b> The Spanish line, with its English underneath, the way the stories read.</p>
          <p><b>Yours offline.</b> Episodes stay on the phone, free, and without ads.</p>
        </div>
        <p><span class="lvl">Coming soon</span></p>
        <p class="small">Until then the stories are on <a href="#/library">the shelf</a>, and the <a href="#/tutor">tutor</a> will read any line aloud.</p>
      </div>
    </section>`);
  }
  return { render };
})();
Routes.series = () => Series.render();
