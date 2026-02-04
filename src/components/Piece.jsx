import wK from "../assets/pieces/wK.svg";
import wQ from "../assets/pieces/wQ.svg";
import wR from "../assets/pieces/wR.svg";
import wB from "../assets/pieces/wB.svg";
import wN from "../assets/pieces/wN.svg";
import wP from "../assets/pieces/wP.svg";
import bK from "../assets/pieces/bK.svg";
import bQ from "../assets/pieces/bQ.svg";
import bR from "../assets/pieces/bR.svg";
import bB from "../assets/pieces/bB.svg";
import bN from "../assets/pieces/bN.svg";
import bP from "../assets/pieces/bP.svg";

const assets = { wK, wQ, wR, wB, wN, wP, bK, bQ, bR, bB, bN, bP };
const names = {
  wK: "White King",
  wQ: "White Queen",
  wR: "White Rook",
  wB: "White Bishop",
  wN: "White Knight",
  wP: "White Pawn",
  bK: "Black King",
  bQ: "Black Queen",
  bR: "Black Rook",
  bB: "Black Bishop",
  bN: "Black Knight",
  bP: "Black Pawn"
};

export default function Piece({ code }) {
  if (!code) return null;
  const src = assets[code];
  const label = names[code] ?? "Chess piece";
  return <img className="piece" src={src} alt={label} />;
}
