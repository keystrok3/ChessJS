import { useState } from "react";
import Square from "./Square.jsx";
import {
  applyMove,
  getPieceColor,
  getGameStatus,
  getLegalTargets,
  initialState,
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
  const [moveHistory, setMoveHistory] = useState([]);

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

  const formatMove = (state, from, to, result, promotionChoice) => {
    // Simple algebraic-ish notation for history (not full SAN).
    const piece = state.board[from];
    const type = piece[1];
    if (result.special === "castle-k") return "O-O";
    if (result.special === "castle-q") return "O-O-O";

    const capture = result.special === "en-passant" || state.board[to];
    const pieceLetter = type === "P" ? "" : type;
    const separator = capture ? "x" : "-";
    let notation = `${pieceLetter}${from}${separator}${to}`;

    if (result.promotion && promotionChoice) {
      notation += `=${promotionChoice}`;
    }

    // Evaluate check/checkmate after the move for suffix.
    const next = applyMove(state, from, to, promotionChoice || "Q");
    const nextStatus = getGameStatus(next);
    if (nextStatus.status === "checkmate") notation += "#";
    else if (nextStatus.status === "check") notation += "+";

    return notation;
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
          color: turn,
          result,
          moveNumber: gameState.fullmoveNumber
        });
        setMessage("Choose a promotion piece.");
      } else {
        const notation = formatMove(
          gameState,
          selectedSquare,
          squareId,
          result
        );
        const next = applyMove(gameState, selectedSquare, squareId);
        setGameState(next);
        setLastMove({ from: selectedSquare, to: squareId });
        setSelectedSquare(null);
        setMoveHistory((prev) => [
          ...prev,
          { moveNumber: gameState.fullmoveNumber, color: turn, text: notation }
        ]);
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
    if (!dragFrom) return;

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
        color: turn,
        result,
        moveNumber: gameState.fullmoveNumber
      });
      setMessage("Choose a promotion piece.");
    } else {
      const notation = formatMove(gameState, dragFrom, target, result);
      const next = applyMove(gameState, dragFrom, target);
      setGameState(next);
      setLastMove({ from: dragFrom, to: target });
      setSelectedSquare(null);
      setMoveHistory((prev) => [
        ...prev,
        { moveNumber: gameState.fullmoveNumber, color: turn, text: notation }
      ]);
      updateMessageForState(next);
    }
    setDragFrom(null);
    setDragOver(null);
  };

  const handlePromotionChoice = (choice) => {
    if (!pendingPromotion) return;
    const notation = formatMove(
      gameState,
      pendingPromotion.from,
      pendingPromotion.to,
      pendingPromotion.result,
      choice
    );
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
    setMoveHistory((prev) => [
      ...prev,
      {
        moveNumber: pendingPromotion.moveNumber,
        color: pendingPromotion.color,
        text: notation
      }
    ]);
    updateMessageForState(next);
  };

  const historyRows = moveHistory.reduce((rows, entry) => {
    // Group moves by fullmove number for compact display.
    const last = rows[rows.length - 1];
    if (entry.color === "w" || !last || last.moveNumber !== entry.moveNumber) {
      rows.push({
        moveNumber: entry.moveNumber,
        white: entry.color === "w" ? entry.text : "—",
        black: entry.color === "b" ? entry.text : "—"
      });
    } else {
      last.black = entry.text;
    }
    return rows;
  }, []);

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
      <div className={`board-status ${gameStatus.status}`}>
        Status: {statusLabel}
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
      <div className="board-footer">
        <span className="board-label">Files a–h</span>
        <span className="board-label">Ranks 1–8</span>
      </div>
      <div className="history">
        <h3>Move History</h3>
        {historyRows.length === 0 ? (
          <p className="history-empty">No moves yet.</p>
        ) : (
          <div className="history-rows">
            {historyRows.map((row) => (
              <div key={row.moveNumber} className="history-row">
                <span className="history-number">{row.moveNumber}.</span>
                <span className="history-move">{row.white}</span>
                <span className="history-move">{row.black}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
