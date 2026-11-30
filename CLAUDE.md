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
- three 0.187, @react-three/fiber 9, @react-three/drei 10
- Lenis 1.3 for smooth scroll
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
src/app/                 routes: / (home), /studio, /studio/[slug], /contact
src/components/hero/     Hero (pinned reel frame), wave.ts (hero-only idle light wave + dust)
src/components/work/     SelectedWork + FilmRibbon (Home 3D ribbon)
src/components/studio/   StudioTimeline (edit-suite page) + TimelineTracks (3D tracks)
src/components/project/  ProjectView (project page: hero, facts, film, frames + lightbox, next)
src/components/          Nav, Footer, Reticle (cursor), SmoothScroll (Lenis), ProjectTransition
src/lib/film.ts          shared 35mm shaders + sprocket strip texture
src/lib/cursor.ts        reticle label store (e.g. "View", "Play")
src/lib/use3D.ts         WebGL / reduced-motion / narrow-screen checks
src/data/work.json       generated project list (16 projects); src/data/projects.ts types it and
                         exports helpers (projectHref, findProject, nextProject)
public/work/<slug>/      still.webp (2.39:1), NN.webp gallery, preview.mp4 (films and LiveLight)
public/video/            showreel.mp4 + poster
scripts/                 asset pipeline (see below)
```

## Design system

- Tokens in `:root` of `globals.css`: `--bg #050505`, `--ink #f2f2ef`, accents `--blue #3b5bfd`,
  `--aqua #7fd8c9`, `--green #3ddc7a`, `--ease cubic-bezier(.16,1,.3,1)`, `--edge` page gutter.
- Colour discipline: the page stays near-black; accent colour appears only in light (the hero's
  idle wave, the reticle's chromatic ghosts, the playhead, REC dots).
- Every media frame is 2.39:1. Camera readouts (REC/PGM, timecode, 2.39 : 1) always sit inside
  their frame.
- Buttons: `.btn` / `.btn--solid` with `.btn__dot`. Links draw an underline on hover.
- The reticle cursor hugs links/buttons; anything with `data-cursor="Label"` (or a label set via
  `cursorLabel`) widens it at the pointer with that label. It never snaps to cards.
- Opening a project always goes through `useProjectTransition()`: pass the still, the project
  href and the on-screen rect of the frame being clicked. The still grows to full screen, the
  router moves to `/studio/<slug>`, and the page hero (the same still) takes over.
- Studio track controls read **Select** / **Show all** (not "S").

## 3D guardrails

- One `<Canvas>` per scene, loaded with `next/dynamic` (`ssr: false`) after first paint.
- Pause offscreen scenes (`frameloop` toggled by an IntersectionObserver).
- DPR capped at `[1, 1.75]`. Textures sized as drawn.
- Lenis is the only scroll source; scenes read DOM rects / progress refs, never their own listeners.
- HTML text stays in the DOM (labels, captions, links). Canvas text only for decorative marks.
- Every scene has a DOM fallback: reduced motion or no WebGL (`use3D()`).
- React Compiler lint forbids mutating memoised values in `useFrame`; write uniforms through a
  mesh ref (`ref.current.material.uniforms`), as `FilmRibbon` and `TimelineTracks` do.
- Measure layout against the element's own box (`clientWidth`), not `innerWidth`: the Windows
  scrollbar takes 15px.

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
  variables. Every route is pre-rendered (`/`, `/studio`, `/contact`, 16 `/studio/<slug>` pages).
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
