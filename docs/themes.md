# Theme foundation

Fear uses native CSS custom properties and OKLCH; no theme dependency or utility-class generator is installed. The app remains blank. Its root background, text color, and native control color scheme follow the active mode.

## Layers and public tokens

1. Seeds: `--seed-{family}-l`, `--seed-{family}-c`, `--seed-{family}-h`, for neutral, brand, success, warning, danger, and info. Lightness is a unitless 0–1 number, chroma is a nonnegative number, hue is a unitless angle in degrees. The neutral family uses very low chroma. Brand defaults to violet (hue 295).
2. Shared profiles: `--palette-l-{step}` and `--palette-c-{step}` for 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950. A seed lightness of 0.6 preserves the shared profile; changing it shifts that family's whole profile before the mode transform. The seed lightness is an anchor, not a promise that shade 500 equals the seed.
3. Adaptive palettes: `--color-{family}-{step}`. Every formula is declared once. A 50 shade is pale in light mode and dark in dark mode; 950 follows the opposite direction. These names resemble Tailwind, but their mode behavior differs from its stable color scales.
4. Semantic aliases: use these in component styles rather than depending on particular numbered shades.

| Purpose | Tokens (all prefixed `--color-`) |
| --- | --- |
| Surfaces | `background`, `surface`, `surface-raised` |
| Text | `foreground`, `foreground-muted` |
| Borders | `border-subtle`, `border-control` |
| Actions | `primary`, `primary-hover`, `on-primary`, `focus-ring` |
| Status pairs | `success-foreground/background`, `warning-foreground/background`, `danger-foreground/background`, `info-foreground/background` |

Use on-primary only on primary/primary-hover. Pair each status foreground with its matching status background. Subtle borders are decorative; use border-control for boundaries needed to identify a control. Focus outlines need space separating them from the control so they contrast against the surrounding surface. Color must not be the only status cue.

## Transform contract

For each family/step:

```text
baseLightness = profileLightness + seedLightness - 0.6
baseChroma = profileChroma × seedChroma
L = clamp(0, baseLightness × lightnessMultiplier + lightnessOffset, 1)
C = max(0, baseChroma × chromaMultiplier)
H = seedHue + hueRotation
```

Neutral uses `--neutral-l-multiplier`, `--neutral-l-offset`, `--neutral-c-multiplier`, and `--neutral-h-rotation`. Other families share the corresponding `--accent-*` controls. Mode blocks only change these controls and color-scheme. Light mode uses identity transforms. Dark mode uses neutral L = -0.9L + 1.04, accent L = -0.8L + 1, and chroma × 0.8. Both hue rotations remain zero.

These are ordinary OKLCH expressions with calc/clamp/max, not relative colors. Out-of-gamut colors are mapped by the browser; neither lightness nor hue alone guarantees contrast.

## Preference API

```ts
import { useTheme } from './theme/useTheme'
import type { ThemePreference, ThemeMode } from './theme/useTheme'

const { preference, resolvedMode, setPreference } = useTheme()
setPreference('dark') // 'light' | 'dark' | 'system'
```

The returned refs are readonly and shared. The main entry initializes the singleton even while App is blank. System is the default and follows OS changes; explicit preferences override the OS. Explicit light/dark choices are persisted under `fear.theme.preference`; selecting system removes the saved override. Invalid persisted values or blocked storage fall back to system on load. A selection still works for the current page when persistence is blocked. Cross-tab synchronization is not included.

Root `data-theme="violet"` selects seeds. Root `data-mode` holds the resolved light/dark mode. `data-theme-preference` passes the validated preference from the blocking bootstrap to the composable. Application code should use setPreference rather than mutate these attributes directly. There is one application-owned media listener with HMR cleanup.

The classic `public/theme-init.js` script runs in the document head before the blocking token stylesheet. It resolves storage and OS preference before the first paint; token CSS supplies root colors even if Vue is delayed. Keep its storage key and validation in sync with the composable. If JavaScript is disabled, CSS follows the OS. Deployments with a CSP must permit the same-origin bootstrap script and stylesheet. The bootstrap uses Vite's base URL placeholder.

## Adding a theme

Add a root selector after the default seeds and override only seed channels:

```css
:root[data-theme="ocean"] {
  --seed-brand-l: 0.6;
  --seed-brand-c: 0.14;
  --seed-brand-h: 250;
}
```

This is a documentation example, not a shipped preset. Switching data-theme selects these seeds independently of data-mode. Override neutral channels as well if tinted surfaces are wanted. Leave status seeds alone to preserve their meaning. Root-only theme scoping is intentional; nested theme islands would require redeclaring derived variables on each scope.

## Verification

Type checking and production build run via `npm run build`. Browser validation uses the existing external Playwright installation, without adding dependencies or a fixture to Fear. A temporary DOM fixture exercises semantic surfaces, text, a primary action/focus outline, and all status pairs at phone and desktop sizes.

Required checks for future changes: all 66 palette values resolve; brand changes leave status colors unchanged; normal text pairs reach 4.5:1; control borders and focus indicators reach 3:1 against the supported surfaces. Check on-primary on both primary states and each matched status pair. Test system changes, explicit overrides, reload, invalid/blocked storage, and the background before Vue starts. Recheck every new seed preset rather than assuming the default palette's contrast results carry over. Current visual verification is Chromium; Safari and Firefox still need cross-browser release testing.
