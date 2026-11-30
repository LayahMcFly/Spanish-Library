# Biblioteca de las Rosas

An offline Spanish reading library: tap a sentence for its translation, explanation and audio; tap a word for its definition, part of speech, lemma, example and a Save button. Includes chapter quizzes that unlock the next chapter, a vocabulary notebook, an offline tutor, a progress dashboard and settings.

**Status of the Android APK: not built.** The environment this app was written in has no Android SDK and cannot reach Google's build servers, so no APK exists yet. The Android project is generated and ready; the steps below build it.

## Folder layout

| Path | What it is |
|---|---|
| `www/` | The whole app (HTML, CSS, JS, fonts, icons, service worker) |
| `src/` | Source copies of the story and lexicon files |
| `tools/build.py` | Regenerates `www/sw.js` and `www/version.json` after any change |
| `tools/check.js`, `tools/extract.js` | Check that every story word has a definition |
| `tests/` | Playwright tests (`smoke.py`, `full.py`, `offline.py`) |
| `capacitor/` | Capacitor config and the generated Android project |
| `.github/workflows/build-apk.yml` | Builds a debug APK in GitHub's cloud |

## Option A: install as an app from the browser (no build, works now)

1. Put the contents of `www/` on any static host (GitHub Pages works).
2. Open the page in Chrome on your Android phone.
3. Open the Chrome menu and choose **Add to Home screen** (or **Install app**).
4. Open it once while online so the service worker caches everything. After that it runs with no connection.

## Option B: build the APK in the browser with GitHub Actions

1. Create a **new, separate** GitHub repository and upload this whole folder (drag and drop in the GitHub web page).
2. Open the **Actions** tab, choose **Build debug APK**, and press **Run workflow**.
3. When it finishes, open the run and download the artifact `biblioteca-de-las-rosas-debug-apk`. Unzip it to get `app-debug.apk`.

## Installing the APK on Android

1. Send `app-debug.apk` to your phone (Drive, email or USB).
2. Open it. If Android asks, allow installs from that source (Files or Chrome) in Settings.
3. Install and open **Biblioteca de las Rosas**.

## Option C: build on a computer with Android Studio

1. Install Node and Android Studio.
2. In `capacitor/`, run `npm install`, then `npx cap sync android`, then `npx cap open android`.
3. Choose **Build > Build APK(s)**.

## Updating the app

After changing anything in `www/`, bump `APP_VERSION` in `www/js/core.js`, run `python3 tools/build.py`, and rebuild. Installed copies show a "new version available" banner when `version.json` changes (online hosting only; the APK gets updates by installing a new APK).

Which number to bump (the footer shows `vMAJOR.MINOR.PATCH`):

- **Tiny updates** (a fix, a copy change, a small style tweak) bump the third number: `1.5.0` → `1.5.1`.
- **Bigger updates** (a new feature, a new screen, a redesign) bump the second number and reset the third: `1.5.1` → `1.6.0`.
- When the second number reaches ten, bump the first number and reset the second to zero: `1.9.4` → `2.0.0`.

## The library (v1.1.0)

12 books, A1 to C2: Book 1 "La familia del reino de las rosas" (12 chapters), plus 11 shorter books of 2 to 3 chapters each. Every chapter has a quiz with reading questions written by hand and vocabulary, sentence, matching, fill-in and writing questions generated from the chapter's own text.

To add a book, copy the pattern in `www/data/book3.js` (each line is `Spanish ## English ## optional note`, with hand-written `qs` reading questions), add every new word to `www/data/lexicon3.js`, run `node tools/check.js` until it reports nothing missing, bump `APP_VERSION`, and run `python3 tools/build.py`.

## Vendored files

`www/vendor/` holds the 3D bookshelf. These files are deliberately left out of the service worker precache in `tools/build.py`: they are only fetched when the 3D shelf is actually shown, then cached at runtime, so phones that fall back to the flat shelf never download them.

| File | Source | Licence |
| --- | --- | --- |
| `three.module.min.js`, `three.core.min.js` | [three.js](https://threejs.org) 0.180.0 | MIT |
| `GLTFLoader.js`, `BufferGeometryUtils.js` | three.js examples, with their imports pointed at the local three build | MIT |
| `bookshelf.glb` | [Poly Haven](https://polyhaven.com/a/wooden_bookshelf_worn) "Wooden Bookshelf Worn", textures resized to 512 px and packed into one GLB | CC0 |

The books stand in rows with their spines out, each spine printed with the title in as large a type as the spine allows, the English title after it when there is room, and the level at the foot. A shelf is filled right across the case before the library carries on down onto the shelf below. Drag a book downwards to pull it off the shelf: it comes towards the viewer and turns to face the screen, whichever way the case has been turned, and tapping the cover opens it. Dragging it back up, or tapping elsewhere on the shelf, slides it back into its place. To read the spines without taking books out, pinch (or scroll) to lean in on a row, drag sideways to slide along the shelf, and tap the little Full shelf button — or tap a shelf again — to step back out.

The case stands in a cosy 3D bedroom: patterned wallpaper, a window with curtains, a rug, a plant, a floor lamp, botanical prints, a string of fairy lights and a ginger cat on the top shelf. All of it is drawn from simple geometry and small canvas textures, so it adds no downloads and works offline.

The 3D shelf only runs when the device reports enough memory and CPU cores and has WebGL; otherwise, and whenever you search or filter, the flat CSS shelf is used. Turning it off is in Settings → Library.

## Books from the internet (v1.10.0, author search v1.10.1)

The bottom of the library page has a search box that brings a free book in from the internet and puts it on the same shelf.

- **Where the books come from:** [Open Library](https://openlibrary.org)'s search API, filtered to books whose full text is free to download, and the text itself from the [Internet Archive](https://archive.org). Project Gutenberg transcripts on the Archive are looked up by title first, because their text is clean; a scan's OCR is only used when it passes a readability test (mostly letters, mostly real words, plenty of common words), so a badly scanned edition is skipped instead of imported.
- **What "convert to Spanish" means:** every sentence is sent to the free [MyMemory](https://mymemory.translated.net) translation service and the result is stored beside the original, so the reader shows Spanish with English underneath like every other book. A book that is already Spanish gets an English line instead. Translations are cached, and the first chapter is translated while you watch; after that each page is translated when you open it, so a long book starts reading in seconds instead of waiting for the whole thing. A book page shows the percentage translated, with **Continuar traduciendo** to work through the rest in one go.
- **Searching by title and author:** the box takes a title on its own, an author, a subject word, or «título por autor» / «title by author» — for example *Alicia por Lewis Carroll*. When it recognises that shape it asks the catalogue for the title by that author, which cuts out the look-alike editions; if that finds nothing it goes back to the plain words.
- **Storage:** imported books live in IndexedDB (only a small index is kept in the normal app state), so they read offline afterwards. **Quitar de la biblioteca** on the book page deletes the text and its progress.
- **No quizzes:** imported books have no hand-written questions, so their chapters are all open and the quiz buttons are hidden.

The feature needs a connection only while searching, downloading and translating. Nothing is uploaded: the app sends sentences to the translator, and nothing else.

## Settings (v1.11.0)

Settings is split into seven short sections — Reading, Language, Sound, Library, Learning level, Your data, About — each a titled card, with a row of shortcuts at the top that scrolls straight to one.

The **Language** section has one choice: *Language you read in* (Español or English). The big line in the reader is that language and the other one waits underneath; the 🔊 buttons and the Test-the-voice button read the line you picked. Books brought in from the internet still fill both sides as they translate, so switching later costs nothing. Word help, the dictionary, the tutor and the quizzes explain Spanish either way.

## Search, translation and word help (v1.12.0)

- **Search ranks what you asked for.** Results are scored by how much of the typed title and creator appears in each one, so the edition you meant comes first instead of a look-alike, and duplicate editions of the same book are collapsed to one row. The language chips now filter for real: they keep the books whose editions list that language, and if that would empty the list the rest of the catalogue is shown with a line saying so.
- **Translation goes in batches.** The translator accepts several sentences at once and keeps the line breaks, so a group of up to about 400 characters goes in one request and the answer is split again. A page you open is one request instead of eight, and a whole book needs a small fraction of the calls it used to, which matters because the free service is rate limited. Anything a batch comes back without is retried one sentence at a time, and every sentence is still cached on its own.
- **Words in imported books can be looked up.** The built-in dictionary only knows the hand-written stories, so a word from an internet book used to be a dead end. The word panel now offers one lookup for that word (only the word is sent), keeps the answer with the word, and lets it be saved to the notebook like any other word.

## Checks in CI (v1.12.0)

`.github/workflows/web-check.yml` runs on every push and pull request:

- every script parses (`node --check`);
- `APP_VERSION`, `version.json` and the service worker's cache version agree;
- `tools/build.py` changes nothing, i.e. the service worker and the `docs/` mirror match `www/`;
- `docs/` is byte-identical to `www/`.

A second, advisory job installs Playwright and runs `tests/ci-smoke.mjs`, which serves `www/` and checks the library, the seven settings sections, the version in the footer, and that the online sheet opens with its two boxes — the regression that once reached a phone. It makes no network calls, so it is safe on a runner; it is marked `continue-on-error` until it has a history of passing there.

## Known limits

- Chapters are short: about 100 to 300 words for most books, not 800 to 1500.
- Only Book 1 has more than 3 chapters. Higher levels (B1 to C2) have 2 books or fewer each.
- The tutor is rule-based and works offline. No AI API is connected.
- Spoken audio uses the phone's Spanish text-to-speech voice. If none is installed, install one in Android's text-to-speech settings.
- Internet books are public domain only: no current manga or in-copyright ebooks. A comic whose text is scanned as images has no text to translate, so it will not import.
- Translation is free but rate-limited per connection: a long book may need **Continuar traduciendo** on another day. Sentence-by-sentence translation is also plainer than a published translation.
- Imported chapters are cut every ~900 words rather than at the book's own chapter breaks, and OCR of an old scan can leave a stray stamp or catalogue line at the start.
