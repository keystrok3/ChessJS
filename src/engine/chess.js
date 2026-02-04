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

export const initialState = {
  board: initialPosition,
  turn: "w",
  castling: {
    w: { K: true, Q: true },
    b: { K: true, Q: true }
  },
  enPassant: null
};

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

export function applyMove(state, from, to, promotion = "Q") {
  const { board, turn, castling, enPassant } = state;
  const nextBoard = { ...board };
  const movingPiece = nextBoard[from];
  const movingColor = getPieceColor(movingPiece);
  const pieceType = movingPiece[1];
  const nextCastling = cloneCastling(castling);
  let nextEnPassant = null;

  delete nextBoard[from];

  const fromCoords = squareToCoords(from);
  const toCoords = squareToCoords(to);

  if (pieceType === "P") {
    const dir = movingColor === "w" ? 1 : -1;
    const doubleMove = Math.abs(toCoords.y - fromCoords.y) === 2;

    if (doubleMove) {
      nextEnPassant = coordsToSquare(fromCoords.x, fromCoords.y + dir);
    }

    if (to === enPassant && !board[to]) {
      const capturedSquare = coordsToSquare(toCoords.x, toCoords.y - dir);
      delete nextBoard[capturedSquare];
    }

    const promotionRank = movingColor === "w" ? 7 : 0;
    if (toCoords.y === promotionRank) {
      nextBoard[to] = `${movingColor}${promotion}`;
    } else {
      nextBoard[to] = movingPiece;
    }
  } else if (pieceType === "K") {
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
    enPassant: nextEnPassant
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

  const next = applyMove(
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
  const inCheck = isInCheck(state, state.turn);
  const moves = getAllLegalMoves(state);
  if (moves.length === 0) {
    if (inCheck) {
      return {
        status: "checkmate",
        winner: state.turn === "w" ? "b" : "w"
      };
    }
    return { status: "stalemate" };
  }

  if (inCheck) return { status: "check" };
  return { status: "playing" };
}
