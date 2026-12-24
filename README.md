# Chess Openings Trainer

A browser app for building chess opening repertoires and drilling them with spaced repetition.

Live app: [https://a-sitnikov.github.io/chess-openings-trainer/](https://a-sitnikov.github.io/chess-openings-trainer/)

Data stays in the browser (IndexedDB). Optional zip import/export and cloud sync with Yandex Disk or Google Drive.

## Features

- Create a repertoire for White or Black, optionally starting from a move sequence. After the first moves, the Lichess opening name can fill the repertoire name.
- Edit lines on the board. Stockfish ranks candidate moves; the Lichess masters explorer shows how often those moves appear in games.
- Save each line as a **chain**. View lists saved chains with due dates; from a chain you can edit, train, or delete it.
- Train due chains: play your side, the opponent replies from the saved line. Hint and Solve help when you are stuck. A miss, hint, or solve marks the attempt failed.
- Spaced repetition: a clean line is scheduled later; a failed attempt comes back soon.
- Settings: theme, engine depth and move count, zip import/export of repertoire and/or train progress, and cloud sync.

## Use

1. Open the app and choose **Create**.
2. Play the starting position, pick a color, name the repertoire, and save.
3. On **Edit**, play a line and save it with **Create new** (or **Update** an existing chain).
4. Open **Train** and play the due lines.

In Chrome or Edge, use the install icon in the address bar, or **Install app** / **Apps → Install this site as an app**, to pin Chess Openings Trainer as a standalone window.

After the first online visit, the installed app works offline: repertoires, training, editing, and Stockfish. Lichess move stats and opening names use positions already stored in the browser; uncached positions stay empty until you are online again. Cloud sync needs a network connection. When a new version is deployed, the app asks you to reload.

## Development

Requires [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/) 12. The `packageManager` field pins pnpm 12.6.0.

```bash
pnpm install
pnpm dev
```

`pnpm install` copies Stockfish WASM files into `public/stockfish`.

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Vite dev server |
| `pnpm build` | Typecheck and production build |
| `pnpm preview` | Serve the production build |
| `pnpm lint` | Oxlint |
| `pnpm test` | Vitest unit and component tests |
| `pnpm test:e2e` | Playwright tests (starts the dev server) |
| `pnpm storybook` | Storybook on port 6006 |
| `pnpm build-storybook` | Static Storybook build |

Playwright needs a Chromium install once:

```bash
pnpm exec playwright install chromium
```

Production builds use the `/chess-openings-trainer/` base path and hash routing for GitHub Pages. Pushes to `main` deploy through `.github/workflows/deploy.yml`.

## License

[GPL-3.0-or-later](LICENSE)
