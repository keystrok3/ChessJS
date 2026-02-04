# Chess Logic Plan (Staged)

## Stage 1: Board State + Move Input (Done)
- Represent board state in JS (e.g., 8x8 array or map keyed by algebraic squares). (Done)
- Add turn tracking (`"w" | "b"`). (Done)
- Add click-to-select and click-to-move UX. (Done)
- Implement basic move application (no validation yet). (Done)
- Highlight selected square and last move. (Done)

## Stage 2: Basic Move Rules (Done)
- Validate moves by piece type (king, queen, rook, bishop, knight, pawn). (Done)
- Enforce board bounds, occupancy, and captures. (Done)
- Prevent moving opponent pieces. (Done)
- Disallow moving into check (basic check detection). (Done)

## Stage 3: Special Moves (Done)
- Castling (incl. rights tracking and path safety checks). (Done)
- En passant (track last double pawn move). (Done)
- Pawn promotion (UI prompt + replacement). (Done)

## Stage 4: Game State (Done)
- Check, checkmate, stalemate detection. (Done)
- Draw rules: threefold repetition (position history), 50‑move rule. (Done)
- Insufficient material detection. (Done)
- Move history list (SAN or simple notation). (Done)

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
