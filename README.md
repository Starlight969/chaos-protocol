# CHAOS PROTOCOL

A browser arcade survival game where the rules mutate during play. Built with **Phaser 3.90** and **Vite 7.2**.

Live build: https://starlight969.github.io/chaos-protocol/

## Features

- **50 rule mutations** across 5 categories (`control`, `physics`, `visual`, `environmental`, `deception`) with compatibility filtering and seeded scheduling.
- **Game modes:** Classic (10 escalating levels), Endless Chaos, Custom Chaos builder, Daily Disaster (UTC-seeded), and deterministic URL-based Friend Duels.
- **Progression & audio:** Local career stats, level records, achievements, mutation collection tracking, synthesized Web Audio SFX & adaptive ambience.
- **Accessibility & settings:** Screen shake, reduced motion (honoring OS `prefers-reduced-motion` when unset), particles, and graphics quality presets (`low` / `medium` / `high`).

## Controls

- **Move:** `WASD`, Arrow Keys, or click/hold to steer toward the pointer
- **Pause:** `P` or `ESC`

## Local Development

Requires Node.js `>=20.19.0`.

```bash
npm install
npm run dev
```

## Validation & Build

```bash
npm run check       # Static project structure and contract checks
npm test            # Node built-in test runner
npm run build       # check + test + Vite production build
npm run size-check  # Verify dist/ bundle size budgets
```

## Notes

- All progress, records, achievements, and Friend Duel attempt comparisons are stored locally in `localStorage`.
- Release gating steps are documented in [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md).