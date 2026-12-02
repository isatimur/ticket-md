# Event file

One JSON object. The full JSON Schema is in [../schema.json](../schema.json).

## Event

| Field | Required | What it is |
| --- | --- | --- |
| `name` | yes | Event name, up to 90 characters. The biggest line on the ticket. |
| `subtitle` | no | Second line: the performer, the tour, the edition. Up to 90. |
| `organiser` | no | Who runs it, such as "Low Tide Records presents". Up to 60. |
| `date` | yes | The day at the venue, `YYYY-MM-DD`. |
| `time` | yes | Start time at the venue, 24-hour `HH:MM`. |
| `doors` | no | When the doors open, `HH:MM`. |
| `timezone` | yes | IANA zone of the venue, such as `Europe/London`, `Asia/Tokyo`, `America/New_York`. The ticket prints the zone's short name (BST, JST, EDT). |
| `venue` | yes | Up to 80 characters. |
| `address` | no | Up to 120 characters. Some themes leave it off to save room. |
| `currency` | if any price is above 0 | ISO 4217 code, such as `GBP`, `EUR`, `JPY`. |
| `terms` | no | One short line of conditions, up to 240 characters. |
| `lang` | no | Language tag (default `en`). Sets the printed words, date format and direction. Built-in words: `en`, `ja`, `ar`, `es`, `pt`, `fr`, `de`. Use `en-GB` for 24-hour times and day-month dates. |
| `labels` | no | Override printed words, such as `{ "admit": "Entry for one" }`. Keys: `admit`, `date`, `doors`, `starts`, `venue`, `section`, `row`, `seat`, `price`, `free`, `holder`, `ticket`, `no`, and the door page words. |

## Ticket types

`types` is a list of 1 to 8 types. Each ticket takes the colour of its type.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | yes | Short lowercase id, such as `ga` or `front-row`. |
| `name` | yes | Printed name, up to 32 characters. |
| `price` | no | A number. `0` prints the word for free. Leave it out to print no price. |
| `colour` | no | Hex colour, such as `#d7263d`. |

## Who gets a ticket

Use one of these. The CLI flags `--attendees file.csv` and `--count 100` override the file.

- `attendees`: a list of `{ "name", "type", "section", "row", "seat" }`, or the path of a CSV file next to the event file. The CSV needs a `name` column; `type`, `section`, `row` and `seat` are optional, and other columns (such as email) are ignored. `type` is a type id or name; it defaults to the first type.
- `count`: a whole number (all tickets of the first type), or a number per type id: `{ "weekend": 100, "camping": 40 }`. These tickets print "Admit one" instead of a name.

Up to 5000 tickets per run.

## Codes

| Field | What it is |
| --- | --- |
| `seed` | Fixes the ticket IDs. The same seed gives the same codes, so a lost ticket can print again. At least 6 characters. Without one, the CLI makes one and prints it. Keep it private. |
| `prefix` | 1 to 6 letters or digits at the start of every code, such as `NTQ`. |

A code looks like `NTQ-GETW-DTPY-7WS4`:

- `NTQ` is the prefix.
- `GETW-DTPY` is the ticket ID: the first 8 characters of SHA-256 of `ticket-md:<seed>:<ticket number>`, in Crockford base 32.
- `7WS4` is the check code: the first 4 characters of HMAC-SHA256 with your secret over the prefix and ID (`NTQGETWDTPY`), in Crockford base 32. It is only there when you pass a secret.

Crockford base 32 uses `0-9` and the letters `A-Z` without I, L, O and U. When a code is typed, `O` reads as `0` and `I` or `L` as `1`, and spaces and dashes are ignored.

**What the check code does.** A door app that knows the secret can tell a code you issued from one someone made up, without the list. Run `ticket-md verify <code> --secret ...` to check one.

**What it does not do.** It does not stop copies. A photocopy carries a valid code. The door page and the check-in list stop a copy getting in twice, because each code checks in once.

**The secret** never goes in the event file. Pass `--secret` or set `TICKET_MD_SECRET`. Use long random text and keep it. Without a secret, codes are `PREFIX-XXXX-XXXX` and the door page still checks them against the list.

## Output

| Field | Default | What it is |
| --- | --- | --- |
| `theme` | `concert` | `concert`, `theatre`, `festival`, `conference` or `cinema`. |
| `paper` | `a4` | `a4` or `letter`. |
| `perPage` | `4` | 3, 4 or 5 tickets per sheet. Tickets are 180 mm wide and 80, 62 or 49 mm tall. |

The single-ticket files are 188 × 70 mm pages.
