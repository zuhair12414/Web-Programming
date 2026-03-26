/**
 * Scoreboard — Displays runs, wickets, overs/balls dynamically.
 * Uses monospace font and color-coded values for clarity.
 */
export default function Scoreboard({ runs, wickets, ballsPlayed }) {
  const totalBalls = 12;
  const ballsLeft = totalBalls - ballsPlayed;
  const oversPlayed = Math.floor(ballsPlayed / 6);
  const ballsInOver = ballsPlayed % 6;

  return (
    <div className="scoreboard">
      <div className="score-item score-primary">
        <span className="score-label">Runs</span>
        <span className="score-value runs">{runs}</span>
      </div>
      <div className="score-sep">/</div>
      <div className="score-item">
        <span className="score-label">Wkts</span>
        <span className="score-value wickets">{wickets}</span>
      </div>
      <div className="score-divider" />
      <div className="score-item">
        <span className="score-label">Overs</span>
        <span className="score-value overs">{oversPlayed}.{ballsInOver}</span>
      </div>
      <div className="score-item">
        <span className="score-label">Balls Left</span>
        <span className="score-value balls">{ballsLeft}</span>
      </div>
    </div>
  );
}
