# Hogwarts-API
2026/27/I SAP course work version control

## Character queries

The CAP service exposes characters at `/odata/v4/hogwarts/Characters`. It fetches all pages of the upstream character catalogue before applying OData key lookups, exact filters on `ID`, `name`, and `house`, `$search` on character names, and paging with `$top` and `$skip`. The Fiori Elements filter bar presents `house` as a dropdown with the four Hogwarts houses.

On startup, the service checks whether the `CharacterBooks` table exists and deploys the database model and CSV seed data if it is missing. Existing book-association rows are left untouched.

Examples:

```text
/odata/v4/hogwarts/Characters('1')
/odata/v4/hogwarts/Characters?$filter=ID%20eq%20'1'
/odata/v4/hogwarts/Characters?$filter=house%20eq%20'Gryffindor'
/odata/v4/hogwarts/Characters?$top=25&$skip=25&$count=true
```

Paging is applied after filtering, and `$count=true` reports the number of matching characters before paging.

## Importing books and character appearances

The importer reads every character page and all seven book records from the [Hogwarts API](https://hogwarts-api.com/getting-started/introduction). It sends batches of characters and the book/chapter data to Gemini through the [Gemini `generateContent` REST API](https://ai.google.dev/api/generate-content) to infer character appearances, then replaces the local `CharacterBooks` data in one database transaction. An import failure leaves the existing book associations unchanged.

Set a Gemini API key in the environment (do not commit it), then run:

```powershell
$env:GEMINI_API_KEY = "your-key"
npm run import:books
```

The default model is `gemini-3.8-flash`, with `gemini-3.6-flash` as a fallback if the primary model returns HTTP 503 or malformed output. Override them with `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`. Requests are sent sequentially with a six-second interval to reduce the chance of hitting API rate limits, so the complete import takes several minutes. A daily quota error stops immediately; wait for its reset or increase/enable Gemini API quota before rerunning. Each request can run for up to two minutes by default (`GEMINI_REQUEST_TIMEOUT_MS`); timed-out or malformed character batches are split into smaller batches automatically. The starting batch size defaults to 20 and can be changed with `GEMINI_BATCH_SIZE`. Override the interval with `GEMINI_REQUEST_INTERVAL_MS` only if your quota permits. The SQLite database is stored in the ignored local file `hogwarts.db` and is shared by the importer and CAP service.

Gemini is making an inference from its knowledge of the books, not reading authoritative appearance data from the Hogwarts API. Review the generated associations for accuracy.
