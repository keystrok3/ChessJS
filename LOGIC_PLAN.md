# Chess Logic Plan (Staged)

## Stage 1: Board State + Move Input
- Represent board state in JS (e.g., 8x8 array or map keyed by algebraic squares).
- Add turn tracking (`"w" | "b"`).
- Add click-to-select and click-to-move UX.
- Implement basic move application (no validation yet).
- Highlight selected square and last move.

## Stage 2: Basic Move Rules
- Validate moves by piece type (king, queen, rook, bishop, knight, pawn).
- Enforce board bounds, occupancy, and captures.
- Prevent moving opponent pieces.
- Disallow moving into check (basic check detection).

## Stage 3: Special Moves
- Castling (incl. rights tracking and path safety checks).
- En passant (track last double pawn move).
- Pawn promotion (UI prompt + replacement).

## Stage 4: Game State
- Check, checkmate, stalemate detection.
- Draw rules: threefold repetition (position history), 50‑move rule.
- Insufficient material detection.
- Move history list (SAN or simple notation).

## Stage 5: UX + Utilities
- Legal move highlights.
- Undo/redo.
- FEN import/export.
- PGN export (optional).

## Stage 6: AI / Multiplayer (Optional)
- Simple AI (minimax with basic evaluation).
- Online multiplayer via WebSocket.

## Notes
- Keep logic in a separate module (e.g., `src/engine/`).
- UI should consume a pure game state API to avoid tight coupling.
