import { useState, useEffect, useRef, useCallback } from "react";
import CricketGround, { BALL_START, BALL_END } from "./components/CricketGround";
import Scoreboard from "./components/Scoreboard";
import PowerBar, { getOutcome } from "./components/PowerBar";
import Commentary from "./components/Commentary";
import BallHistory from "./components/BallHistory";
import "./App.css";

/**
 * App — Main 2D Cricket Game controller.
 *
 * Game Flow:
 *   idle → bowling (ball travels) → playing (slider active) → batting (shot played) → result → repeat
 *   Game ends when overs finish (12 balls) or all wickets lost (2 wickets).
 *
 * The outcome is determined by the power bar slider position, NOT by randomness.
 */

// ── Game configuration ────────────────────────────────────────────
const TOTAL_BALLS = 12;   // 2 overs = 12 balls
const TOTAL_WICKETS = 2;  // Limited wickets

export default function App() {
  // ── Core game state ──
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [ballsPlayed, setBallsPlayed] = useState(0);
  const [battingStyle, setBattingStyle] = useState("aggressive");

  // ── Sequential game phases ──
  // idle → bowling → playing → batting → result → (idle or gameover)
  const [phase, setPhase] = useState("idle");

  // ── Power bar slider ──
  const [sliderPos, setSliderPos] = useState(0);

  // ── Ball result ──
  const [lastOutcome, setLastOutcome] = useState(null);

  // ── Animations ──
  const [showBat, setShowBat] = useState(false);
  const [ballPos, setBallPos] = useState(BALL_START);

  // ── Ball-by-ball history ──
  const [ballHistory, setBallHistory] = useState([]);

  // ── Match stats for Game Over ──
  const [stats, setStats] = useState({
    fours: 0,
    sixes: 0,
    dots: 0,
  });

  // ── Refs for intervals ──
  const sliderRef = useRef(null);
  const bowlingRef = useRef(null);
  const sliderDir = useRef(1);

  // ── STEP 1: User clicks "Bowl" ─────────────────────────────────
  const startBowling = useCallback(() => {
    if (phase !== "idle" && phase !== "result") return;

    setPhase("bowling");
    setLastOutcome(null);
    setShowBat(false);
    setBallPos({ ...BALL_START });

    // Animate ball from bowler (left) to batsman (right)
    let progress = 0;
    bowlingRef.current = setInterval(() => {
      progress += 0.025;
      if (progress >= 1) {
        progress = 1;
        clearInterval(bowlingRef.current);
        setBallPos({ ...BALL_END });

        // STEP 2: Ball has arrived → start power bar slider
        setPhase("playing");
        startSlider();
      } else {
        // Smooth easing for ball travel
        const eased = easeInQuad(progress);
        setBallPos({
          x: BALL_START.x + (BALL_END.x - BALL_START.x) * eased,
          y: BALL_START.y + (BALL_END.y - BALL_START.y) * eased,
        });
      }
    }, 25);
  }, [phase]);

  // ── STEP 2: Slider bounces across power bar ────────────────────
  function startSlider() {
    setSliderPos(0);
    sliderDir.current = 1;

    sliderRef.current = setInterval(() => {
      setSliderPos((prev) => {
        let next = prev + 0.012 * sliderDir.current;
        if (next >= 1) { next = 1; sliderDir.current = -1; }
        if (next <= 0) { next = 0; sliderDir.current = 1; }
        return next;
      });
    }, 16);
  }

  // ── STEP 3: User clicks "Play Shot" → bat swing → outcome ─────
  const playShot = useCallback(() => {
    if (phase !== "playing") return;

    // Stop slider immediately
    clearInterval(sliderRef.current);

    // Determine outcome from slider position (probability-based, NOT random)
    const outcome = getOutcome(sliderPos, battingStyle);

    // STEP 3a: Show bat swing animation
    setShowBat(true);
    setPhase("batting");

    // STEP 3b: After bat swing completes → show result
    setTimeout(() => {
      setShowBat(false);
      setLastOutcome(outcome);

      // Update game state
      const newBalls = ballsPlayed + 1;
      setBallsPlayed(newBalls);

      // Update ball history
      setBallHistory((prev) => [...prev, outcome]);

      let newWickets = wickets;
      if (outcome === "Wicket") {
        newWickets = wickets + 1;
        setWickets(newWickets);
      } else {
        const runsScored = parseInt(outcome, 10);
        setRuns((r) => r + runsScored);

        // Update stats
        setStats((prev) => ({
          ...prev,
          fours: prev.fours + (outcome === "4" ? 1 : 0),
          sixes: prev.sixes + (outcome === "6" ? 1 : 0),
          dots: prev.dots + (outcome === "0" ? 1 : 0),
        }));
      }

      // Check game over conditions
      if (newWickets >= TOTAL_WICKETS || newBalls >= TOTAL_BALLS) {
        setPhase("gameover");
      } else {
        setPhase("result");
      }

      // Reset ball position for next delivery
      setBallPos({ ...BALL_START });
    }, 700); // 700ms bat swing duration
  }, [phase, sliderPos, battingStyle, ballsPlayed, wickets]);

  // ── Restart ────────────────────────────────────────────────────
  function restart() {
    clearInterval(sliderRef.current);
    clearInterval(bowlingRef.current);
    setRuns(0);
    setWickets(0);
    setBallsPlayed(0);
    setBattingStyle("aggressive");
    setPhase("idle");
    setLastOutcome(null);
    setSliderPos(0);
    setShowBat(false);
    setBallPos({ ...BALL_START });
    setBallHistory([]);
    setStats({ fours: 0, sixes: 0, dots: 0 });
  }

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      clearInterval(sliderRef.current);
      clearInterval(bowlingRef.current);
    };
  }, []);

  const isGameOver = phase === "gameover";

  // Calculate run rate for game over stats
  const runRate = ballsPlayed > 0 ? ((runs / ballsPlayed) * 6).toFixed(2) : "0.00";

  return (
    <div className="app">
      <h1 className="app-title">2D Cricket Game</h1>

      {/* ── Cricket Ground — full width landscape canvas ── */}
      <div className="ground-wrapper">
        <CricketGround
          ballPos={ballPos}
          showBat={showBat}
          phase={phase}
          lastOutcome={lastOutcome}
        />

        {/* Phase indicator overlay on ground */}
        {phase === "bowling" && (
          <div className="phase-indicator bowling-indicator">
            <span className="phase-dot" /> Bowling...
          </div>
        )}
        {phase === "batting" && (
          <div className="phase-indicator batting-indicator">
            <span className="phase-dot" /> Shot played!
          </div>
        )}
      </div>

      {/* ── Scoreboard — row below ground ── */}
      <Scoreboard runs={runs} wickets={wickets} ballsPlayed={ballsPlayed} />

      {/* ── Ball History ── */}
      <BallHistory history={ballHistory} />

      {/* ── Controls row ── */}
      <div className="controls-row">
        {/* Batting style selector */}
        <div className="style-selector">
          <p className="style-label">Batting Style:</p>
          <div className="style-buttons">
            <button
              className={`style-btn aggressive ${battingStyle === "aggressive" ? "active" : ""}`}
              onClick={() => setBattingStyle("aggressive")}
              disabled={phase === "bowling" || phase === "playing" || phase === "batting"}
            >
              Aggressive
            </button>
            <button
              className={`style-btn defensive ${battingStyle === "defensive" ? "active" : ""}`}
              onClick={() => setBattingStyle("defensive")}
              disabled={phase === "bowling" || phase === "playing" || phase === "batting"}
            >
              Defensive
            </button>
          </div>
          <p className="style-desc">
            {battingStyle === "aggressive"
              ? "High risk, high reward — 40% wicket chance, 15% six!"
              : "Low risk, steady scoring — 15% wicket chance, 30% singles."}
          </p>
        </div>

        {/* Commentary + outcome + action buttons */}
        <div className="action-area">
          <Commentary outcome={lastOutcome} />

          {/* Outcome badge */}
          {lastOutcome && (phase === "result" || phase === "gameover") && (
            <div
              className={`outcome-badge ${
                lastOutcome === "Wicket"
                  ? "out"
                  : lastOutcome === "4" || lastOutcome === "6"
                  ? "boundary"
                  : "normal"
              }`}
            >
              {lastOutcome === "Wicket"
                ? "OUT!"
                : lastOutcome === "6"
                ? "SIX!"
                : lastOutcome === "4"
                ? "FOUR!"
                : `${lastOutcome} Run${lastOutcome !== "1" ? "s" : ""}`}
            </div>
          )}

          {/* Action buttons */}
          <div className="action-buttons">
            {!isGameOver && (phase === "idle" || phase === "result") && (
              <button className="btn btn-bowl" onClick={startBowling}>
                Bowl
              </button>
            )}
            {!isGameOver && phase === "playing" && (
              <button className="btn btn-play" onClick={playShot}>
                Play Shot
              </button>
            )}
            {!isGameOver && (phase === "bowling" || phase === "batting") && (
              <button className="btn btn-bowl" disabled>
                {phase === "bowling" ? "Bowling..." : "Batting..."}
              </button>
            )}
            <button className="btn btn-restart" onClick={restart}>
              Restart
            </button>
          </div>
        </div>
      </div>

      {/* ── Power Bar — visible during gameplay ── */}
      {!isGameOver && (
        <PowerBar
          style={battingStyle}
          sliderPos={sliderPos}
          active={phase === "playing"}
        />
      )}

      {/* ── Game Over Screen ── */}
      {isGameOver && (
        <div className="gameover">
          <div className="gameover-header">
            <h2>Match Over</h2>
          </div>
          <div className="gameover-score-main">
            <span className="gameover-runs">{runs}</span>
            <span className="gameover-sep">/</span>
            <span className="gameover-wickets">{wickets}</span>
          </div>
          <p className="gameover-overs">
            ({Math.floor(ballsPlayed / 6)}.{ballsPlayed % 6} overs)
          </p>
          <p className="gameover-reason">
            {wickets >= TOTAL_WICKETS ? "All wickets lost!" : "Overs completed!"}
          </p>

          {/* Match statistics */}
          <div className="gameover-stats">
            <div className="stat-item">
              <span className="stat-value">{runRate}</span>
              <span className="stat-label">Run Rate</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.fours}</span>
              <span className="stat-label">Fours</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.sixes}</span>
              <span className="stat-label">Sixes</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.dots}</span>
              <span className="stat-label">Dot Balls</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.fours * 4 + stats.sixes * 6}</span>
              <span className="stat-label">Boundary Runs</span>
            </div>
          </div>

          {/* Ball-by-ball summary */}
          <div className="gameover-history">
            <p className="history-title">Ball-by-Ball:</p>
            <div className="history-chips">
              {ballHistory.map((ball, idx) => (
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

          <button className="btn btn-play gameover-btn" onClick={restart}>
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Easing function for ball travel — starts slow, finishes fast.
 */
function easeInQuad(t) {
  return t * t;
}
