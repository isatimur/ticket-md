# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `ticket-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes an event file, validates it, shows three themes and renders the tickets.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `verify`, `pdf` and `themes`.
- Guest lists from a CSV file or a list in the event file, or unnamed tickets by count per type.
- Ticket codes: an ID from a seed you keep, so reprints match, plus an optional HMAC-SHA256 check code from a secret you pass at render time. Crockford base 32, easy to read aloud.
- A QR code on every ticket, from the menu-md encoder, checked against the jsQR decoder in the tests.
- Printable sheets for A4 and US Letter, 3 to 5 tickets per page, with cut marks and a perforated stub. One ticket per file for PDF.
- A check-in list sorted by name, with tick boxes, and an offline door page that marks codes used in localStorage. It reads typed or pasted codes, and scans QR codes where the browser has `BarcodeDetector`.
- Five themes: `concert`, `theatre`, `festival`, `conference` and `cinema`.
- Printed words in English, Japanese, Arabic, Spanish, Portuguese, French and German. Right-to-left tickets for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/ticket-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/ticket-md/releases/tag/v0.1.0
