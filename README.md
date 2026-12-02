# Stock Watchlist

A small app for following stock prices. One TypeScript codebase runs as a
**website** and as an **Android app**.

- **Web (live):** https://stock-watchlist-wine-delta.vercel.app
- **Android demo video (81 s):** [docs/android-demo.mp4](docs/android-demo.mp4).
  It shows an automatic refresh, pull to refresh, adding a stock by search,
  removing a stock, and losing and regaining the network. Recorded on an
  Android 17 emulator, running in Expo Go.

|                 Web (desktop)                  |                      Android                       |                     Android, no network                      |
| :--------------------------------------------: | :------------------------------------------------: | :----------------------------------------------------------: |
| ![Web](docs/screenshots/web-desktop-light.jpg) | ![Android](docs/screenshots/android-list-dark.png) | ![Load error](docs/screenshots/android-load-error-light.png) |

## What it does

| Requirement                        | How it is met                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1. A list of at least 5 securities | Starts with 5 stocks (AAPL, MSFT, NVDA, TEVA, CHKP). The list holds up to 12.                                             |
| 2. Symbol, last price, change %    | Each row shows symbol, company name, last price and the day's change. Direction uses an arrow and a sign, not only color. |
| 3. Data from an external API       | [Finnhub](https://finnhub.io), chosen after comparing free APIs ([comparison](#choosing-the-price-api)).                  |
| 4. Prices update automatically     | Every 15 seconds. The screen shows the time of the last update. Pull to refresh on Android.                               |
| 5. Add and remove securities       | Search by company name or ticker and add; remove with the ✕ on a row. The list is saved on the device.                    |
| 6. Comfortable, fits each platform | See [Fitting each platform](#fitting-each-platform).                                                                      |

## Run it

You need Node 24 and npm.

```bash
npm install
npm run web        # opens the website on http://localhost:8081
npm run android    # opens the app on an Android emulator or phone (Expo Go)
```

No API key is needed for this: by default the app calls the deployed API.

**To run the API on your machine too**

1. Get a free key at https://finnhub.io and put it in `.env.local`
   (see `.env.example`): `FINNHUB_API_KEY=...`
2. Start the API: `npx vercel dev --listen 3010`
3. Start the app against it:
   `EXPO_PUBLIC_API_URL=http://localhost:3010 npm run web`
   (on the Android emulator use `http://10.0.2.2:3010`)

**Checks**

```bash
npm run check   # typecheck, lint, format check, unused code check, tests
```

## How it is built

```mermaid
flowchart LR
  subgraph App["App (Expo: web + Android)"]
    Screens --> Hooks --> ApiClient["API client"]
    Hooks --> Store["Watchlist store (saved on device)"]
  end
  ApiClient -->|"GET /api/quotes, /api/search"| Functions["Vercel Functions"]
  Functions -->|"key in header"| Finnhub
  CDN["Vercel CDN cache (15 s)"] -.- Functions
```

The app never talks to Finnhub. It talks to two small server functions that
hold the API key, check input, and cache answers.

### Folders

```
api/                      Server (Vercel Functions). The Finnhub key lives only here.
  quotes.ts               GET /api/quotes?symbols=AAPL,TEVA
  search.ts               GET /api/search?q=apple
  _lib/                   Finnhub client, request handling, per-symbol cache
src/
  app/                    Routes only (Expo Router). Each file picks a screen.
  features/
    watchlist/            List screen, row, saved list, prices hook
    stock-search/         Add screen, search hook
  shared/
    contract/             zod schemas used by BOTH the server and the app
    api-client/           The only code that calls our API
    ui/ theme/ format/    Small building blocks, colors, number formatting
```

### One job per layer

| Layer                | May                                   | May not                 |
| -------------------- | ------------------------------------- | ----------------------- |
| Routes (`src/app`)   | choose which screen to show           | hold logic or styling   |
| Screens, components  | show data, report presses             | call the API or storage |
| Hooks                | connect a screen to its data          | render UI               |
| Data (client, store) | talk to the server and device storage | know about screens      |

### Where state lives

- **Prices are server state** → TanStack Query. It owns refreshing, caching,
  retry and errors.
- **The list of stocks is global state saved on the device** → zustand with
  `persist` and AsyncStorage. Saved data is validated before use.
- **Search text is local state** → `useState` in the add screen.

Prices are never copied into the store, so there is one owner for each fact.

### Sharing between web and Android

All logic is shared. The UI is shared too, with small differences only where
the platforms really differ (next section). The server and the app import the
same zod contract, so a response shape cannot drift between them.

## Fitting each platform

| Android                                     | Web                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------- |
| Native app bar and back button              | A top bar aligned with the centered content (looks right on desktop) |
| Pull to refresh                             | Real URLs (`/`, `/add`), works on phone and desktop widths           |
| Add screen opens as a modal; Back closes it | Enter adds the first result; Esc closes the add screen               |
| Safe-area padding                           | Hover feedback and a visible focus ring                              |

Both follow the device's light or dark setting, pause refreshing while in the
background, and give screen readers a label for every control.

## Choosing the price API

The task asks to look at free APIs. I checked the official pricing pages on
2 December 2026:

| Provider                 | Free plan                                                     | Fit                                                           |
| ------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------- |
| **Finnhub**              | **60 calls/minute, no daily cap**, US stocks                  | ✅ Chosen                                                     |
| Twelve Data              | 8 calls/minute, **800/day**; a batch still costs 1 per symbol | Runs out with auto-refresh (5 stocks every 15 s ≈ 28,800/day) |
| Alpha Vantage            | 25 calls/day; quote updates at end of day                     | Too few calls                                                 |
| Tiingo                   | 50 calls/hour; license forbids showing data to others         | Not allowed                                                   |
| Alpaca                   | Real-time IEX feed, but needs a brokerage account             | Heavy for this task                                           |
| Massive (was Polygon.io) | No free stocks plan on the pricing page                       | –                                                             |

Finnhub's `/quote` returns exactly what the task needs (price, change, change
%), and `/search` supports adding a stock. Its limits are: US stocks only, no
batch quote (one call per symbol), and a free license for personal use.

The task does not ask for a specific market. A free official API for the Tel
Aviv Stock Exchange was not found, so the default list mixes US companies with
Israeli companies listed in the US.

## Automatic refresh and the rate limit

- The app asks for prices every **15 seconds** and shows `Updated HH:MM:SS`,
  so a refresh is visible even when the market is closed and prices stand still.
- The CDN caches each answer for 15 seconds, so many people with the same list
  cost one set of Finnhub calls.
- The server also remembers each symbol for 15 seconds, so people with
  different lists still share calls for the stocks they have in common.
- A list holds up to **12 stocks**: 12 symbols × 4 refreshes a minute = 48
  calls, inside the free 60 a minute with room left for search.
- While prices load, each row shows a placeholder of the same size, so the
  list does not jump. A request that gets no answer fails after 10 seconds and
  the screen offers "Try again" instead of loading forever.
- A displayed price can be up to about 45 seconds old (the two caches plus the
  CDN serving a stale answer while it refreshes).

## Technology choices

| Choice                                             | Why                                                                                         | What I did not choose                                                                                        |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Expo SDK 58** (React Native + web)               | One codebase gives a real native Android app and a website.                                 | Web wrapped in a WebView (not a native app); Flutter (new language); two separate apps (double the UI work). |
| **Vercel Functions** for the API                   | The key stays on the server; standard, well-supported; CDN caching with one header.         | Calling Finnhub from the app (exposes the key); Expo API routes on Vercel (marked experimental by Expo).     |
| **TanStack Query**                                 | Interval refresh, retry, errors and background pause are built in.                          | A hand-written `setInterval` hook.                                                                           |
| **zustand + AsyncStorage**                         | A tiny store for one small saved list.                                                      | MMKV (needs a native build; speed is irrelevant here); a server database (needs accounts).                   |
| **zod**                                            | Validates Finnhub's answers, our API's answers and saved data; types come from the schemas. | Trusting response shapes.                                                                                    |
| **StyleSheet + a small theme file**                | The task asks for a simple UI.                                                              | A styling library.                                                                                           |
| **Jest + Testing Library**, ESLint, Prettier, Knip | Expo's standard test setup; Knip keeps unused code and packages out.                        | –                                                                                                            |

React Native Web is more limited than a hand-written website (weaker SEO,
larger bundle). For a private, app-like list that does not matter. For a
content site that must rank in search I would build the web side with Next.js
and share only the logic.

## Quality

- **49 tests**: server input validation, Finnhub mapping, partial and full
  provider failures, the per-symbol cache, the API client (including a request
  that hangs), the saved list, and both screens (prices shown, remove, load
  failure, search, add).
- The tests run in **two renderers**: native (as on Android) and React Native
  Web. The web run exists because an API can be present on Android and missing
  on web, which types and native tests do not catch.
- **CI** (GitHub Actions) runs `npm run check` on every push.
- Checked by hand on the live website (phone and desktop widths, light and
  dark) and on an Android 17 emulator (light and dark, add, remove, restart
  keeps the list, pull to refresh, back button, airplane mode, a server that
  does not answer).
- Measured on both platforms: in the foreground the app asks for prices every
  15 seconds; in the background it asks for nothing, and it resumes at once on
  return.

## Known limits and next steps

- US-listed stocks only, and the free Finnhub license is for personal use.
- Prices are polled. With a paid plan I would stream trades over Finnhub's
  websocket through a small server instead.
- The list is per device. Syncing across devices needs accounts and a database.
- The API allows requests from any website (`Access-Control-Allow-Origin: *`).
  The data is public and read-only; with accounts or a paid key I would limit
  origins and add per-client rate limiting.
- iOS should work (same Expo code) but was not tested.

## AI tools

The task allows AI tools. I built this with Claude Code as a coding agent.
Each technology decision above was a deliberate choice between options, and
every change was checked with the tests and by hand on both platforms.
