import Piece from "./Piece.jsx";

export default function Square({
  id,
  isLight,
  pieceCode,
  isSelected,
  isLastMove,
  onClick
}) {
  const classes = [
    "square",
    isLight ? "light" : "dark",
    isSelected ? "selected" : "",
    isLastMove ? "last-move" : ""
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
    >
      <Piece code={pieceCode} />
      <span className="coord">{id}</span>
    </button>
  );
}
