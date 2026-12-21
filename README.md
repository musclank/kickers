# KICKERS

**The Global Football Network** — a lightweight, mobile-first football editorial website.

KICKERS is a static website built with HTML, CSS, TypeScript, and Vite. It is designed to stay simple: no backend, database, wallet connection, API key, or external news provider is required.

## Features

- Responsive football editorial homepage
- Story cards with category filters
- Local search across the visible editorial stories
- Mobile navigation
- Competition, matchday, and transfer editorial sections
- SEO and social sharing metadata

## Project structure

```text
kickers/
├── index.html       # Page content and story data
├── src/
│   ├── main.ts      # Search, filters, and navigation
│   └── style.css    # Website styling and responsive layout
├── public/          # Static assets
├── package.json     # Minimal project scripts and dependencies
└── vite.config.ts   # Vite configuration
```

## Edit the stories

Most visible website content lives directly in `index.html`.

1. Open `index.html` on the GitHub branch you want to edit.
2. Find the relevant story card inside `<div class="news-grid">`.
3. Change its category, image URL, image description, headline, and summary.
4. Keep the `data-category` value aligned with one of the filter categories: `world`, `tactics`, `culture`, or `business`.
5. Commit the change. Vercel can build the updated site from the connected branch.

To change the hero headline or navigation labels, edit the corresponding HTML in the same file. To change colors, spacing, or responsive layouts, edit `src/style.css`.

## Run locally

Install Node.js, then run:

```bash
npm install
npm run dev
```

Vite prints a local development URL in the terminal.

## Build for deployment

```bash
npm run build
npm run preview
```

The production-ready static files are generated in `dist/`.

## Deploy with Vercel

Use the repository root as the project root and configure:

- Framework preset: **Vite**
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`

No environment variables are required by the current static website.

## Editorial integrity

The current stories and sections are editorial showcase content. They are not breaking-news reports, verified transfer updates, live fixtures, or live scores. Update articles manually only when you have checked the information and sources.

KICKERS intentionally does not invent match results, transfer rumours, or statistics. A future live-data feature should be added only with a reliable source and clear attribution.

## Technology

- HTML
- CSS
- TypeScript
- Vite
- Vercel hosting

Keep it simple. Keep it fast. Keep it about football.
