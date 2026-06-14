# Design

## Visual Theme
The design features a premium, warm, and delightful theme centered around soft pastel tones (rose gold, champagne, and soft lilac) against a crisp pure white background. It utilizes elegant serif headings paired with clean modern sans-serif body text to convey a sense of intimacy and premium craft. Interactive elements are styled with soft shadows, subtle glow effects, and smooth transitions.

## Color Palette (OKLCH)
```css
:root {
  /* Architectural */
  --bg: oklch(1.00 0.00 0);           /* Pure white for modern crispness */
  --surface: oklch(0.98 0.01 20.0);   /* Extremely soft warm off-white */
  --surface-border: oklch(0.92 0.02 20.0); /* Subtle border for cards */

  /* Brand Colors */
  --primary: oklch(0.68 0.12 20.0);   /* Elegant Rose Gold */
  --accent: oklch(0.45 0.13 320.0);    /* Deep Mauve / Lilac */
  --accent-light: oklch(0.94 0.04 320.0); /* Soft Lilac for pills/badges */

  /* Ink (Typography) */
  --ink: oklch(0.22 0.02 20.0);       /* Deep copper-charcoal (Contrast > 7:1) */
  --muted: oklch(0.52 0.02 20.0);     /* Soft charcoal for secondary text */

  /* State / Interactive */
  --candle-flame: oklch(0.78 0.18 50.0); /* Saturated candle flame orange */
}
```

## Typography
- **Heading Font**: `Chonburi`, serif (imported from Google Fonts). Used for headers, greeting titles, and major labels.
- **Body Font**: `Prompt`, sans-serif (imported from Google Fonts). Used for general UI, buttons, and navigation.
- **Handwritten Font**: `Sriracha`, cursive (imported from Google Fonts). Used for the personal birthday letter.
- **Heading Scale**:
  - H1 (Hero): `clamp(2.5rem, 8vw, 4.5rem)` (letter-spacing: -0.02em, text-wrap: balance)
  - H2 (Section): `clamp(1.75rem, 5vw, 2.5rem)` (text-wrap: balance)
  - H3 (Subsection): `1.25rem`
- **Body Text**: `1.05rem` (line-height: 1.6, max line-length: 65ch, text-wrap: pretty)

## Layout & Motion
- **Flow**: A multi-step storytelling experience.
  1. **Lock Screen**: A centered, floating gift card or envelope with a pulsing "Open" CTA. Clicking it triggers an explosive transition (confetti and sound cue) and unlocks the main content.
  2. **The Greeting / Music Section**: An elegant headline with a custom music controller (play/pause/visualizer).
  3. **Interactive Candle Blowing**: A 3D-styled flat vector birthday cake. Clicking the candles blows them out with a puff animation. Once all candles are extinguished, a full-screen confetti explosion triggers.
  4. **The Birthday Letter**: A centered envelope card that "slides out" a readable scrollable letter.
- **Motion Principles**:
  - CSS transforms and opacity for elements.
  - Reduced-motion safe media query overrides to swap complex transitions for simple crossfades.
  - Zero hover animations on standard image assets (following strict design guidelines). Hover effects are applied only to cards (border-color, shadows) and buttons.
