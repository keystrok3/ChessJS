const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = [1, 2, 3, 4, 5, 6, 7, 8];

export const initialPosition = {
  a8: "bR",
  b8: "bN",
  c8: "bB",
  d8: "bQ",
  e8: "bK",
  f8: "bB",
  g8: "bN",
  h8: "bR",
  a7: "bP",
  b7: "bP",
  c7: "bP",
  d7: "bP",
  e7: "bP",
  f7: "bP",
  g7: "bP",
  h7: "bP",
  a2: "wP",
  b2: "wP",
  c2: "wP",
  d2: "wP",
  e2: "wP",
  f2: "wP",
  g2: "wP",
  h2: "wP",
  a1: "wR",
  b1: "wN",
  c1: "wB",
  d1: "wQ",
  e1: "wK",
  f1: "wB",
  g1: "wN",
  h1: "wR"
};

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

export const initialState = (() => {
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

export function getPieceColor(pieceCode) {
  return pieceCode ? pieceCode[0] : null;
}

export function squareToCoords(square) {
  const file = square[0];
  const rank = Number(square[1]);
  return { x: FILES.indexOf(file), y: RANKS.indexOf(rank) };
}

export function coordsToSquare(x, y) {
  if (!isOnBoard(x, y)) return null;
  return `${FILES[x]}${RANKS[y]}`;
}

function isOnBoard(x, y) {
  return x >= 0 && x < 8 && y >= 0 && y < 8;
}

function isPathClear(board, from, to) {
  // Sliding pieces need an unobstructed line between start and target.
  const fromCoords = squareToCoords(from);
  const toCoords = squareToCoords(to);
  const dx = Math.sign(toCoords.x - fromCoords.x);
  const dy = Math.sign(toCoords.y - fromCoords.y);

  let x = fromCoords.x + dx;
  let y = fromCoords.y + dy;
  while (x !== toCoords.x || y !== toCoords.y) {
    const square = coordsToSquare(x, y);
    if (board[square]) return false;
    x += dx;
    y += dy;
  }

  return true;
}

function cloneCastling(castling) {
  return {
    w: { K: castling.w.K, Q: castling.w.Q },
    b: { K: castling.b.K, Q: castling.b.Q }
  };
}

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

export function applyMove(state, from, to, promotion = "Q") {
  const result = applyMoveInternal(state, from, to, promotion);
  const wasPawnMove = result.movedPiece[1] === "P";
  const nextHalfmove = wasPawnMove || result.isCapture ? 0 : state.halfmoveClock + 1;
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

export function isLegalMove(state, from, to) {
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

export function findKingSquare(board, color) {
  const kingCode = `${color}K`;
  return Object.keys(board).find((square) => board[square] === kingCode);
}

export function isSquareAttacked(board, targetSquare, byColor) {
  const { x: tx, y: ty } = squareToCoords(targetSquare);

  for (const [square, piece] of Object.entries(board)) {
    if (getPieceColor(piece) !== byColor) continue;
    const type = piece[1];
    const { x: fx, y: fy } = squareToCoords(square);
    const dx = tx - fx;
    const dy = ty - fy;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);

    if (type === "P") {
      const dir = byColor === "w" ? 1 : -1;
      if (dy === dir && adx === 1) return true;
      continue;
    }

    if (type === "N") {
      if ((adx === 1 && ady === 2) || (adx === 2 && ady === 1)) return true;
      continue;
    }

    if (type === "B") {
      if (adx === ady && isPathClear(board, square, targetSquare)) return true;
      continue;
    }

    if (type === "R") {
      if ((adx === 0 || ady === 0) && isPathClear(board, square, targetSquare))
        return true;
      continue;
    }

    if (type === "Q") {
      const straight = adx === 0 || ady === 0;
      const diagonal = adx === ady;
      if ((straight || diagonal) && isPathClear(board, square, targetSquare))
        return true;
      continue;
    }

    if (type === "K") {
      if (adx <= 1 && ady <= 1) return true;
    }
  }

  return false;
}

export function getLegalTargets(state, from) {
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

export function isInCheck(state, color = state.turn) {
  const kingSquare = findKingSquare(state.board, color);
  if (!kingSquare) return false;
  const opponent = color === "w" ? "b" : "w";
  return isSquareAttacked(state.board, kingSquare, opponent);
}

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

export function isInsufficientMaterial(board) {
  const pieces = Object.values(board);
  const counts = pieces.reduce(
    (acc, piece) => {
      acc[piece] = (acc[piece] || 0) + 1;
      return acc;
    },
    {}
  );

  const totalPieces = pieces.length;
  if (totalPieces === 2) return true;

  const hasMajor = pieces.some((p) => p[1] === "Q" || p[1] === "R" || p[1] === "P");
  if (hasMajor) return false;

  const minors = pieces.filter((p) => p[1] === "B" || p[1] === "N");
  if (totalPieces === 3 && minors.length === 1) return true;

  if (totalPieces === 4 && minors.length === 2) {
    const bishops = pieces.filter((p) => p[1] === "B");
    if (bishops.length === 2) {
      const bishopSquares = Object.entries(board)
        .filter(([, piece]) => piece[1] === "B")
        .map(([square]) => squareToCoords(square))
        .map((coords) => (coords.x + coords.y) % 2);
      if (bishopSquares.length === 2 && bishopSquares[0] === bishopSquares[1]) {
        return true;
      }
    }
  }

  return false;
}
