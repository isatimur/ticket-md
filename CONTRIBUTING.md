# Contributing

Thanks for helping. Bug reports, theme ideas and small fixes are all welcome.
For a big change, open an issue first so we can agree on the plan.

## Set up

You need Node 20 or newer.

```bash
git clone https://github.com/isatimur/ticket-md.git
cd ticket-md
npm install   # one dev dependency: jsQR, which decodes our QR codes in test/qr.test.mjs
npm test
```

The engine has no runtime dependencies. Keep it that way. The QR encoder in `scripts/lib/qr.mjs` comes from menu-md; if you change it, the jsQR tests must still pass.

## Where things live

- `skills/ticket-md/`: the skill. `SKILL.md`, `references/`, `schema.json` and the engine in `scripts/`. This folder is all that `npx skills add` copies, so the engine must work from here alone.
- `cli/ticket-md.mjs`: a thin wrapper for `npx ticket-md`. Do not add a top-level `bin/` or `themes/` folder; they break plugin install.
- `schema/ticket-md.schema.json`: the public schema. `skills/ticket-md/schema.json` is a copy, and a test keeps them equal.
- `scripts/`: repo tools (site, shots, og image, print check, repo check). They are not shipped to npm.

## Run the checks

```bash
npm test             # unit tests
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper x per-page prints to the right number of pages
```

`print-check`, `site`, `og` and `shots` need Playwright. The scripts look for it in this order:
the `PLAYWRIGHT_PATH` environment variable, a local `playwright` install, then the global install of your Node.

```bash
npm install --no-save playwright && npx playwright install chromium
```

## Add a theme

1. Copy a theme in `skills/ticket-md/scripts/themes/` to `<id>.mjs`.
2. Set `id`, `label`, `mood` and `fonts`, and write the CSS. Scope every rule to `.theme-<id>`. Size everything with `var(--k)` so the ticket works at 3, 4 and 5 per page, and keep the QR code black on white.
3. Register it in `themes/index.mjs`.
4. Add the id to the `theme` enum in `schema/ticket-md.schema.json`, then copy that file to `skills/ticket-md/schema.json`.
5. Add a row to `skills/ticket-md/references/themes.md`.
6. Run `npm test`, `npm run print-check` and `npm run site`. Look at the shots.

The tests render every theme, so a new theme gets the XSS checks for free.

## Pull requests

- Keep each pull request to one change, squashed to one commit.
- Add or update a test for any change to the engine.
- Write docs in short, plain sentences.
- Add a line to `CHANGELOG.md` under **Unreleased**.
