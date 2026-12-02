# ticket-md

[![CI](https://github.com/isatimur/ticket-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/ticket-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/ticket-md)](https://github.com/isatimur/ticket-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-16130f)](https://isatimur.github.io/ticket-md/)

Make numbered tickets with a unique QR code each, and a check-in list for the door.

![A blue concert ticket for The Night Tram Quartet, balcony row B seat 12, with a white stub and a QR code](site/shots/concert.jpg)

ticket-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/ticket-md/

## What it does

- Turns an event and a guest list (CSV, a list, or just a count) into numbered tickets, each with its own code and QR code.
- Prints 3 to 5 tickets per A4 or US Letter page, with cut marks and a perforated stub. Each ticket also gets its own page for PDF.
- Writes a check-in list sorted by name, and an offline door page that marks each code used once.
- Ships five themes: concert, theatre, festival, conference and cinema.
- Escapes all user text. Works in any script; Arabic and Hebrew run right to left.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/ticket-md
/plugin install ticket-md@ticket-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/ticket-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/ticket-md render event.json --attendees guests.csv
```

## Ask your agent

> Make tickets for our album launch at Saltmarsh Hall on 14 May. Standing £18, balcony £26. The guest list is in guests.csv.

The skill asks for what is missing, writes `event.json`, validates it, shows three themes, and renders the folder. It never invents names, dates or prices.

## Codes

Each code looks like `NTQ-GETW-DTPY-7WS4`: a prefix, an 8-character ticket ID from a seed you keep, and a 4-character check code made with HMAC-SHA256 and a secret you pass with `--secret` or `TICKET_MD_SECRET`. Codes skip I, L, O and U, so they are easy to read aloud.

The check code lets a door app with the secret spot a made-up code. It does not stop copies: a copy carries a valid code too. The door page and the check-in list stop a copy getting in twice, because each code checks in once. Details are in [skills/ticket-md/references/schema.md](skills/ticket-md/references/schema.md#codes).

## Themes

| | |
| --- | --- |
| ![Concert theme](site/shots/concert.jpg) **concert**: gig ticket, huge condensed headline | ![Theatre theme](site/shots/theatre.jpg) **theatre**: box-office card, Didone title |
| ![Festival theme](site/shots/festival.jpg) **festival**: woven wristband, snap tab | ![Conference theme](site/shots/conference.jpg) **conference**: badge, holder's name biggest |
| ![Cinema theme](site/shots/cinema.jpg) **cinema**: film stock, deco marquee title | ![Arabic ticket, right to left](site/shots/arabic.jpg) **any script**: Arabic runs right to left |

More in [skills/ticket-md/references/themes.md](skills/ticket-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/ticket-md.mjs <command>`.

```text
ticket-md validate <event.json> [--attendees guests.csv | --count 100]
ticket-md render   <event.json> [--attendees guests.csv | --count 100] [--out folder]
                   [--theme <id>] [--paper a4|letter] [--per-page 3|4|5] [--seed <text>] [--secret <text>]
ticket-md preview  <event.json> [--themes a,b,c] [--out previews.html]
ticket-md verify   <code> --secret <text>
ticket-md pdf      <file.html | folder>    # only when Playwright is installed
ticket-md themes
```

`render` writes `sheets.html`, `tickets/*.html`, `checkin-list.html`, `door.html` and `tickets.csv`. The input format is in [skills/ticket-md/references/schema.md](skills/ticket-md/references/schema.md) and [schema/ticket-md.schema.json](schema/ticket-md.schema.json). The events, people and places in [examples/](examples/) are made up.

## Develop

```bash
npm install          # one dev dependency: jsQR, to decode our QR codes in the tests
npm test             # engine, QR, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper x per-page prints to the right pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

The QR encoder comes from [menu-md](https://github.com/isatimur/menu-md) (MIT).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
