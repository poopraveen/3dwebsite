# 3dwebsite

Interactive 3D real-estate website for a co-living tower, built with plain HTML + [Three.js](https://threejs.org) (loaded from CDN — no build step).

## Features
- Procedural 3D tower (white fin grid façade, glass, podium, side core, roof plant) with orbit / zoom
- Tap any floor → highlights it, flies the camera there, and shows room availability & prices
- "Hold" a room → pre-fills the viewing enquiry form
- Views: auto-orbit, front, aerial, night mode (lit windows)
- Room types, amenities, location and enquiry sections; mobile responsive

## Run locally
```bash
npx serve .        # or: python3 -m http.server
```
Open http://localhost:3000 (or :8000).

## Deploy
- **Vercel**: import the repo, framework = "Other", no build command.
- **GitHub Pages**: Settings → Pages → Deploy from branch `main` / root.

## Customise
- Building size/floors: `CONFIG` at the top of the module script in `index.html`
- Room data: `ROOM_TYPES` and the `floors` generator (replace with an API/JSON feed)
- Branding, prices, contact: HTML sections + `bannerTexture()`
- Enquiry form: replace the demo submit handler with Formspree, WhatsApp link, or your backend
