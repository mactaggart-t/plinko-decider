# 🎯 Plinko Randomizer

Randomly assign N people to M categories (M ≥ N) with a fun animated Plinko ball-drop visualization. Each person gets exactly one unique category.

## Tech stack

- React 18 + Vite
- Radix UI (Dialog, Progress)
- Lucide React (icons)
- HTML Canvas (physics engine)
- CSS Modules

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Build for production

```bash
npm run build
npm run preview
```

## How it works

1. Enter your people and categories on the setup screen (categories must be >= people)
2. Hit **Drop the balls**
3. Each person becomes a colored ball that drops through a peg field
4. Balls land in pre-assigned buckets — the assignment is decided upfront, the physics is purely for the drama
5. Results modal shows the full assignment when all balls land

## Project structure

```
src/
  App.jsx               Screen router
  main.jsx              Entry point
  index.css             Global design tokens
  physics.js            Constants, ball/peg/bucket builders, step function
  renderer.js           Canvas draw functions
  SetupScreen.jsx       People + categories input UI
  SetupScreen.module.css
  PlinkoScreen.jsx      Canvas game loop + progress
  PlinkoScreen.module.css
  ResultsModal.jsx      Radix Dialog results overlay
  ResultsModal.module.css
```
