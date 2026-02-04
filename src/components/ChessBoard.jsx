import Square from "./Square.jsx";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = [8, 7, 6, 5, 4, 3, 2, 1];

const initialPosition = {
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

export default function ChessBoard({ position = initialPosition }) {
  return (
    <section className="board-wrap" aria-label="Chess board">
      <div className="board">
        {ranks.map((rank, rankIndex) =>
          files.map((file, fileIndex) => {
            const squareId = `${file}${rank}`;
            const isLight = (fileIndex + rankIndex) % 2 === 0;
            return (
              <Square
                key={squareId}
                id={squareId}
                isLight={isLight}
                pieceCode={position[squareId]}
              />
            );
          })
        )}
      </div>
      <div className="board-footer">
        <span className="board-label">Files a–h</span>
        <span className="board-label">Ranks 1–8</span>
      </div>
    </section>
  );
}
