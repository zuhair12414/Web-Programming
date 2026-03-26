/**
 * BallHistory — Displays a visual ball-by-ball history as colored chips.
 * Each ball shows the outcome (runs scored or W for wicket).
 */
export default function BallHistory({ history }) {
  if (!history || history.length === 0) return null;

  return (
    <div className="ball-history">
      <span className="history-label">This Over:</span>
      <div className="history-chips">
        {history.map((ball, idx) => (
          <div
            key={idx}
            className={`history-chip ${
              ball === "Wicket"
                ? "chip-wicket"
                : ball === "4" || ball === "6"
                ? "chip-boundary"
                : ball === "0"
                ? "chip-dot"
                : "chip-run"
            }`}
          >
            {ball === "Wicket" ? "W" : ball}
          </div>
        ))}
      </div>
    </div>
  );
}
