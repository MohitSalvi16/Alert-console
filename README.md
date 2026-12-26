# Alert Console

React + TypeScript (Vite) solution to Frontend Assignment C: a filterable alert table with a detail panel and a resolve flow. All data is generated in memory; there is no backend.

```sh
npm install
npm run dev      # start the app
npm test         # run the tests
npm run test:e2e # browser tests: Chrome, Firefox, WebKit (Safari's engine)
npm run build    # type-check and build
npm run lint
```

The browser tests use your installed Chrome. Before the first run, get the other two browsers with `npx playwright install firefox webkit`.

## Structure

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Holds filters and selection, wires the pieces together |
| `src/state/useAlerts.ts` | Runs saves and exposes alerts to the UI |
| `src/state/alertsReducer.ts` | Pure state transitions for saves, rollback and failures |
| `src/state/filterAlerts.ts` | AND filtering and newest-first sorting |
| `src/data/` | Seeded mock alerts and the 800 ms mock save |
| `e2e/` | Browser tests, including accessibility scans |
| `src/components/` | Table, filter bar, detail panel, resolve form, error toast |

## Decisions

- **One source of truth.** Selection stores only an id. The table and panel read the same record, so they cannot disagree.
- **Saves are keyed by alert id and kept apart from filters.** Changing filters or selection during a save cannot lose it, and several alerts can save at once.
- **Optimistic updates are an overlay.** Confirmed alerts change only when a save succeeds. Rolling back means dropping the pending entry.
- **The table is one Tab stop.** Arrow keys, Home and End move between rows, so the panel is always a few Tab presses away.
- **The stretch goal is behind a checkbox, off by default.** The core brief wants a spinner and then the change; the stretch wants the change immediately and random failures. The checkbox lets you see both.
- **The panel stays open if filters hide its alert**, with a message saying so.
- **Double submits are blocked twice**: the button is disabled, and a ref guards against two submits in the same tick.
- **Times are shown in UTC**, matching the mock data.

## With more time

- Keep filters and selection in the URL so views can be shared.
- Virtualize or paginate the table for thousands of rows.
- Handle someone else resolving the same alert during a save, once there is a real API.
