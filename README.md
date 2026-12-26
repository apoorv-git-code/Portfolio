# Apoorv Mishra’s portfolio

A single page built with React, TypeScript, Vite and Tailwind CSS. GSAP drives the layered mountain hero. The glass navbar uses WebGL with a CSS fallback.

## Local development

Run `npm ci` and then `npm run dev`. Open the URL printed by Vite.

- `npm run typecheck` checks the app with TypeScript.
- `npm run build` creates the production site in `dist/`.
- `npm run preview` serves that build locally.

## Editing

- Page order lives in `src/App.tsx`.
- The hero and navigation live in `src/components/ui/parallax-scrolling.tsx` and `src/components/ui/liquid-glass-navbar.tsx`.
- Edit projects, skills, experience, education, achievements and contact in `src/components/portfolio-sections.tsx`. Check claims against the resume and linked project READMEs.
- Shared styles live in `src/index.css`. The resume URL lives in `src/lib/site-links.ts`.
- The PDF, portrait, three WebP hero layers, verification file and social preview are in `public/`. Update the absolute sharing URLs in `index.html` if the domain changes.

Before publishing, check the layout at 375px and 1440px, keyboard navigation, reduced motion and the resume and repository links.

## Reservation API case study

The featured project expands in place. Edit the diagram and simulation in `src/components/reservation-study.tsx` and its adjacent stylesheet. The example groups requests by how many workers read availability before a write. It runs locally in the browser and does not measure database performance. See the [project README](https://github.com/apoorv-git-code/reservation-api#tests) for the PostgreSQL experiment.
