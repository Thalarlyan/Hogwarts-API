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
