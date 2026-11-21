# portfolio

Abhijeethkar Geddam’s developer portfolio. It includes five project case studies, a 3D project viewer, a browser-only MenuDot walkthrough, and a printable résumé.

## Preview locally

Serve the checked-in static site and open `http://localhost:8000`.

```sh
python3 -m http.server 8000 --directory dist
```

Edit the page and styles in `dist/`. Project entries live in `dist/projects.mjs`. The command palette and scroll HUD live in `interface/`.

## Rebuild the interface

```sh
npm ci
npm run build:interface
```

The build regenerates `dist/interface.js`. Serve `dist/` as the site root for static hosting.
