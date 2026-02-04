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
export {};
