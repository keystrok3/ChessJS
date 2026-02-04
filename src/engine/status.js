import { getAllLegalMoves } from "./move.js";
import { findKingSquare, isSquareAttacked, isInsufficientMaterial } from "./board.js";
import { getPositionKey } from "./constants.js";

/**
 * @param {import("./types.js").ChessState} state
 * @param {"w"|"b"} [color]
 * @returns {boolean}
 */
export function isInCheck(state, color = state.turn) {
  // Check status for a given color.
  const kingSquare = findKingSquare(state.board, color);
  if (!kingSquare) return false;
  const opponent = color === "w" ? "b" : "w";
  return isSquareAttacked(state.board, kingSquare, opponent);
}

/**
 * @param {import("./types.js").ChessState} state
 * @returns {{status:string, winner?:string, reason?:string}}
 */
export function getGameStatus(state) {
  // Order matters: terminal states first, then draw conditions, then check.
  const inCheck = isInCheck(state, state.turn);
  const moves = getAllLegalMoves(state);
  const repetitionCount = state.repetition?.[getPositionKey(state)] || 0;
  const isThreefold = repetitionCount >= 3;
  const isFiftyMove = state.halfmoveClock >= 100;
  const isInsufficient = isInsufficientMaterial(state.board);

  if (moves.length === 0) {
    if (inCheck) {
      return {
        status: "checkmate",
        winner: state.turn === "w" ? "b" : "w"
      };
    }
    return { status: "stalemate" };
  }

  if (isThreefold) return { status: "draw", reason: "threefold" };
  if (isFiftyMove) return { status: "draw", reason: "fifty-move" };
  if (isInsufficient) return { status: "draw", reason: "insufficient" };

  if (inCheck) return { status: "check" };
  return { status: "playing" };
}
