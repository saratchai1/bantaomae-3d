# Bang Tao Mae 3D Digital Twin

Interactive browser-based 3D demo for water operations at Bang Tao Mae reservoir.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/saratchai1/bantaomae-3d)

## Demo features

- 3D terrain and reservoir scene
- Procedural animated water ripples/waves (GPU shader)
- WL01 / WL03 / WL06 / WL08 monitoring stations
- TANK01 / TANK02 3D water tanks
- Normal / Critical states
- Animated station beacons and projected labels
- Click a station to fly the camera to that asset
- Orbit / zoom / auto-camera controls
- Responsive operations HUD

## Run locally

This is a static site. Any local web server works, for example:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Netlify

The repository includes `netlify.toml` and requires no build command.

- Base directory: repository root
- Build command: leave empty
- Publish directory: `.`

After the GitHub repository is connected to Netlify, every push to `main` can deploy automatically.

## Current data

The values in this demo are presentation/mock telemetry based on the current Bang Tao Mae dashboard screen. Replace the `stations` array in `app.js` with the real API response when telemetry endpoints are ready.

## Stack

- Three.js 0.179.1
- WebGL shader water
- Vanilla JavaScript / HTML / CSS
- Netlify static hosting
