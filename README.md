<p align="center">
  <img src="https://raw.githubusercontent.com/abhijeeth-dev-25/portfolio/main/assests/banner.svg" alt="FERRIC — Portfolio of Abhijeethkar Geddam" width="100%" />
</p>
# Portfolio

Developer portfolio of Abhijeethkar Geddam featuring five project case studies, an interactive 3D project viewer, a browser-only MenuDot walkthrough, and a printable résumé.

## Highlights

- **5 Project Case Studies:** Detailed breakdowns of builds and architecture.
- **3D Project Viewer:** Interactive spatial inspection for projects.
- **MenuDot Walkthrough:** Browser-based product demo.
- **Printable Résumé:** Direct view and print-ready layout.

## Project Structure

- `assets/` — Static README visual assets (`assets/banner.svg`).
- `dist/` — Static site output, styles, and project data (`dist/projects.mjs`).
- `interface/` — Command palette and scroll HUD source files.

## Local Preview

Serve the static site from `dist/` and open `http://localhost:8000`:

```sh
python3 -m http.server 8000 --directory dist
