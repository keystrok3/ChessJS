import { FILES, RANKS, coordsToSquare } from "./geometry.js";

// Standard chess starting position, using "w"/"b" + piece letter.
/** @type {Record<string, string>} */
export const initialPosition = {
  a8: "bR", b8: "bN", c8: "bB", d8: "bQ", e8: "bK", f8: "bB", g8: "bN", h8: "bR", a7: "bP",
  b7: "bP", c7: "bP", d7: "bP", e7: "bP", f7: "bP", g7: "bP", h7: "bP", a2: "wP", b2: "wP",
  c2: "wP", d2: "wP", e2: "wP", f2: "wP", g2: "wP", h2: "wP", a1: "wR", b1: "wN", c1: "wB",
  d1: "wQ", e1: "wK", f1: "wB", g1: "wN", h1: "wR"
};

/**
 * Compute a stable position key for repetition tracking.
 * @param {import("./types.js").ChessState} state
 * @returns {string}
 */
export function getPositionKey(state) {
  // FEN-like key used for threefold repetition (piece placement + side + rights + en passant).
  let rows = [];
  for (let y = 7; y >= 0; y -= 1) {
    let row = "";
    let empty = 0;
    for (let x = 0; x < 8; x += 1) {
      const square = coordsToSquare(x, y);
      const piece = state.board[square];
      if (!piece) {
        empty += 1;
      } else {
        if (empty) {
          row += empty;
          empty = 0;
        }
        const letter = piece[1];
        row += piece[0] === "w" ? letter : letter.toLowerCase();
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }

  const castling =
    `${state.castling.w.K ? "K" : ""}${state.castling.w.Q ? "Q" : ""}` +
    `${state.castling.b.K ? "k" : ""}${state.castling.b.Q ? "q" : ""}` ||
    "-";
  const enPassant = state.enPassant ?? "-";

  return `${rows.join("/")}|${state.turn}|${castling}|${enPassant}`;
}

/** @type {import("./types.js").ChessState} */
export const initialState = (() => {
  // Initial game state including repetition tracking.
  const base = {
    board: initialPosition,
    turn: "w",
    castling: {
      w: { K: true, Q: true },
      b: { K: true, Q: true }
    },
    enPassant: null,
    halfmoveClock: 0,
    fullmoveNumber: 1
  };
  const key = getPositionKey(base);
  return {
    ...base,
    history: [key],
    repetition: { [key]: 1 }
  };
})();

export { FILES, RANKS };
