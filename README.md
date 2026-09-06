# Fear

A blank Vue 3 / Vite foundation for a mobile-first money management application backed by Prostamol.

## Run

Use Node 20.19+ or 22.12+ (see the package engine range).

```sh
npm ci
npm run dev
```

The page is intentionally blank. There are no demo screens, API requests, or imported Plum features.

```sh
npm run type-check
npm run build
npm run preview
```

`npm run build` runs vue-tsc before bundling; `npm run dev` transpiles TypeScript without type checking. The shared tsconfig covers application code, Vue components, and Vite configuration.

To test from a phone on the same trusted network, run `npm run dev -- --host 0.0.0.0` and open the network URL printed by Vite.

## Starting decisions

- TypeScript with strict checking, Vue single-file components, and plain CSS form the foundation. Use `<script setup lang="ts">` when adding component logic.
- No router, state library, HTTP library, UI kit, icon package, CSS preprocessor, test framework, PWA plugin, or native wrapper yet.
- Add Vue Router when implementing navigation; do not recreate a router to save one dependency. Start API calls with native fetch and feature-local composables.
- Mobile web is the initial target. Installability, offline writes, push notifications, and native packaging are separate product decisions.
- This directory is self-contained and does not import from Plum or Prostamol.

Read [the project analysis and phased roadmap](docs/rebuild-plan.md) before implementing the first feature.

Official references: [Vue quick start](https://vuejs.org/guide/quick-start.html) and [Vite guide](https://vite.dev/guide/).

## Themes

See [the theme contract and mode API](docs/themes.md) for seeded OKLCH palettes, semantic tokens, and system/light/dark preference support. No visible theme controls are included.
