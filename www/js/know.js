'use strict';
/* ───────────── word knowledge: earned by reading without help and by quiz answers ─────────────
   Every tracked word (a word you looked up or saved) carries a score from 0 to 100.
   Reading a sentence that contains it without opening the translation raises the score.
   Opening the word panel, the sentence help or the page translation lowers it.
   Quiz and review answers move it the most. A word counts as learned at 80 or more;
   nothing can be marked learned by hand. */
const Know = (() => {
  const K = { read: 6, sentenceHelp: -6, wordHelp: -14, right: 50, wrong: -30, learned: 80, weak: 40, max: 100 };
  const scoreOf = w => typeof w.score === 'number' ? w.score : (w.learned ? 100 : 0);
  function sync(w) {
    w.score = clamp(Math.round(scoreOf(w)), 0, K.max);
    w.learned = w.score >= K.learned;
    w.review = w.score < K.weak;
    w.plain = w.plain || 0;
    w.helps = w.helps || 0;
    return w;
  }
  function bump(form, delta) {
    const w = ST.words[form]; if (!w) return null;
    w.score = clamp(scoreOf(w) + delta, 0, K.max);
    return sync(w);
  }
  const wordsIn = s => [...new Set(tokens(s.es).map(t => t.lw))];
  /* the sentence was read and left without opening its translation */
  function readSentence(s) {
    for (const lw of wordsIn(s)) {
      if (!ST.words[lw]) continue;
      bump(lw, K.read);
      ST.words[lw].plain++;
    }
  }
  /* the reader opened the word panel (form) or the help for this sentence (form = null) */
  function helpSentence(s, form) {
    if (!s) return;
    for (const lw of wordsIn(s)) {
      const w = ST.words[lw]; if (!w) continue;
      bump(lw, lw === form ? K.wordHelp : K.sentenceHelp);
      w.helps++;
    }
    save();
  }
  /* a page is being left: credit the sentences that were read without help */
  function creditPage(sents, helped) {
    if (!sents || !sents.length) return;
    for (const s of sents) {
      if (helped.has(s.id)) { ST.readSents.helped = (ST.readSents.helped || 0) + 1; continue; }
      readSentence(s);
      ST.readSents.plain = (ST.readSents.plain || 0) + 1;
    }
    save();
  }
  function advice(w) {
    sync(w);
    if (w.learned) return 'Learned. Keep reading sentences with it without the translation to keep it there.';
    if (w.score >= K.weak) return 'Getting there. Each sentence you read with this word without opening the translation raises it, and a right quiz answer raises it a lot.';
    if (w.helps) return 'Not solid yet: you checked this word while reading, so it dropped. Read it in context without the translation, or answer it right in a quiz.';
    return 'Not solid yet. Read sentences with it without opening the translation, and answer it right in a quiz to raise it.';
  }
  /* records saved by earlier versions have no score yet */
  function migrate() {
    let changed = false;
    for (const w of Object.values(ST.words)) {
      if (typeof w.score !== 'number') { w.score = w.learned ? 100 : w.saved ? 50 : 0; changed = true; }
      sync(w);
    }
    if (!ST.readSents) ST.readSents = { plain: 0, helped: 0 };
    if (changed) save();
  }
  return { K, scoreOf, sync, bump, helpSentence, creditPage, advice, migrate };
})();
