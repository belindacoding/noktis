# DESIGN.md — ForexEdge Visual Design System

> **This file is the single source of truth for all visual decisions.**
> Swap this file to change the entire app's look and feel.
> CLAUDE.md handles architecture and code conventions — this file handles aesthetics.

---

## Current Theme: Obsidian & Ivory

### Direction
High-end minimal fintech. Warm gold accent on near-black dark mode and cream-ivory light mode. Manrope typeface for a premium, rounded-but-sharp feel. Gold doesn't compete with profit/loss semantic colors — it signals brand only. Designed for prop firm traders who want their tools to feel as serious as their capital.

### Key Principles
- Generous padding and spacing (20-24px card padding, 12-16px gaps)
- Dark mode is the primary experience; light mode is equally polished
- Thin borders, no heavy shadows — gold accent only on brand CTAs
- Round but not bubbly (10-12px cards, 7-8px buttons, 100px pills)
- `font-variant-numeric: tabular-nums` for all numbers
- Color as semantic signal, not decoration — gold is brand, green/red are data
- Minimal accent top lines on cards for visual hierarchy

### Dark / Light Mode
Both modes share the same CSS variable names. The `.dark` class on `<html>` toggles values. Default: system preference.

---

## CSS Custom Properties

```css
/* ===== LIGHT MODE (Ivory) ===== */
:root {
  /* Brand — Warm Gold */
  --brand-primary: #8a6d1b;
  --brand-primary-hover: #7a5f15;
  --brand-light: #fdf8eb;
  --brand-border: #eedfa3;

  /* Semantic — Trading */
  --color-profit: #16a34a;
  --color-profit-bg: #f0fdf4;
  --color-profit-border: #bbf7d0;
  --color-loss: #dc2626;
  --color-loss-bg: #fef2f2;
  --color-loss-border: #fecaca;
  --color-warning: #d97706;
  --color-warning-bg: #fffbeb;
  --color-warning-border: #fde68a;
  --color-info: #3b82f6;
  --color-info-bg: #eff6ff;
  --color-info-border: #bfdbfe;

  /* Sessions */
  --session-asian: #8b5cf6;
  --session-london: #3b82f6;
  --session-newyork: #ef4444;
  --session-overlap: #f59e0b;

  /* Backgrounds */
  --bg-page: #FAFAF8;
  --bg-card: #ffffff;
  --bg-card-hover: #f8f8f5;
  --bg-subtle: #F4F3F0;
  --bg-input: #F4F3F0;

  /* Borders */
  --border-default: #e8e6e0;
  --border-subtle: #f0eeea;
  --border-focus: #8a6d1b;

  /* Text */
  --text-primary: #111111;
  --text-secondary: #444444;
  --text-muted: #888888;
  --text-faint: #bbbbbb;
  --text-placeholder: #cccccc;

  /* Typography */
  --font-sans: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  /* Spacing */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;

  /* Border Radius */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 12px;
  --radius-full: 100px;
}

/* ===== DARK MODE (Obsidian) ===== */
.dark {
  /* Brand — Bright Gold */
  --brand-primary: #C9A84C;
  --brand-primary-hover: #d4b560;
  --brand-light: #1a1708;
  --brand-border: #2a2510;

  /* Semantic — Trading (brighter for dark bg) */
  --color-profit: #4ade80;
  --color-profit-bg: #071a0e;
  --color-profit-border: #0d2a16;
  --color-loss: #f87171;
  --color-loss-bg: #1a0808;
  --color-loss-border: #2a1010;
  --color-warning: #fbbf24;
  --color-warning-bg: #1a1606;
  --color-warning-border: #2d2408;
  --color-info: #60a5fa;
  --color-info-bg: #081020;
  --color-info-border: #101a30;

  /* Sessions (same across modes) */
  --session-asian: #a78bfa;
  --session-london: #60a5fa;
  --session-newyork: #f87171;
  --session-overlap: #fbbf24;

  /* Backgrounds */
  --bg-page: #0C0C0C;
  --bg-card: #111111;
  --bg-card-hover: #161616;
  --bg-subtle: #0f0f0f;
  --bg-input: #161616;

  /* Borders */
  --border-default: #1a1a1a;
  --border-subtle: #161616;
  --border-focus: #C9A84C;

  /* Text */
  --text-primary: #f0f0f0;
  --text-secondary: #888888;
  --text-muted: #555555;
  --text-faint: #333333;
  --text-placeholder: #2a2a2a;
}
```

---

## Typography

- **Font**: Manrope (sole typeface)
- **Numbers**: `font-variant-numeric: tabular-nums`
- **Logo / Brand**: 14px / 800, letter-spacing -0.5px
- **Page titles**: 20px / 700, letter-spacing -0.3px
- **Section headers**: 13-14px / 650
- **Body**: 13-14px / 400-500
- **Small labels**: 10-11px / 600, uppercase tracking-wider
- **Minimum**: never below 9px

---

## Spacing

| Element | Value |
|---------|-------|
| Card padding | 16-20px |
| Gap between cards | 10-14px |
| Gap between stat cards | 10px |
| Section margin-bottom | 18-24px |
| Table cell padding | 10px 16px |

---

## Component Patterns

**Cards (light)**: `bg-white border border-[--border-default] rounded-xl`
**Cards (dark)**: `bg-[--bg-card] border border-[--border-default] rounded-xl`
**Buttons (primary)**: `bg-[--brand-primary] text-white rounded-lg px-4 py-2` (dark: gold on dark, light: dark button)
**Buttons (secondary)**: `border border-[--border-default] rounded-lg hover:border-[--brand-primary]`
**Tags/Badges**: `bg-[--bg-subtle] border text-xs rounded-md px-2.5 py-0.5`
**Profit pill**: `bg-[--color-profit-bg] text-[--color-profit] border border-[--color-profit-border] rounded-full`
**Loss pill**: `bg-[--color-loss-bg] text-[--color-loss] border border-[--color-loss-border] rounded-full`
**Stat cards**: Optional accent top line + icon with tinted background + optional detail footer
**Section labels**: `text-[10px] font-semibold uppercase tracking-widest text-[--text-faint]`

---

## Session Colors

| Session | Color | Light Hex | Dark Hex |
|---------|-------|-----------|----------|
| Asian | Violet | #8b5cf6 | #a78bfa |
| London | Blue | #3b82f6 | #60a5fa |
| New York | Red | #ef4444 | #f87171 |
| Overlap | Amber | #f59e0b | #fbbf24 |

---

## Shadow System

Shadows are minimal. In dark mode, shadows are nearly invisible (replaced by border contrast).

- **Hover cards (light)**: `shadow-[0_2px_12px_-4px_rgba(0,0,0,0.06)]`
- **Primary buttons (light)**: `shadow-[0_2px_8px_-2px_rgba(138,109,27,0.25)]`
- **Primary buttons hover (light)**: `shadow-[0_4px_16px_-2px_rgba(138,109,27,0.35)]`
- **Featured cards (light)**: `shadow-[0_4px_24px_-8px_rgba(0,0,0,0.08)]`
- **Dashboard mock (light)**: `shadow-[0_8px_40px_-12px_rgba(0,0,0,0.1)]`
- **Dark mode**: No shadows. Use border-default for card separation.
