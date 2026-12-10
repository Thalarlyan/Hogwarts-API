# Integration Suite iFlows

Two iFlows sit between the CAP service and the external APIs:

| iFlow | Endpoint | Does |
|---|---|---|
| **HogwartsCharacters** | `GET /http/hogwarts/characters?skip=&top=&search=&houses=` | Paging, name search and house filter merged in one flow |
| **HogwartsCharacterProfile** | `GET /http/hogwarts/profile?slug=` | Character → Gemini (which books?) → book data from the Hogwarts API |

```
SAPUI5 (Fiori elements) ──OData──> CAP ──HTTPS + OAuth──> Integration Suite ──> hogwarts-api.com
                                    │                         └──────────────> Gemini API
                                    └── SQLite: cached books per character
```

The Groovy scripts are in the two folders here and are numbered in the order they are used.

## 0. One-time setup

1. **Gemini API key**: in [Google AI Studio](https://aistudio.google.com/) choose **Get API key → Create API key** (free tier).
2. **Store the key in the tenant**: *Monitor → Integrations and APIs → Manage Security → Security Material → Create → Secure Parameter*
   - Name: `GEMINI_API_KEY`
   - Secure Parameter: your key → **Deploy**
3. **Package**: *Design → Integrations and APIs → Create* a package, e.g. `Hogwarts`.

## 1. iFlow `HogwartsCharacters`

*Package → Artifacts → Add → Integration Flow*, name `HogwartsCharacters`.

**Main process**

```
Sender ─HTTPS─> [Start] → [Script 1_InitRequest] → [Looping Process Call] → [Script 3_BuildResponse] → [End]
```

1. **Sender → Start, HTTPS adapter**
   - Address: `/hogwarts/characters`
   - Authorization: *User Role*, role `ESBMessaging.send`
   - CSRF Protected: **off**
2. **Groovy Script** → upload/paste `HogwartsCharacters/1_InitRequest.groovy`
3. **Looping Process Call**
   - Local Integration Process: *Fetch character page* (create it first, see below)
   - Condition Expression: `${property.done} = 'false'`
   - Max. Number of Iterations: `100`
4. **Groovy Script** → `HogwartsCharacters/3_BuildResponse.groovy`

**Local Integration Process "Fetch character page"** (*Add → Process → Local Integration Process*)

```
[Start] → [Request Reply] → [Script 2_CollectPage] → [End]
                 │
                 └─HTTP─> Receiver "HogwartsAPI"
```

- **Request Reply → Receiver, HTTP adapter**
  - Address: `https://hogwarts-api.com/api/characters`
  - Query: `${property.upQuery}`
  - Proxy Type: *Internet*, Method: `GET`, Authentication: *None*
  - Throw Exception on Failure: **off** (the script checks the status code)
- **Groovy Script** → `HogwartsCharacters/2_CollectPage.groovy`

**Error handling**: in the main process add *Exception Subprocess*: `[Error Start] → [Groovy Script ErrorResponse.groovy] → [End]`.

**Save → Deploy.**

How the loop works: the Hogwarts API returns at most 100 records per page and has no house filter.
- Without a house filter, only the 1–2 upstream pages covering `skip..skip+top` are fetched.
- With a house filter, every page of the (searched) list is fetched and filtered. That is about 55 calls for the full list, so expect around 10 s. CAP caches each result for 5 minutes.

## 2. iFlow `HogwartsCharacterProfile`

```
Sender ─HTTPS─> [Start] → [Script 1] → [Request Reply A] → [Script 2] → [Request Reply B] → [Script 3] → [Request Reply C] → [Script 4] → [End]
                                              │                              │                              │
                                     HTTP: character               HTTP: books                  HTTP: Gemini
```

| Step | Settings |
|---|---|
| Sender HTTPS | Address `/hogwarts/profile`, User Role `ESBMessaging.send`, CSRF **off** |
| Script 1 | `HogwartsCharacterProfile/1_InitProfile.groovy` |
| Request Reply A, HTTP | Address `https://hogwarts-api.com/api/characters/${property.slug}`, GET, Internet, Auth None, Throw Exception on Failure **off** |
| Script 2 | `2_SaveCharacter.groovy` |
| Request Reply B, HTTP | Address `https://hogwarts-api.com/api/books`, Query `page_size=100`, GET, Internet, Auth None, Throw Exception on Failure **off** |
| Script 3 | `3_BuildGeminiRequest.groovy` (reads the `GEMINI_API_KEY` secure parameter) |
| Request Reply C, HTTP | Address `https://generativelanguage.googleapis.com/v1beta/models/{{GEMINI_MODEL}}:generateContent`, Method **POST**, Internet, Auth None, **Request Headers: `Content-Type\|x-goog-api-key`**, Timeout `120000`, Throw Exception on Failure **off** |
| Script 4 | `4_BuildProfile.groovy` |
| Exception Subprocess | `[Error Start] → ErrorResponse.groovy → [End]` |

`{{GEMINI_MODEL}}` is an **externalized parameter**. Typing `{{GEMINI_MODEL}}` into the address creates it. Set it under *Configure* before deploying, e.g. `gemini-3.8-flash`. Pick a model your key can use from the list in AI Studio.

If Gemini fails (quota, safety block, invalid JSON), the iFlow still returns the character, with `"books": null` and a `"booksError"`. The profile page then shows a warning, and CAP asks again on the next visit.

**Save → Deploy.**

## 3. Credentials for CAP

1. BTP cockpit → your subaccount → *Instances and Subscriptions → Create*:
   - Service: **Process Integration Runtime**, Plan: **integration-flow**
   - Parameters: Roles `ESBMessaging.send`, Grant type `Client Credentials`
2. Create a **service key** on that instance.
3. In the project root create **`.cdsrc-private.json`**. It is already in `.gitignore`, so never commit it:

```json
{
  "requires": {
    "hogwartsCPI": {
      "credentials": {
        "url": "<service key: url>",
        "tokenurl": "<service key: tokenurl>",
        "clientid": "<service key: clientid>",
        "clientsecret": "<service key: clientsecret>"
      }
    }
  }
}
```

Environment variables work too: `HOGWARTS_CPI_URL`, `HOGWARTS_CPI_TOKEN_URL`, `HOGWARTS_CPI_CLIENT_ID`, `HOGWARTS_CPI_CLIENT_SECRET`.

On startup CAP logs `Using SAP Integration Suite iFlows for characters and books`.

## 4. Testing the iFlows directly

Get a token, then call the endpoints, for example in PowerShell:

```powershell
$k = Get-Content .\.cdsrc-private.json | ConvertFrom-Json
$c = $k.requires.hogwartsCPI.credentials
$basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($c.clientid):$($c.clientsecret)"))
$tok = (Invoke-RestMethod -Method Post -Uri "$($c.tokenurl)?grant_type=client_credentials" -Headers @{Authorization="Basic $basic"}).access_token
$h = @{Authorization="Bearer $tok"}
Invoke-RestMethod "$($c.url)/http/hogwarts/characters?skip=0&top=5&search=weasley" -Headers $h
Invoke-RestMethod "$($c.url)/http/hogwarts/characters?top=5&houses=Gryffindor,Slytherin" -Headers $h
Invoke-RestMethod "$($c.url)/http/hogwarts/profile?slug=harry-potter" -Headers $h | ConvertTo-Json -Depth 5
```

If something fails, look under *Monitor → Integrations and APIs → Monitor Message Processing*. Set the log level of the iFlow to *Trace* to see each step's body and headers.

## 5. Without a tenant (local UI work)

`npm run mock:cpi` starts a local mock of both iFlows with fake data on port 4100. Point CAP at it:

```powershell
$env:HOGWARTS_CPI_URL = "http://localhost:4100"; $env:HOGWARTS_CPI_TOKEN_URL = "http://localhost:4100"
$env:HOGWARTS_CPI_CLIENT_ID = "cid"; $env:HOGWARTS_CPI_CLIENT_SECRET = "secret"
npm run watch-hogwarts
```

## Response contracts

`/characters` returns:

```json
{ "total": 1234, "skip": 0, "top": 25,
  "data": [ { "id": "…", "slug": "harry-potter", "name": "Harry James Potter", "house": "Gryffindor",
              "species": "…", "gender": "…", "image": "…", "born": "…", "blood_status": "…",
              "nationality": "…", "patronus": "…", "wiki": "…" } ] }
```

`/profile` returns:

```json
{ "character": { …same fields + died, alias_names… },
  "books": [ { "id": "harry-potter-and-the-philosopher-s-stone", "title": "…", "author": "…",
               "release_date": "1997-06-26", "pages": 223, "cover": "…", "summary": "…", "wiki": "…" } ],
  "model": "…" }
```

Errors return `{ "error": { "code": "404", "message": "…" } }` with the same HTTP status: 400 for a bad slug, 404 for an unknown character, 502 when an upstream call fails.
