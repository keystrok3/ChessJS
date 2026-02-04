import Piece from "./Piece.jsx";

export default function Square({ id, isLight, pieceCode }) {
  const squareClass = `square ${isLight ? "light" : "dark"}`;
  const label = pieceCode ? `${id} ${pieceCode}` : `${id} empty`;

  return (
    <div className={squareClass} data-square={id} aria-label={label}>
      <Piece code={pieceCode} />
      <span className="coord">{id}</span>
    </div>
  );
}
