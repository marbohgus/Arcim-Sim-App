# Arcim Sim App

A browser-based 3D sandbox for exploring mechanical principles (levers, linkages,
cranks, gears, cams, pulleys) with simplified physics models.

## Run it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Stack

- [Vite](https://vite.dev) — dev server and bundler
- [three.js](https://threejs.org) — 3D rendering
- [cannon-es](https://github.com/pmndrs/cannon-es) — physics (added in the next step)

## Roadmap

1. 3D scene scaffold (done)
2. Physics world + falling bodies synced to meshes (done)
3. Mechanical primitives: all 17 built (lever, four-bar, crank-slider, gears, cam & follower, pulley, pendulum, spring-mass, ratchet, belt drive, scotch yoke, Watt linkage, Geneva drive, flywheel & governor, planetary gears, differential, chain & sprocket)
4. UI: scenario sidebar, parameter sliders, drag interaction
5. Desktop packaging via Electron or Tauri (the app logic lives in plain ES
   modules under `src/`, so it can be wrapped without changes)
