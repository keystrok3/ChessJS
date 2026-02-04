import { getPositionKey } from "./constants.js";
import { isPathClear, isSquareAttacked, getPieceColor, findKingSquare } from "./board.js";
import { coordsToSquare, squareToCoords, isOnBoard, FILES, RANKS } from "./geometry.js";

function cloneCastling(castling) {
  // Avoid mutating existing castling rights.
  return {
    w: { K: castling.w.K, Q: castling.w.Q },
    b: { K: castling.b.K, Q: castling.b.Q }
  };
}

/**
 * Internal move application without history/clock side effects.
 * @param {{board:Record<string,string>, turn:"w"|"b", castling:object, enPassant:string|null}} state
 * @param {string} from
 * @param {string} to
 * @param {"Q"|"R"|"B"|"N"} [promotion]
 */
function applyMoveInternal(state, from, to, promotion = "Q") {
  // Core move application without history/clock side effects.
  const { board, turn, castling, enPassant } = state;
  const nextBoard = { ...board };
  const movingPiece = nextBoard[from];
  const movingColor = getPieceColor(movingPiece);
  const pieceType = movingPiece[1];
  const nextCastling = cloneCastling(castling);
  let nextEnPassant = null;
  let isCapture = false;

  delete nextBoard[from];

  const fromCoords = squareToCoords(from);
  const toCoords = squareToCoords(to);

  if (pieceType === "P") {
    // Pawns: handle double push, en passant capture, and promotion.
    const dir = movingColor === "w" ? 1 : -1;
    const doubleMove = Math.abs(toCoords.y - fromCoords.y) === 2;

    if (doubleMove) {
      nextEnPassant = coordsToSquare(fromCoords.x, fromCoords.y + dir);
    }

    if (to === enPassant && !board[to]) {
      const capturedSquare = coordsToSquare(toCoords.x, toCoords.y - dir);
      delete nextBoard[capturedSquare];
      isCapture = true;
    }

    if (board[to]) isCapture = true;

    const promotionRank = movingColor === "w" ? 7 : 0;
    if (toCoords.y === promotionRank) {
      nextBoard[to] = `${movingColor}${promotion}`;
    } else {
      nextBoard[to] = movingPiece;
    }
  } else if (pieceType === "K") {
    // King: handle castling rook moves and castling rights removal.
    nextBoard[to] = movingPiece;
    nextCastling[movingColor].K = false;
    nextCastling[movingColor].Q = false;

    const isCastle = Math.abs(toCoords.x - fromCoords.x) === 2;
    if (isCastle) {
      if (toCoords.x === 6) {
        const rookFrom = coordsToSquare(7, fromCoords.y);
        const rookTo = coordsToSquare(5, fromCoords.y);
        nextBoard[rookTo] = nextBoard[rookFrom];
        delete nextBoard[rookFrom];
      } else if (toCoords.x === 2) {
        const rookFrom = coordsToSquare(0, fromCoords.y);
        const rookTo = coordsToSquare(3, fromCoords.y);
        nextBoard[rookTo] = nextBoard[rookFrom];
        delete nextBoard[rookFrom];
      }
    }
  } else {
    if (board[to]) isCapture = true;
    nextBoard[to] = movingPiece;
  }

  if (pieceType === "R") {
    if (from === "a1") nextCastling.w.Q = false;
    if (from === "h1") nextCastling.w.K = false;
    if (from === "a8") nextCastling.b.Q = false;
    if (from === "h8") nextCastling.b.K = false;
  }

  if (to === "a1") nextCastling.w.Q = false;
  if (to === "h1") nextCastling.w.K = false;
  if (to === "a8") nextCastling.b.Q = false;
  if (to === "h8") nextCastling.b.K = false;

  return {
    board: nextBoard,
    turn: turn === "w" ? "b" : "w",
    castling: nextCastling,
    enPassant: nextEnPassant,
    isCapture,
    movedPiece: movingPiece
  };
}

/**
 * Apply a legal move and update clocks + repetition.
 * @param {import("./types.js").ChessState} state
 * @param {string} from
 * @param {string} to
 * @param {"Q"|"R"|"B"|"N"} [promotion]
 * @returns {import("./types.js").ChessState}
 */
export function applyMove(state, from, to, promotion = "Q") {
  // Applies a move and updates clocks + repetition history.
  const result = applyMoveInternal(state, from, to, promotion);
  const wasPawnMove = result.movedPiece[1] === "P";
  const nextHalfmove =
    wasPawnMove || result.isCapture ? 0 : state.halfmoveClock + 1;
  const nextFullmove =
    state.turn === "b" ? state.fullmoveNumber + 1 : state.fullmoveNumber;

  const nextState = {
    board: result.board,
    turn: result.turn,
    castling: result.castling,
    enPassant: result.enPassant,
    halfmoveClock: nextHalfmove,
    fullmoveNumber: nextFullmove,
    history: state.history,
    repetition: state.repetition
  };

  const key = getPositionKey(nextState);
  const nextHistory = [...state.history, key];
  const nextRepetition = {
    ...state.repetition,
    [key]: (state.repetition[key] || 0) + 1
  };

  return {
    ...nextState,
    history: nextHistory,
    repetition: nextRepetition
  };
}

/**
 * Validate move including special rules and self-check prevention.
 * @param {import("./types.js").ChessState} state
 * @param {string} from
 * @param {string} to
 * @returns {{legal:boolean, reason?:string, promotion?:boolean, special?:string}}
 */
export function isLegalMove(state, from, to) {
  // Full legality check including self-check prevention.
  const { board, turn, castling, enPassant } = state;
  if (from === to) return { legal: false, reason: "same-square" };

  const piece = board[from];
  if (!piece) return { legal: false, reason: "no-piece" };
  if (getPieceColor(piece) !== turn)
    return { legal: false, reason: "wrong-color" };

  const target = board[to];
  if (target && getPieceColor(target) === turn)
    return { legal: false, reason: "own-piece" };

  const { x: fx, y: fy } = squareToCoords(from);
  const { x: tx, y: ty } = squareToCoords(to);
  if (!isOnBoard(tx, ty)) return { legal: false, reason: "off-board" };

  const dx = tx - fx;
  const dy = ty - fy;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const type = piece[1];
  let promotion = false;
  let special = null;

  let ok = false;
  if (type === "P") {
    const dir = turn === "w" ? 1 : -1;
    const startRank = turn === "w" ? 1 : 6;

    if (dx === 0 && dy === dir && !target) ok = true;
    if (dx === 0 && dy === 2 * dir && fy === startRank) {
      const between = coordsToSquare(fx, fy + dir);
      if (!target && !board[between]) ok = true;
    }
    if (adx === 1 && dy === dir && target) ok = true;
    if (adx === 1 && dy === dir && !target && to === enPassant) {
      ok = true;
      special = "en-passant";
    }

    const promotionRank = turn === "w" ? 7 : 0;
    if (ok && ty === promotionRank) promotion = true;
  } else if (type === "N") {
    ok = (adx === 1 && ady === 2) || (adx === 2 && ady === 1);
  } else if (type === "B") {
    ok = adx === ady && isPathClear(board, from, to);
  } else if (type === "R") {
    ok = (adx === 0 || ady === 0) && isPathClear(board, from, to);
  } else if (type === "Q") {
    const straight = adx === 0 || ady === 0;
    const diagonal = adx === ady;
    ok = (straight || diagonal) && isPathClear(board, from, to);
  } else if (type === "K") {
    if (adx <= 1 && ady <= 1) ok = true;
    const isCastleAttempt = dy === 0 && adx === 2;
    if (isCastleAttempt) {
      // Castling requires empty path and no squares in check.
      const isWhite = turn === "w";
      const homeRank = isWhite ? 0 : 7;
      const kingFrom = coordsToSquare(4, homeRank);
      if (from !== kingFrom) ok = false;
      if (tx === 6 && castling[turn].K) {
        const f1 = coordsToSquare(5, homeRank);
        const g1 = coordsToSquare(6, homeRank);
        if (!board[f1] && !board[g1]) {
          if (
            !isSquareAttacked(board, kingFrom, turn === "w" ? "b" : "w") &&
            !isSquareAttacked(board, f1, turn === "w" ? "b" : "w") &&
            !isSquareAttacked(board, g1, turn === "w" ? "b" : "w")
          ) {
            const rookSquare = coordsToSquare(7, homeRank);
            const rookPiece = board[rookSquare];
            if (rookPiece && rookPiece === `${turn}R`) {
              ok = true;
              special = "castle-k";
            }
          }
        }
      }
      if (tx === 2 && castling[turn].Q) {
        const d1 = coordsToSquare(3, homeRank);
        const c1 = coordsToSquare(2, homeRank);
        const b1 = coordsToSquare(1, homeRank);
        if (!board[d1] && !board[c1] && !board[b1]) {
          if (
            !isSquareAttacked(board, kingFrom, turn === "w" ? "b" : "w") &&
            !isSquareAttacked(board, d1, turn === "w" ? "b" : "w") &&
            !isSquareAttacked(board, c1, turn === "w" ? "b" : "w")
          ) {
            const rookSquare = coordsToSquare(0, homeRank);
            const rookPiece = board[rookSquare];
            if (rookPiece && rookPiece === `${turn}R`) {
              ok = true;
              special = "castle-q";
            }
          }
        }
      }
    }
  }

  if (!ok) return { legal: false, reason: "illegal-move" };

  const next = applyMoveInternal(
    { board, turn, castling, enPassant },
    from,
    to,
    "Q"
  );
  const kingSquare = findKingSquare(next.board, turn);
  if (!kingSquare) return { legal: false, reason: "no-king" };

  const opponent = turn === "w" ? "b" : "w";
  if (isSquareAttacked(next.board, kingSquare, opponent)) {
    return { legal: false, reason: "in-check" };
  }

  return { legal: true, promotion, special };
}

/**
 * @param {import("./types.js").ChessState} state
 * @param {string} from
 * @returns {string[]}
 */
export function getLegalTargets(state, from) {
  // All legal destinations for a given origin square.
  if (!from) return [];
  const targets = [];
  for (const file of FILES) {
    for (const rank of RANKS) {
      const to = `${file}${rank}`;
      const result = isLegalMove(state, from, to);
      if (result.legal) targets.push(to);
    }
  }
  return targets;
}

/**
 * @param {import("./types.js").ChessState} state
 * @returns {Array<{from:string,to:string}>}
 */
export function getAllLegalMoves(state) {
  // Enumerate legal moves for side to move (used for checkmate/stalemate).
  const moves = [];
  for (const [square, piece] of Object.entries(state.board)) {
    if (getPieceColor(piece) !== state.turn) continue;
    const targets = getLegalTargets(state, square);
    for (const to of targets) {
      moves.push({ from: square, to });
    }
  }
  return moves;
}

export { applyMoveInternal };
