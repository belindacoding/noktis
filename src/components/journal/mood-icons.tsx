import { cn } from "@/lib/utils";

interface MoodIconProps {
  className?: string;
}

/**
 * Custom line-art mood faces for the Noktis trading journal.
 * Bold strokes and prominent features for visibility at small sizes.
 * All icons use currentColor.
 */

/** Mood 1 — Stressed: furrowed brows, tense zigzag mouth */
export function MoodStressed({ className }: MoodIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-6 w-6", className)}
    >
      <circle cx="12" cy="12" r="10" opacity="0.5" />
      {/* Furrowed brows */}
      <line x1="6.5" y1="7.5" x2="9.5" y2="9" />
      <line x1="17.5" y1="7.5" x2="14.5" y2="9" />
      {/* Eyes */}
      <circle cx="8.5" cy="11" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="11" r="1.2" fill="currentColor" stroke="none" />
      {/* Zigzag tense mouth */}
      <polyline points="7.5,16.5 9.5,14.5 12,16.5 14.5,14.5 16.5,16.5" />
    </svg>
  );
}

/** Mood 2 — Uneasy: worried brows, soft frown */
export function MoodUneasy({ className }: MoodIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-6 w-6", className)}
    >
      <circle cx="12" cy="12" r="10" opacity="0.5" />
      {/* Worried inner brows */}
      <line x1="7" y1="9.5" x2="9.5" y2="8.5" />
      <line x1="17" y1="9.5" x2="14.5" y2="8.5" />
      {/* Eyes */}
      <circle cx="8.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
      {/* Downward frown */}
      <path d="M8.5 16.5 Q12 14 15.5 16.5" />
    </svg>
  );
}

/** Mood 3 — Neutral: balanced, flat expression */
export function MoodNeutral({ className }: MoodIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-6 w-6", className)}
    >
      <circle cx="12" cy="12" r="10" opacity="0.5" />
      {/* Eyes */}
      <circle cx="8.5" cy="10.5" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="10.5" r="1.2" fill="currentColor" stroke="none" />
      {/* Straight mouth */}
      <line x1="8.5" y1="15.5" x2="15.5" y2="15.5" />
    </svg>
  );
}

/** Mood 4 — Calm: relaxed half-closed eyes, gentle smile */
export function MoodCalm({ className }: MoodIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-6 w-6", className)}
    >
      <circle cx="12" cy="12" r="10" opacity="0.5" />
      {/* Relaxed half-closed eyes (thicker arcs) */}
      <path d="M6.5 11 Q8.5 9.5 10.5 11" />
      <path d="M13.5 11 Q15.5 9.5 17.5 11" />
      {/* Gentle smile */}
      <path d="M8.5 15 Q12 18 15.5 15" />
    </svg>
  );
}

/** Mood 5 — Focused: determined brows, sharp eyes, confident smirk */
export function MoodFocused({ className }: MoodIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-6 w-6", className)}
    >
      <circle cx="12" cy="12" r="10" opacity="0.5" />
      {/* Determined flat brows */}
      <line x1="6.5" y1="8.5" x2="10" y2="8.5" />
      <line x1="14" y1="8.5" x2="17.5" y2="8.5" />
      {/* Sharp diamond eyes */}
      <path d="M7 11 L8.5 9.5 L10 11 L8.5 12.5 Z" fill="currentColor" stroke="none" />
      <path d="M14 11 L15.5 9.5 L17 11 L15.5 12.5 Z" fill="currentColor" stroke="none" />
      {/* Confident smirk */}
      <path d="M9 15.5 Q12 17 15.5 14.5" />
    </svg>
  );
}

/** Mood config used across journal components */
export const MOOD_OPTIONS = [
  { value: 1, label: "Stressed", Icon: MoodStressed },
  { value: 2, label: "Uneasy", Icon: MoodUneasy },
  { value: 3, label: "Neutral", Icon: MoodNeutral },
  { value: 4, label: "Calm", Icon: MoodCalm },
  { value: 5, label: "Focused", Icon: MoodFocused },
] as const;

/** Get the icon component for a mood value */
export function getMoodIcon(mood: number | null | undefined) {
  return MOOD_OPTIONS.find((m) => m.value === mood) ?? MOOD_OPTIONS[2];
}
