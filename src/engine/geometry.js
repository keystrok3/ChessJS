// Board coordinate system: files (x) and ranks (y) indexed 0..7.
export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8];

/**
 * Convert algebraic square (e.g., "e4") to 0-based coords.
 * @param {string} square
 * @returns {{x:number,y:number}}
 */
export function squareToCoords(square) {
  // Convert algebraic (e.g., "e4") to 0-based coords.
  const file = square[0];
  const rank = Number(square[1]);
  return { x: FILES.indexOf(file), y: RANKS.indexOf(rank) };
}

/**
 * Convert 0-based coords to algebraic square (or null if out of bounds).
 * @param {number} x
 * @param {number} y
 * @returns {string|null}
 */
export function coordsToSquare(x, y) {
  // Convert 0-based coords to algebraic (or null if out of bounds).
  if (!isOnBoard(x, y)) return null;
  return `${FILES[x]}${RANKS[y]}`;
}

/**
 * Bounds check for an 8x8 board.
 * @param {number} x
 * @param {number} y
 * @returns {boolean}
 */
export function isOnBoard(x, y) {
  // Simple bounds check for an 8x8 board.
  return x >= 0 && x < 8 && y >= 0 && y < 8;
}
