# Job Hunt Assistant

A private, local web app that runs a Daily Run to find developer Job Ads and the people behind them, using only public sources (see [ADR 0001](docs/adr/0001-public-web-only-never-log-in-to-linkedin.md)). The domain language is in [GLOSSARY.md](GLOSSARY.md).

## Requirements

- Node.js 24 or later (the app uses the built-in `node:sqlite`)
- npm

## Install

```sh
npm install
```

## Run the app

```sh
npm run app
```

This starts the app at http://localhost:3000 and opens it in your browser. Use `npm run dev` to start it without opening the browser, or `npm run build` and `npm start` for a production build.

Press **Run now** in the app to start a Daily Run by hand.

## Run the Daily Run

```sh
npm run daily-run
```

The Daily Run fetches Job Ads from Platsbanken that match the Target Profile in `seed/target-profile.json` and stores them in `data/job-hunt.db`. Running it again updates the same Job Ads instead of adding duplicates. Set `JOB_HUNT_DB` to use another database file.

## Test and typecheck

```sh
npm test
npm run typecheck
```

## Layout

- `src/core/`: the core module. Its public interface (`createJobHuntCore`) is what the UI, the Daily Run script and the tests call. It depends only on the interfaces in `src/core/ports.ts`.
- `src/adapters/`: the edge. Platsbanken Job Ad source, the Claude Agent SDK agent (runs on your Claude Code login; keep `ANTHROPIC_API_KEY` unset), system clock and SQLite storage.
- `src/composition/`: wires the real adapters to the core for the app and the script.
- `app/`: the Next.js App Router UI.
- `scripts/`: the Daily Run script and the app launcher.
- `seed/`: the seed Target Profile.
- `tests/`: tests through the core's interface, with a fake Job Ad source, a controllable clock and in-memory SQLite (`tests/support/`).
