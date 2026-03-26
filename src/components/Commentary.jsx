import { useMemo, useRef } from "react";

/**
 * Commentary — Displays context-based commentary for each ball outcome.
 * Multiple hardcoded messages per outcome type, randomly selected.
 * Uses useMemo keyed on outcome identity to prevent flickering on re-renders.
 */

// At least 3 commentary messages per outcome type
const COMMENTARY = {
  Wicket: [
    "Oh no! The stumps are shattered! Walk of shame!",
    "OUT! That's a huge blow! The bowler celebrates wildly!",
    "Bowled him! What a delivery! The bails fly off!",
    "Gone! Caught behind! The fielders are ecstatic!",
  ],
  "0": [
    "Defended well, no run scored. Solid technique.",
    "Dot ball. The pressure builds up for the batsman.",
    "Good length delivery, batsman blocks it watchfully.",
    "Left alone outside off stump. Good judgement.",
  ],
  "1": [
    "Nudged to the leg side, easy single taken.",
    "Quick single! Good running between the wickets.",
    "Pushed to mid-on, they scamper through for one.",
    "Tapped into the gap, one run added to the total.",
  ],
  "2": [
    "Driven through the covers for two! Lovely shot!",
    "Good shot! They come back for the second run.",
    "Two runs! Bat meets ball sweetly through mid-wicket.",
    "Flicked off the pads, two runs completed easily.",
  ],
  "3": [
    "Excellent running! Three runs completed!",
    "Hit to the deep, great effort in the field — three runs.",
    "Three! They really hustled between the wickets!",
  ],
  "4": [
    "FOUR! Cracking shot races through the boundary!",
    "That races to the fence! Beautiful cover drive!",
    "Four runs! The crowd goes wild! What timing!",
    "Smashed through the gap! FOUR! Brilliant stroke!",
  ],
  "6": [
    "SIX! Massive hit sails over the boundary rope!",
    "That's gone into the stands! What a monster hit!",
    "SIX! Right out of the middle of the bat! Incredible!",
    "Into orbit! That ball won't be coming back! SIX!",
  ],
};

export default function Commentary({ outcome }) {
  // Track the last outcome to generate a stable message
  const lastOutcomeRef = useRef(null);
  const lastMsgRef = useRef("");

  // Memoize the commentary message so it doesn't flicker on re-renders.
  // Only recompute when the outcome actually changes.
  const msg = useMemo(() => {
    if (!outcome) return "";
    // If the outcome is the same as last time (re-render), keep the same msg
    if (outcome === lastOutcomeRef.current && lastMsgRef.current) {
      return lastMsgRef.current;
    }

    const messages = COMMENTARY[outcome] || [];
    const selected = messages[Math.floor(Math.random() * messages.length)] || "";
    lastOutcomeRef.current = outcome;
    lastMsgRef.current = selected;
    return selected;
  }, [outcome]);

  if (!outcome || !msg) return null;

  const isWicket = outcome === "Wicket";
  const isBoundary = outcome === "4" || outcome === "6";

  return (
    <div
      className={`commentary ${
        isWicket
          ? "commentary-wicket"
          : isBoundary
          ? "commentary-boundary"
          : "commentary-normal"
      }`}
    >
      <span className="commentary-icon">
        {isWicket ? "▸" : isBoundary ? "●" : "—"}
      </span>
      <span className="commentary-text">{msg}</span>
    </div>
  );
}
