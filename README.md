# IDX Exchange: Property Search App

A full-stack real estate search app built on real MLS data. Browse 55,000+ listings, filter and sort them, page through the results, and open a detail page with a photo gallery, a map, and open house schedules.

![Listings page](docs/screenshots/listings.png)
![Property detail page](docs/screenshots/detail.png)

## Features

- Search by city, ZIP code, price range, beds, and baths; filters combine
- Sort by price, date listed, square footage, or beds
- Pagination with ellipsis for large result sets ("Showing 21-40 of 55,212 properties")
- Property detail page: photo gallery with full-screen lightbox, stats, description, details, open houses, and an embedded Google map with directions
- Loading, empty, and error states everywhere, plus an error boundary for unexpected render errors

## Tech stack

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | v24.11.1 |
| Frontend | React / React DOM | 19.3.1 |
| | React Router | 7.18.5 |
| | Vite (dev server and build) | 8.3.4 |
| Backend | Express | 11.6.2 |
| | mysql2 (connection pool, promise API) | 3.24.5 |
| | dotenv, cors | 18.0.4, 2.8.6 |
| | nodemon (dev) | 3.1.14 |
| Database | MySQL (Docker image `mysql:8`) | 8.x |
| Tooling | Docker | 29.9.2 |
| Testing | Jest + Supertest (backend) |30.5.2, 7.3.2 |
| | Vitest + React Testing Library (frontend) | 5.1.2, 16.3.3 |
| Maps | Google Maps Embed API (iframe, no npm package) | n/a |

## Architecture

```
Browser (React app, http://localhost:3000)
   │  fetch("/api/...")
   ▼
Vite dev server ── proxies /api/* ──►  Express API (http://localhost:5000)
                                          │  mysql2 connection pool
                                          ▼
                                       MySQL 8 in Docker (port 3306, database "rets")
                                       tables: rets_property, rets_openhouse
```

The browser only ever talks to one origin. In development, Vite forwards `/api/*` to Express, which avoids CORS problems. React never talks to MySQL directly.

### Repository layout

```
.github/pull_request_template.md   PR checklist
backend/
  app.js                 Express app (middleware + routes), exported for tests
  server.js              Loads .env and starts listening
  db.js                  mysql2 connection pool
  routes/properties.js   All /api/properties endpoints, validation, query building
  middleware/requestLogger.js   Method, URL, status, and response time for every request
  sql/indexes.sql        Indexes added on top of the imported tables
  tests/                 Jest + Supertest tests (database mocked)
frontend/src/
  api/client.js          HTTP calls and readable error messages
  hooks/                 useProperties, usePropertyDetail, useOpenHouses (loading/error/stale-response handling)
  components/            Cards, filters, pagination, gallery, lightbox, map, open houses, error boundary
  pages/                 ListingsPage and PropertyDetailPage (one per route)
  utils/                 Pure helpers: photo parsing, page-number math, open house formatting, sort options
docs/screenshots/        Images used in this README
```

### Design decisions worth knowing

- **SQL injection:** every user value is a bound `?` parameter. Column names cannot be bound, so sort columns are checked against a whitelist of real column names, and filter columns are hard-coded constants.
- **Stable paging:** every ordering ends with the primary key `id`, so rows with equal prices or bed counts never repeat or vanish between pages.
- **Route order:** `/:id/openhouses` is registered before `/:id`, because Express runs the first route that matches.
- **Stale responses:** the data hooks tag each response with the request it answers and ignore late arrivals, so a slow earlier search can never overwrite a newer one.
- **Messy data:** photo lists, coordinates, and open house remarks are parsed defensively (see Known issues).

## Getting started

### Prerequisites

- Node.js v24.11.1 or newer, and npm
- Docker Desktop, running
- Git
- The two MLS dump files, `rets_property.sql` and `rets_openhouse.sql`, which come from the IDX Exchange program's FTP server. Ask your supervisor for the host and login. Credentials are never stored in this repository.
- Optional: a Google Maps API key (see step 6). Without one, everything works except the map.

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd IDX-Exchange-SDE
```

### 2. Download the data files

Using an FTP client (for example FileZilla) with the login from your supervisor, download `rets_property.sql` and `rets_openhouse.sql` from the `sql` folder. Save them somewhere **outside** this repository, for example `~/idx-data/`.

### 3. Start MySQL in Docker

Pick a root password and keep it for step 5:

```bash
docker run -d --name idx-mysql-local \
  -e MYSQL_ROOT_PASSWORD=<your-password> \
  -e MYSQL_DATABASE=rets \
  -p 3306:3306 mysql:8
```

On Windows PowerShell, put it on one line (no `\`). Wait 20-30 seconds, then run `docker logs idx-mysql-local` and look for "ready for connections". To keep the data if you ever remove the container, add `-v idx-mysql-data:/var/lib/mysql`.

Later, start and stop it with `docker start idx-mysql-local` and `docker stop idx-mysql-local`. The data survives.

### 4. Import the data and add indexes

macOS, Linux, or Windows cmd.exe (run from the folder with the files, and from the repo root for the last line):

```bash
docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets < rets_property.sql
docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets < rets_openhouse.sql
docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets < backend/sql/indexes.sql
```

Windows PowerShell (it has no `<` operator):

```powershell
Get-Content rets_property.sql | docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets
Get-Content rets_openhouse.sql | docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets
Get-Content backend\sql\indexes.sql | docker exec -i idx-mysql-local mysql -uroot -p<your-password> rets
```

The imports are large, so a command can take a while to return. "Using a password on the command line" is a harmless warning. Verify:

```bash
docker exec -it idx-mysql-local mysql -uroot -p rets
```

```sql
SHOW TABLES;                          -- rets_property and rets_openhouse
SELECT COUNT(*) FROM rets_property;   -- non-zero
SELECT COUNT(*) FROM rets_openhouse;  -- non-zero
```

### 5. Start the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env` and set `DB_PASSWORD` to the password from step 3. Then:

```bash
npm run dev
```

You should see `Server running on port 5000`. Check `http://localhost:5000/api/health`, which should return `{"status":"ok","database":"connected"}`.

### 6. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

For the map, create a Google Maps API key: in the [Google Cloud console](https://console.cloud.google.com), create a project, enable the **Maps Embed API**, create an API key, and restrict it to the website `http://localhost:3000/*` and to the Maps Embed API only. Put it in `frontend/.env` as `VITE_GOOGLE_MAPS_API_KEY`. Restart the dev server after editing `.env`. (The map area shows "Map unavailable" until a key is set. Nothing else depends on it.)

```bash
npm run dev
```

### 7. Open the app

Go to **http://localhost:3000**.

### Troubleshooting

| Problem | Fix |
|---|---|
| `Port is already allocated` on `docker run` | Something else uses 3306. Stop it, or map `-p 3307:3306` and set `DB_PORT=3307` in `backend/.env`. |
| `ECONNREFUSED` or a red "Cannot reach the server" box | The backend isn't running, or the container is stopped (`docker ps`, `docker start idx-mysql-local`). |
| `Access denied for user 'root'` | `DB_PASSWORD` in `backend/.env` doesn't match the password from step 3. |
| `Invalid default value for 'active_check'` when creating indexes | Run the index script as shown (it relaxes `sql_mode` for its own session). |
| `.env` changes have no effect | Restart the dev server. Both Vite and Node read `.env` only at startup. |
| `npm install` fails with `EPERM` in `C:\WINDOWS\system32` | Your terminal is in the wrong folder. `cd` into `backend` or `frontend` first. |

## Running the tests

```bash
cd backend  && npm test && npm run test:coverage
cd frontend && npm test && npm run test:coverage
```

Backend tests use Jest and Supertest with the database pool mocked, so they need neither Docker nor a running server. Frontend tests use Vitest and React Testing Library, and mock `fetch`/the API client. Both coverage commands enforce a 70% statements and lines threshold. Frontend HTML coverage reports are written to `frontend/coverage/`.

## API reference

Base URL: `http://localhost:5000`. All responses are JSON. Errors have the form `{ "error": "message" }`: **400** for invalid input, **404** for an unknown property, **500** for server or database failures. The 500 message is deliberately generic, and details are logged on the server only.

### `GET /api/health`

Checks that the API and database are reachable.

```
GET /api/health
```

```json
{ "status": "ok", "database": "connected" }
```

If the database is unreachable: status `500` with `{ "status": "error", "database": "disconnected" }`.

### `GET /api/properties`

Returns one page of properties, with a total count.

| Parameter | Rules | Default |
|---|---|---|
| `city` | Non-empty text; case-insensitive exact match, surrounding spaces ignored | none |
| `zipcode` | Exactly 5 digits | none |
| `minPrice`, `maxPrice` | Whole numbers >= 0; `minPrice` cannot exceed `maxPrice` | none |
| `beds` | Whole number; minimum (3 returns 3 or more) | none |
| `baths` | Number >= 0 (e.g. `2.5`); minimum | none |
| `sortBy` | `L_SystemPrice`, `ListingContractDate`, `LM_Int2_3`, or `L_Keyword2` (real column names; anything else is a 400) | `id` order |
| `sortOrder` | `asc` or `desc` | `asc` |
| `limit` | Whole number 1-100 | `20` |
| `offset` | Whole number >= 0 | `0` |

Missing values sort last in both directions (a square footage of 0 counts as missing), and ties break on `id`. Each parameter may appear only once.

Example request:

```
GET /api/properties?limit=1
```

Example response (abridged: real objects have about 120 fields):

```json
{
  "total": 55212,
  "limit": 1,
  "offset": 0,
  "results": [
    {
      "id": 53,
      "L_ListingID": "1118422731",
      "L_Address": "1461 Laurel Way",
      "L_City": "Beverly Hills",
      "L_State": "CA",
      "L_Zip": "90210",
      "L_SystemPrice": 3950000,
      "L_Keyword2": 4,
      "LM_Dec_3": "5.0",
      "LM_Int2_3": 3677,
      "YearBuilt": 1973,
      "LMD_MP_Latitude": "34.099106000000000",
      "LMD_MP_Longitude": "-118.418132000000000",
      "L_Photos": "[\"https://api.cotality.com/trestle/Media/Property/PHOTO-Jpeg/...\"]"
    }
  ]
}
```

Combined filters and sorting:

```
GET /api/properties?city=Irvine&minPrice=300000&beds=3&sortBy=L_SystemPrice&sortOrder=asc&limit=20&offset=0
```

Invalid input, for example `GET /api/properties?limit=200`: status `400`

```json
{ "error": "limit must be 100 or less" }
```

### `GET /api/properties/:id`

Returns one property by **listing ID** (`L_ListingID`, 1-50 letters, digits, dashes, or underscores).

```
GET /api/properties/1189612705
```

```json
{
  "id": 355012,
  "L_ListingID": "1189612705",
  "L_Address": "967 Calle Aragon",
  "L_City": "Laguna Woods",
  "L_State": "CA",
  "L_Zip": "92637",
  "L_SystemPrice": 390000,
  "L_Keyword2": 2,
  "LM_Dec_3": "2.0",
  "LM_Int2_3": 1164,
  "YearBuilt": 1965,
  "L_Remarks": "Quaint and charming 2 bedroom 2 bath home...",
  "L_Photos": "[\"https://...\", \"https://...\"]"
}
```

Unknown ID: status `404`

```json
{ "error": "No property found with listing ID 9999999999" }
```

Malformed or oversized ID (for example `abc$%`): status `400`

```json
{ "error": "listing ID must be 1-50 letters, numbers, dashes or underscores" }
```

### `GET /api/properties/:id/openhouses`

Returns the open houses for a property, ordered by date and then start time. An empty array is a valid result. A property that does not exist is a 404.

```
GET /api/properties/1189612705/openhouses
```

```json
[
  {
    "id": 6902,
    "L_ListingID": "1189612705",
    "OpenHouseDate": "2027-01-16T06:00:00.000Z",
    "OH_StartTime": "10:00:00",
    "OH_EndTime": "11:00:00",
    "all_data": "{\"OpenHouseStatus\":\"Active\",\"OpenHouseRemarks\":null,\"OpenHouseType\":\"Public\", ...}",
    "API_OH_StartDate": "2027-01-16 10:00:00",
    "API_OH_EndDate": "2027-01-16 11:00:00"
  }
]
```

`all_data` is returned as the raw JSON string; the frontend parses it to read `OpenHouseRemarks`. Date columns serialize as UTC timestamps (see Known issues). Unknown property: status `404` with `{ "error": "No property found with listing ID ..." }`.

## Database schema

Database `rets`, MySQL 8. Both tables are imported from the provided dumps. Column names are the feed's raw MLS names, not friendly ones.

### `rets_property` (about 55,200 listings, about 120 columns)

| Column | Meaning |
|---|---|
| `id` | Primary key, auto-increment |
| `L_ListingID` | Listing key; unique in practice; used by the API and joins to open houses |
| `L_Address`, `L_City`, `L_State`, `L_Zip` | Location |
| `L_SystemPrice` | List price |
| `L_Keyword2` | Bedrooms |
| `LM_Dec_3` | Bathrooms (decimal, returned as a string like `"2.5"`) |
| `LM_Int2_3` | Living area in square feet |
| `YearBuilt`, `L_Type_`, `L_Status` | Year, property type, listing status |
| `L_Remarks` | Description text |
| `L_Photos` | **JSON string** of photo URLs (not a real JSON column; can be an empty string) |
| `LMD_MP_Latitude`, `LMD_MP_Longitude` | Coordinates (can be null) |
| `ListingContractDate` | Date listed |

### `rets_openhouse` (about 13,400 rows, one per listing)

| Column | Meaning |
|---|---|
| `id` | Primary key |
| `L_ListingID` | Listing the open house belongs to |
| `OpenHouseDate`, `OH_StartTime`, `OH_EndTime` | When it happens |
| `all_data` | **JSON string** with the full feed record, including `OpenHouseRemarks` |

### Relationship

`rets_openhouse.L_ListingID` references `rets_property.L_ListingID` (one property to zero or one open houses in the current data). There is **no foreign key constraint**, and 1,322 open house listing IDs have no matching property, so the API checks that the property exists first.

### Indexes

Original dump indexes include `idx_L_City`, `idx_L_Zip`, and `idx_L_ListingID`. Added by `backend/sql/indexes.sql`: `idx_price`, `idx_beds`, `idx_baths`, `idx_listed`, and the composites `idx_city_price`, `idx_city_price_beds` (on `LOWER(TRIM(L_City))`, price, beds), `idx_zip_price_beds`, and `idx_price_beds`. The city indexes use the same `LOWER(TRIM(...))` expression the query uses, because MySQL can only use an expression index when the query matches it exactly.

## Known issues

Data quality (found while building this project):

- **211 listings have an empty-string `L_Photos`** rather than a JSON array. The UI shows "No photo available".
- **Some listings have no coordinates**, so no map is shown.
- **241 listings report more than 10 beds or baths** (for example 13 beds and 20 baths), likely multi-unit or bad data. They appear in searches normally.
- **1,322 open house listing IDs have no property row**, and the API returns 404 for them.
- **Ten open houses are dated after 2027**, four with impossible years (2820, 2926, 3022, 4202). They are displayed as stored.
- **City names have inconsistent casing and spacing**, handled with `LOWER(TRIM())`.
- **112 listings have 0 sqft and 92 have none**; both sort last.

Technical:

- **Unfiltered sorts by square footage or beds are slow** (they scan the table), because those columns have NULLs or zeros that need extra handling. Sorting by price or date listed, and any search narrowed by city, ZIP, or price, is fast.
- **Price and date sorts assume no NULLs.** That was true of the imported data. If a data refresh adds NULL prices or dates, they would sort first in ascending order. Re-check after refreshing.
- **Dates:** the API sends `DATE` columns as UTC timestamps, so the frontend reads only the date portion. This is correct when the server runs in a US time zone. Setting `dateStrings: true` in `backend/db.js` would send plain dates (it affects every endpoint).
- **Filters, sort, and page live in component state, not in the URL**, so going back from a detail page returns to an unfiltered first page.
- **The list endpoint returns every column** (`SELECT *`), so responses are large.
- **The map is an embedded iframe**, which cannot be styled or dark-themed, and needs a Google API key.
- **React 19 ignores `propTypes` at runtime.** They document component props but do not warn.
- **Photo thumbnails reuse the full-size image URLs**, since the feed has no thumbnail size.
- **Backend tests mock the database**, so SQL correctness is checked by asserting the generated SQL and values, not by running it. There are no end-to-end tests yet.

## Future improvements

- Keep filters, sort, and page in the URL (shareable searches, and Back returns where you were)
- Return only the columns each view needs; add a lighter list endpoint
- Replace deep `OFFSET` paging with keyset pagination
- Continuous integration to run lint, tests, and the build on every pull request
- A `docker-compose.yml` that starts the database, imports the data, and runs both servers
- Favorites, an open house calendar, and natural-language search
## Git workflow

`main` holds released work, and `develop` is the shared working copy. Every change is a short-lived `feature/*` branch created from `develop` and merged back through a pull request (see `.github/pull_request_template.md`). Commit messages follow `type(scope): description` with types `feat`, `fix`, `refactor`, `test`, `docs`, and `chore`.