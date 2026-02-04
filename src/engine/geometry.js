export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 8];

export function squareToCoords(square) {
  const file = square[0];
  const rank = Number(square[1]);
  return { x: FILES.indexOf(file), y: RANKS.indexOf(rank) };
}

export function coordsToSquare(x, y) {
  if (!isOnBoard(x, y)) return null;
  return `${FILES[x]}${RANKS[y]}`;
}

export function isOnBoard(x, y) {
  return x >= 0 && x < 8 && y >= 0 && y < 8;
}
