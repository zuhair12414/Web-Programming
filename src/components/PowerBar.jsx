/**
 * PowerBar — Probability-based power bar with animated slider.
 *
 * Each batting style has different probability distributions.
 * The slider continuously bounces across. When the user clicks
 * "Play Shot", the slider's position determines the outcome.
 */

// Probability distributions for each batting style (must sum to 1.0)
export const PROBABILITIES = {
  aggressive: [
    { outcome: "Wicket", prob: 0.40, color: "#e74c3c", label: "W" },
    { outcome: "0",      prob: 0.10, color: "#7f8c8d", label: "0" },
    { outcome: "1",      prob: 0.10, color: "#e67e22", label: "1" },
    { outcome: "2",      prob: 0.10, color: "#f1c40f", label: "2" },
    { outcome: "3",      prob: 0.05, color: "#2ecc71", label: "3" },
    { outcome: "4",      prob: 0.10, color: "#3498db", label: "4" },
    { outcome: "6",      prob: 0.15, color: "#9b59b6", label: "6" },
  ],
  defensive: [
    { outcome: "Wicket", prob: 0.15, color: "#e74c3c", label: "W" },
    { outcome: "0",      prob: 0.20, color: "#7f8c8d", label: "0" },
    { outcome: "1",      prob: 0.30, color: "#e67e22", label: "1" },
    { outcome: "2",      prob: 0.15, color: "#f1c40f", label: "2" },
    { outcome: "3",      prob: 0.05, color: "#2ecc71", label: "3" },
    { outcome: "4",      prob: 0.10, color: "#3498db", label: "4" },
    { outcome: "6",      prob: 0.05, color: "#9b59b6", label: "6" },
  ],
};

/**
 * Given a slider position (0–1), return which outcome segment it falls in.
 * This is NOT random — it is deterministic based on slider position.
 */
export function getOutcome(sliderPos, style) {
  const segments = PROBABILITIES[style];
  let cumulative = 0;
  for (const seg of segments) {
    cumulative += seg.prob;
    if (sliderPos <= cumulative) return seg.outcome;
  }
  return segments[segments.length - 1].outcome;
}

/**
 * PowerBar component — renders probability segments, slider, and legend.
 */
export default function PowerBar({ style, sliderPos, active }) {
  const segments = PROBABILITIES[style];

  return (
    <div className="powerbar-container">
      <p className="powerbar-label">
        POWER BAR — click <em>Play Shot</em> to stop the slider
      </p>

      {/* Colored probability segments */}
      <div className="powerbar">
        {segments.map((seg) => (
          <div
            key={seg.outcome}
            className="powerbar-segment"
            style={{
              width: `${seg.prob * 100}%`,
              backgroundColor: seg.color,
            }}
            title={`${seg.outcome}: ${Math.round(seg.prob * 100)}%`}
          >
            <span className="segment-label">
              {seg.prob >= 0.08 ? `${seg.outcome} (${Math.round(seg.prob * 100)}%)` : seg.label}
            </span>
          </div>
        ))}

        {/* Slider marker — glowing triangle */}
        <div
          className={`slider-marker ${active ? "slider-active" : ""}`}
          style={{ left: `${sliderPos * 100}%` }}
        >
          <div className="slider-triangle" />
          <div className="slider-line" />
        </div>
      </div>

      {/* Legend */}
      <div className="powerbar-legend">
        {segments.map((seg) => (
          <div key={seg.outcome} className="legend-item">
            <span className="legend-dot" style={{ backgroundColor: seg.color }} />
            <span>
              {seg.outcome === "Wicket" ? "Wicket" : `${seg.outcome} Run${seg.outcome !== "1" ? "s" : ""}`}{" "}
              ({Math.round(seg.prob * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
