# Handoff — asquared website

Last updated: 2026-12-02. Read `CLAUDE.md` first for stack, commands and conventions.

## Deploy

- Vercel, production branch **`main`**. Import the GitHub repo in Vercel (framework preset
  Next.js, default settings, no environment variables).
- v2 work is on branch `site-v2` with a PR into `main`. Merging it publishes production; until
  then Vercel builds a preview for the PR.

## What this is

A portfolio site for asquared (Ashen Attanayake): films, photography and design. Five pages in
the nav: **Home**, **Studio** (all work), **Services**, **About** and **Contact**. Phones get a
Menu button that opens a full-screen list.

## Done

### Home (`/`), in order
- **Hero**: focus-pull headline ("We make brands / *cinematic.*"), a 2.39:1 reel frame that
  opens from a slit, then grows to full screen as you scroll while the two lines part. The reel
  holds for the rest of the pin with "Showreel 2026 / Work in motion", a Sound toggle and
  "Watch the full reel". Camera readouts stay inside the frame at every step. Behind it: a slow
  belt of the client's stills at 20% opacity, static film grain, and drifting dust that
  brightens near the pointer (the coloured idle light wave was removed in v2).
- **Brands**: one slow marquee of brand wordmarks; pauses on hover, each lights in an accent.
  The wordmarks are **placeholders** (`src/components/brands/Brands.tsx`).
- **Selected Work** (flatbed editor, from the client's wireframe): a flat 35mm strip runs under
  a gate; the frame in the gate plays on the screen above (preview clip once the strip settles,
  still otherwise), between a feed and a take-up reel that turn with the strip. 6 featured
  projects, endless loop. Drag or throw the strip and it snaps to the nearest frame; a sideways
  trackpad swipe or shift + wheel also moves it, while vertical wheel scrolls the page. Arrow
  buttons, arrow keys, and clicking a frame move it too; clicking the frame in the gate, the
  screen or "View project" opens the project. Project info sits left-aligned inside the screen;
  each frame carries craft / year / client tags. The section pins for one screen.
- **What we offer**: Film, Photography, Design, each with a line, five services and a still;
  links to Services and Contact. Copy is a draft (`src/data/services.ts`).

### Studio (`/studio`)
- A fixed edit suite that fills the screen; the page never scrolls and has no footer.
- Top, laid out like a photo editor: craft modules (All / Film / Photography / Design),
  Navigator thumbnail and a project list by craft (left), the viewer with the title, client,
  year and craft over the image (centre), an RGB histogram of the still and the project's facts
  as slider rows, Previous / Next and Open project (right).
- Bottom, a flat edit timeline: V3 Design, V2 Photography, V1 Film (clips colour-coded by craft,
  thumbnail strips, names) and two decorative audio tracks with waveforms. The aqua playhead
  stays in the middle; the edit loops endlessly under it. Drag, wheel, trackpad or arrow keys
  move it and it snaps to the nearest clip; the clip under the playhead shows in the viewer.
  Each video track has **Select** / **Show all**.
- Phones: craft tabs, the viewer with a short info row, and the timeline (no side panels).

### Project pages (`/studio/[slug]`, 16 static pages)
- Clicking any work card (Home flatbed, Studio viewer or clip, a Next band) grows its still to
  full screen and lands on the project page, whose hero is that same still (plus the preview
  clip for films), with the title focusing in.
- Facts (client, craft, year, frame count), the full film where one is public (click-to-load
  YouTube, no cookies until played), a contact sheet of frames with a lightbox (arrow keys,
  Esc), and a Next project band that opens with the same transition.

### Services (`/services`)
- Follows the Tones and Colours services page in this site's design system: a 2.39:1 hero frame
  with the title inside, an intro quote, then Pre-production / Production / Post-production,
  each a numbered section with a tagline and a marquee of services carrying craft tags, and a
  closing call to action. Copy and the service list are **drafts** (`src/data/services.ts`).

### About (`/about`)
- Story, Brand (three principles) and Team (Ashen Attanayake, Founder, plus three "Name TBC"
  slots with empty 2.39:1 portrait frames). All copy is **placeholder**.

### Contact (`/contact`)
- "Roll *camera* with us.", the studio email with a copy button, social links.

### Site-wide
- Accents carry more weight since v2: solid buttons are blue (aqua on hover), links and nav
  underline in aqua, eyebrows, readouts and tags in accent, and crafts are colour-coded
  (Film blue, Photography aqua, Design green).
- No WebGL any more: three.js, R3F and drei were removed with the 3D ribbon and tracks.
- Viewfinder reticle cursor with a chromatic-split trail (desktop only).
- Lenis smooth scroll; card-to-full-screen transition (`ProjectTransition`).
- Real content: 16 projects from the client's Behance portfolio, a 30 s showreel cut from the
  client's 9 videos (no subtitles or name captions in any shot).

### Music
- Reel music: "Carbon Pulse (30 sec edit) – Cinematic Hybrid Modern Orchestral" by kaazoom,
  from Pixabay (https://pixabay.com/music/build-up-scenes-carbon-pulse-30-sec-edit-cinematic-hybrid-modern-orchestral-516184/).
  Pixabay Content License: free for commercial use, no attribution required. Pixabay listed it
  as **not** Content ID registered (checked 2026-11-30), so the reel can also go on YouTube or
  Instagram without claims. Mixed at -16 LUFS.

## In progress / next

1. **Confirm content with the client**: every project name, client and year in
   `src/data/work.json` is a draft. Years come from Behance upload dates, not shoot dates.
   Also: brand logos for the Brands marquee, the service lists and Offer copy
   (`src/data/services.ts`), and the About story, brand notes, team names, roles and portraits.
2. **Social links** on Contact are placeholders (generic Instagram/Vimeo/Behance URLs).
3. **Favicon / share image** not set yet (`/favicon.ico` 404s).
4. **Project copy**: pages show facts only. Add a short description per project once the
   client supplies one (do not invent it).
5. **Performance pass** on a real phone (60 fps target) once content is final.
6. Fly Blue Town Hall and Visual Trail have no public film link; ask the client for one.

## Data and assets

- `src/data/work.json` is generated by `scripts/build-work.py` from the client's originals
  (not in the repo). Hand edits are fine for text fields; re-running the script overwrites them.
- Featured projects on Home: `featured: true` in `work.json`.
- Media weight: `public/work` ≈ 14 MB, `public/video/showreel.mp4` ≈ 11 MB.
- Preview clips were trimmed so none shows a subtitle or a person's name caption; keep it that
  way when re-cutting (`preview=` in `scripts/build-work.py`).

## Gotchas

- Chrome throttles a hidden or occluded window to about 2 fps; animations driven by capped
  `dt` then look stuck. Check motion in a visible window or a headless browser.
- Lenis caches the page height; call `window.__lenis.resize()` before `scrollTo` after a
  section changes height, or it clamps to the old height.
- Studio locks the page (`html.locked`, Lenis stopped) while mounted and releases it on unmount.
- The endless strips (Home flatbed, Studio timeline) share `src/lib/scrub.ts`. Wheel events it
  handles call `stopPropagation`, so Lenis never sees them; add `data-wheel-native` to a child
  that must scroll itself (the Studio project list does).
- `next dev` rewrites `AGENTS.md`; it is git-ignored on purpose (its rules live in `CLAUDE.md`).
- The React Compiler lint rules are strict about mutating memoised values; see `CLAUDE.md`.
