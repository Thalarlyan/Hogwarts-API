# Tanulási összefoglaló – SAP fejlesztés

**Témakörök:** SAP Cloud Application Programming Model (CAP), SAPUI5, SAP Fiori Elements, SAP HANA Cloud, SAP Integration Suite
**Kapcsolódó projektek:** 1. Excel fájl feltöltés és ellenőrzés · 2. Integration Suite – Hogwarts API

---

## Áttekintés

| # | Anyag | Típus | Fő technológiák |
|---|---|---|---|
| 1 | [Getting Started with SAP Cloud Application Programming Model](https://learning.sap.com/learning-journeys/getting-started-with-sap-cloud-application-programming-model) | Learning journey (kezdő) | CAP, cds, Node.js, JavaScript, SQLite, VS Code |
| 2 | [Build Side-by-Side Extensions on SAP BTP](https://learning.sap.com/learning-journeys/build-side-by-side-extensions-on-sap-btp) | Learning journey (haladó) | CAP, SAP Fiori Elements, külső API |
| 3 | [SAPUI5 Walkthrough](https://ui5.github.io/tutorials/walkthrough/?lang=js) | Tutorial | SAPUI5, JavaScript |
| 4 | [Flexible Column Layout](https://sapui5.hana.ondemand.com/#/topic/c4de2df385174e58a689d9847c7553bd) | Tutorial | SAPUI5 |
| 5 | [SAP HANA Cloud + CAP mission](https://developers.sap.com/mission.hana-cloud-cap.html) | Tutorial | SAP BTP, HANA Cloud, Business Application Studio |
| 6 | [Integration Suite starter mission](https://developers.sap.com/mission.cp-starter-integration-cpi.html) | Tutorial | SAP BTP, Integration Suite |
| 7 | [Developing with SAP Integration Suite](https://learning.sap.com/learning-journeys/developing-with-sap-integration-suite) | Learning journey | Integration Suite, API Management |

---

## 1. Cloud Application Programming Model – kezdő szint

**Technológiák:** SQLite, Node.js, Visual Studio Code, cds, JavaScrip

- **Adatmodellezés CDS-ben:** entitások, típusok, kulcsok és névterek definiálása.
- **In-memory adatbázis:** SQLite `:memory:` módban gyors fejlesztéshez és teszteléshez, CSV-ből betöltött kezdőadatokkal.
- **Kapcsolatok és újrafelhasználás:**
  - *Association*: laza hivatkozás egy másik entitásra.
  - *Composition*: szülő–gyermek viszony. A gyermek a szülővel együtt jön létre és törlődik, és támogatja a mély (deep) insertet és update-et.
  - *Aspect*: újrafelhasználható mezőcsoportok, pl. `cuid`, `managed`.
  - *Localized* adatok: többnyelvű szövegmezők.
- **Annotációk:** metaadatok az adatmodellen és a service-en, pl. `@mandatory`, `@readonly`, illetve UI-annotációk.
- **Action és Function:** egyedi műveletek a CRUD-on túl. Az action módosíthat adatot, a function csak lekérdez.
- **Service implementáció:** JavaScript osztály, ami a `cds.ApplicationService`-ből származik.
- **Eseménykezelők:** `before` (validáció), `on` (saját logika, a generikus kezelés helyett), `after` (eredmény utófeldolgozása).
- **Hibaüzenetek:** `req.error()` / `req.reject()` HTTP státuszkóddal, és `req.warn()` figyelmeztetésekhez.
- **Autentikáció és jogosultságok:** mockolt felhasználók fejlesztéskor, `@requires` / `@restrict` annotációk.

### Tapasztalat

Nagyon könnyen végigkövethető, mindent lépésről lépésre elmagyaráz. Lokálisan, Visual Studio Code-ban is lehetett dolgozni.

---

## 2. Side-by-side extensions on SAP BTP

**Technológiák:** SQLite, Node.js, Visual Studio Code, cds, JavaScript, SAP Fiori Elements

- A kezdő learning journey témáinak mélyebb alkalmazása egy teljes mintaprojekten.
- **SAP Fiori Elements:** a felület nagy része annotációkból generálódik (`UI.LineItem`, `UI.SelectionFields`, `UI.HeaderInfo`, `UI.Facets`, `UI.FieldGroup`). Így List Report és Object Page alkalmazás készíthető kevés saját UI-kóddal.
- **Külső API használata:** külső szolgáltatás bekötése a CAP service-be, és az adatok kiszolgálása saját OData végponton keresztül.

### Tapasztalat

Szintén lépésről lépésre magyaráz, és egy teljes mintaprojektet mutat be. A Fiori Elements frontend kevésbé volt elmagyarázva, inkább végigkattintgatós volt. Az utolsó két modul (Deployment, Continuous Integration) nem volt kötelező.

---

## 3. SAPUI5 – Walkthrough tutorial

**Technológiák:** JavaScript, SAPUI5

### Amit megtanultam

- **MVC tervezési minta:** XML view, controller és model szétválasztása.
- **JSON model:** lokális adatok és UI-állapot tárolása, pl. egy dialógus űrlapadatai.
- **Komponensek és descriptor:** a `Component.js` és a `manifest.json` szerepe (adatforrások, modellek, routing, függőségek).
- **Oldalak, panelek:** `Page`, `Panel`, layout vezérlők.
- **Dialógusok és fragmentek:** újrafelhasználható UI-részek, amelyek igény szerint töltődnek be (`Fragment.load`).
- **Header és details nézetek**, listák és táblák.
- **OData service használata** és **adatkötés** (property, aggregation, element binding, expression binding).
- **Routing:** route-ok és targetek, navigáció paraméterekkel.
- **Reszponzivitás:** eszközfüggő megjelenítés.

### Tapasztalat

Egyszerűen végigkövethető tutorial. A tutorial **OData V2** modellt használ. A CAP viszont **OData V4**-et szolgál ki, amit másképp kell a frontendhez kötni (`sap.ui.model.odata.v4.ODataModel`, pl. `bindContext` action-hívásnál), és ehhez külön konfiguráció kellett.

---

## 4. Flexible Column Layout

**Technológiák:** JavaScript, SAPUI5

### Amit megtanultam

- **Master–Detail elrendezés** egy oldalon belül, több oszloppal.
- **Routing** összehangolása az oszlopelrendezéssel.

### Tapasztalat

A tutorial az adatmodellben létrehoz egy `layout` property-t, és ezzel váltja az elrendezést. Ehelyett célszerűbb egy eseménykezelőben a `setLayout()` függvénnyel váltani.

---

## 5. SAP HANA Cloud

**Technológiák:** SAP BTP, HANA Cloud, Business Application Studio, CAP, SAP Fiori Elements

### Amit megtanultam

- A BTP-környezet, a HANA Cloud adatbázis és a Business Application Studio beállítása és használata.
- **Csatlakozás az adatbázishoz CAP projektből.**
- **Felhasználó-autentikáció** a felhőben futó alkalmazásnál.
- **HANA Cloud artifactok:** calculation view, stored procedure.

### Tapasztalat

Csak az alapokat mutatja meg, elmélet nincs mellette. Videóformátumban is követhető, ami sokat segített.

---

## 6. SAP Integration Suite – starter tutorial

**Technológiák:** SAP BTP, Integration Suite

### Amit megtanultam

- **Integration Suite beállítása** a BTP-n.
- **Integration flow (iFlow) létrehozása.**
- Alapvető lépések: **Sender** és **Receiver** adapterek, **Converter**, **Content Modifier**, **Request Reply**.
- **API Proxy** létrehozása.

### Tapasztalat

Az *Enable Integration Suite* booster nálam nem működött. Ezért manuálisan kellett megkeresnem és aktiválnom a szükséges role collectionöket és a *Process Integration Runtime* szolgáltatást.

A tutorial nem ad túl sok háttértudást, inkább egy példát mutat minimális magyarázattal, így más forrásokat és dokumentációt is meg kellett néznem.

---

## 7. Developing with SAP Integration Suite

**Technológiák:** SAP BTP, Integration Suite

- **API Management:** API Provider, API Proxy, Policy-k.
- **Integration flow-k** felépítése és az **integrációs lépések** részletesebben.
- **Debugolás:** üzenetfeldolgozás monitorozása, trace szint.
- **Hibakezelés:** Exception Subprocess, hibaválaszok.

### Tapasztalat

Egy nagyon hasznos mintaprojektet mutat be, amelyben saját API-t kell létrehozni, és annak adataival dolgozni egy iFlow-ban. Sok elméleti tudást is tartalmaz, ami segített jobban megérteni, mi történik a háttérben. Ennek köszönhetően a korábbi, inkább gyakorlati tutorialokat is jobban átláttam.

---

## A tanultak alkalmazása a projektekben

### 1. projekt – Excel fájl feltöltés és ellenőrzés (SAPUI5 + CAP)

| Tanult téma | Felhasználás a projektben |
|---|---|
| Adatmodell, Composition, Association, Aspect | `Templates` → `TemplateColumns` és `Uploads` → `UploadRows` compositionök; `cuid`, `managed` aspectek |
| In-memory adatbázis | SQLite `:memory:` adatbázis |
| Action | `validateExcel` action, ami beolvassa és ellenőrzi az Excel fájlt, majd eltárolja az eredményt |
| Eseménykezelők, hibaüzenetek | `before CREATE/UPDATE`: regex-, fejléc- és típusellenőrzés `req.error()`-ral; `before DELETE`: a kapcsolódó feltöltések törlése |
| SAPUI5 MVC, routing | Template-lista és feltöltési oldal, navigáció a template ID-val |
| Dialógus, fragment, JSON model | Template létrehozó/szerkesztő dialógus fragmentben, JSON modellel |
| OData V4 kötés | Deep create a list bindingen, action-hívás `bindContext`-tel |
| Adatkötés, dinamikus vezérlők | Az eredménytábla oszlopai a feltöltött fájl fejléceiből jönnek létre; a hibás cellák és fejlécek piros kiemelést kapnak |

### 2. projekt – Integration Suite: Hogwarts API (Integration Suite + SAPUI5)

| Tanult téma | Felhasználás a projektben |
|---|---|
| Integration flow, Sender/Receiver, Request Reply | Két iFlow: karakterek lapozva, kereséssel és házszűréssel, valamint a karakterprofil |
| Ciklus és szkriptek az iFlow-ban | Looping Process Call a Hogwarts API oldalainak bejárására, Groovy szkriptek a feldolgozáshoz |
| Hibakezelés | Exception Subprocess, amely JSON hibaválaszt ad |
| Biztonságos konfiguráció | A Gemini API kulcs Secure Parameterként, a modell neve externalized parameterként |
| Külső API-k | Hogwarts API (karakterek, könyvek) és Gemini API (melyik könyvben szerepel a karakter) |
| CAP, külső szolgáltatás bekötése | A CAP service OAuth-tal hívja az iFlow-kat, és a könyveket SQLite-ban cache-eli |
| SAP Fiori Elements, annotációk | List Report (keresés, többválasztós házszűrő) és Object Page (profil és könyvadatok) |
