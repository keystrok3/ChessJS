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

export function applyMove(board, from, to) {
  const next = { ...board };
  const movingPiece = next[from];
  delete next[from];
  next[to] = movingPiece;
  return next;
}

export function isLegalMove(board, from, to, turn) {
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
    ok = adx <= 1 && ady <= 1;
  }

  if (!ok) return { legal: false, reason: "illegal-move" };

  const next = applyMove(board, from, to);
  const kingSquare = findKingSquare(next, turn);
  if (!kingSquare) return { legal: false, reason: "no-king" };

  const opponent = turn === "w" ? "b" : "w";
  if (isSquareAttacked(next, kingSquare, opponent)) {
    return { legal: false, reason: "in-check" };
  }

  return { legal: true };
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

export function getLegalTargets(board, from, turn) {
  if (!from) return [];
  const targets = [];
  for (const file of FILES) {
    for (const rank of RANKS) {
      const to = `${file}${rank}`;
      const result = isLegalMove(board, from, to, turn);
      if (result.legal) targets.push(to);
    }
  }
  return targets;
}
