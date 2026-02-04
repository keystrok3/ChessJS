# Chess Engine Modules

## Overview
This engine is intentionally split into small, dependency-light modules so rules,
state, and math stay testable and avoid circular imports.

## Modules
- `geometry.js`
  - Board math helpers: files/ranks, coordinate conversion, bounds.
- `constants.js`
  - Initial position/state and position key used for repetition tracking.
- `board.js`
  - Board-level utilities: piece color, attack detection, line-of-sight, material checks.
- `move.js`
  - Move legality and application (including special moves and clocks).
- `status.js`
  - Game status evaluation (check, mate, stalemate, draw conditions).
- `types.js`
  - Shared JSDoc typedefs used across modules.
- `chess.js`
  - Barrel export that exposes the engine API to the UI.

## Data Model (State)
Type alias used in JSDoc across modules (see `types.js`):
```
/**
 * @typedef {Object} ChessState
 * @property {Record<string, string>} board
 * @property {"w"|"b"} turn
 * @property {{w:{K:boolean,Q:boolean}, b:{K:boolean,Q:boolean}}} castling
 * @property {string|null} enPassant
 * @property {number} halfmoveClock
 * @property {number} fullmoveNumber
 * @property {string[]} history
 * @property {Record<string, number>} repetition
 */
```

## Design Notes
- `move.js` owns state transitions; `status.js` never mutates.
- `constants.js` computes repetition keys from state; `move.js` updates them.
- `board.js` is intentionally stateless and can be unit-tested with plain boards.
