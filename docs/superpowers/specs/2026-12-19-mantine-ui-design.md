# Mantine UI and remove N

Date: 2026-12-19

## Goal

Replace the custom page chrome with Mantine so the app has a light/dark theme, header nav, buttons, modals, and a mobile-friendly layout. Remove the per-repertoire move limit **N** from the UI, data model, and training/create flow.

Chessground, chess.js, Stockfish, Wouter, and IndexedDB stay as they are. The board stays cburnett pieces on the brown theme in both color schemes.

## Stack

- Add Mantine 9: `@mantine/core` and `@mantine/hooks`.
- Add the Mantine PostCSS setup (`postcss`, `postcss-preset-mantine`, `postcss-simple-vars`) and `postcss.config.cjs`.
- Import `@mantine/core/styles.css` once at the app root.
- Wrap the tree in `MantineProvider` with `defaultColorScheme="dark"`.
- Keep Vite, React 19, TypeScript, Vitest, Wouter, Chessground, chess.js, and Stockfish.

Mantine stores the chosen color scheme in `localStorage` under its own key. That key is separate from repertoire, SRS, stats, and explorer data.

## Architecture

- `MantineProvider` owns theme and component styles.
- `AppShell` owns the header and page padding.
- Existing screens in `src/App.tsx` and `src/ui/` render Mantine components.
- `src/ui/Board.tsx` stays a Chessground wrapper. Board size CSS stays in `src/index.css`.
- Custom chrome rules in `src/index.css` go away after the screens use Mantine. Unused Vite `src/App.css` is removed.
- Trainer, create, repertoire, SRS, explorer, and storage modules keep their current responsibilities. They lose `n` only.

## Theme and layout

- First visit uses dark mode, matching the current Lichess-like page.
- The header has a light/dark toggle. The choice persists across reloads.
- Primary actions use a custom Mantine green whose filled shade is `#629924`.
- Desktop header: app title, Repertoires / Edit / View / Train links, theme toggle.
- Small screens: the same links collapse behind a burger. Edit, View, and Train stay disabled until a repertoire can be opened.
- Wouter still owns URLs: `/`, `/edit/:id`, `/view/:id`, `/train/:id`.
- Edit and Train: board on the left, panel on the right on wide screens; stacked on small screens.
- View: responsive grid of mini-board cards.

## Screens

### Repertoires

- Labeled `TextInput` for name and start moves.
- Labeled `Select` for White / Black.
- Primary Create button.
- No N field.
- Each repertoire is a `Card` showing name, color, due count, and new count.
- Card actions: Edit, View, Train, Delete.
- Delete opens a `Modal` titled as a delete confirmation, with Cancel and Delete. Cancel leaves the repertoire. Delete removes it.

### Edit

- Board plus `Paper` panel.
- Panel shows start moves and color. No N.
- Numbered move line, rank, and saved moves stay.
- Engine and Lichess moves stay compact pill buttons.
- Lichess loading still shows Mantine `Loader`. Engine chips keep reserved height with no loading label.
- Actions: Back, Forward, Add line / Saved, Reset.
- Saved is a disabled button, same look as other disabled buttons.

### View

- Title with repertoire name and position count.
- Mini Chessground boards with last-move highlight and accepted-move arrows.
- Truncated numbered move line, accepted-move badges, SRS stats.

### Train

- Board plus panel with status, rank, due left, and misses.
- Actions: Hint, Solve, Next card.
- Hint and Solve stay disabled when the line is complete.
- Completed line keeps the final board and shows the Lichess puzzle success icon.

### Loading

- Initial IndexedDB load uses Mantine `Loader`.

## Remove N

- Drop `n` from `Repertoire` and `CreateRepertoireInput`.
- `createRepertoire` no longer accepts or stores `n`.
- Remove the N input, `N=` labels, and related props/state from the UI.
- Trainer no longer stops a line because the full-move number passed N. A line ends when the repertoire has no further saved user move after the opponent reply, or when there is no due card.
- Create/edit opponent play no longer stops at N. The user can keep playing and adding lines.
- Existing IndexedDB repertoires may still contain `n`. Load ignores that field. The next save writes repertoires without `n`.
- Trainer and create stop calling `fullmoveNumber` for a cutoff. Remove `fullmoveNumber` from `src/chess/position.ts`.

## Data flow

- Create repertoire: name, color, start moves → `createRepertoire` → persist → open Edit.
- Edit, View, Train, SRS grading, and IndexedDB persistence stay on the current paths.
- Theme toggle only changes Mantine color scheme.

## Error handling

- Delete uses the modal. It does not use `window.confirm`.
- Lichess fetch failure still yields an empty move list.
- Engine ranking still fills chips when results arrive.
- Corrupt or missing IndexedDB values keep the current empty/default fallbacks.

## Testing

- UI tests wrap rendered screens in `MantineProvider`.
- List delete tests open the modal, cancel, then confirm delete.
- TopNav tests assert links, disabled Edit/View/Train, and the header.
- SaveButton tests assert Add line, Saved, and disabled state.
- Repertoire, storage, trainer, create, and TrainScreen tests drop `n`.
- Trainer tests that used N as a stop now complete when no saved user move remains.
- Run `npm test`, `npm run lint`, and `npm run build`.
- Browser-check list, edit, view, train, theme toggle, mobile nav, and the delete modal.

## Out of scope

- Board theme or piece-set picker.
- Changing SRS, explorer cache, or routing library.
- Restyling Chessground internals.
