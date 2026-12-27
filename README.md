# Apoorv Mishra’s portfolio

A single page built with React, TypeScript, Vite and Tailwind CSS. GSAP drives the layered mountain hero. The glass navbar uses WebGL with a CSS fallback.

## Local development

Run `npm ci` and then `npm run dev`. Open the URL printed by Vite.

- `npm run typecheck` checks the app with TypeScript.
- `node ml/check.mjs` checks scoring and API input validation on Node 22.12+.
- `npm run build` creates the production site in `dist/`.
- `npm run preview` serves that build locally.

## Editing

- Page order lives in `src/App.tsx`.
- The hero and navigation live in `src/components/ui/parallax-scrolling.tsx` and `src/components/ui/liquid-glass-navbar.tsx`.
- Edit projects, skills, experience, education, achievements and contact in `src/components/portfolio-sections.tsx`. Check claims against the resume and linked project READMEs.
- Shared styles live in `src/index.css`. The resume URL lives in `src/lib/site-links.ts`.
- The PDF, portrait, three WebP hero layers, verification file and social preview are in `public/`. Update the absolute sharing URLs in `index.html` if the domain changes.

Before publishing, check the layout at 375px and 1440px, keyboard navigation, reduced motion and the resume and repository links.

## Projects and interactions

The About card flips on click, swipe, Enter or Space. Project cards stack during scrolling and return to document order when a study opens, keyboard controls receive focus or reduced motion is enabled. The splash cursor is limited to fine pointers with normal motion preferences.

The [hotel cancellation experiment](ml/README.md) includes the dataset source, rerun instructions, temporal split, evaluation and limitations. The interactive demo runs locally in the browser. The optional score verification link calls the deployed Vercel function in `api/predict.js`.

The [Reborn benchmark](benchmarks/reborn/) runs the final agent against synthetic profiles. Its results are separate from the competition score. The [CareTrace suite](benchmarks/caretrace/) tests the backend with fictional records and controlled provider failures. The HotelOS walkthrough uses illustrative dates without creating reservations.

See the [XGBoost comparison](ml/iteration/) for the second experiment and the [inference notes](ml/OPERATIONS.md) for the training check, input drift, HTTP measurements and rollback procedure.

## Reservation API case study

Edit the diagram and simulation in `src/components/reservation-study.tsx` and its adjacent stylesheet. The example groups requests by how many workers read availability before a write. It runs locally in the browser and does not measure database performance. See the [project README](https://github.com/apoorv-git-code/reservation-api#tests) for the PostgreSQL experiment.
