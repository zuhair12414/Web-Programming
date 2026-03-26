import { useEffect, useRef } from "react";

/**
 * CricketGround — Canvas-based 2D cricket field (900×380 landscape).
 *
 * Draws: sky, stadium crowd, outfield with mowing stripes, pitch with creases,
 * stumps at both ends, bowler stick-figure (left), batsman stick-figure (right),
 * ball with shadow & trail, and outcome-specific effects.
 */

// Canvas dimensions
const W = 900;
const H = 380;

// Ball travel endpoints
const BALL_START = { x: 150, y: 240 };
const BALL_END = { x: 700, y: 240 };

export { BALL_START, BALL_END };

export default function CricketGround({ ballPos, showBat, phase, lastOutcome }) {
  const canvasRef = useRef(null);
  const batAngle = useRef(0);
  const animFrame = useRef(null);
  const trailRef = useRef([]);         // ball trail positions
  const wicketAnimRef = useRef(0);     // wicket destruction progress (0-1)
  const boundaryAnimRef = useRef(0);   // boundary celebration progress (0-1)
  const prevBallPos = useRef({ ...BALL_START });

  // Track ball trail during bowling
  useEffect(() => {
    if (phase === "bowling") {
      trailRef.current.push({ x: ballPos.x, y: ballPos.y });
      if (trailRef.current.length > 12) trailRef.current.shift();
    } else if (phase === "idle") {
      trailRef.current = [];
    }
    prevBallPos.current = { ...ballPos };
  }, [ballPos, phase]);

  // Bat swing animation (smooth rotation)
  useEffect(() => {
    if (showBat) {
      batAngle.current = 0;
      const animate = () => {
        batAngle.current = Math.min(batAngle.current + 0.08, 1);
        animFrame.current = requestAnimationFrame(animate);
        if (batAngle.current >= 1) cancelAnimationFrame(animFrame.current);
      };
      animFrame.current = requestAnimationFrame(animate);
    } else {
      batAngle.current = 0;
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
    }
    return () => {
      if (animFrame.current) cancelAnimationFrame(animFrame.current);
    };
  }, [showBat]);

  // Wicket destruction animation
  useEffect(() => {
    if (phase === "batting" && lastOutcome === "Wicket") {
      wicketAnimRef.current = 0;
      const anim = () => {
        wicketAnimRef.current = Math.min(wicketAnimRef.current + 0.04, 1);
        if (wicketAnimRef.current < 1) requestAnimationFrame(anim);
      };
      requestAnimationFrame(anim);
    } else if (phase === "idle" || phase === "bowling") {
      wicketAnimRef.current = 0;
    }
  }, [phase, lastOutcome]);

  // Boundary celebration
  useEffect(() => {
    if (phase === "batting" && (lastOutcome === "4" || lastOutcome === "6")) {
      boundaryAnimRef.current = 0;
      const anim = () => {
        boundaryAnimRef.current = Math.min(boundaryAnimRef.current + 0.03, 1);
        if (boundaryAnimRef.current < 1) requestAnimationFrame(anim);
      };
      requestAnimationFrame(anim);
    } else if (phase === "idle" || phase === "bowling") {
      boundaryAnimRef.current = 0;
    }
  }, [phase, lastOutcome]);

  // Main render loop using requestAnimationFrame for smooth animation
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let raf;

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // ── Sky ──
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 80);
      skyGrad.addColorStop(0, "#4a90d9");
      skyGrad.addColorStop(1, "#87ceeb");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, 80);

      // ── Stadium crowd (colorful blocks) ──
      const crowdColors = ["#b03030", "#2060a0", "#209050", "#c08020", "#6040a0", "#d06020"];
      for (let i = 0; i < Math.ceil(W / 10); i++) {
        ctx.fillStyle = crowdColors[i % crowdColors.length];
        ctx.fillRect(i * 10, 12, 8, 22);
      }
      // Stand roof
      ctx.fillStyle = "#333";
      ctx.fillRect(0, 5, W, 8);

      // ── Outfield ──
      const grassGrad = ctx.createLinearGradient(0, 80, 0, H);
      grassGrad.addColorStop(0, "#3d8b33");
      grassGrad.addColorStop(1, "#2d6b23");
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 80, W, H - 80);

      // Mowing stripes
      const stripeH = (H - 80) / 10;
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.03)";
        ctx.fillRect(0, 80 + i * stripeH, W, stripeH);
      }

      // ── Pitch ──
      const pitchY = 220;
      const pitchH = 50;
      ctx.fillStyle = "#c2a060";
      ctx.fillRect(80, pitchY, 740, pitchH);
      ctx.fillStyle = "#d4b878";
      ctx.fillRect(80, pitchY + 8, 740, pitchH - 16);

      // Crease lines
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(140, pitchY);
      ctx.lineTo(140, pitchY + pitchH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(760, pitchY);
      ctx.lineTo(760, pitchY + pitchH);
      ctx.stroke();

      // ── Stumps (bowler end — left) ──
      const bowlerStumpX = 120;
      const stumpTop = pitchY - 8;
      drawStumps(ctx, bowlerStumpX, stumpTop, pitchY, pitchH, 0);

      // ── Stumps (batsman end — right) ──
      const stumpX = 780;
      const wicketProgress = wicketAnimRef.current;
      drawStumps(ctx, stumpX, stumpTop, pitchY, pitchH, wicketProgress);

      // ── Bowler (stick figure — left side) ──
      drawBowler(ctx, 170, pitchY, phase);

      // ── Batsman (stick figure — right side) ──
      drawBatsman(ctx, 740, pitchY - 5, batAngle.current, showBat);

      // ── Ball trail (fading circles during bowling) ──
      if (phase === "bowling" && trailRef.current.length > 1) {
        trailRef.current.forEach((pos, i) => {
          const alpha = (i / trailRef.current.length) * 0.3;
          const radius = 3 + (i / trailRef.current.length) * 4;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(200, 30, 30, ${alpha})`;
          ctx.fill();
        });
      }

      // ── Ball shadow ──
      ctx.beginPath();
      ctx.ellipse(ballPos.x, pitchY + pitchH - 3, 8, 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fill();

      // ── Ball ──
      ctx.beginPath();
      ctx.arc(ballPos.x, ballPos.y, 9, 0, Math.PI * 2);
      const ballGrad = ctx.createRadialGradient(
        ballPos.x - 2, ballPos.y - 2, 1,
        ballPos.x, ballPos.y, 9
      );
      ballGrad.addColorStop(0, "#e83333");
      ballGrad.addColorStop(1, "#991111");
      ctx.fillStyle = ballGrad;
      ctx.fill();
      ctx.strokeStyle = "#771111";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Seam
      ctx.beginPath();
      ctx.arc(ballPos.x, ballPos.y, 9, -0.4, 0.4);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // ── Boundary celebration effect ──
      if (boundaryAnimRef.current > 0 && boundaryAnimRef.current < 1) {
        drawBoundaryCelebration(ctx, boundaryAnimRef.current, lastOutcome);
      }

      // Continue animation loop if actively animating
      if (showBat && batAngle.current < 1) {
        raf = requestAnimationFrame(draw);
      }
      if (wicketProgress > 0 && wicketProgress < 1) {
        raf = requestAnimationFrame(draw);
      }
      if (boundaryAnimRef.current > 0 && boundaryAnimRef.current < 1) {
        raf = requestAnimationFrame(draw);
      }
    }

    draw();

    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ballPos, showBat, phase, lastOutcome]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ width: "100%", display: "block" }}
    />
  );
}

/* ─── Drawing helpers ─────────────────────────────────────────────── */

/**
 * Draw stumps at given position. wicketProgress 0-1 controls destruction anim.
 */
function drawStumps(ctx, x, top, pitchY, pitchH, wicketProgress) {
  ctx.save();

  if (wicketProgress > 0) {
    // Stumps tilt and bails fly
    const tiltAngle = wicketProgress * 0.4;

    // Left stump tilts left
    ctx.save();
    ctx.translate(x - 8, pitchY + pitchH - 5);
    ctx.rotate(-tiltAngle);
    ctx.strokeStyle = "#d4a040";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -(pitchY + pitchH - 5 - top));
    ctx.stroke();
    ctx.restore();

    // Middle stump stays mostly straight
    ctx.save();
    ctx.translate(x, pitchY + pitchH - 5);
    ctx.rotate(tiltAngle * 0.2);
    ctx.strokeStyle = "#d4a040";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -(pitchY + pitchH - 5 - top));
    ctx.stroke();
    ctx.restore();

    // Right stump tilts right
    ctx.save();
    ctx.translate(x + 8, pitchY + pitchH - 5);
    ctx.rotate(tiltAngle);
    ctx.strokeStyle = "#d4a040";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -(pitchY + pitchH - 5 - top));
    ctx.stroke();
    ctx.restore();

    // Bails flying up
    ctx.strokeStyle = "#e0c060";
    ctx.lineWidth = 2.5;
    const bailY = top - wicketProgress * 30;

    ctx.beginPath();
    ctx.moveTo(x - 14 - wicketProgress * 10, bailY);
    ctx.lineTo(x - 4 - wicketProgress * 5, bailY - 3);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 4 + wicketProgress * 5, bailY - 5);
    ctx.lineTo(x + 14 + wicketProgress * 12, bailY - 8);
    ctx.stroke();
  } else {
    // Normal stumps
    ctx.strokeStyle = "#d4a040";
    ctx.lineWidth = 2.5;
    [-8, 0, 8].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(x + offset, top);
      ctx.lineTo(x + offset, pitchY + pitchH - 5);
      ctx.stroke();
    });
    // Bails
    ctx.strokeStyle = "#e0c060";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, top);
    ctx.lineTo(x + 10, top);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw bowler stick-figure at (x, pitchY). Includes bowling action pose.
 */
function drawBowler(ctx, x, pitchY, phase) {
  const by = pitchY - 5;
  const isBowling = phase === "bowling";

  ctx.save();

  // Legs (running stance)
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, by - 10);
  ctx.lineTo(x - 10, by + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, by - 10);
  ctx.lineTo(x + 8, by + 16);
  ctx.stroke();

  // Body
  ctx.beginPath();
  ctx.moveTo(x, by - 10);
  ctx.lineTo(x, by - 36);
  ctx.stroke();

  // Bowling arm (right arm — raised during bowling)
  ctx.lineWidth = 2.5;
  if (isBowling) {
    // Arm raised high in bowling action
    ctx.beginPath();
    ctx.moveTo(x, by - 30);
    ctx.lineTo(x + 14, by - 50);
    ctx.stroke();
    // Forearm coming down
    ctx.beginPath();
    ctx.moveTo(x + 14, by - 50);
    ctx.lineTo(x + 6, by - 56);
    ctx.stroke();
  } else {
    // Arm at rest
    ctx.beginPath();
    ctx.moveTo(x, by - 30);
    ctx.lineTo(x + 12, by - 20);
    ctx.stroke();
  }

  // Non-bowling arm
  ctx.beginPath();
  ctx.moveTo(x, by - 30);
  ctx.lineTo(x - 12, by - 22);
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(x, by - 44, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#f5c6a0";
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Cap
  ctx.fillStyle = "#1a5276";
  ctx.beginPath();
  ctx.ellipse(x, by - 50, 10, 4, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 10, by - 51, 20, 3);

  ctx.restore();
}

/**
 * Draw batsman stick-figure at (bx, by). swingProgress (0-1) animates the bat.
 */
function drawBatsman(ctx, bx, by, swingProgress, isSwinging) {
  ctx.save();

  // Legs
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx, by - 10);
  ctx.lineTo(bx - 8, by + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx, by - 10);
  ctx.lineTo(bx + 5, by + 16);
  ctx.stroke();

  // Pads (white)
  ctx.fillStyle = "#eee";
  ctx.fillRect(bx - 12, by + 4, 8, 12);
  ctx.fillRect(bx + 1, by + 4, 8, 12);

  // Body
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx, by - 10);
  ctx.lineTo(bx, by - 35);
  ctx.stroke();

  // Non-bat arm
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(bx, by - 28);
  ctx.lineTo(bx + 10, by - 18);
  ctx.stroke();

  // Head with helmet
  ctx.beginPath();
  ctx.arc(bx, by - 43, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#1a6b1a";
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Visor grill
  ctx.fillStyle = "#333";
  ctx.fillRect(bx - 10, by - 46, 10, 4);

  // ── Bat with smooth swing animation ──
  if (isSwinging && swingProgress > 0) {
    // Smooth swing arc: bat rotates from rest to follow-through
    const eased = easeOutCubic(swingProgress);
    const angle = -0.3 + eased * -1.8; // swing arc from ready to follow-through

    // Bat arm holding bat
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2.5;
    const shoulderX = bx;
    const shoulderY = by - 26;
    const handX = shoulderX + Math.cos(angle + 0.8) * 20;
    const handY = shoulderY + Math.sin(angle + 0.8) * 20;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Bat handle
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);
    ctx.strokeStyle = "#8B4513";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, 0);
    ctx.stroke();
    // Bat blade
    ctx.fillStyle = "#deb060";
    ctx.fillRect(-38, -5, 22, 10);
    // Edge highlight
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.fillRect(-38, -5, 22, 3);
    ctx.restore();
  } else {
    // Bat at rest position
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx, by - 26);
    ctx.lineTo(bx - 16, by - 14);
    ctx.stroke();

    // Handle
    ctx.strokeStyle = "#8B4513";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 16, by - 14);
    ctx.lineTo(bx - 16, by + 2);
    ctx.stroke();
    // Blade
    ctx.fillStyle = "#deb060";
    ctx.fillRect(bx - 21, by + 2, 10, 18);
    // Edge highlight
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(bx - 21, by + 2, 10, 4);
  }

  ctx.restore();
}

/**
 * Draw boundary celebration sparkles.
 */
function drawBoundaryCelebration(ctx, progress, outcome) {
  const isSix = outcome === "6";
  const particleCount = isSix ? 20 : 12;
  const color1 = isSix ? "#ffd700" : "#4caf50";
  const color2 = isSix ? "#ff6600" : "#81c784";

  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2;
    const radius = progress * (isSix ? 180 : 120);
    const x = W / 2 + Math.cos(angle) * radius + Math.sin(i * 3) * 30;
    const y = 160 + Math.sin(angle) * radius * 0.5 - progress * 40;
    const alpha = 1 - progress;
    const size = 3 + Math.sin(i * 2) * 2;

    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0
      ? `rgba(${hexToRgb(color1)}, ${alpha})`
      : `rgba(${hexToRgb(color2)}, ${alpha})`;
    ctx.fill();
  }

  // Text flash
  if (progress < 0.6) {
    const textAlpha = 1 - progress / 0.6;
    ctx.font = `bold ${28 + progress * 20}px Inter, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(255, 215, 0, ${textAlpha})`;
    ctx.fillText(isSix ? "MAXIMUM!" : "BOUNDARY!", W / 2, 140);
  }
}

/**
 * Easing function for smooth bat swing.
 */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Convert hex color to "r, g, b" string for rgba().
 */
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}
