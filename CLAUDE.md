# asquared — studio website

Portfolio site for **asquared**, the film, photography and design studio of Ashen Attanayake.
Dark, cinematic, film-language throughout: 2.39:1 frames, 35mm strips, camera readouts, a
viewfinder reticle cursor.

## Next.js here is newer than your training data

Next.js 16 has breaking changes: APIs, conventions and file structure may differ from what you
know. Read the relevant guide in `node_modules/next/dist/docs/` before writing code, and heed
deprecation notices. (`next dev` writes the same note to `AGENTS.md`, which is git-ignored.)

## Stack

- Next.js 16 (App Router, Turbopack, static pages), React 19, TypeScript
- Lenis 1.3 for smooth scroll. No WebGL: the strips and timeline are flat DOM/CSS.
- Plain CSS: `src/app/globals.css` (tokens + shared UI) and CSS modules per component. No Tailwind.
- Fonts: Adomania (local, `src/fonts/`, display) and Poppins (next/font/google, body)

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build; must pass before any commit
npm run lint     # ESLint incl. React Compiler rules; must be clean
npx tsc --noEmit
```

## Layout

```
src/app/                 routes: / (home), /studio, /studio/[slug], /services, /about, /contact
src/components/hero/     Hero (pinned reel frame), dust.ts (hero-only film dust)
src/components/brands/   Brands (placeholder wordmark marquee)
src/components/work/     SelectedWork (Home flatbed: reels, screen, endless 35mm strip)
src/components/offer/    Offer (Home "What we offer": three crafts)
src/components/studio/   StudioTimeline (locked edit suite: photo-editor panels + edit timeline)
src/components/project/  ProjectView (project page: hero, facts, film, frames + lightbox, next)
src/components/page/     PageBits (Services/About hero frame, section head, CTA band)
src/components/          Nav, Footer, Reticle (cursor), SmoothScroll (Lenis), ProjectTransition
src/lib/scrub.ts         drag / wheel / snap controller for the endless strips
src/lib/cursor.ts        reticle label store (e.g. "View", "Play")
src/data/services.ts     Offer crafts and Services phases (DRAFT copy)
src/data/work.json       generated project list (16 projects); src/data/projects.ts types it and
                         exports helpers (projectHref, findProject, nextProject)
public/work/<slug>/      still.webp (2.39:1), NN.webp gallery, preview.mp4 (films and LiveLight)
public/video/            showreel.mp4 + poster
scripts/                 asset pipeline (see below)
```

## Design system

- Tokens in `:root` of `globals.css`: `--bg #050505`, `--ink #f2f2ef`, accents `--blue #3b5bfd`,
  `--aqua #7fd8c9`, `--green #3ddc7a`, `--ease cubic-bezier(.16,1,.3,1)`, `--edge` page gutter.
- Colour: the page stays near-black, but accents carry weight (client request, v2): solid
  buttons are blue with an aqua hover, links and nav underline in aqua, eyebrows (`.eyebrow`),
  readouts and tags (`.tag`) in accent, the playhead is aqua (`--playhead`). Crafts are
  colour-coded everywhere: Film `--film` (blue; small text uses `--film-text`), Photography
  `--photo` (aqua), Design `--design` (green).
- Every media frame is 2.39:1. Camera readouts (REC/PGM, timecode, 2.39 : 1) always sit inside
  their frame.
- Buttons: `.btn` / `.btn--solid` with `.btn__dot`. Links draw an underline on hover.
- The reticle cursor hugs links/buttons; anything with `data-cursor="Label"` (or a label set via
  `cursorLabel`) widens it at the pointer with that label. It never snaps to cards.
- Opening a project always goes through `useProjectTransition()`: pass the still, the project
  href and the on-screen rect of the frame being clicked. The still grows to full screen, the
  router moves to `/studio/<slug>`, and the page hero (the same still) takes over.
- Studio track controls read **Select** / **Show all** (not "S").
- Studio is a fixed, non-scrolling page with no footer: it adds `html.locked` and stops Lenis
  while mounted.

## Motion guardrails

- Endless strips (Home flatbed, Studio timeline) use `createScrub` from `src/lib/scrub.ts`:
  position in item units, drag with a throw, magnetic snap, wheel modes ("horizontal" keeps
  vertical wheel for the page; "all" on the locked Studio). It runs a rAF loop only while moving.
- Draw by writing transforms in the scrub's `onFrame`, not by React state per frame; set state
  only when the active item or settled flag changes.
- Lenis is the only page scroll source. Handled wheel events stop propagation so Lenis never
  sees them; mark self-scrolling children `data-wheel-native`.
- Respect `prefers-reduced-motion`: no pins, no marquees, snaps are instant.
- React Compiler lint forbids reading refs during render and mutating memoised values.
- Measure layout against the element's own box (`clientWidth`), not `innerWidth`: the Windows
  scrollbar takes 15px. Grid tracks holding a wide belt need `minmax(0, 1fr)`.

## Content

- Project data is a DRAFT: names, clients and years were inferred from the Behance portfolio
  (years from upload dates). Confirm with the client before launch; edit `src/data/work.json`
  or re-run the pipeline.
- All imagery and video is the client's own work. Do not add stock or third-party media without
  a licence note in HANDOFF.md.
- Never commit secrets, API keys, `.env*` files, or the client's private contact details beyond
  the public studio email already on the site.

## Deployment

- Hosted on **Vercel**, which builds Next.js natively: no `vercel.json`, no environment
  variables. Every route is pre-rendered (`/`, `/studio`, `/services`, `/about`, `/contact`, 16 `/studio/<slug>` pages).
- **`main` is the production branch.** Work happens on a feature branch with a pull request into
  `main`; Vercel gives each PR a preview URL. Merging to `main` deploys production.
- Before merging: `npm run build`, `npm run lint` and `npx tsc --noEmit` must pass.

## Asset pipeline

Client originals are not in the repo. With a source folder holding `img/` (Behance images,
numbered 01..70 in portfolio order) and `video/` (the source films):

```bash
python scripts/build-work.py <SOURCE>                     # stills, galleries, film frames, previews, work.json
bash scripts/render-reel.sh <SOURCE>/video <music.mp3>     # showreel from scripts/reel-cuts.txt
```

Requires Python 3 with Pillow, and ffmpeg on PATH. Every shot, preview and film frame was chosen
so that none shows burned-in subtitles or a person's name caption; keep it that way. The reel's
music is credited and licensed in HANDOFF.md.
