---
name: Quiet Ledger
description: A calm, gently lifted personal-finance interface with approachable controls and restrained liquid glass.
colors:
  primary-quiet-green: "oklch(0.36 0.081 158)"
  primary-quiet-green-hover: "oklch(0.27 0.063 158)"
  secondary-reserved-violet: "oklch(0.36 0.117 295)"
  canvas-surround: "oklch(0.94 0.005 150)"
  surface-app: "oklch(0.972 0.004 150)"
  surface-card: "oklch(0.99 0.002 150)"
  surface-sunken: "oklch(0.94 0.006 150)"
  text-primary: "oklch(0.18 0.007 150)"
  text-muted: "oklch(0.48 0.01 150)"
  text-on-primary: "oklch(0.98 0.0004 285)"
  navigation-active: "oklch(0.92 0.018 155 / 0.74)"
  focus-soft-green: "oklch(0.86 0.055 155 / 0.75)"
  danger-ink: "oklch(0.36 0.126 25)"
  danger-tint: "oklch(0.98 0.007 25)"
typography:
  display:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(1.625rem, 6.5vw, 1.875rem)"
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Figtree, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "14px"
  xl: "16px"
  navigation: "20px"
  2xl: "22px"
  pill: "999px"
spacing:
  compact: "6px"
  sm: "12px"
  row-gap: "14px"
  compact-gutter: "16px"
  gutter: "20px"
  content-top: "26px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary-quiet-green}"
    textColor: "{colors.text-on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "14px 20px"
    height: "54px"
  button-primary-hover:
    backgroundColor: "{colors.primary-quiet-green-hover}"
    textColor: "{colors.text-on-primary}"
    rounded: "{rounded.lg}"
    height: "54px"
  input:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 18px"
    height: "54px"
  card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: "16px"
  navigation:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.navigation}"
    padding: "5px"
  navigation-active:
    backgroundColor: "{colors.navigation-active}"
    textColor: "{colors.primary-quiet-green}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    height: "58px"
  account-tile:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.lg}"
    size: "40px"
---

# Design System: Quiet Ledger

## Overview

**Creative North Star: "The Quiet Ledger"**

Quiet Ledger makes personal finance feel calm, dependable, and easy to approach. Its world is neutral and utilitarian rather than ornamental: warm green-tinted neutrals carry most of the interface, while color appears deliberately for actions, state, and identity. The density is compact enough for daily use without feeling compressed.

The interface is gently lifted. Cards, sheets, avatars, and selected controls rise through soft tonal contrast and broad, low-opacity shadows. Liquid glass is a restrained structural accent for sticky and floating navigation surfaces, never a decorative effect spread across the whole screen.

Components are soft and approachable, but remain precise about financial hierarchy. Rounded containers, clear labels, tabular figures, and factual state copy should make every screen feel trustworthy on mobile.

**Key Characteristics:**

- Mobile-first single-column composition inside a contained app shell.
- Warm, green-biased neutrals with one quiet accent family at a time.
- Gently lifted cards and controls with restrained liquid glass.
- Soft rounded geometry balanced by exact financial typography.
- Light, dark, Quiet Green, and Reserved Violet variants driven by semantic tokens.

## Colors

The palette is descriptive and functional: quiet botanical greens or reserved violet accents sit on warm, nearly neutral surfaces.

### Primary

- **Quiet Green:** The default action and active-state color, used for primary buttons, selected navigation, links, and small identity moments.
- **Deep Quiet Green:** The stronger interaction state for primary controls.

### Secondary

- **Reserved Violet:** An alternate brand theme that replaces the primary accent without changing component semantics or density.

### Neutral

- **Canvas Surround:** The desktop field around the narrow application shell.
- **App Surface:** The continuous page ground inside the shell.
- **Lifted Card:** The lightest resting container for grouped content.
- **Sunken Well:** The inset surface for controls, icon tiles, skeletons, and selected-control tracks.
- **Primary Ink:** High-contrast text and financial values.
- **Muted Ledger Ink:** Labels, metadata, placeholders, and inactive navigation.
- **Soft Green Focus:** A visible, low-aggression focus ring.
- **Danger Ink / Danger Tint:** A paired foreground and background reserved for destructive actions and errors.

### Named Rules

**The One Accent Rule.** Use Quiet Green or Reserved Violet as the active brand family on a surface, never both at once.

**The Semantic Pair Rule.** Status foregrounds and tints move together across light and dark modes; never hard-code one half of the pair inside a component.

## Typography

**Display Font:** Figtree (with system sans-serif fallbacks)  
**Body Font:** Figtree (with system sans-serif fallbacks)

**Character:** A single friendly grotesk keeps the product approachable while disciplined weight, tight headings, and tabular numerals give financial information authority. Hierarchy comes from weight and scale before color.

### Hierarchy

- **Display** (650, 2.125rem, 1.08): Primary currency totals and the largest financial figures; always use tabular numerals.
- **Headline** (650, responsive 1.625–1.875rem, 1.1): Screen titles and authentication headlines.
- **Title** (650, 1.25rem, 1.1): Sheet titles and prominent subsection headings.
- **Body** (500, 0.9375rem, 1.5): Supporting copy, explanations, and form guidance; keep explanatory lines near 32–65 characters when practical.
- **Label** (600, 0.8125rem, tight tracking): Field labels, group labels, metadata, and compact navigation text.

### Named Rules

**The Figure Leads Rule.** Financial values use stronger weight, tighter tracking, and tabular numerals; labels stay quieter and never compete through accent color.

**The Sentence Case Rule.** Use sentence case for headings, controls, navigation, and field labels.

## Layout

The application is a mobile-first, single-column shell capped at 520px. On wider viewports the shell is centered on a quiet surround; on smaller screens it becomes the full viewport. Primary content uses a 20px gutter, reducing to 16px at 360px and below. Screen content starts 26px below the sticky header and reserves generous clearance for the floating bottom navigation.

Vertical rhythm favors 14–20px inside components, 32px between primary sections, and 40px between repeated account groups. Rows remain at least 64px tall; primary controls use a 54px height. Safe-area insets are part of header, content, sheet, and navigation spacing.

Responsive behavior changes density rather than composition: the core hierarchy remains a single column, navigation stays bottom-anchored, and compact widths tighten gutters, gaps, and navigation labels. Authentication forms may expand to 440px, while the application shell remains narrower and task-focused.

**The Currency Boundary Rule.** Never compress balances from different currencies into one visual total without a real conversion contract; keep each currency in its own clearly labeled group.

## Elevation & Depth

The system is gently lifted through a hybrid of tonal layering and soft shadows. The surround, app surface, card, and sunken well create the primary depth stack. Broad shadows support cards, avatars, the app shell, and modal sheets without producing hard floating edges. Sticky header and bottom navigation use translucent tints with restrained blur; the current treatment deliberately omits decorative sheen.

### Shadow Vocabulary

- **Resting Lift** (`0 6px 18px oklch(0.14 0.007 150 / 0.055)`): Cards and selected segmented controls.
- **Raised Lift** (`0 10px 28px oklch(0.14 0.007 150 / 0.075)`): Hovered or intentionally elevated surfaces.
- **Modal Lift** (`0 18px 48px oklch(0.14 0.007 150 / 0.11)`): Bottom sheets and modal layers.
- **Shell Lift** (`0 18px 48px oklch(0.14 0.007 150 / 0.06)`): Separates the contained app from the desktop surround.
- **Focus Ring** (`0 0 0 3px var(--app-focus-ring)`): Keyboard focus on all interactive elements.

### Named Rules

**The Gentle Lift Rule.** Elevation clarifies grouping and state; it must never become a glossy halo or a dense stack of competing shadows.

**The Glass Is Structure Rule.** Use blur and transparency for sticky or floating chrome over changing content, not as the default card material.

## Shapes

The form language is softly geometric. Controls use 14px corners, cards use 16px, floating navigation uses 20px, and sheets use 22px top corners. Circular avatars and control tracks use the full-pill radius. Forty-pixel icon tiles use a 13–14px squircle-like corner so they read as approachable objects rather than badges.

Borders are quiet and exceptional. Most surfaces separate through tone and elevation; subtle borders belong to glass rims, secondary authentication actions, and validation states. Bottom sheets keep squared bottom corners because they anchor to the viewport edge.

**The Nested Softness Rule.** When a control sits inside another control, the inner shape must feel optically related and retain clear breathing room.

## Components

### Buttons

Soft, full-width actions that feel confident without becoming loud.

- **Shape:** Gently rounded rectangle (14px) with a 54px minimum height and 14px × 20px padding.
- **Primary:** Quiet Green fill, light text, 600 weight; use for the one dominant action in a form or state.
- **Hover / Focus:** Deepen the fill over 120ms; show the shared 3px focus ring; remove transitions for reduced motion.
- **Secondary:** Use a lifted or transparent neutral surface with a subtle border; preserve the same height and typography.
- **Disabled:** Retain the component shape and reduce opacity to 0.7; use a waiting cursor only while work is genuinely in progress.

### Cards / Containers

Calm groupings that sit one tonal step above the app surface.

- **Corner Style:** Soft card corners (16px); sheets use larger top corners (22px).
- **Background:** Lifted Card for content groups; Sunken Well for nested tracks and icon tiles.
- **Shadow Strategy:** Resting Lift by default, Modal Lift for sheets.
- **Border:** None on ordinary cards.
- **Internal Padding:** Usually 16px; dense account-list containers use a 6px outer inset around 64px rows.

### Inputs / Fields

Approachable wells with explicit labels and calm validation.

- **Style:** 54px-high Sunken Well, 14px corners, 18px horizontal padding, and no visible border at rest.
- **Focus:** Lift the fill toward the background and use the shared focus ring.
- **Error / Disabled:** Error state introduces Danger Ink at the border and pairs messages with the Danger Tint surface. Disabled and busy states must remain readable.

### Navigation

The primary navigation is a four-column floating bar, bottom-centered inside the app shell. It uses a translucent surface, 20px outer corners, a restrained 20px blur, and 5px internal padding. Each destination combines an outlined Lucide icon with a compact label. Inactive items use Muted Ledger Ink; the active item receives a soft tinted container, Quiet Green text, and stronger weight. At compact widths, labels reduce slightly but remain visible.

### Account Rows

Account rows are 64px minimum-height financial list items. A 40px sunken squircle holds the account-type icon, identity text truncates safely, and the balance stays right-aligned with tabular numerals. Loading uses a quiet pill skeleton; a failed balance exposes a compact retry action rather than hiding the account.

### Bottom Sheets

Sheets anchor to the viewport bottom, cap at the shell width, and scroll internally up to 92dvh. A short pill handle and 36px nested close control establish the hierarchy. The scrim is neutral and translucent; the panel uses Modal Lift and safe-area-aware padding. Entry combines a short fade with a 20px upward translation, with all motion removed under reduced-motion preference.

### Appearance Control

The theme selector is a three-way segmented pill inside a Sunken Well. The selected option lifts to a card-colored capsule with stronger text; unselected options remain muted. Selection is communicated by surface, weight, and color together, never color alone.

## Do's and Don'ts

### Do:

- **Do** use semantic color aliases so light, dark, Quiet Green, and Reserved Violet variants remain coherent.
- **Do** make monetary values the strongest element in their group and use tabular numerals.
- **Do** reserve soft shadows for meaningful grouping, selection, and modal hierarchy.
- **Do** keep mobile safe areas and bottom-navigation clearance in every app surface.
- **Do** use outlined Lucide icons at consistent optical sizes and pair them with labels unless the control has an accessible name.
- **Do** state loading, empty, partial, and error conditions calmly and specifically.

### Don't:

- **Don't** combine currencies into a visual total without a real conversion contract.
- **Don't** mix Quiet Green and Reserved Violet as simultaneous accents on one surface.
- **Don't** turn every card into glass; glass belongs to floating or sticky chrome where blur has visible context.
- **Don't** add gradients, imagery, grain, or decorative sheen to routine financial workflows.
- **Don't** use hard borders, sharp shadows, springy motion, or unlabeled icon-only navigation.
- **Don't** rely on color alone for selection, validation, or financial state.
