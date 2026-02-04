import { useState } from "react";
import Square from "./Square.jsx";
import Piece from "./Piece.jsx";
import {
  applyMove,
  getPieceColor,
  getGameStatus,
  getLegalTargets,
  initialState,
  initialPosition,
  isLegalMove
} from "../engine/chess.js";

const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
const ranks = [8, 7, 6, 5, 4, 3, 2, 1];

export default function ChessBoard() {
  const [gameState, setGameState] = useState(initialState);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [message, setMessage] = useState("Select a piece to begin.");
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [stateStack, setStateStack] = useState([]);

  const legalTargets = selectedSquare
    ? getLegalTargets(gameState, selectedSquare)
    : [];

  const turn = gameState.turn;
  const gameStatus = getGameStatus(gameState);
  const isGameOver =
    gameStatus.status === "checkmate" ||
    gameStatus.status === "stalemate" ||
    gameStatus.status === "draw";
  const statusLabel =
    gameStatus.status === "checkmate"
      ? `Checkmate (${gameStatus.winner === "w" ? "White" : "Black"} wins)`
      : gameStatus.status === "stalemate"
      ? "Stalemate"
      : gameStatus.status === "draw"
      ? `Draw (${gameStatus.reason})`
      : gameStatus.status === "check"
      ? "Check"
      : "In play";

  const updateMessageForState = (nextState) => {
    const nextStatus = getGameStatus(nextState);
    if (nextStatus.status === "checkmate") {
      setMessage(
        `Checkmate. ${nextStatus.winner === "w" ? "White" : "Black"} wins.`
      );
      return;
    }
    if (nextStatus.status === "stalemate") {
      setMessage("Stalemate. Draw.");
      return;
    }
    if (nextStatus.status === "draw") {
      if (nextStatus.reason === "threefold") {
        setMessage("Draw by threefold repetition.");
      } else if (nextStatus.reason === "fifty-move") {
        setMessage("Draw by 50-move rule.");
      } else {
        setMessage("Draw by insufficient material.");
      }
      return;
    }
    if (nextStatus.status === "check") {
      setMessage("Check.");
      return;
    }
    setMessage("Move applied.");
  };

  const countPieces = (board) =>
    Object.values(board).reduce((acc, piece) => {
      acc[piece] = (acc[piece] || 0) + 1;
      return acc;
    }, {});

  const initialCounts = countPieces(initialPosition);
  const currentCounts = countPieces(gameState.board);

  const getCapturedSlots = (color) => {
    const backRow = ["R", "N", "B", "Q", "K", "B", "N", "R"];
    const pawns = ["P", "P", "P", "P", "P", "P", "P", "P"];
    const allSlots = [...backRow, ...pawns].map((type) => `${color}${type}`);
    const remaining = { ...initialCounts };
    for (const [piece, count] of Object.entries(currentCounts)) {
      remaining[piece] = Math.max(0, (remaining[piece] || 0) - count);
    }
    return allSlots.map((piece) => {
      if (remaining[piece] > 0) {
        remaining[piece] -= 1;
        return piece;
      }
      return null;
    });
  };

  const CapturedPanel = ({ color, side }) => {
    const slots = getCapturedSlots(color);
    const pawnFirst = side === "right";
    return (
      <div className={`captured-panel ${side}`} aria-label={`${color} captured`}>
        {Array.from({ length: 8 }).map((_, idx) => {
          const backPiece = slots[idx];
          const pawnPiece = slots[idx + 8];
          return (
            <div key={`${side}-row-${idx}`} className="captured-row">
              {pawnFirst ? (
                <>
                  <div className="captured-slot pawn-slot">
                    {pawnPiece ? <Piece code={pawnPiece} /> : null}
                  </div>
                  <div className="captured-slot back-slot">
                    {backPiece ? <Piece code={backPiece} /> : null}
                  </div>
                </>
              ) : (
                <>
                  <div className="captured-slot back-slot">
                    {backPiece ? <Piece code={backPiece} /> : null}
                  </div>
                  <div className="captured-slot pawn-slot">
                    {pawnPiece ? <Piece code={pawnPiece} /> : null}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const pushSnapshot = () => {
    setStateStack((prev) => [
      ...prev,
      {
        gameState,
        lastMove
      }
    ]);
  };

  const handleUndo = () => {
    if (stateStack.length === 0) return;
    const prev = stateStack[stateStack.length - 1];
    setStateStack((stack) => stack.slice(0, -1));
    setGameState(prev.gameState);
    setLastMove(prev.lastMove);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setMessage("Move undone.");
  };

  const handleSquareClick = (squareId) => {
    if (pendingPromotion || isGameOver) return;
    const piece = gameState.board[squareId];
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

      const result = isLegalMove(gameState, selectedSquare, squareId);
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

      if (result.promotion) {
        setPendingPromotion({
          from: selectedSquare,
          to: squareId,
          color: turn
        });
        setMessage("Choose a promotion piece.");
      } else {
        pushSnapshot();
        const next = applyMove(gameState, selectedSquare, squareId);
        setGameState(next);
        setLastMove({ from: selectedSquare, to: squareId });
        setSelectedSquare(null);
        updateMessageForState(next);
      }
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
    if (pendingPromotion || isGameOver) return;
    const piece = gameState.board[squareId];
    const pieceColor = getPieceColor(piece);
    if (pieceColor !== turn) return;

    event.preventDefault();
    setSelectedSquare(squareId);
    setDragFrom(squareId);
    setDragOver(squareId);
    setMessage("Dragging piece...");
  };

  const handlePointerEnter = (squareId) => {
    if (!dragFrom || isGameOver) return;
    setDragOver(squareId);
  };

  const handlePointerUp = (squareId) => {
    if (!dragFrom || isGameOver) return;

    const target = squareId ?? dragOver;
    const result = isLegalMove(gameState, dragFrom, target);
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

    if (result.promotion) {
      setPendingPromotion({
        from: dragFrom,
        to: target,
        color: turn
      });
      setMessage("Choose a promotion piece.");
    } else {
      pushSnapshot();
      const next = applyMove(gameState, dragFrom, target);
      setGameState(next);
      setLastMove({ from: dragFrom, to: target });
      setSelectedSquare(null);
      updateMessageForState(next);
    }
    setDragFrom(null);
    setDragOver(null);
  };

  const handlePromotionChoice = (choice) => {
    if (!pendingPromotion) return;
    pushSnapshot();
    const next = applyMove(
      gameState,
      pendingPromotion.from,
      pendingPromotion.to,
      choice
    );
    setGameState(next);
    setLastMove({ from: pendingPromotion.from, to: pendingPromotion.to });
    setSelectedSquare(null);
    setPendingPromotion(null);
    updateMessageForState(next);
  };

  return (
    <section className="board-layout" aria-label="Chess board">
      <aside className="board-controls">
        <h2 className="controls-title">Match Controls</h2>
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
        <div className={`board-status ${gameStatus.status}`}>
          Status: {statusLabel}
        </div>
        <div className="board-actions">
          <button
            type="button"
            className="undo-button"
            onClick={handleUndo}
            disabled={stateStack.length === 0 || pendingPromotion || isGameOver}
          >
            Undo Last Move
          </button>
        </div>
        <div className="board-message" role="status" aria-live="polite">
          {message}
        </div>
      </aside>
      <div className="board-wrap">
        <div className="board-shell">
          <CapturedPanel color="b" side="left" />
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
                    pieceCode={gameState.board[squareId]}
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
          <CapturedPanel color="w" side="right" />
        </div>
        <div className="board-footer">
          <span className="board-label">Files a–h</span>
          <span className="board-label">Ranks 1–8</span>
        </div>
      </div>
      {pendingPromotion ? (
        <div className="promotion-overlay" role="dialog" aria-modal="true">
          <div className="promotion-card">
            <h2>Promote Pawn</h2>
            <p>Select a piece to complete the move.</p>
            <div className="promotion-options">
              {["Q", "R", "B", "N"].map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handlePromotionChoice(choice)}
                >
                  {pendingPromotion.color === "w" ? "White" : "Black"}{" "}
                  {choice === "Q"
                    ? "Queen"
                    : choice === "R"
                    ? "Rook"
                    : choice === "B"
                    ? "Bishop"
                    : "Knight"}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
