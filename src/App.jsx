import ChessBoard from "./components/ChessBoard.jsx";

export default function App() {
  return (
    <div className="app">
      <header className="hero">
        <div>
          {/* <p className="eyebrow">Chess Board</p>
          <h1>Classic Board, Clean UI</h1>
          <p className="lede">
            Presentational board with SVG pieces. Logic can be added later.
          </p> */}
        </div>
      </header>
      <main className="stage">
        <ChessBoard />
      </main>
    </div>
  );
}
