# Hogwarts-API
2026/27/I SAP course work version control

## Architecture

```
SAPUI5 (Fiori elements) ──OData──> CAP ──> SAP Integration Suite iFlows ──> hogwarts-api.com
                                    │                                   └──> Gemini API
                                    └── SQLite (hogwarts.db): books per character, cached
```

- **HogwartsCharacters** iFlow: paging, name search and house filter (merged into one flow).
- **HogwartsCharacterProfile** iFlow: character → Gemini decides which books it appears in → book data from the Hogwarts API.

Setup, the Groovy scripts and test calls are in **[integration/README.md](integration/README.md)**.

## Running

1. Deploy the two iFlows and put the Process Integration Runtime service key into `.cdsrc-private.json` (see integration/README.md).
2. `npm install`, then `npm run watch-hogwarts`.

Without iFlow credentials CAP falls back to calling hogwarts-api.com directly for characters, and books stay empty. `npm run mock:cpi` gives you a local fake of both iFlows.

## What the app does

- **List**: pages of characters. Fiori elements loads the next page with "More" / scrolling. Name search uses the search field, and the **House** filter is a multi-select.
- **Profile**: open a character to see its details. The **Books** section shows the books Gemini found the character in, with title, release date, pages and cover. Open a book for its summary.
- The first time a profile is opened, CAP calls the profile iFlow (one Gemini request). The result is stored in `hogwarts.db`, so later visits don't use Gemini quota. If Gemini fails, the page shows a warning and tries again on the next visit.
- Characters are keyed by their **slug**, e.g. `Characters('harry-potter')`, because the Hogwarts API fetches single characters by slug.

## Optional: bulk import of books for all characters

This is not needed when the profile iFlow is used, which looks books up per character on demand. The importer reads every character page and all seven book records from the [Hogwarts API](https://hogwarts-api.com/getting-started/introduction). It sends batches of characters and the book/chapter data to Gemini through the [Gemini `generateContent` REST API](https://ai.google.dev/api/generate-content) to infer character appearances, then replaces the local `CharacterBooks` and `CharacterProfiles` cache in one database transaction. An import failure leaves the existing book associations unchanged.

Set a Gemini API key in the environment (do not commit it), then run:

```powershell
$env:GEMINI_API_KEY = "your-key"
npm run import:books
```

The default model is `gemini-3.8-flash`, with `gemini-3.6-flash` as a fallback if the primary model returns HTTP 503 or malformed output. Override them with `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`. Requests are sent sequentially with a six-second interval to reduce the chance of hitting API rate limits, so the complete import takes several minutes. A daily quota error stops immediately; wait for its reset or increase/enable Gemini API quota before rerunning. Each request can run for up to two minutes by default (`GEMINI_REQUEST_TIMEOUT_MS`); timed-out or malformed character batches are split into smaller batches automatically. The starting batch size defaults to 20 and can be changed with `GEMINI_BATCH_SIZE`. Override the interval with `GEMINI_REQUEST_INTERVAL_MS` only if your quota permits. The SQLite database is stored in the ignored local file `hogwarts.db` and is shared by the importer and CAP service.

Gemini is making an inference from its knowledge of the books, not reading authoritative appearance data from the Hogwarts API. Review the generated associations for accuracy.
