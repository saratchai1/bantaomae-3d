# Bangtaomae 3D Station Profiles

Static demo that replaces each 2D station graphic with a mini 3D cutaway scene.

## Current concept

- No reservoir-wide 3D scene
- Each monitoring station has its own 3D visualization card
- WL01 / WL03 / WL06 / WL08 render as extruded canal cross-sections
- TANK01 / TANK02 render as 3D tank cutaways
- Vertical position is the meaningful data scale
- Width and extrusion depth are intentionally stylized for readability
- Water surfaces animate with subtle ripples
- Warning and critical elevations are shown as 3D reference levels
- Current telemetry is mock/demo data until real station geometry and thresholds are available

## Netlify

This is a static site and requires no build step.

- Base directory: repository root
- Build command: leave empty
- Publish directory: `.`

Connect this GitHub repository to Netlify and deploy the `main` branch.

## Stack

- Three.js 0.179.1
- Vanilla JavaScript / HTML / CSS
- WebGL mini-scenes per station
