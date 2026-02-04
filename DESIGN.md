# Design: Chess Board UI (React + CSS)

## Goal
Implement a presentational chessboard in React with CSS styling and assets (preferably SVG). No game logic yet.

## Scope
- Render an 8x8 board with alternating light/dark squares.
- Place piece assets in initial chess positions.
- Keep the code modular so future logic (moves, state, validation) can plug in.

## Approach
### 1) Component Structure
- `ChessBoard`
  - Receives a `position` data structure (default to initial setup).
  - Renders an 8x8 grid with coordinates (rows 8 to 1, cols a to h).
- `Square`
  - Renders a square with light/dark background.
  - Optionally renders a `Piece` when a piece is present.
- `Piece`
  - Renders an SVG asset for the given piece.

### 2) Data Model (UI-only)
Use a simple board array and a mapping:
- `const files = ['a','b','c','d','e','f','g','h']`
- `const ranks = [8,7,6,5,4,3,2,1]`
- `const initialPosition: Record<string, string>` where key is algebraic like `"e4"` and value is piece code like `"wP"`, `"bK"`.

This keeps the UI independent of future logic. Later you can swap in a full chess engine or move generator without rewriting the UI.

### 3) Assets
- Prefer SVG for crisp scaling.
- Store assets in `src/assets/pieces/` as `wK.svg`, `wQ.svg`, `wR.svg`, `wB.svg`, `wN.svg`, `wP.svg`, and the same for black.
- `Piece` component resolves asset by code (e.g., `wK` -> `wK.svg`).

### 4) Styling
Use CSS grid for the board:
- Board is an 8x8 grid with square cells.
- Use CSS variables for square size and colors.
- Ensure responsive scaling (square size can be `min(10vw, 64px)` or a CSS variable set by parent).

Example CSS intent:
- `.board` uses `display: grid; grid-template: repeat(8, var(--square)) / repeat(8, var(--square));`
- `.square.light` and `.square.dark` for alternating colors.
- `.piece` uses `width: 100%; height: 100%; object-fit: contain;`.

### 5) Rendering Order
Loop ranks 8 -> 1 and files a -> h, so the board matches standard chess orientation.
Compute square color by `(fileIndex + rankIndex) % 2`.

### 6) Accessibility
- Provide `alt` text for pieces (e.g., "White King")
- Consider adding `aria-label` on squares (e.g., "e4 empty" or "e4 white knight")

## Future Hooks
- `position` can become state in `ChessBoard` or be passed from a game controller.
- `onSquareClick` handler can be added to support interaction.
- Add highlights (legal moves, selected piece) via CSS classes on `Square`.

## Deliverables
- `src/components/ChessBoard.tsx`
- `src/components/Square.tsx`
- `src/components/Piece.tsx`
- `src/assets/pieces/*.svg`
- `src/styles/chessboard.css` (or module CSS)

## Notes
- No game rules or move logic yet.
- Keep the UI code clean and composable for later logic additions.
