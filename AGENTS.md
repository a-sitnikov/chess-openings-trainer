# Chess Openings Trainer

## Coding style

- Do not write logic directly in event handlers. Use a named function: `onSave={saveHandle}`.
- Do not create one-liner wrapper functions. If a handler only forwards a call, put that call in the handler.

```tsx
// bad
function playSanHandle() {
  onPlaySan(move.san)
}
<Button onClick={playSanHandle} />

// good
<Button onClick={() => onPlaySan(move.san)} />
```

- Do not create a variable that is used only once. Inline the expression.

```tsx
// bad
const evalText = evalBySan.get(move.san)
<MoveChipContent evalText={evalText} />

// good
<MoveChipContent evalText={evalBySan.get(move.san)} />
```

- If a prop is already the handler, pass it through. Do not wrap it just to rename it.
- Callback props use `on*` names (`onSave`, `onEdit`, `onPlaySan`).
- Component props type is `interface IProps`.
- Put each extracted component in its own file.
- Keep screens thin. A screen owns routing, its board store instance (`useCreateBoardStore`), and data loading. Panels own panel UI and panel-only fetching, and read the position with `useContextBoardStore`.
- Do not mute linter errors or warnings (`oxlint-disable`, `eslint-disable`, `@ts-ignore`, `@ts-expect-error`). Fix the underlying code.
- Fetches take an `AbortSignal` and abort on cleanup or position change.
- Detect abort with `isAbortError`: `error instanceof Error && error.name === 'AbortError'`.
- When a new library is needed, suggest options and wait for a choice.
- For architecture changes, plan first.
- Import with `src/...` unless the target is in the same folder (`./`) or one directory up (`../`). Do not use `../../` or deeper relative imports.
- When you change this project, set `package.json` `"version"` to the current date as `YYYY-MM-DD`. The Settings page reads that field through `src/version.ts`. If `"version"` is already today's date, leave it. Skip the bump only when you make no file changes.
