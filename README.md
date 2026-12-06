# Orang Sini

Orang Sini is a small browser role-playing game from IMAN Research. You are a newcomer doing fieldwork in a made-up Malaysian town, and you earn people's trust in short turn-based conversations. Each person who opens up gives you a voice card: a quote printed word for word in a published report, with its page. The characters are invented composites, and this is an early preview with three voices, playable in Bahasa Malaysia and English.

## Running it

You need Node.js 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm test` runs the unit tests, `npm run e2e` plays the built game in a browser (install one first with `npx playwright install chromium`), and `npm run build` writes the static site to `dist/`.

Before a push, `npm run check:publish` runs the tests, the content checks, the build and a scan of everything that would become public. It needs the report pages and the private term list, which are not in the repository. To have git run it on every push:

```bash
git config core.hooksPath tools/hooks
```

## Sources

- *Orang Kita: Politics of Acknowledgement and Resentment*, IMAN Research.
- *Kami Orang Sini Juga: Chinese Youths and Democratic Belonging*, IMAN Research.
- *Kami Orang Sini Juga: Indian Youths and Democratic Belonging*, IMAN Research.
- IMAN Brief 6, *What Malaysian Youths Ask of the Country*.

Art and code library notes are in `public/assets/LICENSES.md`.
