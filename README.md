# Stock Watchlist

A small app for following stock prices. One TypeScript codebase runs as a
**website** and as an **Android app**.

- **Web (live):** https://stock-watchlist-wine-delta.vercel.app
- **Android demo video (19 s):** [Play the demo](https://rubiojen.github.io/stock-watchlist/android-demo.mp4),
  recorded on an Android emulator in Expo Go.

|                 Web (desktop)                  |                      Android                       |                     Android, no network                      |
| :--------------------------------------------: | :------------------------------------------------: | :----------------------------------------------------------: |
| ![Web](docs/screenshots/web-desktop-light.jpg) | ![Android](docs/screenshots/android-list-dark.png) | ![Load error](docs/screenshots/android-load-error-light.png) |

It starts with 5 stocks and shows symbol, last price and the day's change in
percent. Prices refresh every 15 seconds. You can search for a stock to add it
and remove one with ✕ or by swiping its row away. The list is saved on the
device.

## Run it

You need Node 24 and npm. No API key is needed: the app calls the deployed API.

```bash
npm install
npm run web        # website on http://localhost:8081
npm run android    # Android emulator or phone (Expo Go)
npm run check      # typecheck, lint, format, unused code, tests
```

To run the API locally too: put a free [Finnhub](https://finnhub.io) key in
`.env.local` (see `.env.example`), run `npx vercel dev --listen 3010`, and
start the app with `EXPO_PUBLIC_API_URL=http://localhost:3010`
(`http://10.0.2.2:3010` on the Android emulator).

## How it is built

```
api/                 Vercel Functions: /api/quotes, /api/search. The Finnhub key lives only here.
src/app/             Routes only (Expo Router)
src/features/        watchlist/ and stock-search/: screen, components, hooks, store
src/shared/          zod contract (used by server and app), API client, theme, formatting
```

The app never calls Finnhub. It calls two small server functions that hold
the key, validate input and cache answers. Screens only render; hooks connect
them to data; only the API client and the store touch the network and storage.

Each fact has one owner:

- **Prices** are server state: TanStack Query (refresh, retry, errors).
- **The list of stocks** is global state saved on the device: zustand with
  AsyncStorage. Saved data is validated before use.
- **Search text** is local state in the add screen.

## Choices

| Choice                           | Why                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Expo** (React Native + web)    | One codebase gives a real native Android app and a website. Each keeps its own top bar, back and keys.  |
| **Finnhub**                      | Free plan: 60 calls a minute with no daily cap. Twelve Data (800 a day) and Alpha Vantage (25) run out. |
| **Vercel Functions**             | The key stays on the server, and one header gives CDN caching.                                          |
| **TanStack Query**               | Interval refresh, retry and pausing in the background are built in.                                     |
| **zustand + AsyncStorage**       | A tiny store for one small saved list.                                                                  |
| **zod**                          | One contract checks Finnhub's answers, our API's answers and saved data. Types come from it.            |
| **Reanimated + Gesture Handler** | The loading shimmer, swipe to remove and the gliding rows are one code path for Android and web.        |
| **Jest + Testing Library, Knip** | Tests run in two renderers (native and web), with lint and unused-code checks, on every push in CI.     |

**Refresh and the rate limit.** Finnhub has no batch quote, so each stock is
one call. The list holds up to 12 stocks: 12 × 4 refreshes a minute = 48
calls, inside the free 60. The CDN and the server cache each answer for 15
seconds, so many users share the same calls. A request with no complete
answer fails after 10 seconds and the screen offers "Try again".

## Known limits

- US-listed stocks only (no free official Tel Aviv Stock Exchange API was
  found; the default list includes Israeli companies listed in the US).
- Prices are polled. With a paid plan I would stream them over a websocket.
- The list is per device. Syncing needs accounts and a database.
- iOS should work (same Expo code) but was not tested.

Built with Claude Code as a coding agent, which the task allows. Each choice
above was made between options, and every change was checked with the tests
and by hand on both platforms.
