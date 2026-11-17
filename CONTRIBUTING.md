# Contributing

No build step: the app is plain JavaScript in `public/`. Node 26 or newer for the tests.

```bash
npm install
npm test
```

Serve the app locally with any static server, for example `python3 -m http.server 8080 -d public`.

## Rules

- Two-space indent, double quotes. No `innerHTML` and no `style=` attributes (the content security policy forbids inline code and styles); the tests check this.
- No network requests (see `tests/no-network.test.js`).
- Never put real family data or real names in the repo. Tests, fixtures and examples use invented people only. `npm run privacy` checks files against a private list of names you keep outside the repo (`STEBLO_NAMES=/path/to/names.txt npm run privacy`); its output names matched words, so redirect it and look at file and line only.

## Release

After any change in `public/`, run:

```bash
npm run release
```

It rewrites `public/sw-files.js` (the files the service worker caches, and a version hash). Commit the result. `tests/release.test.js` fails until you do. Phones pick up the new version through the **Update** banner. Bump `APP_VERSION` in `public/ui/update.js` for a numbered release.

## Adding a language

1. Copy `public/strings/en.json` to `public/strings/<code>.json` and translate every value. `tests/strings.test.js` checks that every language has the same keys and that every key the code uses exists.
2. Add the code to `LANGUAGES` in `public/ui/i18n.js`, to the two language pickers (`public/ui/start.js`, `public/ui/screens.js`), to the `lang.${v}` line in `tests/strings.test.js`, and add a `lang.<code>` key to every strings file.
3. Run `npm run release` and `npm test`.

This should become one file; for now it is these places.

## Why there are name lists

Names are matched across alphabets and spellings (Cyrillic and Latin, male and female surname forms) using tables in `public/src/lt-tables.js`, built by `scripts/lt-tables.mjs`. The private-names list is separate: it only stops real family names from entering the repo.
