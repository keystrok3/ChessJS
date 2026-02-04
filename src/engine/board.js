import { coordsToSquare, squareToCoords } from "./geometry.js";

/**
 * @param {string|null|undefined} pieceCode
 * @returns {"w"|"b"|null}
 */
export function getPieceColor(pieceCode) {
  // Piece code is like "wP" or "bK".
  return pieceCode ? pieceCode[0] : null;
}

/**
 * @param {Record<string, string>} board
 * @param {"w"|"b"} color
 * @returns {string|undefined}
 */
export function findKingSquare(board, color) {
  // Locate king for check detection.
  const kingCode = `${color}K`;
  return Object.keys(board).find((square) => board[square] === kingCode);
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

/**
 * @param {Record<string, string>} board
 * @param {string} targetSquare
 * @param {"w"|"b"} byColor
 * @returns {boolean}
 */
export function isSquareAttacked(board, targetSquare, byColor) {
  // Attack detection ignores pin/king safety; used for check logic.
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

/**
 * @param {Record<string, string>} board
 * @returns {boolean}
 */
export function isInsufficientMaterial(board) {
  // Standard insufficient material cases (K vs K, K+minor vs K, K+B vs K+B same color).
  const pieces = Object.values(board);
  const totalPieces = pieces.length;
  if (totalPieces === 2) return true;

  const hasMajor = pieces.some(
    (p) => p[1] === "Q" || p[1] === "R" || p[1] === "P"
  );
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

export { isPathClear };
