import { useState, useEffect, useRef } from "react";
import { Heart, Play, Pause, Gift, Sparkles, RotateCcw } from "lucide-react";
import "./App.css";

// Confetti Particle Interface
interface Confetti {
  x: number;
  y: number;
  size: number;
  color: string;
  speedX: number;
  speedY: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  shape: "circle" | "square" | "triangle";
}

// Balloons Interface
interface BalloonItem {
  id: number;
  left: number;
  color: string;
  delay: number;
  speed: number;
  size: number;
}

export default function App() {
  // Opening & Interactive State
  const [isOpen, setIsOpen] = useState(false);
  const [candles, setCandles] = useState([true, true, true]); // true = lit, false = blown out
  const [allBlownOut, setAllBlownOut] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [balloons, setBalloons] = useState<BalloonItem[]>([]);
  const [showBlowPuff, setShowBlowPuff] = useState<Record<number, boolean>>({});

  // Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiParticlesRef = useRef<Confetti[]>([]);
  const animationFrameId = useRef<number | null>(null);

  // Web Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isMusicPlayingRef = useRef(false);
  const noteIndexRef = useRef(0);
  const musicTimerRef = useRef<number | null>(null);

  // Happy Birthday notes (frequency in Hz, duration in beats)
  // BPM = 120, 1 beat = 0.5s
  const birthdayMelody = [
    { freq: 261.63, dur: 0.75 }, // C4
    { freq: 261.63, dur: 0.25 }, // C4
    { freq: 293.66, dur: 1.0 }, // D4
    { freq: 261.63, dur: 1.0 }, // C4
    { freq: 349.23, dur: 1.0 }, // F4
    { freq: 329.63, dur: 2.0 }, // E4

    { freq: 261.63, dur: 0.75 }, // C4
    { freq: 261.63, dur: 0.25 }, // C4
    { freq: 293.66, dur: 1.0 }, // D4
    { freq: 261.63, dur: 1.0 }, // C4
    { freq: 392.0, dur: 1.0 }, // G4
    { freq: 349.23, dur: 2.0 }, // F4

    { freq: 261.63, dur: 0.75 }, // C4
    { freq: 261.63, dur: 0.25 }, // C4
    { freq: 523.25, dur: 1.0 }, // C5
    { freq: 440.0, dur: 1.0 }, // A4
    { freq: 349.23, dur: 1.0 }, // F4
    { freq: 329.63, dur: 1.0 }, // E4
    { freq: 293.66, dur: 2.0 }, // D4

    { freq: 466.16, dur: 0.75 }, // Bb4
    { freq: 466.16, dur: 0.25 }, // Bb4
    { freq: 440.0, dur: 1.0 }, // A4
    { freq: 349.23, dur: 1.0 }, // F4
    { freq: 392.0, dur: 1.0 }, // G4
    { freq: 349.23, dur: 2.5 }, // F4
  ];

  // Initialize Audio Context on demand
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  // Play a single music box note
  const playMusicBoxNote = (freq: number, durationSeconds: number) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const oscTriangle = ctx.createOscillator();
    const oscSine = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filterNode = ctx.createBiquadFilter();

    oscTriangle.type = "triangle";
    oscSine.type = "sine";

    oscTriangle.frequency.setValueAtTime(freq, ctx.currentTime);
    oscSine.frequency.setValueAtTime(freq * 2, ctx.currentTime); // Octave overtone for chime effect

    // Gain envelope (bell/music box decay shape)
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.01); // Quick attack
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + durationSeconds - 0.02,
    );

    // Bandpass filter to sweeten the chime tone
    filterNode.type = "bandpass";
    filterNode.frequency.setValueAtTime(freq * 1.5, ctx.currentTime);
    filterNode.Q.setValueAtTime(1.2, ctx.currentTime);

    oscTriangle.connect(gainNode);
    oscSine.connect(gainNode);
    gainNode.connect(filterNode);
    filterNode.connect(ctx.destination);

    oscTriangle.start();
    oscSine.start();
    oscTriangle.stop(ctx.currentTime + durationSeconds);
    oscSine.stop(ctx.currentTime + durationSeconds);
  };

  // Play candle blowout chime effect
  const playBlowoutSound = () => {
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    // A fast sweet chime sound
    const playChimeNote = (freq: number, startTime: number, vol: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(vol, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.4);
    };

    const now = ctx.currentTime;
    playChimeNote(523.25, now, 0.1); // C5
    playChimeNote(659.25, now + 0.08, 0.08); // E5
    playChimeNote(783.99, now + 0.16, 0.08); // G5
    playChimeNote(1046.5, now + 0.24, 0.08); // C6
  };

  // Play fanfare / wish sound when all candles are blown
  const playWishFanfare = () => {
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5,
    ]; // Ascending C major scale
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.12, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.5);
    });
  };

  // Music loop player
  const startMusicLoop = () => {
    if (!isMusicPlayingRef.current) return;
    initAudio();

    const playNextNote = () => {
      if (!isMusicPlayingRef.current) return;

      const melody = birthdayMelody;
      const note = melody[noteIndexRef.current];
      // 1 beat = 0.5s (120 BPM)
      const beatDuration = 0.52;
      const duration = note.dur * beatDuration;

      playMusicBoxNote(note.freq, duration);

      noteIndexRef.current = (noteIndexRef.current + 1) % melody.length;
      musicTimerRef.current = window.setTimeout(playNextNote, duration * 1000);
    };

    playNextNote();
  };

  const stopMusicLoop = () => {
    if (musicTimerRef.current) {
      clearTimeout(musicTimerRef.current);
      musicTimerRef.current = null;
    }
  };

  // Toggle background music
  const toggleMusic = () => {
    initAudio();
    if (musicPlaying) {
      isMusicPlayingRef.current = false;
      stopMusicLoop();
      setMusicPlaying(false);
    } else {
      isMusicPlayingRef.current = true;
      startMusicLoop();
      setMusicPlaying(true);
    }
  };

  // Confetti Canvas Particle Generation
  const addConfettiParticles = (count: number, burstFromCenter = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const colors = [
      "#FFB7B2", // Soft pastel pink
      "#FFDAC1", // Creamy orange
      "#E2F0CB", // Pastel mint
      "#B5EAD7", // Pastel green
      "#C7CEEA", // Soft lavender
      "#FFC6FF", // Rose pink
      "#FF9AA2", // Rose gold accent
    ];

    for (let i = 0; i < count; i++) {
      const isBurst = burstFromCenter;
      confettiParticlesRef.current.push({
        x: isBurst ? canvas.width / 2 : Math.random() * canvas.width,
        y: isBurst ? canvas.height / 2 + 100 : -20 - Math.random() * 50,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: isBurst
          ? (Math.random() - 0.5) * 12
          : (Math.random() - 0.5) * 3,
        speedY: isBurst ? -Math.random() * 10 - 5 : Math.random() * 2 + 2,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 5,
        opacity: 1,
        shape: ["circle", "square", "triangle"][
          Math.floor(Math.random() * 3)
        ] as any,
      });
    }
  };

  // Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    const updateAndDraw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const particles = confettiParticlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.x < 0 || p.x > canvas.width ? -p.speedX : p.speedX;
        p.y += p.speedY;
        p.speedY += 0.09; // Gravity
        p.rotation += p.rotationSpeed;

        // Slow down horizontal sway gradually
        p.speedX *= 0.98;

        // Draw particle based on its shape
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();

        if (p.shape === "circle") {
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        } else if (p.shape === "triangle") {
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, p.size / 2);
          ctx.lineTo(-p.size / 2, p.size / 2);
          ctx.closePath();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        }
        ctx.fill();
        ctx.restore();

        // Fade out as it nears bottom
        if (p.y > canvas.height * 0.7) {
          p.opacity -= 0.02;
        }

        // Remove dead particles
        if (p.y > canvas.height || p.opacity <= 0) {
          particles.splice(i, 1);
        }
      }

      animationFrameId.current = requestAnimationFrame(updateAndDraw);
    };

    updateAndDraw();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animationFrameId.current)
        cancelAnimationFrame(animationFrameId.current);
    };
  }, []);

  // Generate background floating balloons once opened
  useEffect(() => {
    if (!isOpen) return;

    const colors = [
      "oklch(0.78 0.10 20.0)", // Rose Gold Pink
      "oklch(0.75 0.08 300.0)", // Light Lavender
      "oklch(0.85 0.09 75.0)", // Soft Champagne Gold
      "oklch(0.80 0.06 180.0)", // Soft Sage Pastel
    ];

    const newBalloons = Array.from({ length: 15 }).map((_, idx) => ({
      id: idx,
      left: Math.random() * 90 + 5, // 5% to 95%
      color: colors[idx % colors.length],
      delay: Math.random() * 8, // Stagger delays
      speed: Math.random() * 6 + 9, // float speeds
      size: Math.random() * 15 + 50, // balloon size
    }));

    setBalloons(newBalloons);
  }, [isOpen]);

  // Open the card / envelope
  const handleOpenEnvelope = () => {
    initAudio();
    setIsOpen(true);
    addConfettiParticles(100, true);

    // Delay music playing slightly to allow envelope opening pop feeling
    setTimeout(() => {
      isMusicPlayingRef.current = true;
      startMusicLoop();
      setMusicPlaying(true);
    }, 600);
  };

  // Click handler for blowing out individual candles
  const handleBlowCandle = (index: number) => {
    if (!candles[index]) return; // Already blown out

    // Play chime sound
    playBlowoutSound();

    // Trigger puff animation state
    setShowBlowPuff((prev) => ({ ...prev, [index]: true }));
    setTimeout(() => {
      setShowBlowPuff((prev) => ({ ...prev, [index]: false }));
    }, 1200);

    const updatedCandles = [...candles];
    updatedCandles[index] = false;
    setCandles(updatedCandles);

    // Trigger local burst of confetti above the candle
    addConfettiParticles(15);

    // Check if all candles are blown out
    if (updatedCandles.every((c) => !c)) {
      setAllBlownOut(true);
      setTimeout(() => {
        playWishFanfare();
        addConfettiParticles(150, true); // Major burst
      }, 500);
    }
  };

  // Reset the interactive candles
  const handleResetCandles = () => {
    setCandles([true, true, true]);
    setAllBlownOut(false);
  };

  return (
    <>
      {/* Canvas for Confetti Rendering */}
      <canvas ref={canvasRef} className="confetti-canvas" />

      {/* Background Floating Balloons (Rendered once Surprise Room is active) */}
      {isOpen && (
        <div className="balloons-container">
          {balloons.map((b) => (
            <div
              key={b.id}
              className="balloon"
              style={
                {
                  left: `${b.left}%`,
                  backgroundColor: b.color,
                  width: `${b.size}px`,
                  height: `${b.size * 1.25}px`,
                  animation: `floatUp ${b.speed}s linear infinite`,
                  animationDelay: `${b.delay}s`,
                  "--balloon-color": b.color,
                } as any
              }
            >
              <div className="balloon-string" />
            </div>
          ))}
        </div>
      )}

      {/* Locked Envelope / Welcome Screen */}
      <div
        className={`welcome-screen ${isOpen ? "fade-out" : ""}`}
        onClick={handleOpenEnvelope}
      >
        <div className="welcome-text-block animate-float">
          <h1 className="thai-heading welcome-heading">
            der Brief
          </h1>
          <p className="thai-text welcome-subtitle">
            จดหมายมาส่งคับบ
          </p>
        </div>

        <div className="envelope-wrapper">
          <div className="heart-seal">
            <Heart size={24} fill="white" />
          </div>
        </div>

        <button
          className="btn btn-primary pulsing-glow welcome-btn-wrap"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenEnvelope();
          }}
        >
          <Gift size={18} />
          <span>เปิดกล่องของขวัญ</span>
        </button>
      </div>

      {/* Floating Music Visualizer Panel */}
      {isOpen && (
        <div className="music-bar">
          <button
            className="music-btn"
            onClick={toggleMusic}
            aria-label={musicPlaying ? "Pause music" : "Play music"}
          >
            {musicPlaying ? (
              <Pause size={18} fill="var(--ink)" />
            ) : (
              <Play size={18} fill="var(--ink)" />
            )}
          </button>

          <div className="visualizer">
            <div
              className={`visualizer-bar ${musicPlaying ? "playing" : ""}`}
            />
            <div
              className={`visualizer-bar ${musicPlaying ? "playing" : ""}`}
            />
            <div
              className={`visualizer-bar ${musicPlaying ? "playing" : ""}`}
            />
            <div
              className={`visualizer-bar ${musicPlaying ? "playing" : ""}`}
            />
          </div>
        </div>
      )}

      {/* Main Surprise Room Section */}
      {isOpen && (
        <section className="surprise-room container">
          <div className="section-block section-centered">
            <div className="section-block wishes-card">
              <h1 className="wishes-heading">
                Happy Birthday to You!{" "}
                <Sparkles className="sparkle-icon" size={20} />
              </h1>
            </div>
            <h2 className="thai-heading section-heading">เป่าเค้กวันเกิด 🎂</h2>
            <p className="thai-text section-desc">
              {allBlownOut
                ? "อธิษฐานขอพรให้สำเร็จ 🌟"
                : "กดที่เปลวไฟเพื่อเป่าเทียนให้ดับสิครับ!"}
            </p>

            <div className="section-divider" />

            <div className="cake-container">
              <div className="cake">
                <div className="candle-row">
                  {candles.map((isLit, idx) => (
                    <div
                      key={idx}
                      className="candle"
                      onClick={() => handleBlowCandle(idx)}
                      style={{ cursor: isLit ? "pointer" : "default" }}
                    >
                      <div className="candle-wick" />
                      {isLit && <div className="flame" />}
                      {showBlowPuff[idx] && (
                        <span className="smoke-puff">💨</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="cake-layer cake-layer-top">
                  <div className="cake-frosting">
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                  </div>
                </div>

                <div className="cake-layer cake-layer-bottom">
                  <div className="cake-frosting">
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                    <div className="drip" />
                  </div>
                </div>

                <div className="cake-stand" />
              </div>
            </div>

            {allBlownOut && (
              <div className="reset-btn-wrap">
                <button
                  className="btn btn-secondary"
                  onClick={handleResetCandles}
                >
                  <RotateCcw size={16} />
                  <span className="thai-text">จุดเทียนใหม่อีกครั้ง</span>
                </button>
              </div>
            )}
          </div>

          <div className="section-divider" />
          <div className="section-block section-centered">
            <div className="letter-card animate-float">
              <h3 className="thai-heading letter-heading">แด่คุณคนพิเศษ 💌</h3>
              <div className="letter-content thai-text">
                {"สุขสันต์วันเกิดนะครับคูมใหม่! ✨\n\n" +
                  "ขอให้วันเกิดปีนี้มีความสุขตลอดทั้งปี ทุกปีครับ\n\n" +
                  "ขอให้สุขภาพร่างกายแข็งแรง แข็งแกร่ง เก่งกาจ!!!\n\n" +
                  "ขอให้ประสบความสำเร็จในทุก ๆ สิ่งที่คาดหวังไว้ในใจ\n\n" +
                  "คูมใหม่เป็นคนที่มีพลังบวกเยอะมากก ถึงจะดูโก๊ะ ๆ แต่สุดยอดมากครับ\n\n" +
                  "ขอให้ทุกวันเป็นวันที่ดีครับ\n\n" +
                  "ยิ้มเยอะ ๆ นะครับ เพราะเวลาคูมใหม่ยิ้ม มีเสน่ห์มากครับ\n\n" +
                  "สุขสันต์วันเกิดครับ 🎉🎂🎁"}
              </div>
            </div>
          </div>
          {/* Section 3: Wishes */}
        </section>
      )}
    </>
  );
}
