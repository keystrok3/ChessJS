import Piece from "./Piece.jsx";

export default function Square({
  id,
  isLight,
  pieceCode,
  isSelected,
  isLastMove,
  isLegalTarget,
  onClick,
  onPointerDown,
  onPointerEnter,
  onPointerUp
}) {
  const classes = [
    "square",
    isLight ? "light" : "dark",
    isSelected ? "selected" : "",
    isLastMove ? "last-move" : "",
    isLegalTarget ? "legal-target" : ""
  ]
    .filter(Boolean)
    .join(" ");

  const label = pieceCode ? `${id} ${pieceCode}` : `${id} empty`;

  return (
    <button
      type="button"
      className={classes}
      data-square={id}
      aria-label={label}
      onClick={() => onClick(id)}
      onPointerDown={(event) => onPointerDown(event, id)}
      onPointerEnter={() => onPointerEnter(id)}
      onPointerUp={() => onPointerUp(id)}
    >
      <Piece code={pieceCode} />
      <span className="coord">{id}</span>
    </button>
  );
}
