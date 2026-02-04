import { useState } from "react";
import Square from "./Square.jsx";
import {
  applyMove,
  getPieceColor,
  getLegalTargets,
  initialPosition,
  isLegalMove
} from "../engine/chess.js";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = [8, 7, 6, 5, 4, 3, 2, 1];

export default function ChessBoard() {
  const [position, setPosition] = useState(initialPosition);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [turn, setTurn] = useState("w");
  const [message, setMessage] = useState("Select a piece to begin.");
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const legalTargets = selectedSquare
    ? getLegalTargets(position, selectedSquare, turn)
    : [];

  const handleSquareClick = (squareId) => {
    const piece = position[squareId];
    const pieceColor = getPieceColor(piece);

    if (selectedSquare) {
      if (selectedSquare === squareId) {
        setSelectedSquare(null);
        setMessage("Selection cleared.");
        return;
      }

      if (pieceColor === turn) {
        setSelectedSquare(squareId);
        setMessage("Piece selected.");
        return;
      }

      const result = isLegalMove(position, selectedSquare, squareId, turn);
      if (!result.legal) {
        const reasons = {
          "same-square": "Choose a different square.",
          "no-piece": "No piece on that square.",
          "wrong-color": "That piece is not yours.",
          "own-piece": "You cannot capture your own piece.",
          "off-board": "That move is off the board.",
          "illegal-move": "That piece cannot move there.",
          "in-check": "That move leaves your king in check.",
          "no-king": "King missing. Invalid position."
        };
        setMessage(reasons[result.reason] ?? "Illegal move.");
        return;
      }

      const next = applyMove(position, selectedSquare, squareId);
      setPosition(next);
      setLastMove({ from: selectedSquare, to: squareId });
      setSelectedSquare(null);
      setTurn((prev) => (prev === "w" ? "b" : "w"));
      setMessage("Move applied.");
      return;
    }

    if (pieceColor === turn) {
      setSelectedSquare(squareId);
      setMessage("Piece selected.");
      setDragFrom(null);
      setDragOver(null);
    } else if (piece) {
      setMessage("That piece is not yours.");
    } else {
      setMessage("Select a piece to move.");
    }
  };

  const handlePointerDown = (event, squareId) => {
    const piece = position[squareId];
    const pieceColor = getPieceColor(piece);
    if (pieceColor !== turn) return;

    event.preventDefault();
    setSelectedSquare(squareId);
    setDragFrom(squareId);
    setDragOver(squareId);
    setMessage("Dragging piece...");
  };

  const handlePointerEnter = (squareId) => {
    if (!dragFrom) return;
    setDragOver(squareId);
  };

  const handlePointerUp = (squareId) => {
    if (!dragFrom) return;

    const target = squareId ?? dragOver;
    const result = isLegalMove(position, dragFrom, target, turn);
    if (!result.legal) {
      const reasons = {
        "same-square": "Choose a different square.",
        "no-piece": "No piece on that square.",
        "wrong-color": "That piece is not yours.",
        "own-piece": "You cannot capture your own piece.",
        "off-board": "That move is off the board.",
        "illegal-move": "That piece cannot move there.",
        "in-check": "That move leaves your king in check.",
        "no-king": "King missing. Invalid position."
      };
      setMessage(reasons[result.reason] ?? "Illegal move.");
      setDragFrom(null);
      setDragOver(null);
      return;
    }

    const next = applyMove(position, dragFrom, target);
    setPosition(next);
    setLastMove({ from: dragFrom, to: target });
    setSelectedSquare(null);
    setTurn((prev) => (prev === "w" ? "b" : "w"));
    setMessage("Move applied.");
    setDragFrom(null);
    setDragOver(null);
  };

  return (
    <section className="board-wrap" aria-label="Chess board">
      <div className="board-meta">
        <span className="board-turn">
          Turn: {turn === "w" ? "White" : "Black"}
        </span>
        {lastMove ? (
          <span className="board-last">
            Last move: {lastMove.from} → {lastMove.to}
          </span>
        ) : (
          <span className="board-last">Last move: —</span>
        )}
      </div>
      <div className="board-message" role="status" aria-live="polite">
        {message}
      </div>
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
                isSelected={selectedSquare === squareId}
                isLastMove={
                  lastMove &&
                  (lastMove.from === squareId || lastMove.to === squareId)
                }
                isLegalTarget={legalTargets.includes(squareId)}
                onClick={handleSquareClick}
                onPointerDown={handlePointerDown}
                onPointerEnter={handlePointerEnter}
                onPointerUp={handlePointerUp}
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
