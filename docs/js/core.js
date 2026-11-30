'use strict';
/* ───────────────────────── core: helpers, storage, settings, router ───────────────────────── */
const APP_VERSION = '1.20.2';
const APP_NAME = 'Biblioteca de las Rosas';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => dateKey(new Date());
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const stripAccents = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ── settings (localStorage, synchronous so the first paint is correct) ── */
const SETTINGS_DEFAULT = {
  theme: 'light', esSize: 21, enSize: 16, lineH: 1.75, width: 640,
  anim: true, sound: true, mode: 'beginner', assist: true,
  sentHL: true, vocabHL: true, rate: 0.8, tapMode: 'words', level: 'all', shelf3d: true,
  lang: 'es'          // the language of the big line: 'es' or 'en'
};
let S = { ...SETTINGS_DEFAULT };
try { Object.assign(S, JSON.parse(localStorage.getItem('sl.settings') || '{}')); } catch (e) { /* ignore */ }
function saveSettings() { try { localStorage.setItem('sl.settings', JSON.stringify(S)); } catch (e) { /* ignore */ } }
function applySettings() {
  const r = document.documentElement;
  r.dataset.theme = S.theme;
  r.style.setProperty('--es-size', S.esSize + 'px');
  r.style.setProperty('--en-size', S.enSize + 'px');
  r.style.setProperty('--lh', S.lineH);
  r.style.setProperty('--width', S.width + 'px');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.toggle('nosenthl', !S.sentHL);
  document.body.classList.toggle('noanim', !S.anim || reduce);
  if (typeof FX !== 'undefined') FX.refresh();
}

/* ── persistent state (IndexedDB + localStorage mirror) ── */
const ST_DEFAULT = () => ({
  v: 2, ts: 0,
  progress: {},   // bookId -> {ch,page,last, pages:{"c:p":1}, chapters:{c:{done,skipped,best,last,total}}}
  bookmarks: [],  // {book,ch,page,ts}
  saved: {},      // bookId -> true
  recent: [],     // bookIds, most recent first
  words: {},      // form -> word record
  quizLog: [],    // {book,ch,pts,total,ts}
  kindStats: {},  // kind -> {ok,bad}
  mistakes: [],   // {b,c,i,ts}
  days: {},       // yyyy-mm-dd -> true
  readSents: { plain: 0, helped: 0 },  // sentences left without / with a translation check
  writing: [],    // {ts,text}
  levelTest: null // {level, ok, total, per, ts} from the tutor's placement test
});
let ST = ST_DEFAULT();

const DB = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('bibliotecaRosas', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res();
        r.onblocked = () => res();
      } catch (e) { res(); }
    });
  },
  get(k) {
    return new Promise(res => {
      if (!this.db) return res(null);
      try { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result ?? null); q.onerror = () => res(null); } catch (e) { res(null); }
    });
  },
  set(k, v) {
    return new Promise(res => {
      if (!this.db) return res(false);
      try { const t = this.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false); } catch (e) { res(false); }
    });
  }
};

async function loadState() {
  await DB.open();
  let a = await DB.get('state');
  let b = null;
  try { b = JSON.parse(localStorage.getItem('sl.state') || 'null'); } catch (e) { /* ignore */ }
  const pick = (a && b) ? (a.ts >= b.ts ? a : b) : (a || b);
  ST = Object.assign(ST_DEFAULT(), pick || {});
  // ask the browser not to evict our data
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* ignore */ }
}
let saveTimer = null;
function save(now) {
  ST.ts = Date.now();
  const write = () => {
    saveTimer = null;
    const json = JSON.stringify(ST);
    try { localStorage.setItem('sl.state', json); } catch (e) { /* quota */ }
    DB.set('state', JSON.parse(json));
  };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer); saveTimer = setTimeout(write, 250);
}
window.addEventListener('pagehide', () => save(true));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (typeof Reader !== 'undefined' && Reader.credit) Reader.credit();
  save(true);
});

function markDay() { const d = today(); if (!ST.days[d]) { ST.days[d] = true; } }

/* ── toasts, sheets, errors ── */
function toast(msg, ms = 2800) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, ms);
}
/* Every open panel owns one history entry, so the phone's back button (and the browser's)
   closes the panel instead of leaving the reader. */
let sheetHistory = false, sheetPopping = false, sheetDismissed = null;
function openSheet(html, cls = '') {
  const w = $('#sheetWrap'); const s = $('#sheet');
  s.className = 'sheet ' + cls; s.innerHTML = html;
  w.classList.toggle('passive', cls.includes('passive'));
  w.hidden = false; requestAnimationFrame(() => w.classList.add('open'));
  if (!sheetHistory) { sheetHistory = true; history.pushState({ sheet: 1 }, ''); }
}
function hideSheet() {
  const w = $('#sheetWrap'); w.classList.remove('open');
  setTimeout(() => { if (!w.classList.contains('open')) w.hidden = true; }, 220);
  document.body.classList.remove('sheetopen');
  if (typeof Reader !== 'undefined') Reader.onSheetClosed();
}
/* Resolves after the panel's history entry is gone, so a caller that navigates
   straight after closing ("Leave quiz") does not have its navigation undone. */
function closeSheet() {
  sheetDismissed = null;                 // closed by a button: no answer is owed
  hideSheet();
  if (!sheetHistory) return Promise.resolve();
  sheetHistory = false; sheetPopping = true;
  return new Promise(res => {
    let t = 0;
    const done = () => { clearTimeout(t); removeEventListener('popstate', done); res(); };
    t = setTimeout(done, 400);           // fallback if the browser never reports the step
    addEventListener('popstate', done, { once: true });
    history.back();
  });
}
addEventListener('popstate', () => {
  if (sheetPopping) { sheetPopping = false; return; }   // our own history.back()
  if (!sheetHistory) return;
  sheetHistory = false;
  const cb = sheetDismissed; sheetDismissed = null;
  hideSheet();
  if (cb) cb();                                           // dismissed with the back button
});
function confirmBox(msg, yes = 'Yes', no = 'Cancel') {
  return new Promise(res => {
    openSheet(`<div class="confirm"><p>${esc(msg)}</p><div class="row end"><button class="btn ghost" data-act="cfNo">${esc(no)}</button><button class="btn danger" data-act="cfYes">${esc(yes)}</button></div></div>`, 'small');
    sheetDismissed = () => res(false);
    ACT.cfYes = () => { closeSheet().then(() => res(true)); };
    ACT.cfNo = () => { closeSheet().then(() => res(false)); };
  });
}
function showError(err) {
  const msg = (err && err.stack) ? err.stack : String(err);
  if (/ResizeObserver/.test(msg)) return;
  const box = $('#errBox'); if (!box) return;
  $('#errText').value = `${APP_NAME} v${APP_VERSION}\n${new Date().toISOString()}\n${navigator.userAgent}\n\n${msg}`;
  box.hidden = false;
}
window.addEventListener('error', e => showError(e.error || e.message));
window.addEventListener('unhandledrejection', e => showError(e.reason));

/* ── actions: one delegated click handler for every [data-act] ── */
const ACT = {};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const fn = ACT[t.dataset.act];
  if (fn) { sfx('tap'); fn(t, e); }
});
ACT.copyErr = () => {
  const ta = $('#errText'); ta.select();
  (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => toast('Error text copied'), () => { document.execCommand('copy'); toast('Error text copied'); });
};
ACT.closeErr = () => { $('#errBox').hidden = true; };
ACT.closeSheet = () => closeSheet();

/* ── sound (synthesized, no files) ── */
let actx = null, noiseBuf = null;
/* one second of quiet noise, reused for everything that should sound like paper or a breath */
function noiseBuffer(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const n = Math.floor(ctx.sampleRate * 0.4);
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function sfx(name) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime;
    const note = (f, d, type = 'sine', v = 0.05, at = 0) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(v, t0 + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
      o.start(t0 + at); o.stop(t0 + at + d + 0.02);
    };
    /* a breath of filtered noise: paper turning, a book sliding out */
    const hiss = (dur, f0, f1, v, at = 0) => {
      const src = actx.createBufferSource(); src.buffer = noiseBuffer(actx);
      const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
      f.frequency.setValueAtTime(f0, t0 + at);
      f.frequency.exponentialRampToValueAtTime(f1, t0 + at + dur);
      const g = actx.createGain();
      src.connect(f); f.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(v, t0 + at + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      src.start(t0 + at, 0.01); src.stop(t0 + at + dur + 0.02);
    };
    /* a low thump: the weight of a book being lifted or set down */
    const thump = (f0, f1, dur, v, at = 0) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f0, t0 + at);
      o.frequency.exponentialRampToValueAtTime(f1, t0 + at + dur * 0.7);
      o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(v, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
    };
    if (name === 'tap') note(660, 0.07, 'sine', 0.025);
    /* lifting a book off the shelf */
    else if (name === 'pickup') { thump(210, 105, 0.16, 0.05); hiss(0.15, 900, 2400, 0.035, 0.01); }
    /* sliding it back in */
    else if (name === 'drop') { thump(150, 62, 0.22, 0.06); hiss(0.14, 1600, 520, 0.03, 0.03); }
    /* a page turning: two short breaths, the paper lifting and falling */
    /* the page turn carries: it is the sound you hear most, so it sits well above the taps */
    else if (name === 'page') { hiss(0.2, 1000, 3400, 0.17); hiss(0.3, 650, 1800, 0.11, 0.07); }
    else if (name === 'ok') { note(660, 0.15, 'sine', 0.05); note(880, 0.25, 'sine', 0.05, 0.1); }
    else if (name === 'bad') { note(260, 0.22, 'triangle', 0.05); }
    else if (name === 'star') { note(1046, 0.2, 'sine', 0.04); note(1318, 0.3, 'sine', 0.04, 0.1); }
  } catch (e) { /* audio not available */ }
}

/* ── text-to-speech ──
   In the Android app the native Android voice is used (reliable). In a browser the Web Speech API is used.
   Browsers on Android often report an empty voice list even though speaking works, so an empty list is not treated as an error. */
let VOICES = [], voiceErrShown = false;
function loadVoices() { try { VOICES = speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function spanishVoice() {
  return VOICES.find(v => /^es[-_](ES|MX|US|419)/i.test(v.lang)) || VOICES.find(v => /^es/i.test(v.lang)) || null;
}
function nativeTTS() {
  try { return (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins && Capacitor.Plugins.TextToSpeech) || null; } catch (e) { return null; }
}
function voiceProblem(detail) {
  if (voiceErrShown) { toast('Audio could not play. Open Settings and tap "Test the Spanish voice" for help.', 4500); return; }
  voiceErrShown = true;
  showError('Spanish audio problem\n' + detail + '\n\nWhat to try: phone Settings > Text-to-speech > Speech Services by Google > Install voice data > Spanish. Then fully close and reopen the app, turn the media volume up, and try again.');
}
function speak(text, slow) {
  const rate = slow ? Math.max(0.4, S.rate - 0.25) : S.rate;
  const nat = nativeTTS();
  if (nat) {
    Promise.resolve(nat.stop()).catch(() => {}).then(() => nat.speak({ text, lang: 'es-ES', rate, pitch: 1.0, volume: 1.0, queueStrategy: 0 }))
      .catch(e => { voiceProblem('Native voice error: ' + (e && (e.message || e.errorMessage) || JSON.stringify(e))); });
    return;
  }
  if (!('speechSynthesis' in window)) { toast('Audio is not available in this browser. The text still works.'); return; }
  try {
    loadVoices();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = spanishVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
    u.rate = rate;
    let started = false;
    u.onstart = () => { started = true; };
    u.onerror = e => { if (e.error !== 'canceled' && e.error !== 'interrupted') voiceProblem('Browser speech error: ' + (e.error || 'unknown') + '. Voices found: ' + VOICES.length + (VOICES.length && !v ? ' (none are Spanish)' : '')); };
    speechSynthesis.speak(u);
    setTimeout(() => { if (!started && !speechSynthesis.speaking) voiceProblem('No sound started. Voices found: ' + VOICES.length + (VOICES.length && !v ? ' (none are Spanish)' : '') + '.'); }, 3000);
  } catch (e) { voiceProblem('Audio exception: ' + (e && e.message || e)); }
}

/* ── router (hash based, works with the Android back button) ── */
const Routes = {};
let currentRoute = '';
function go(path) { if (location.hash === '#' + path) route(); else location.hash = path; }
function route() {
  const path = location.hash.slice(1) || '/library';
  const parts = path.split('/').filter(Boolean);
  const name = parts[0] || 'library';
  if (currentRoute === 'read' && name !== 'read' && typeof Reader !== 'undefined') Reader.credit();
  currentRoute = name;
  closeSheetNow();
  if (typeof Shelf3D !== 'undefined') Shelf3D.release();
  const fn = Routes[name] || Routes.library;
  const main = $('#main');
  main.classList.remove('enter'); void main.offsetWidth;
  try { fn(...parts.slice(1)); } catch (e) { showError(e); }
  main.classList.add('enter');
  main.scrollTop = 0; window.scrollTo(0, 0);
  renderTabs(name);
  $('#app').dataset.view = name;
}
function closeSheetNow() {
  sheetHistory = false; sheetPopping = false;
  const cb = sheetDismissed; sheetDismissed = null;
  const w = $('#sheetWrap'); w.classList.remove('open'); w.hidden = true;
  document.body.classList.remove('sheetopen');
  if (typeof Reader !== 'undefined') Reader.onSheetClosed();
  if (cb) cb();
}
window.addEventListener('hashchange', route);

const TABS = [
  ['library', 'Library', 'M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v13h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z'],
  ['series', 'Series', 'M3 6h18v12H3zM10.4 9.8l4.4 2.6-4.4 2.6z'],
  ['notebook', 'Words', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4'],
  ['tutor', 'Tutor', 'M12 3l2.5 5.5L20 9.3l-4 4 1 5.7-5-2.8L7 19l1-5.7-4-4 5.5-.8z'],
  ['progress', 'Progress', 'M4 20V10M10 20V4M16 20v-8M22 20H2'],
  ['settings', 'Settings', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2']
];
function renderTabs(active) {
  const hide = ['read', 'quiz', 'review'].includes(active);
  const nav = $('#tabs'); nav.hidden = hide;
  nav.innerHTML = TABS.map(([id, label, d]) => `<a href="#/${id}" class="tab ${id === active || (active === 'book' && id === 'library') ? 'on' : ''}" aria-label="${label}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg><span>${label}</span></a>`).join('');
}
function footerHTML() {
  return `<footer class="foot"><span class="deco">✦</span> ${APP_NAME} · <span id="verTxt">v${APP_VERSION}</span> <span class="deco">✦</span></footer>`;
}
function setMain(html) { $('#main').innerHTML = html + footerHTML(); }

/* ── update banner ── */
async function checkVersion() {
  if (!navigator.onLine) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json();
    if (j.version && j.version !== APP_VERSION) $('#updateBanner').hidden = false;
  } catch (e) { /* offline or file:// */ }
}
ACT.reloadApp = async () => {
  try {
    if ('serviceWorker' in navigator) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); }
    if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); }
  } catch (e) { /* ignore */ }
  save(true);
  location.replace(location.pathname + '?r=' + Date.now() + location.hash);
};
ACT.dismissUpdate = () => { $('#updateBanner').hidden = true; };
